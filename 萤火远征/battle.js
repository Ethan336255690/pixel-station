'use strict';
// 戴上 +100 标记的牌已强化，牌堆仅保存数字，便于大厅快照。
const colors = ['攻击','防御','技巧','法术'];
const levels = ['旅人','猎手','梦魇'];
const starters = [
  ['游侠','三色连招与抽牌',[0,1,2,3,4,0,1,0,1,13]],
  ['薪火','叠加灼烧，用焚天翻倍',[23,1,2,14,0,0,1,3,1,0]],
  ['铁壁','积攒护盾，盾击反攻',[1,13,2,10,0,0,1,9,0,4]],
  ['影弓','毒素与标记，逐个击破',[25,1,27,26,0,2,1,33,1,0]],
  ['夜刃','双刃追击，标记爆发',[27,4,1,16,28,2,1,35,0,1]],
  ['曙光','治疗溢出转盾，持久作战',[31,1,0,5,11,2,13,23,0,4]],
  ['霜华','群体减攻，冰封控场',[18,6,0,5,1,34,1,4,1,0]],
  ['机巧','架设炮台，防守蓄能',[1,30,2,0,13,4,1,19,23,0]]
];
const skills=[
  ['追风','抽 2 张牌，获得 1 能量。',2],
  ['燎原','对全体施加 4 灼烧，再立刻结算一次所有灼烧，不减层。',14],
  ['铁幕','获得 7 护盾，本回合受到攻击时反击 3 点。',1],
  ['猎印','对目标施加 2 毒素和 2 标记。',19],
  ['残影','下一张直接伤害牌额外打出一段等额伤害，跨回合保留。',20],
  ['晨祷','回复 5 生命，溢出部分转为护盾，并对目标造成 4 点穿甲伤害。',15],
  ['霜降','本轮全体敌人的攻击降低 5，抽 1 张牌。',6],
  ['炮台','本场炮台火力 +3。每轮敌人行动前，对当前目标造成等同火力的穿甲伤害。',13]
];
const relics = [
  ['萤火提灯','每回合首次打出三种颜色，造成 5 点穿甲伤害。',15],
  ['余烬之心','施加灼烧时额外叠 2 层。',3],
  ['钢铁徽记','每回合开始获得 3 护盾。',1],
  ['狼牙','每段攻击伤害 +2。',8],
  ['月光石','共鸣额外造成 4 点伤害，并抽 1 张牌。',12],
  ['晨露','每次战斗胜利后回复 6 生命。',11],
  ['风之翼','每回合多抽 1 张牌。',2],
  ['雷鸣瓶','奇数回合多获得 1 能量。',5],
  ['棘刺冠','每次受到攻击时反击 4 点，即使完全格挡。',10],
  ['冰晶','护盾跨回合保留，至多保留 8 点。',6],
  ['绿牙','每次用牌施毒时，额外施加 2 层。',18],
  ['残月弓','攻击有标记的敌人时，每段伤害再加 4。',25],
  ['风暴眼','每回合首次打出第 3 张牌时获得 1 能量。',31],
  ['琥珀钟','每场战斗第一次受到致命伤害时，保留 1 生命。',22],
  ['星灯','英雄技能只需一次共鸣就能重新充满。',29],
  ['镜盾','打出防御牌时，对目标造成 3 点穿甲伤害。',30]
];
// 攻击、护盾、蓄力、吸血。蓄力永久提高本场后续攻击。
const monsters = [
  null,
  ['紫帽菇',42,[[8],[0,6],[12],[7]]],
  ['棘背狼',54,[[13],[9,0,3],[15]]],
  ['遗迹石卫',72,[[8,10],[19],[0,12,3]]],
  ['幽镰术士',68,[[11,0,0,5],[0,6,4],[16]]],
  ['熔火龙蜥',85,[[12,0,3],[15],[19],[0,10,3]]],
  ['黑甲骑士',91,[[14,6],[0,12,4],[21]]],
  ['金瞳使者',48,[[0,7,3],[14],[11,4]]],
  ['枯木之王',198,[[15,6],[11,0,0,7],[0,12,4],[24],[14,4]]],
  ['晶翅蜂',33,[[7],[0,0,4],[10]]],
  ['寒晶团',41,[[0,9],[9,5],[12]]],
  ['血牙蝠',39,[[6,0,0,4],[10],[0,4,3]]],
  ['菌林贤者',94,[[8,6],[0,0,3],[16],[10,0,0,5]]],
  ['黄铜圣甲',138,[[10,12],[18],[0,16,4],[22]]],
  ['冥焰骨龙',185,[[14,0,3],[20],[0,16,4],[25]]],
  ['赤钳蟹',47,[[6,9],[12],[0,12,2]]],
  ['引魂灯',40,[[6],[0,4,2],[10,0,0,3]]],
  ['铁刺猬',48,[[9],[12],[0,8,3]]],
  ['噬梦花',50,[[7,0,0,5],[0,0,3],[13]]],
  ['沙陵祭司',65,[[10,6],[0,9,3],[15]]],
  ['冰晶蝎',68,[[11],[8,10],[17]]],
  ['宝箱怪',59,[[0,12],[17],[10,0,3]]],
  ['嗜月狼人',82,[[12],[8,0,3],[17]]],
  ['齿轮蛛后',107,[[9,7],[11],[0,12,3],[17]]],
  ['凛冬君主',140,[[12,8],[0,15,3],[19],[13,8]]],
  ['不死焰凰',149,[[15],[11,0,3],[0,10],[21]]],
  ['深渊海皇',201,[[14,8],[11,0,0,7],[0,10,4],[22]]]
];
const traits=['','蓄盾后重击','持续蓄力','厚甲重击','吸血蓄力','烈焰蓄力','攻守兼备','首轮蓄力','半血后攻击 +4','蓄力突刺','厚盾反扑','吸血突袭','每逢偶数轮，若未受灼烧则回复 6 点','每次护盾被打破，当回合攻击 −6','半血后每回合攻击 +5，失去护盾能力'];
traits.push('带盾时攻击 +4','未被标记时每轮回复 3','每回合首张直伤牌每段减伤 4','未中毒时吸血额外 +4',
  '本轮未共鸣则额外蓄力 2','未被灼烧时攻击 +4','出牌不足三张时护盾 +9','半血后获得 6 吸血',
  '偶数回合攻击 +6','本轮未打出法术则护盾 +8','首次死亡以 25% 生命复燃，清除异常','手牌超过两张时攻击 +6');
