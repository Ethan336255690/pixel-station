const test = require('node:test');
const assert = require('node:assert/strict');
const {newRun,newEndless,playCard,endTurn,choose,intent,target,card,ended,useSkill,migrate,pressure,wave,enemyHP} = require('./battle');

function single(){
  const s=newRun(0,undefined,12345);
  s.path[0]=[{kind:'fight',ids:[1]}];
  choose(s,'enter',0);
  return s;
}

test('三色共鸣每回合一次，留牌跟随手牌位置并占下回合一个名额',()=>{
  const s=single(), b=s.battle;
  choose(s,'keep',3);
  playCard(s,2);
  playCard(s,1);
  assert.equal(playCard(s,2).combo,true);
  assert.equal(target(b).hp,target(b).max-8-5);
  assert.equal(b.shield,10);
  assert.equal(b.keep,1);
  assert.equal(playCard(s,0).combo,false);
  const prior=JSON.stringify(s);
  assert.equal(playCard(s,0),undefined);
  assert.equal(JSON.stringify(s),prior);
  endTurn(s);
  assert.equal(s.hp,60);
  assert.equal(b.hand[0],3);
  assert.equal(b.hand.length,5);
  assert.equal(b.keep,-1);
  assert.equal(b.shield,0);
  assert.equal(b.energy,3);
  assert.deepEqual(b.used,[]);
});

test('灼烧穿甲，先击杀则不挨打，领取奖励不可重复',()=>{
  const s=single(), b=s.battle;
  Object.assign(target(b),{armor:30,hp:4,burn:4});
  endTurn(s);
  assert.equal(s.hp,60);
  assert.equal(s.phase,'reward');
  choose(s,'take',-1);
  choose(s,'take',-1);
  assert.equal(s.gold,68);
  assert.equal(s.stage,2);
});

test('首领半血狂暴预览计入灼烧，护盾抵消实际攻击',()=>{
  const s=single(), b=s.battle;
  Object.assign(target(b),{id:8,max:153,hp:80,burn:5});
  b.shield=10;
  assert.equal(intent(s).damage,21);
  endTurn(s);
  assert.equal(s.hp,49);
  assert.equal(target(b).burn,4);
  assert.equal(target(b).armor,6);
});

test('40 种牌与强化版本均可打出，消耗牌不会进入弃牌堆',()=>{
  for(let i=0;i<40;i++)for(const code of [i,i+100]){
    const s=single(), b=s.battle;
    b.hand=[code];
    const move=playCard(s,0);
    assert.ok(move);
    assert.equal(card(code).up,code>=100);
    assert.deepEqual(move.e.once?b.exile:b.discard,[code]);
  }
});

test('固定种子完整远征，逐步序列化与连续游玩结果相同',()=>{
  function run(seed,restore){
    let s=newRun(0,undefined,seed,seed%2?2:0);
    for(let n=0;n<500 && !ended(s);n++){
      if(restore)s=JSON.parse(JSON.stringify(s));
      if(s.phase==='battle'){
        const b=s.battle;
        if(seed%2 && b.charge===2)useSkill(s);
        const i=b.hand.findIndex(c=>card(c).cost<=b.energy && !(card(c).e.blood>=s.hp));
        if(i<0)endTurn(s);
        else playCard(s,i);
        const all=[...b.hand,...b.draw,...b.discard,...b.exile].sort();
        assert.deepEqual(all,s.deck.slice().sort());
      }else if(s.phase==='camp'){
        if(s.free && s.hp<42)choose(s,'rest');
        else if(s.free)choose(s,'upgrade',s.deck.findIndex(c=>c<100 && c!==0 && c!==1));
        choose(s,'leave');
      }else if(s.phase==='shop'){
        choose(s,'buy',s.shop[0]);
        choose(s,'leave');
      }else if(s.phase==='route'){
        choose(s,'enter',s.stage%6===2?1:0);
      }else if(s.phase==='gift')choose(s,'gift',s.gifts[0]);
      else choose(s,'take',s.rewards[0]);
    }
    assert.ok(ended(s));
    return s;
  }
  const results=new Set();
  for(let seed=12345;seed<12385;seed++){
    const s=run(seed,true);
    assert.deepEqual(s,run(seed,false));
    results.add(s.phase);
  }
  assert.deepEqual(results,new Set(['won','lost']));
});

