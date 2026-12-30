'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const source=['routes.js','flight.js','isles.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n');
const api=vm.runInNewContext(source+'\n({Isles,makeRace,raceStep,makeTower,towerPlayer,towerCheckpoint,climbTower,spawn})',
  {Art:{},structuredClone});
const {Isles,makeTower,towerPlayer,towerCheckpoint,climbTower}=api;
const discard=()=>{};

test('旧群岛存档和新航次均可按指引修桥、投递并集齐星贝',()=>{
  let log=Isles.fresh();
  delete log.orders;
  for(let n=0;n<120;n++) {
    const L=Isles.make(log);
    const p=Isles.spawn(log);
    let completed=0;
    for(let i=0;i<21;i++) {
      const obj=Isles.target(L,p);
      assert.ok(obj&&Isles.guide(L,p));
      p.x=obj.x; p.y=obj.y;
      Isles.interact(L,p,k=>{if(k==='voyage')completed++});
    }
    assert.equal(log.sent,15);
    assert.equal(log.shells,15);
    assert.equal(completed,1);
    const next=Isles.fresh(log);
    assert.notDeepEqual(next.orders,L.orders);
    assert.equal(new Set(next.orders).size,4);
    log=JSON.parse(JSON.stringify(next));
  }
});

test('万层攀登保留视野附近的云台，所有高差可跳或配有实体藤梯',()=>{
  const L=makeTower(),p=api.spawn(L);
  L.running=true;
  let previous=210,ladderCount=0;
  for(let i=0;i<10000;i++) {
    const next=L.platforms.find(a=>a.y<previous);
    assert.ok(next);
    const dy=previous-next.y;
    if(dy>72){
      const ladder=L.ladders.find(a=>a.top===next.y);
      assert.equal(ladder.bottom,previous);
      assert.equal(next.kind,'beam');
      ladderCount++;
    }else assert.ok(dy>=39);
    p.x=next.mark; p.y=previous=next.y;
    climbTower(L,p,discard);
    L.particles.length=0;
    assert.ok(L.platforms.length<=24&&L.ladders.length<=4&&L.stars.length<=10);
    if(i%100===0)assert.ok(JSON.stringify(towerCheckpoint(L,p)).length<6000);
  }
  assert.ok(ladderCount>1000);
});

test('断点保留平台和藤梯引用，复原后继续生成同样的地图',()=>{
  const a=makeTower(), p=api.spawn(a);
  const copy=JSON.parse(JSON.stringify(towerCheckpoint(a,p)));
  const b=makeTower(null,copy),q=towerPlayer(b,copy);
  assert.equal(q.ground,b.platforms[0]);
  p.ladder=a.ladders[0];p.ground=null;
  const mid=JSON.parse(JSON.stringify(towerCheckpoint(a,p)));
  const c=makeTower(null,mid);
  assert.equal(towerPlayer(c,mid).ladder,c.ladders[0]);
  a.running=b.running=true;
  for(let i=0;i<300;i++){
    p.y=q.y=a.peak-55;
    climbTower(a,p,discard);
    climbTower(b,q,discard);
    assert.equal(JSON.stringify(a.platforms),JSON.stringify(b.platforms));
  }
});

test('竞速轨迹至多保存五分钟的采样',()=>{
  const L=api.makeRace(0,{races:[]});
  const p=api.spawn(L);
  L.running=true;
  const idle={left:false,right:false,up:false,down:false,jump:false};
  for(let i=0;i<40000;i++)api.raceStep(L,p,idle,discard);
  assert.equal(L.trail.length,6000);
});