const areas=['幽光森林','沉眠遗迹','暮色王庭','极光冰殿','熔心钟楼','星涡海港'];
const blessings=['每回合首张技巧牌多抽 1 张','每回合首张防御牌多得 3 护盾','每次共鸣额外造成 4 点穿甲伤害',
  '每回合首张法术牌使敌攻再降 3','每回合首张攻击牌每段伤害 +2','每场首回合能量 +1'];
const zone=s=>s.endless?s.endless.area:s.legacy?Math.floor((s.stage-1)/3):s.daily?Math.min(2,Math.floor((s.stage-1)/2)):Math.floor((s.stage-1)/6);
const target=b=>b.foes[b.aim];
const living=b=>b.foes.filter(f=>f.hp>0);
const charges=s=>has(s,14)?1:2;
const has = (s,id) => s.relics.includes(id);
const ended = s => ['won','lost'].includes(s.phase);
const resonance = s => (has(s,4)?9:5)+4*(s.endless?.runes[2]||0)+(s.endless?.area===2?4:0);

// Only copy the selected card's effects before applying battle modifiers.
function cardTable(up) {
  const v = (a,b) => up ? b : a;
  return [
    ['斩击',0,1,{hit:v(7,11)}],
    ['格挡',1,1,{shield:v(7,11)}],
    ['疾风步',2,0,{draw:v(1,2),shield:3}],
    ['炽焰弹',3,2,{hit:v(10,14),burn:v(4,6)}],
    ['双刃',0,1,{hit:v(4,6),times:2}],
    ['落雷',3,1,{hit:v(6,9),draw:1}],
    ['霜封',1,1,{shield:v(5,8),weak:v(4,6)}],
    ['蓄能药剂',2,0,{charge:1,draw:v(1,2),once:true}],
    ['破甲斧',0,2,{pierce:true,hit:v(17,23)}],
    ['壁垒',1,2,{shield:v(16,21),carry:true}],
    ['荆棘甲',1,1,{shield:v(6,9),counter:v(6,9)}],
    ['复苏',2,1,{heal:v(7,11),draw:1,once:true}],
    ['月蚀',3,1,{burn:v(5,8),weak:3}],
    ['盾击',0,1,{hit:v(3,6),note:'含当前护盾值'}],
    ['焚天',3,2,{hit:v(12,17),double:true}],
    ['日耀',2,v(1,0),{power:3,once:true}],
    ['追风斩',0,0,{hit:v(4,7)},0],
    ['借势',2,1,{draw:2,charge:v(1,2),once:true},2],
    ['冰棱',3,0,{hit:v(3,5),weak:v(2,4)},6],
    ['重拳',0,2,{hit:v(7,10),times:2,shield:5},13],
    ['灵光盾',1,0,{shield:v(4,7)},1],
    ['燃血',2,0,{blood:3,charge:v(1,2),draw:2},11],
    ['星落',3,1,{hit:v(5,8),note:'已出每色 +3'},12],
    ['淬火',0,1,{hit:v(5,8),burn:v(2,4)},3],
    ['旋风斩',0,1,{hit:v(7,10),all:true},16],
    ['蛇毒',2,1,{poison:v(4,6)},17],
    ['毒牙',0,1,{hit:v(5,9),venom:true,note:'追加毒素 × 2'},18],
    ['瞄准',2,0,{mark:v(2,3),draw:1},19],
    ['回旋刃',0,2,{hit:v(4,6),times:3},20],
    ['孢子云',2,1,{poison:v(3,5),all:true},21],
    ['时砂',2,0,{delay:v(1,2),draw:1},22],
    ['星幕',1,1,{shield:v(6,9),draw:1},23],
    ['流星雨',3,2,{hit:v(8,12),burn:v(3,5),all:true},24],
    ['箭雨',0,1,{hit:v(4,7),mark:1,all:true},25],
    ['冰锁',3,v(2,1),{freeze:true,once:true},26],
    ['处决',0,1,{hit:v(8,11),execute:true,note:'敌半血翻倍'},27],
    ['夜鸦',3,1,{hit:v(6,9),poison:v(2,3)},28],
    ['引灯',2,0,{spark:1,draw:v(1,2),once:true},29],
    ['棘墙',1,2,{shield:v(12,17),counter:v(10,14)},30],
    ['星爆',3,1,{hit:v(7,10),flare:true,note:'共鸣后翻倍'},31]
  ];
}
const cardTables=[cardTable(false),cardTable(true)];
function card(code,s) {
  const id=code%100, up=code>=100, b=s?.battle;
  const [name,type,cost,base,art=id]=cardTables[Number(up)][id];
  const e={...base};
  if(id===13)e.hit+=b?.shield||0;
  if(id===22)e.hit+=(b?.used.length||0)*3;
  if(s?.endless&&b&&!b.used.includes(type)){
    const area=s.endless.area;
    if(area===0&&type===2)e.draw=(e.draw||0)+1;
    if(area===1&&type===1)e.shield+=3;
    if(area===3&&type===3)e.weak=(e.weak||0)+3;
    if(area===4&&type===0)e.hit+=2;
  }
  if (e.hit) e.hit += (b?.power||0) + (s && has(s,3)?2:0)+(s?.endless?.runes[0]||0);
  if(e.shield)e.shield+=2*(s?.endless?.runes[1]||0);
  if(b?.echo && e.hit)e.times=(e.times||1)+1;
  if (e.burn && s && has(s,1)) e.burn += 2;
  if(e.poison && s && has(s,10))e.poison+=2;
  const text = [];
  if(e.blood) text.push('失去 '+e.blood+' 生命');
  if(e.hit){
    const amount=b&&!e.all?strike(s,target(b),e):e.hit;
    text.push((e.all?'全体 ':e.pierce?'穿甲 ':'造成 ')+amount+(e.times?' × '+e.times:'')+' 伤害');
  }
  if(e.poison) text.push((e.all?'全体 ':'施加 ')+e.poison+' 毒素');
  if(e.mark) text.push((e.all?'全体 ':'施加 ')+e.mark+' 标记');
  if(e.delay) text.push('下轮能量 +'+e.delay);
  if(e.freeze) text.push('跳过目标行动');
  if(e.spark) text.push('技能充能 +1');
  if(e.shield) text.push('获得 '+e.shield+' 护盾');
  if(e.counter) text.push('本轮反击 '+e.counter);
  if(e.carry) text.push('下回合保留护盾');
  if(e.burn) text.push((e.all?'全体 ':'施加 ')+e.burn+' 灼烧');
  if(e.weak) text.push('本次敌攻 −'+e.weak);
  if(e.double) text.push('敌方灼烧翻倍');
  if(e.power) text.push('本场攻击 +'+e.power);
  if(e.heal) text.push('回复 '+e.heal+' 生命');
  if(e.charge) text.push('能量 +'+e.charge);
  if(e.draw) text.push('抽 '+e.draw+' 张牌');
  if(e.note) text.push(e.note);
  return {name:name+(up?'+':''),cost,type,art,e,text,up};
}