test('双敌选目标、群攻、冰封、毒素和自动换目标',()=>{
  const s=newRun();
  s.stage=3;
  s.path[2][1].ids=[1,9];
  choose(s,'enter',1);
  const b=s.battle,[a,c]=b.foes;
  b.hand=[24,25,34];b.energy=5;
  choose(s,'aim',1);
  playCard(s,0);
  assert.equal(a.hp,a.max-7);
  assert.equal(c.hp,c.max-7);
  playCard(s,0);
  assert.equal(c.poison,4);
  assert.equal(a.poison,0);
  playCard(s,0);
  assert.equal(intent(s,c).damage,0);
  const before=c.hp;
  endTurn(s);
  assert.equal(c.hp,before-4);
  assert.equal(c.poison,4);
  c.hp=1;
  b.hand=[0];
  playCard(s,0);
  assert.equal(target(b),a);
  assert.equal(s.phase,'battle');
});
test('技能只能在充满时发动，三色打断狂潮并充能',()=>{
  const s=single(),b=s.battle;
  b.ward=1;
  assert.equal(intent(s).damage,15);
  assert.equal(useSkill(s),true);
  assert.equal(useSkill(s),false);
  playCard(s,2);playCard(s,1);playCard(s,0);
  assert.equal(intent(s).damage,10);
  assert.equal(b.charge,1);
  b.hand=[37];playCard(s,0);
  assert.equal(useSkill(s),true);
});
test('试炼固定轮抽，每次只能从当前三张中取一张',()=>{
  const s=newRun(0,undefined,20261230,2,'2026-12-30');
  assert.deepEqual(s,newRun(0,undefined,20261230,2,'2026-12-30'));
  choose(s,'draft',s.draft[3]);assert.equal(s.draft.length,18);
  while(s.draft.length)choose(s,'draft',s.draft[0]);
  assert.equal(s.deck.length,11);assert.equal(s.phase,'route');
  assert.equal(s.path.length,6);
});
test('旧版存档迁移保留当前回合、敌人状态、战绩和原九站路线',()=>{
  const s=single(),b=s.battle;
  s.format='firefly/1';s.history=[1];
  delete s.starter;
  Object.assign(b,{id:1,max:42,hp:17,burn:3,turn:3,shield:8,boost:4,armor:5,weak:2});
  delete b.foes;
  const restored=migrate(s);
  assert.equal(restored.starter,0);
  assert.equal(restored.path.length,9);
  assert.equal(target(b).hp,17);
  assert.equal(target(b).burn,3);
  assert.equal(intent(s).damage,14);
  endTurn(s);
  assert.equal(s.hp,54);
});
test('奇遇和商店不能透支，购买与强化不可重复',()=>{
  const s=newRun();
  s.phase='event';s.event=1;s.gold=0;
  choose(s,'event',0);assert.equal(s.phase,'event');
  s.phase='shop';s.stock=[34];s.gold=60;
  choose(s,'purchase',34);choose(s,'purchase',34);
  assert.equal(s.gold,30);assert.equal(s.deck.length,11);
  s.phase='camp';s.free=true;
  choose(s,'upgrade',0);choose(s,'upgrade',1);
  assert.equal(s.deck[0],100);assert.equal(s.deck[1],1);
});

test('选择不同路线可以锁定预告卡，不会挤掉另外两个选项',()=>{
  for(let seed=10;seed<30;seed++){
    const s=newRun(0,undefined,seed);
    const route=seed%2, promised=s.path[0][route].preview;
    assert.notEqual(promised,s.path[0][1-route].preview);
    choose(s,'enter',route);
    target(s.battle).hp=1;
    playCard(s,0);
    assert.ok(s.rewards.includes(promised));
    assert.equal(new Set(s.rewards).size,3);
  }
});
test('瞄准后的毒牙显示值已经计入标记与毒素',()=>{
  const s=single(), b=s.battle;
  b.hand=[25,27,26];
  playCard(s,0);playCard(s,0);
  const f=target(b),hp=f.hp;
  assert.equal(card(26,s).text[0],'造成 17 伤害');
  playCard(s,0);
  assert.equal(hp-f.hp,17);
  assert.equal(f.mark,1);
});

