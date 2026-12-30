'use strict';

// 航程数据。每张甲板都是 8 列 6 行，~ 是缺口，* 是火药桶，# 是货箱。
const Voyage = (() => {
  const units = {
    A: { name: '阿橘', role: '船长', art: 0, hp: 11, steps: 3, range: 1, power: 3, basic: '破浪斩', special: '旋风斩', cd: 2 },
    G: { name: '墨豆', role: '炮手', art: 1, hp: 8, steps: 3, range: 5, power: 2, basic: '火铳', special: '开花弹', cd: 3 },
    M: { name: '泡芙', role: '潮汐法师', art: 2, hp: 8, steps: 3, range: 4, power: 2, basic: '引潮术', special: '甘霖', cd: 0 },
    c: { name: '红钳海盗', art: 4, hp: 5, steps: 3, power: 3, attack: '横扫', desc: '挥钳攻击面前一排。击退它，红区也会跟着移动。' },
    o: { name: '章鱼炮兵', art: 5, hp: 5, steps: 0, power: 2, attack: '榴弹', desc: '锁定十字五格。炮弹会误伤其他海盗，也能引燃火药桶。' },
    s: { name: '铁锚鲨', art: 6, hp: 9, steps: 2, power: 4, attack: '投锚', desc: '铁锚贯穿前方四格。改变它的位置，就能让铁锚打偏。' },
    j: { name: '闪电水母', art: 7, hp: 5, steps: 0, power: 3, attack: '落雷', desc: '每回合交替轰击整行或整列。攻击落点已锁定。' },
    p: { name: '刺球水手', art: 8, hp: 6, steps: 3, power: 3, attack: '飞刺', desc: '向周围八格射出尖刺。把它推到敌群中会有奇效。' },
    k: { name: '深渊提督', art: 9, hp: 33, steps: 0, power: 3, attack: '深海风暴', desc: '无法位移。轮流释放双重炮击和十字巨浪，半血后会召唤援军。' },
    '$': { name: '航海宝箱', art: 3, hp: 10, desc: '守住它直到第 4 回合结束。敌人会优先攻击宝箱。' },
    '*': { name: '火药桶', art: 10, hp: 1, desc: '破坏后对周围八格造成 3 点伤害，不分敌我，可以连爆。' },
    '#': { name: '货箱', art: 11, hp: 2, desc: '阻挡移动。把敌人撞上来可造成额外伤害，打碎还能捡到 3 枚金币。' }
  };
  const crew = ['A', 'G', 'M'];
  const relics = {
    blade: ['珊瑚弯刀', '阿橘的两种斩击伤害 +1。', 32, 'sword'],
    powder: ['赤焰火药', '墨豆的火铳和开花弹伤害 +1。', 36, 'bomb'],
    orb: ['海妖泪珠', '引潮术伤害 +1，甘霖多恢复 2 点。', 32, 'drop'],
    boots: ['乘风靴', '全队每次移动的步数 +1。', 22, 'boot'],
    anchor: ['船锚吊坠', '敌人被撞击时，碰撞伤害由 2 变为 4。', 22, 'anchor'],
    shell: ['珍珠贝甲', '每场战斗开始时，全员获得 3 点护盾，持续首回合。', 25, 'shield'],
    heart: ['金枪鱼罐头', '全员生命上限 +3，立即恢复 3 点。', 30, 'heart'],
    flag: ['破阵旗', '同一回合追击同一目标时，额外伤害从 1 变为 3。', 34, 'flag'],
    compass: ['磁石罗盘', '每场开战时，舰炮充能 +2。', 23, 'compass'],
    wheel: ['轮机扳手', '阿橘和墨豆的绝技冷却各缩短 1 回合。', 36, 'gear'],
    fish: ['随船小灶', '战斗胜利后，全队额外恢复 3 点生命。', 24, 'fish'],
    cannon: ['重型炮管', '舰炮的十字轰击伤害由 4 提升至 6。', 28, 'cannon']
  };
  const stages = {
    bay: {
      name: '晴帆浅湾', kind: 'clear', reward: 30, bg: 0,
      intro: '点阿橘右边的红钳海盗，把它撞向火药桶！',
      deck: ['.....#..', '.G....o.', '..Ac*...', '........', '.M.#.c..', '........']
    },
    reef: {
      name: '碎珊瑚礁', kind: 'clear', reward: 32, bg: 0,
      intro: '浪头撞破了甲板。把海盗推进缺口，一击就能解决。',
      deck: ['.G...~..', '...c~.o.', '.A......', '...#.*..', '.M..pc..', '~~.....~']
    },
    smug: {
      name: '走私者水道', kind: 'hunt', reward: 46, bg: 0, elite: 's',
      intro: '鲨鱼头目带着海图逃跑了。四回合内拦住它，别被杂兵拖住！',
      deck: ['..~...o.', '.M..c..~', '...#....', 'A...*.s.', '..G...#.', '...p...~']
    },
    garden: {
      name: '水母花园', kind: 'clear', reward: 38, bg: 1,
      intro: '水母正在蓄电。落雷会贯穿整排，记得把船员分开。',
      deck: ['~....j.~', 'G.#.*...', '..A.c...', '...~.s..', '.M..#..o', '~...*...']
    },
    guard: {
      name: '沉船宝窟', kind: 'guard', reward: 50, bg: 1,
      intro: '装着海图的宝箱就在这里。坚持四回合，援军会从右舷登船。',
      deck: ['....~...', '.G...p..', '..A.*.o.', '.$..#...', '..M..c..', '~..~....'],
      waves: [['c', 'j'], ['s'], ['p', 'o']]
    },
    strait: {
      name: '赤帆海峡', kind: 'hunt', reward: 41, bg: 1, elite: 'o',
      intro: '那顶金冠暴露了舰长的位置。集中火力，拿下它就能突围。',
      deck: ['..#...j.', 'M...s...', '...~...o', '.A..*#..', '..G.p.c.', '~~...~..']
    },
    fort: {
      name: '雷鸣要塞', kind: 'clear', reward: 55, bg: 2,
      intro: '火药堆满了甲板。借敌人的炮火把这座要塞拆掉吧。',
      deck: ['~...~.j.', '.G..s*..', '..A.#..o', '.#..c*.~', 'M..~.ps.', '.~...*..']
    },
    crown: {
      name: '黑潮王座', kind: 'boss', reward: 0, bg: 2,
      intro: '深渊提督现身！它能抵抗位移，先击溃它就能结束战斗。',
      deck: ['..~...j.', '.G..c.*.', '...#..k.', '.A...*..', '..M.s..o', '~...~...']
    }
  };
  const route = [['bay'], ['reef', 'smug'], ['garden', 'guard'], ['strait', 'fort'], ['crown']];
  const goals = { clear: '击败全部敌人', hunt: '4 回合内击败头目', guard: '守住宝箱 4 回合', boss: '击败深渊提督' };
  const kinds = { clear: '歼灭战', hunt: '追击战', guard: '守卫战', boss: '决战' };
  // The stage key is the whole seed. Retry and loading a saved turn reconstruct the same chart.
  function routesFor(run) {
    if(run.depth===undefined) return route[run.path.length];
    const key='sea.'+run.seed+'.'+run.depth+'.';
    return run.depth%5===4?[key+'0']:[key+'0',key+'1'];
  }
  const charts=new Map();
  function stage(key) {
    if(stages[key]) return stages[key];
    if(charts.has(key)) return charts.get(key);
    const [,seed,depth,risk]=key.split('.').map(Number);
    let state=(seed^Math.imul(depth+1,0x9e3779b1)^Math.imul(risk,0x85ebca6b))>>>0;
    const roll=n=>{
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return Math.floor(state/4294967296*n);
    };
    const pick=list=>list[roll(list.length)];
    const cells=Array(48).fill('.');
    const kind=depth%5===4?'boss':['clear','guard','hunt'][(depth+seed%3+risk)%3];
    const tier=Math.min(6,1+Math.floor(depth/4)+risk);
    const name=pick(['蓝雾','巨鲸','星砂','绯月','流萤','银锚','雪浪'])+pick(['暗礁','水道','群岛','海沟','哨港']);
    const mirror=roll(2);
    for(const [i,y] of [2,1,4].entries()) cells[(mirror?5-y:y)*8+(i?1:2)]=crew[i];
    if(kind==='guard') cells[(mirror?2:3)*8+1]='$';
    // One obstacle per row at most. Both sides remain linked through the free middle row.
    const rows=[0,1,3,4,5];
    for(const type of ['~','~','*','#',pick(['~','*','#'])]) {
      const y=rows.splice(roll(rows.length),1)[0];
      cells[y*8+3+roll(4)]=type;
    }
    const slots=[];
    for(let p=4;p<48;p++) if(p%8>=4&&cells[p]==='.') slots.push(p);
    const place=(type,min,max)=>{
      const options=slots.filter(p=>p%8>=min&&p%8<=max);
      const pos=pick(options);
      cells[pos]=type;
      slots.splice(slots.indexOf(pos),1);
    };
    const elite=kind==='hunt'?pick(['o','s','p','j']):null;
    if(elite) place(elite,4,5);
    if(kind==='boss') place('k',6,7);
    const foes=['c','p','o','s','j'].filter(k=>k!==elite);
    const size=(kind==='clear'?4:3)+risk+(tier>=4?1:0);
    for(let i=0;i<size;i++) place(i?pick(foes):'c',4,7);
    const deck=Array.from({length:6},(_,y)=>cells.slice(y*8,y*8+8).join(''));
    const chart={name,deck,kind,tier,elite,bg:roll(3),reward:40+5*tier+15*risk,
      intro:'远海第 '+(depth+1)+' 战 · 威胁 '+tier+' 级。'+goals[kind]+'，留意缺口与连爆。'};
    if(kind==='guard') chart.waves=[[pick(foes)],['c',pick(foes)],[pick(foes)]];
    if(charts.size>=4) charts.delete(charts.keys().next().value);
    charts.set(key,chart);
    return chart;
  }

  function record(run) {
    const wins=Number(run.path.length===route.length);
    return {wins,storm:run.hard?wins:0,clean:!run.retries?wins:0,visited:run.path.slice(),
      battles:run.path.length+(run.depth||0),deep:run.depth||0,sunk:run.sunk,fish:run.fish,volley:0};
  }
  function logWin(stats,run,battle) {
    stats.battles++;
    stats.sunk+=battle.sunk;
    stats.volley=Math.max(stats.volley,battle.sunk);
    if(run.depth!==undefined) {
      stats.deep=Math.max(stats.deep,run.depth);
      return;
    }
    if(!stats.visited.includes(battle.stage)) stats.visited.push(battle.stage);
    if(battle.stage==='crown') {
      stats.wins++;
      if(run.hard) stats.storm++;
      if(!run.retries) stats.clean++;
    }
  }
  function create(hard = false) {
    return { hard, hp: [11,8,8], items: [], coins: 0, charge: 0, path: [], kills: 0, turns: 0, sunk: 0, fish: 0, retries: 0 };
  }
  function maxHp(run, id) { return units[id].hp + (run.items.includes('heart') ? 3 : 0); }
  function mend(run, n) {
    run.hp = run.hp.map((hp,i) => Math.min(maxHp(run, crew[i]), hp+n));
  }
  function dock(run, battle) {
    if(run.depth===undefined) run.path.push(battle.stage);
    else run.depth++;
    run.hp = crew.map(id => battle.units.find(u => u.type===id).hp);
    mend(run, run.items.includes('fish') ? 6 : 3);
    run.charge = battle.charge;
    run.kills += battle.kills;
    run.sunk += battle.sunk;
    run.turns += battle.turn;
    const prize = stage(battle.stage).reward + battle.loot;
    run.coins += prize;
    const stock = Object.keys(relics).filter(k => !run.items.includes(k));
    for(let i=stock.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [stock[i],stock[j]]=[stock[j],stock[i]];
    }
    return { prize, stock: stock.slice(0,3), rested: false, fishing: { attempts: 0, catch: 0, gold: 0 } };
  }
  function buy(run,shop,key) {
    if(key==='charge') {
      if(run.depth===undefined||run.coins<25||run.charge>=4) return false;
      run.coins-=25;
      run.charge=4;
    } else if(key === 'meal') {
      if(shop.rested || run.coins<12 || run.hp.every((hp,i)=>hp===maxHp(run,crew[i]))) return false;
      run.coins -= 12;
      shop.rested = true;
      mend(run, 5);
    } else {
      if(!shop.stock.includes(key) || run.items.includes(key) || run.coins < relics[key][2]) return false;
      run.coins -= relics[key][2];
      run.items.push(key);
      if(key === 'heart') mend(run, 3);
    }
    return true;
  }
  return { units, crew, relics, stages, route, goals, kinds, create, maxHp, dock, buy, routesFor, stage, record, logWin };
})();
if (typeof module !== 'undefined') module.exports = Voyage;