function sample(s,items,n) {
  const pool = items.slice(), out = [];
  while(pool.length && out.length<n) {
    s.seed = (Math.imul(1664525,s.seed)+1013904223)>>>0;
    out.push(pool.splice(Math.floor(s.seed/4294967296*pool.length),1)[0]);
  }
  return out;
}

const scenes=[
  ['林间赌局','戴面具的商人把两枚骰子推过树桩。','押上 8 生命，换 58 金币','拿走桌上的 15 金币',7],
  ['熄灭的神龛','石像手心缺了一枚能点亮眼睛的金币。','投入 35 金币，获得随机遗物','借微光回复 9 生命',29],
  ['时之泉','泉水照出未来的你，手里多了一张熟悉的牌。','复制牌组中自选的一张牌','回复 14 生命',22],
  ['荆棘契约','踏进荆棘丛，里面藏着一件生锈的宝物。','失去 10 生命，获得随机遗物','拿一张强化荆棘甲',10],
  ['碎星锻炉','蓝火只够烧亮一次。','强化一张自选牌','永久移除一张牌',5],
  ['月下书摊','一本禁书在悄悄翻页。','获得强化冰锁，失去 6 生命','获得一张引灯和 12 金币',26],
  ['迷路的药师','他答应以一瓶药作为带路的报酬。','回复 18 生命','获得强化蓄能药剂',11],
  ['旧猎场','藤蔓下露出箭袋和一件残甲。','获得强化箭雨','获得强化星幕',25]
];
const nodeNames={fight:'遭遇',pair:'夹击',elite:'精英',boss:'首领',camp:'篝火',shop:'商店',event:'奇遇'};
const wards=['','狂潮 · 攻击 +5','重甲 · 护盾 +8','汲取 · 吸血 +7'];
const runes=[['锋芒','每段直接伤害 +1',0],['磐石','每张护盾牌额外提供 2 护盾',1],['星辉','共鸣穿甲伤害 +4',29]];
const minions=[1,2,3,4,5,6,7,9,10,11,15,16,17,18,19,20,21,22];
const chapterBosses=[[12,23],[13,24],[8,14,25,26]];
const bosses=chapterBosses.flat();
const wave=s=>s.endless?(s.endless.round-1)*5+s.stage:s.stage;