test('新英雄的残影、溢出治疗、全体减攻和炮台可叠加或跨回合保留',()=>{
  const s=single(), b=s.battle, f=target(b);
  s.starter=4;
  useSkill(s);endTurn(s);
  b.charge=2;
  assert.equal(useSkill(s),false);
  assert.equal(b.charge,2);
  b.hand=[4,4];
  assert.equal(card(4,s).e.times,3);
  playCard(s,0);
  assert.equal(f.hp,f.max-12);
  assert.equal(card(4,s).e.times,2);
  s.starter=5;s.hp=58;
  useSkill(s);
  assert.equal(s.hp,60);assert.equal(b.shield,3);assert.equal(f.hp,f.max-16);
  const pair=newRun(0,undefined,2,6);
  pair.path[0]=[{kind:'pair',ids:[1,2]}];
  choose(pair,'enter',0);
  const battle=pair.battle;
  useSkill(pair);
  assert.deepEqual(battle.foes.map(t=>t.weak),[5,5]);
  assert.equal(battle.hand.length,6);
  pair.starter=7;battle.charge=2;
  useSkill(pair);battle.charge=2;useSkill(pair);
  choose(pair,'aim',1);endTurn(pair);
  assert.equal(battle.turret,6);
  assert.equal(target(battle).hp,target(battle).max-6);
  assert.equal(battle.foes[0].hp,battle.foes[0].max);
});

test('铁刺猬只挡首张攻击，焰凰首次致死清除状态并复燃一次',()=>{
  const s=single(), b=s.battle, f=target(b);
  f.id=17;endTurn(s);
  b.hand=[4,4];
  playCard(s,0);assert.equal(f.hp,f.max);
  playCard(s,0);assert.equal(f.hp,f.max-8);
  Object.assign(f,{id:25,hp:4,max:101,poison:4,burn:4,mark:2,armor:8});
  const hp=s.hp;
  endTurn(s);
  assert.equal(f.hp,26);assert.equal(s.hp,hp);
  assert.equal(f.poison+f.burn+f.mark+f.armor,0);
  f.poison=30;endTurn(s);
  assert.equal(s.phase,'reward');
});

test('新敌人根据护盾、毒、法术、出牌数和生命切换意图',()=>{
  const s=single(),b=s.battle,f=target(b);
  const effect=(id,state={})=>{Object.assign(f,{id},state);return intent(s)};
  assert.equal(effect(15,{armor:4}).damage-effect(15,{armor:0}).damage,4);
  assert.equal(effect(16).regen,3);
  assert.equal(effect(16,{mark:1}).regen,0);
  assert.equal(effect(18).heal-effect(18,{poison:1}).heal,4);
  assert.equal(effect(19).boost,2);
  assert.equal(effect(20).damage-effect(20,{burn:1}).damage,4);
  assert.equal(effect(21).armor,21);
  assert.equal(effect(22,{hp:15}).heal,6);
  assert.equal(effect(24).armor,16);
  const dmg=effect(26).damage;
  b.hand.length=2;b.used=[0,2,3];b.played=3;
  assert.equal(effect(26).damage,dmg-6);
  assert.equal(effect(19).boost,0);
  assert.equal(effect(24).armor,8);
  assert.equal(effect(21).armor,12);
  b.turn=2;
  assert.equal(effect(23).damage,19);
});

test('地图祝福按颜色每回合只触发一次，刻印叠加，首轮能量不延续',()=>{
  const s=newEndless(0,undefined,123);
  s.endless.runes=[3,2,1];
  s.endless.area=5;
  s.path[0][0].ids=[1];
  choose(s,'enter',0);
  const b=s.battle, f=target(b);
  assert.equal(b.energy,4);
  endTurn(s);assert.equal(b.energy,3);
  for(const [area,code,field,amount,base] of [[0,2,'draw',2,1],[1,1,'shield',14,11],[3,5,'weak',3,undefined],[4,0,'hit',12,10]]){
    s.endless.area=area;b.used=[];
    assert.equal(card(code,s).e[field],amount);
    b.used=[card(code).type];
    assert.equal(card(code,s).e[field],base);
  }
  b.hand=[1];s.endless.area=2;b.used=[0,2];
  const hp=f.hp;
  playCard(s,0);assert.equal(f.hp,hp-13);
});

