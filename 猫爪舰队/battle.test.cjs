'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const V=require('./voyage.js');
const B=require('./battle.js');
const start=(stage='bay')=>B.create(V.create(),stage);

test('八张甲板的格子、出生点、路线与敌方预警有效',()=>{
  assert.deepEqual(V.route.flat(),Object.keys(V.stages));
  for(const [id,d] of Object.entries(V.stages)){
    const b=start(id);
    assert.equal(d.deck.length,6);
    assert.ok(d.deck.every(r=>r.length===8));
    assert.equal(new Set(b.units.map(u=>u.pos)).size,b.units.length);
    for(const u of b.units)assert.ok(B.dry(b,u.pos));
    for(const id of V.crew)assert.equal(B.byId(b,id).hp,V.units[id].hp);
    for(const q of B.threats(b).keys())assert.ok(B.dry(b,q));
  }
});

test('开局斩击触发碰撞与引爆，预演不修改原状态，正式出手与预演一致',()=>{
  const b=start();
  const pre=B.preview(b,'A','basic',19);
  assert.deepEqual(b,start());
  assert.deepEqual(B.act(b,'A','basic',19),pre.events);
  assert.deepEqual(b,pre.next);
  assert.deepEqual(pre.events.map(e=>e.kind),['cast','hit','hit','hit','boom']);
  assert.equal(b.kills,1);
  assert.equal(b.charge,1);
  assert.equal(B.at(b,20),undefined);
  assert.equal(B.threats(b).has(18),false);
  assert.equal(B.act(b,'A','guard',18),null);
  assert.ok(B.act(b,'A','move',19));
  assert.equal(B.act(b,'A','move',20),null);
});

test('引潮拉动近战预警，撞碎货箱获得金币，远程落点保持不变',()=>{
  const b=start();
  const crab=B.at(b,37),octo=B.at(b,14),aim=B.zone(b,octo);
  assert.ok(B.zone(b,crab).includes(36));
  B.act(b,'M','basic',37);
  assert.equal(crab.pos,36);
  assert.equal(crab.hp,1);
  assert.equal(b.loot,3);
  assert.ok(B.zone(b,crab).includes(35));
  assert.deepEqual(B.zone(b,octo),aim);
  assert.equal(B.act(b,'G','basic',36),null);
  assert.ok(B.act(b,'G','move',10));
  assert.ok(B.act(b,'G','basic',36));
  assert.equal(b.charge,2);
});

test('海盗落水即被击败，追击目标与提督免疫位移',()=>{
  const b=start('reef');
  assert.ok(B.act(b,'A','move',10));
  B.act(b,'A','basic',11);
  assert.equal(b.sunk,1);
  for(const k of ['smug','crown']){
    const t=start(k),boss=t.units.find(v=>v.elite||v.type==='k'),pos=boss.pos;
    B.byId(t,'A').pos=pos+1;
    assert.ok(B.act(t,'A','basic',pos));
    assert.equal(boss.pos,pos);
    assert.equal(boss.hp,boss.max-3);
  }
});

test('火药桶连爆能误伤己方，每个桶只引爆一次',()=>{
  const b=start('fort');
  const gunner=B.byId(b,'G');
  B.at(b,12).pos=gunner.pos;
  gunner.pos=12;
  const kegs=b.units.filter(u=>u.type==='*');
  kegs[1].pos=14;
  kegs[2].pos=15;
  const events=B.act(b,'G','basic',13);
  assert.equal(events.filter(e=>e.kind==='boom').length,3);
  assert.equal(gunner.hp,gunner.max-3);
});

test('护盾和追击只持续一轮，主动防御能反击，绝技按回合冷却',()=>{
  const b=start(),v=B.at(b,19);
  B.act(b,'A','guard',18);
  assert.ok(B.act(b,'G','special',14));
  B.end(b);
  assert.equal(v.hp,3);
  assert.equal(B.byId(b,'A').hp,11);
  assert.equal(B.byId(b,'A').shield,0);
  assert.equal(B.byId(b,'G').wait,2);
  assert.equal(B.at(b,14).marked,false);
  assert.deepEqual(B.targets(b,B.byId(b,'G'),'special'),[]);
});