// 每袋内不重复。跨袋时把本轮已抽取的敌人排到后面，避免同一轮撞怪。
function takeBag(e,key,pool,n){
  const out=e[key].splice(0,n);
  if(out.length<n){
    const next=sample(e,pool,pool.length);
    const avoid=out.length?out:[e[key+'Last']];
    e[key]=next.filter(x=>!avoid.includes(x)).concat(next.filter(x=>avoid.includes(x)));
    out.push(...e[key].splice(0,n-out.length));
  }
  e[key+'Last']=out.at(-1);
  return out;
}
function nextRound(s){
  const e=s.endless;
  e.round++;
  s.stage=1;
  s.history=[];
  s.phase='route';
  const ids=takeBag(e,'foes',minions,12);
  const [boss]=takeBag(e,'bosses',bosses,1);
  e.area=takeBag(e,'maps',[0,1,2,3,4,5],1)[0];
  const wards=sample(e,[1,2,3],3);
  const previews=sample(e,Array.from({length:36},(_,i)=>i+4),8);
  s.path=[];
  for(let i=0;i<4;i++){
    const elite=i%2===1;
    s.path.push([{kind:elite?'elite':'fight',ids:[ids.pop()],ward:elite?wards.pop():0,preview:previews.pop()},
      {kind:'pair',ids:[ids.pop(),ids.pop()],preview:previews.pop()}]);
  }
  s.path.push([{kind:'boss',ids:[boss],ward:wards.pop()}]);
}
function newEndless(level,stats,seed=Date.now()>>>0,starter=0){
  const s=newRun(level,stats,seed,starter,'',true);
  s.endless={seed:seed>>>0,round:0,cleared:0,foes:[],bosses:[],maps:[],runes:[0,0,0]};
  nextRound(s);
  return s;
}
// 前四战的强度呈锯齿形，第五战为首领。按层数而非玩家存血调整预算。
function pressure(s){
  const r=s.endless.round-1;
  return {hp:(1+.22*r+.035*r*r)*(1+.14*s.level),
    attack:Math.floor(1.7*r+2*Math.log2(1+r))+s.level*2+[0,2,1,3,3][s.stage-1]};
}
function buildPath(s){
  const encounter=(kind,...ids)=>({kind,ids});
  if(s.daily){
    const one=pool=>sample(s,pool,1)[0];
    const pairs=[[[1,15,17,18],[9,10,16]],[[3,19,21],[2,4,11]],[[5,6,22],[7,20]]];
    const wards=sample(s,[1,2,3],3);
    return pairs.flatMap(([a,b],i)=>[
      [encounter('pair',one(a),one(b))],
      [{...encounter('boss',one(chapterBosses[i])),ward:wards[i]}]
    ]);
  }
  const route=[], events=sample(s,scenes.map((_,i)=>i),6);
  for(let k=0;k<3;k++){
    const [a,b,c,d]=sample(s,[[1,2,9,10,7,15,16,17,18],[3,4,7,11,2,19,20,21],[4,6,5,3,7,20,21,22]][k],4);
    const [boss]=sample(s,chapterBosses[k],1);
    const [eliteWard,bossWard]=sample(s,[1,2,3],2);
    route.push(
      [encounter('fight',a),encounter('fight',b)],
      [{kind:'event',event:events.pop()},encounter('pair',c,d)],
      [{...encounter('elite',[2,5,6][k]),ward:eliteWard},encounter('pair',a,b)],
      [{kind:'shop'},{kind:'event',event:events.pop()}],
      [{kind:'camp'}],
      [{...encounter('boss',boss),ward:bossWard}]
    );
  }
  // 路线预告在开局时固定，不受洗牌与战斗回合数影响。
  const previews=sample(s,Array.from({length:36},(_,i)=>i+4),36);
  for(const row of route)for(const n of row){
    if(n.ids && n.kind!=='boss')n.preview=previews.pop();
  }
  return route;
}
function newRun(level=0,stats={wins:0,losses:0,best:0},seed=Date.now()>>>0,starter=0,daily='',endless=false){
  const s={format:'firefly/2',phase:daily?'draft':'route',level,stats,seed,stage:1,hp:60,gold:30,
    starter,daily,deck:starters[starter][2].slice(),relics:[0],history:[],turns:0};
  if(!endless)s.path=buildPath(s);
  if(daily){
    s.deck.length=5;
    s.draft=sample(s,Array.from({length:36},(_,i)=>i+4),18);
  }
  return s;
}
function foe(id,max){
  return {id,max,hp:max,armor:0,burn:0,boost:0,weak:0,poison:0,mark:0,frozen:false,broken:false};
}
function migrate(s){
  if(!s || s.format==='firefly/2')return s;
  if(s.format!=='firefly/1')throw Error('存档版本不匹配');
  s.format='firefly/2';
  s.legacy=true;
  s.starter??=0;
  s.path=[[1],[2,7],[],[3,4],[5,6],[],[4,6],[],[8]].map((ids,i)=>ids.length?ids.map(id=>
    ({kind:id===8?'boss':i===4||i===6&&id===6?'elite':'fight',ids:[id]})):[{kind:'camp'}]);
  s.history=s.history.map((id,i)=>s.path[i].find(n=>!id||n.ids?.includes(id)));
  const b=s.battle;
  if(b){
    b.keep??=-1;
    b.baseEnergy??=3;
    const f=foe(b.id,b.max);
    for(const k of Object.keys(f))if(k in b){f[k]=b[k];delete b[k]}
    Object.assign(b,{foes:[f],aim:0,charge:charges(s),played:0,delay:0});
  }
  return s;
}
function enemyHP(s,id,node){
  let hp=monsters[id][1];
  if(s.endless){
    const budget={fight:48,pair:32,elite:65,boss:105}[node.kind];
    const variation=node.kind==='boss'?(hp-150)*.18:(hp-60)*.24;
    return Math.round((budget+variation)*pressure(s).hp);
  }
  if(s.legacy)return Math.round(((id===8?153:hp)+(s.stage===7?20:0))*(1+s.level*.13));
  if(node.kind!=='boss'){
    hp+=zone(s)*13;
    if(node.kind==='pair')hp*=.60;
    if(node.kind==='elite')hp*=1.29;
  }
  return Math.round(hp*(1.06+s.level*.15));
}
function fight(s,node){
  const foes=node.ids.map(id=>foe(id,enemyHP(s,id,node)));
  s.phase='battle';
  const fixed=wave(s)===1 && !s.level && !s.daily;
  s.battle={foes,untouched:true,aim:0,ward:node.ward||0,shield:0,power:0,turn:0,charge:charges(s),delay:0,
    hand:[],discard:[],exile:[],draw:fixed?s.deck.slice():sample(s,s.deck,s.deck.length)};
  startTurn(s);
  if(s.provision){
    s.battle.shield+=12;
    s.battle.energy++;
    s.battle.baseEnergy++;
    s.provision=false;
  }
}
function draw(s,n){
  const b=s.battle;
  while(n-->0 && b.hand.length<8){
    if(!b.draw.length){
      if(!b.discard.length)break;
      b.draw=sample(s,b.discard,b.discard.length);
      b.discard=[];
    }
    b.hand.push(b.draw.shift());
  }
}
function startTurn(s){
  const b=s.battle;
  b.turn++;
  s.turns++;
  b.baseEnergy=3+(has(s,7)&&b.turn%2?1:0)+b.delay;
  if(s.endless?.area===5&&b.turn===1)b.baseEnergy++;
  b.energy=b.baseEnergy;
  b.delay=0;
  b.played=0;
  b.shield=(b.carry?b.shield:has(s,9)?Math.min(b.shield,8):0)+(has(s,2)?3:0);
  b.carry=false;
  b.counter=has(s,8)?4:0;
  b.used=[];
  b.keep=-1;
  for(const f of b.foes){f.weak=0;f.frozen=false;f.broken=false;f.spines=f.id===17}
  draw(s,(has(s,6)?6:5)-b.hand.length);
}
function intent(s,f=target(s.battle)){
  const b=s.battle, seq=monsters[f.id][2];
  const [attack,armor=0,boost=0,heal=0]=seq[(b.turn-1)%seq.length];
  const after=f.hp-f.burn-f.poison-(f===target(b)?b.turret||0:0);
  if(f.frozen||after<=0)return {attack:0,damage:0,armor:0,boost:0,heal:0,skipped:true};
  const low=after<=f.max/2;
  const rage=Math.max(0,b.turn-6)*2+(low?(f.id===8?4:f.id===14?5:0):0);
  const pair=b.foes.length===2;
  const ward=b.used.length<3?b.ward:0;
  const bonus=s.endless?pressure(s).attack:s.legacy?2*s.level:2+zone(s)+2*s.level+(s.daily?2:0);
  const extra=(f.id===15&&f.armor)||(f.id===20&&!f.burn)?4:
    (f.id===23&&!(b.turn%2))||(f.id===26&&b.hand.length>2)?6:0;
  const guard=f.id===21&&b.played<3?9:f.id===24&&!b.used.includes(3)?8:0;
  const leech=f.id===18&&!f.poison?4:f.id===22&&low?6:0;
  const scale=pair?(s.endless ? .62 : .78):1;
  const base=s.endless?Math.round(attack*.7+3):attack;
  const damage=attack?Math.max(0,Math.round((base+bonus+f.boost+rage+extra)*scale)+(ward===1?5:0)-f.weak-(f.broken&&f.id===13?6:0)):0;
  return {attack,damage,armor:f.id===14&&low?0:armor+guard+(ward===2?8:0),
    boost:boost+(f.id===19&&b.used.length<3?2:0),heal:attack?heal+leech+(ward===3?7:0):0,
    regen:f.id===12&&!(b.turn%2)&&!f.burn?6:f.id===16&&!f.mark?3:0};
}
function hurt(f,n,pierce=false){
  const blocked=pierce?0:Math.min(n,f.armor);
  f.armor-=blocked;
  if(blocked && !f.armor)f.broken=true;
  f.hp=Math.max(0,f.hp-n+blocked);
  if(!f.hp&&f.id===25&&!f.reborn){
    Object.assign(f,{reborn:true,hp:Math.ceil(f.max/4),burn:0,poison:0,mark:0,weak:0,frozen:false,armor:0});
  }
}
function strike(s,f,e){
  let dmg=e.hit;
  if(e.venom)dmg+=2*f.poison;
  if((e.execute&&f.hp<=f.max/2)||(e.flare&&s.battle.used.length>=3))dmg*=2;
  if(f.mark)dmg+=4+(has(s,11)?4:0);
  return f.spines?Math.max(0,dmg-4):dmg;
}
function checkBattle(s){
  const b=s.battle;
  if(!living(b).length){victory(s);return true}
  if(!target(b).hp)b.aim=b.foes.findIndex(f=>f.hp);
  return false;
}
function useSkill(s){
  if(s.phase!=='battle'||s.battle.charge<charges(s)||s.battle.echo)return false;
  const b=s.battle;
  b.charge=0;
  if(s.starter===0){b.energy++;draw(s,2)}
  if(s.starter===1)for(const f of living(b)){f.burn+=4+(has(s,1)?2:0);hurt(f,f.burn,true)}
  if(s.starter===2){b.shield+=7;b.counter+=3}
  if(s.starter===3){target(b).poison+=2;target(b).mark+=2}
  if(s.starter===4)b.echo=true;
  if(s.starter===5){
    b.shield+=Math.max(0,s.hp+5-60);
    s.hp=Math.min(60,s.hp+5);
    hurt(target(b),4,true);
  }
  if(s.starter===6){for(const f of living(b))f.weak+=5;draw(s,1)}
  if(s.starter===7)b.turret=(b.turret||0)+3;
  checkBattle(s);
  return true;
}
function playCard(s,index){
  const b=s.battle;
  if(s.phase!=='battle'||b.hand[index]===undefined)return;
  const code=b.hand[index],{cost,type,e}=card(code,s);
  if(cost>b.energy || e.blood>=s.hp)return;
  b.hand.splice(index,1);
  if(b.keep===index)b.keep=-1;
  else if(b.keep>index)b.keep--;
  b.played++;
  b.energy+=(e.charge||0)-cost+(has(s,12)&&b.played===3?1:0);
  b.delay+=e.delay||0;
  b.shield+=e.shield||0;
  b.power+=e.power||0;
  b.counter+=e.counter||0;
  if(e.carry)b.carry=true;
  if(e.blood)b.untouched=false;
  s.hp=Math.min(60,s.hp+(e.heal||0)-(e.blood||0));
  for(const f of e.all?living(b):[target(b)]){
    if(e.hit){
      const dmg=strike(s,f,e);
      f.spines=false;
      if(f.mark)f.mark--;
      hurt(f,dmg*(e.times||1),e.pierce);
    }
    if(type===1 && has(s,15))hurt(f,3,true);
    if(e.double)f.burn*=2;
    f.burn+=e.burn||0;
    f.poison+=e.poison||0;
    f.mark+=e.mark||0;
    f.weak+=e.weak||0;
    if(e.freeze)f.frozen=true;
  }
  if(e.hit)b.echo=false;
  draw(s,e.draw||0);
  const fresh=!b.used.includes(type);
  if(fresh)b.used.push(type);
  const combo=fresh&&b.used.length===3;
  if(combo){
    s.stats.combos=(s.stats.combos||0)+1;
    const victim=target(b).hp?target(b):living(b)[0];
    if(victim)hurt(victim,resonance(s),true);
    if(has(s,4))draw(s,1);
  }
  b.charge=Math.min(charges(s),b.charge+Number(combo)+(e.spark||0));
  (e.once?b.exile:b.discard).push(code);
  checkBattle(s);
  return {e,combo};
}
function endTurn(s){
  if(s.phase!=='battle')return;
  const b=s.battle;
  for(const f of living(b)){
    const a=intent(s,f);
    hurt(f,f.burn+f.poison+(f===target(b)?b.turret||0:0),true);
    f.burn=Math.max(0,f.burn-1);
    if(!f.hp||a.skipped)continue;
    f.armor=a.armor;
    f.boost+=a.boost;
    if(a.regen)f.hp=Math.min(f.max,f.hp+a.regen);
    if(a.attack){
      const loss=Math.max(0,a.damage-b.shield);
      b.shield=Math.max(0,b.shield-a.damage);
      if(loss)b.untouched=false;
      s.hp=Math.max(0,s.hp-loss);
      if(!s.hp&&has(s,13)&&!b.saved){b.saved=true;s.hp=1}
      if(!s.hp)return finishRun(s,false);
      hurt(f,b.counter,true);
      if(f.hp && loss)f.hp=Math.min(f.max,f.hp+Math.min(loss,a.heal));
    }
  }
  if(checkBattle(s))return;
  const kept=b.keep>=0?b.hand.splice(b.keep,1):[];
  b.discard.push(...b.hand);
  b.hand=kept;
  startTurn(s);
}
function offer(s,n){
  return sample(s,relics.map((_,i)=>i).filter(i=>!has(s,i)),n);
}
function rememberWin(stats,result){
  if(!result.win||result.total===0)return;
  if(result.daily){stats.trial=1;return}
  if(Number.isInteger(result.hero))stats.heroMask=(stats.heroMask||0)|(1<<result.hero);
  if(result.level===2)stats.nightmare=1;
}
function finishRun(s,win){
  s.phase=win?'won':'lost';
  const stats=s.stats;
  if(s.endless)stats.endlessRuns=(stats.endlessRuns||0)+1;
  else if(win)stats.wins++;
  else stats.losses++;
  const result={win,hero:s.starter,stage:s.endless?s.endless.cleared:s.stage,total:s.endless?0:s.path.length,level:s.level,turns:s.turns,daily:s.daily||''};
  rememberWin(stats,result);
  stats.log=[result,...(stats.log||[])].slice(0,12);
}
function victory(s){
  const kind=s.history.at(-1)?.kind;
  s.stats.battles=(s.stats.battles||0)+1;
  if(kind==='boss'&&s.battle.untouched)s.stats.cleanBoss=1;
  if(s.endless){
    s.endless.cleared=wave(s);
    const best=s.stats.endlessBest??=[0,0,0];
    best[s.level]=Math.max(best[s.level],wave(s));
  }else{
    s.stats.best=Math.max(s.stage,s.stats.best);
    if(s.stage===s.path.length)return finishRun(s,true);
  }
  const rich=['elite','boss'].includes(kind);
  s.prize=s.daily?0:rich?45:kind==='pair'?32:23;
  s.gold+=s.prize;
  s.recovery=Math.min(60-s.hp,(has(s,5)?6:0)+(kind==='boss'?10:0)+(s.daily?6:s.endless?3:0));
  s.hp+=s.recovery;
  s.rewards=sample(s,Array.from({length:36},(_,i)=>i+4),3);
  const preview=s.history.at(-1).preview;
  if(preview!==undefined&&!s.rewards.includes(preview))s.rewards[0]=preview;
  if(kind==='boss')s.rewards=s.rewards.map(n=>n+100);
  s.gifts=rich&&(!s.endless||s.relics.length<8)?offer(s,3):[];
  if(rich&&s.endless&&!s.gifts.length){
    s.prize+=20;
    s.gold+=20;
  }
  s.phase='reward';
}
function enter(s,node){
  s.history.push(node);
  if(node.ids)return fight(s,node);
  s.phase=node.kind;
  s.free=true;
  if(node.kind==='shop'||node.kind==='camp'){
    s.shop=offer(s,node.kind==='shop'?3:2);
    s.stock=sample(s,Array.from({length:36},(_,i)=>i+4),3);
  }
  if(node.kind==='event'){
    s.event=node.event;
    s.find=offer(s,1)[0];
  }
}
function advance(s){
  if(s.endless&&s.stage===5)return nextRound(s);
  s.stage++;
  delete s.battle;
  s.phase='route';
  const row=s.path[s.stage-1];
  if(row.length===1 && row[0].kind==='camp')enter(s,row[0]);
}
function afterPrize(s){
  if(!s.endless)return advance(s);
  delete s.battle;
  if(s.stage===5){s.phase='rune';return}
  if(s.stage===2)return shelter(s);
  advance(s);
}
function shelter(s){
  s.phase='camp';
  s.free=true;
  s.shop=offer(s,2);
}
function canPick(s,i){
  if(i===1)return true;
  return [s.hp>8,s.gold>=35&&s.find!==undefined,true,s.hp>10&&s.find!==undefined,s.deck.some(c=>c<100),s.hp>6,true,true][s.event];
}
function eventChoice(s,i){
  if(!canPick(s,i))return;
  const heal=n=>s.hp=Math.min(60,s.hp+n);
  switch(s.event){
    case 0:if(i)s.gold+=15;else{s.hp-=8;s.gold+=58}break;
    case 1:if(i)heal(9);else{s.gold-=35;s.relics.push(s.find)}break;
    case 2:if(i)heal(14);else{s.phase='copy';return}break;
    case 3:if(i)s.deck.push(110);else{s.hp-=10;s.relics.push(s.find)}break;
    case 4:
      if(i&&s.deck.length<=6)break;
      s.phase=i?'prune':'forge';return;
    case 5:if(i){s.deck.push(37);s.gold+=12}else{s.hp-=6;s.deck.push(134)}break;
    case 6:if(i)s.deck.push(107);else heal(18);break;
    case 7:s.deck.push(i?131:133);break;
  }
  advance(s);
}
function choose(s,action,i,replace){
  const b=s.battle;
  switch(s.phase){
    case 'battle':
      if(action==='keep' && (i===-1||b.hand[i]!==undefined))b.keep=i;
      if(action==='aim' && b.foes[i]?.hp)b.aim=i;
      break;
    case 'draft':
      if(action==='draft'&&s.draft.slice(0,3).includes(i)){
        s.deck.push(i);
        s.draft.splice(0,3);
        if(!s.draft.length)s.phase='route';
      }
      break;
    case 'route':
      if(action==='enter'&&s.path[s.stage-1][i])enter(s,s.path[s.stage-1][i]);
      break;
    case 'reward':
      if(action!=='take')return;
      if(i===-1){
        if(s.daily)s.hp=Math.min(60,s.hp+9);
        else s.gold+=15;
      }else if(s.rewards.includes(i)&&(!s.endless||s.deck.length<24))s.deck.push(i);
      else return;
      if(s.gifts.length)s.phase='gift';
      else afterPrize(s);
      break;
    case 'gift':
      if(action==='gift'&&s.gifts.includes(i)){s.relics.push(i);afterPrize(s)}
      break;
    case 'rune':
      if(action==='rune'&&runes[i]){s.endless.runes[i]++;shelter(s)}
      break;
    case 'event':
      if(action==='event'&&(i===0||i===1))eventChoice(s,i);
      break;
    case 'copy':case 'forge':case 'prune':
      if(action==='cancelEvent'){s.phase='event';return}
      if(action!==s.phase||s.deck[i]===undefined)return;
      if(action==='copy')s.deck.push(s.deck[i]);
      if(action==='prune'){
        if(s.deck.length<=6)return;
        s.deck.splice(i,1);
      }
      if(action==='forge'){
        if(s.deck[i]>=100)return;
        s.deck[i]+=100;
      }
      advance(s);
      break;
    case 'shop':case 'camp':
      if(action==='leave')return advance(s);
      if(action==='supply'&&s.endless&&!s.provision&&s.gold>=85){
        s.gold-=85;s.provision=true;
      }
      if(action==='buy'&&s.shop.includes(i)&&s.gold>=70&&!has(s,i)){
        if(s.endless&&s.relics.length===8){
          if(!Number.isInteger(replace)||replace<1||replace>=8)return;
          s.relics[replace]=i;
        }else s.relics.push(i);
        s.shop.splice(s.shop.indexOf(i),1);
        s.gold-=70;
      }
      if(action==='purchase'&&s.phase==='shop'&&s.stock?.includes(i)&&s.gold>=30){
        s.gold-=30;s.deck.push(i);s.stock.splice(s.stock.indexOf(i),1);
      }
      if(action==='remove'&&s.gold>=40&&s.deck.length>6&&s.deck[i]!==undefined){
        s.gold-=40;s.deck.splice(i,1);
      }
      if(s.phase==='shop'||!s.free)return;
      if(action==='rest'&&s.hp<60){s.hp=Math.min(60,s.hp+22);s.free=false}
      if(action==='upgrade'&&s.deck[i]<100){s.deck[i]+=100;s.free=false}
  }
}
if(typeof module!=='undefined')module.exports={newRun,newEndless,rememberWin,migrate,playCard,endTurn,choose,intent,card,ended,monsters,useSkill,charges,target,canPick,living,scenes,pressure,wave,enemyHP};