// 用致死毒素加速战斗，逐战走完正常奖励、整备、存档与换轮流程。
function clearFight(s,route=0){
  const node=s.path[s.stage-1][route];
  choose(s,'enter',route);
  for(const f of s.battle.foes){
    assert.equal(f.max,enemyHP(s,f.id,node));
    f.reborn=true;f.poison=f.hp;
  }
  endTurn(s);
  assert.equal(s.phase,'reward');
  if(node.preview!==undefined)assert.ok(s.rewards.includes(node.preview));
  choose(s,'take',-1);
  if(s.phase==='gift')choose(s,'gift',s.gifts[0]);
  if(s.stage===5&&s.phase==='rune')choose(s,'rune',s.endless.round%3);
  if(s.phase==='camp')choose(s,'leave');
}

test('无尽千战换轮，首领与地图整袋不重复，跨袋不连抽，存档有界',()=>{
  let s=newEndless(1,undefined,651,4), previous=0, map=-1, life=0;
  const bosses=new Set(), maps=new Set();
  for(let n=1;n<=1000;n++){
    assert.equal(wave(s),n);
    assert.equal(s.phase,'route');
    if(s.stage===1){
      assert.equal(s.history.length,0);
      assert.equal(s.path.length,5);
      const ids=s.path.slice(0,4).flat().flatMap(node=>node.ids);
      assert.equal(new Set(ids).size,12);
      const boss=s.path[4][0].ids[0], area=s.endless.area;
      assert.notEqual(boss,previous);assert.notEqual(area,map);
      previous=boss;map=area;
      assert.ok(!bosses.has(boss));assert.ok(!maps.has(area));
      bosses.add(boss);maps.add(area);
      if(bosses.size===8)bosses.clear();
      if(maps.size===6)maps.clear();
      assert.ok(pressure(s).hp>life);life=pressure(s).hp;
    }
    clearFight(s);
    assert.equal(s.endless.cleared,n);
    assert.equal(s.stats.endlessBest[1],n);
    assert.ok(s.relics.length<=8);
    const saved=JSON.stringify(s);
    assert.ok(Buffer.byteLength(saved)<5000);
    s=JSON.parse(saved);
  }
  assert.equal(s.endless.round,201);
  assert.equal(s.endless.runes.reduce((x,y)=>x+y),200);
  assert.equal(s.stats.best,0);
});

test('同种子走不同岔路、消耗不同随机数，下一轮地图与敌人仍一致',()=>{
  const a=newEndless(0,undefined,101,0),b=newEndless(2,undefined,101,7);
  assert.ok(pressure(b).attack>pressure(a).attack);
  for(let n=1;n<=60;n++){
    assert.deepEqual(a.path,b.path);
    assert.equal(a.endless.area,b.endless.area);
    clearFight(a);
    clearFight(b,n%5===0?0:1);
    if(n%5===0)assert.notEqual(a.seed,b.seed);
  }
  b.hp=1;
  choose(b,'enter',0);
  for(let k=0;k<5&&!ended(b);k++)endTurn(b);
  assert.equal(b.phase,'lost');
  assert.deepEqual(b.stats.endlessBest,[0,0,60]);
  assert.equal(b.stats.log[0].stage,60);
  assert.equal(b.stats.endlessRuns,1);
  assert.equal(b.stats.losses,0);
});