test('舰炮不消耗猫的行动，不能向空处白白消耗充能',()=>{
  const b=start();
  b.charge=4;
  const prev=structuredClone(b);
  assert.ok(!B.targets(b,B.byId(b,'A'),'ship').includes(0));
  assert.ok(!B.targets(b,B.byId(b,'G'),'special').includes(0));
  assert.ok(B.targets(b,B.byId(b,'G'),'special').includes(13));
  assert.equal(B.act(b,'A','ship',0),null);
  assert.deepEqual(b,prev);
  assert.ok(B.act(b,'A','ship',14));
  assert.equal(B.at(b,14).hp,1);
  assert.equal(b.charge,0);
  assert.equal(B.byId(b,'A').acted,false);
});

test('跳过所有行动无法取胜，密集攻击下仍有明确的失败状态',()=>{
  for(const stage of V.route.flat()){
    const b=start(stage);
    for(let i=0;i<12&&!b.result;i++)B.end(b);
    assert.equal(b.result,'lost',stage);
    assert.equal(B.end(b),null);
  }
});

test('战后恢复与购买结算，重复购买和余额不足不会扣款',()=>{
  const r=V.create(),b=B.create(r,'bay');
  B.byId(b,'M').hp=0;
  const shop=V.dock(r,b);
  assert.equal(r.hp[2],3);
  shop.stock=['heart','flag'];
  assert.equal(V.buy(r,shop,'flag'),false);
  assert.equal(V.buy(r,shop,'heart'),true);
  assert.equal(r.coins,0);
  assert.deepEqual(r.hp,[14,11,6]);
  r.coins=40;
  assert.equal(V.buy(r,shop,'heart'),false);
  assert.equal(V.buy(r,shop,'meal'),true);
  assert.equal(V.buy(r,shop,'meal'),false);
  assert.equal(r.coins,28);
});

test('远海 1000 战海图连通、无叠位、重试可复现，每五战遇到提督',()=>{
  const r=V.create();
  r.path=V.route.map(a=>a[0]);
  r.depth=0;r.seed=120730;
  const stats=V.record(r),maps=new Set();
  for(let i=0;i<1000;i++) {
    const choices=V.routesFor(r);
    assert.equal(choices.length,i%5===4?1:2);
    const kinds=new Set();
    for(const key of choices) {
      const chart=V.stage(key);
      kinds.add(chart.kind);
      assert.equal(chart.kind==='boss',i%5===4);
      const b=B.create(r,key);
      assert.equal(new Set(b.units.map(u=>u.pos)).size,b.units.length);
      assert.equal(b.units.filter(u=>u.elite).length,chart.kind==='hunt'?1:0);
      assert.equal(b.units.filter(u=>u.type==='$').length,chart.kind==='guard'?1:0);
      assert.equal(b.units.filter(u=>u.type==='k').length,chart.kind==='boss'?1:0);
      assert.ok(b.units.every(u=>B.dry(b,u.pos)));
      for(const id of V.crew) assert.ok(B.paths(b,B.byId(b,id)).size);
      const visited=new Set([0]);
      for(const p of visited) for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const q=B.step(p,x,y);
        if(B.dry(b,q)) visited.add(q);
      }
      assert.equal(visited.size,48-b.holes.length);
      maps.add(chart.deck.join(''));
      assert.deepEqual(b,B.create(structuredClone(r),key));
    }
    assert.equal(kinds.size,choices.length);
    const b=B.create(r,choices[0]);
    V.dock(r,b);V.logWin(stats,r,b);
    assert.equal(r.depth,i+1);
  }
  assert.ok(maps.size>1700);
  assert.equal(stats.wins,1);
  assert.equal(stats.deep,1000);
  assert.equal(r.path.length,5);
  assert.ok(JSON.stringify({r,stats}).length<700);
});

test('多次航程各计一次胜场、远海补给不会重复扣款',()=>{
  let r=V.create();
  const stats=V.record(r);
  for(let i=0;i<3;i++) {
    r=V.create(i===2);
    if(i===1)r.retries=2;
    for(const options of V.route) {
      const b=B.create(r,options[i%options.length]);
      V.dock(r,b);V.logWin(stats,r,b);
    }
    assert.equal(stats.wins,i+1);
    assert.equal(stats.visited.length,i?8:5);
  }
  assert.equal(stats.storm,1);
  assert.equal(stats.clean,2);
  r.depth=0;
  const coins=r.coins;
  assert.ok(V.buy(r,{},'charge'));
  assert.equal(V.buy(r,{},'charge'),false);
  assert.equal(r.coins,coins-25);
});