test('满额遗物只能有偿替换非提灯，补给只消耗一次，牌满仍可跳过',()=>{
  const s=newEndless(0,undefined,27);
  s.phase='camp';s.stage=2;s.gold=155;s.shop=[8,9];
  s.relics=[0,1,2,3,4,5,6,7];
  choose(s,'buy',8);choose(s,'buy',8,0);choose(s,'buy',8,8);
  assert.equal(s.gold,155);
  choose(s,'buy',8,3);choose(s,'buy',8,4);
  assert.deepEqual(s.relics,[0,1,2,8,4,5,6,7]);
  assert.equal(s.gold,85);
  choose(s,'supply');choose(s,'supply');
  assert.equal(s.gold,0);
  choose(s,'leave');
  s.endless.area=1;
  choose(s,'enter',0);
  assert.equal(s.battle.shield,15);assert.equal(s.battle.energy,5);
  endTurn(s);
  assert.equal(s.battle.shield,3);assert.equal(s.battle.energy,3);
  assert.equal(s.provision,false);
  s.deck=Array(24).fill(1);
  target(s.battle).poison=1000;
  endTurn(s);
  choose(s,'take',s.rewards[0]);
  assert.equal(s.phase,'reward');assert.equal(s.deck.length,24);
  choose(s,'take',-1);
  assert.equal(s.phase,'route');assert.equal(s.stage,4);
  clearFight(s);assert.equal(s.prize,65);
});

test('普通远征与每日试炼均覆盖 26 种敌人，试炼三位首领的结界各异',()=>{
  for(const daily of [false,true]){
    const ids=new Set();
    for(let d=1;d<=31;d++){
      const seed=20261200+d;
      const s=newRun(0,undefined,seed,seed%8,daily?String(seed):'');
      const nodes=s.path.flat();
      for(const n of nodes)n.ids?.forEach(id=>ids.add(id));
      if(daily)assert.equal(new Set(nodes.filter(n=>n.kind==='boss').map(n=>n.ward)).size,3);
    }
    assert.deepEqual(ids,new Set(Array.from({length:26},(_,i)=>i+1)));
  }
});

test('同一位英雄获胜不重复累计，试炼和无尽不增加普通英雄数',()=>{
  const stats={wins:0,losses:0,best:0};
  for(const [index,hero] of [1,1,4,5,6,7].entries()){
    const daily=index===5?'2026-12-29':'';
    const s=newRun(2,stats,234,hero,daily);
    s.stage=s.path.length;
    s.phase='route';
    choose(s,'enter',0);
    for(const f of s.battle.foes){f.reborn=true;f.poison=f.hp}
    endTurn(s);
    assert.equal(s.phase,'won');
    assert.equal(stats.wins,index+1);
    assert.equal(stats.cleanBoss,1);
    if(index===1)assert.equal(stats.heroMask,2);
  }
  assert.equal(stats.heroMask,2+16+32+64);
  assert.equal(stats.trial,1);
  assert.equal(stats.nightmare,1);
  assert.equal(stats.battles,6);
  clearFight(newEndless(0,stats,3,0));
  assert.equal(stats.battles,7);
  assert.equal(stats.wins,6);
});

test('碎星锻炉遇到六张全强化卡仍可离开，卡牌加成不污染下一次查询',()=>{
  const s=newRun();
  s.phase='event';s.event=4;s.deck=[100,101,102,103,104,105];
  choose(s,'event',1);
  assert.equal(s.stage,2);
  assert.equal(s.deck.length,6);
  const b=single();
  const shield=card(13).e.hit,star=card(22).e.hit;
  b.battle.shield=8;
  b.battle.used=[0,1];
  assert.equal(card(13,b).e.hit,shield+8);
  assert.equal(card(22,b).e.hit,star+6);
  assert.equal(card(13).e.hit,shield);
  assert.equal(card(22).e.hit,star);
});

test('无伤挑战不能靠回复生命补回，重启战斗保留已损失状态',()=>{
  const s=newRun(0,undefined,793);
  s.stage=s.path.length;
  choose(s,'enter',0);
  s.battle.hand=[21];
  playCard(s,0);
  s.hp=60;
  for(const f of s.battle.foes){f.reborn=true;f.poison=f.hp}
  const saved=JSON.parse(JSON.stringify(s));
  endTurn(saved);
  assert.equal(saved.phase,'won');
  assert.ok(!saved.stats.cleanBoss);
});
