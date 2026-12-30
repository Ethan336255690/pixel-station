const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = ['dungeon', 'endless', 'combat'].map(f => fs.readFileSync(path.join(__dirname, f + '.js'), 'utf8')).join('\n');
const { Run, newFloor, adjacent } = vm.runInNewContext(source + '\n({Run, newFloor, adjacent})');
const start = () => new Run(1280, 720, () => {});

test('每层 8 间相通，进入首领房前可以清完其他 7 间', () => {
  for (let i = 0; i < 300; i++) {
    const { rooms, start } = newFloor();
    const other = rooms.filter(r => r && r.type !== 'boss');
    const seen = new Set([start]);
    for (const id of seen) for (const r of other) if (adjacent(id, r.id)) seen.add(r.id);
    assert.equal(seen.size, 7);
    assert.ok(other.some(r => adjacent(r.id, 8 - start)));
  }
});

test('同速平行弹幕按真实距离判定，读档保留引用并清理失效的伤害字', () => {
  const r = start();
  const far = {x:30, y:0, vx:1, vy:1}, near = {...far, x:10};
  r.shots = [far, near];
  r.parry({x:0,y:0,vx:1,vy:1,blocks:1}, 1/60);
  assert.ok(!far.dead && near.dead);
  r.mobs[0].readout = r.effect('text', r.p, 1, '#fff');
  const restored = Run.restore(r.checkpoint(), () => {});
  assert.equal(restored.room, restored.rooms[restored.room.id]);
  assert.equal(restored.mobs[0].readout, undefined);
});

test('360 轮无尽预告与出场一致，存读档不改变预告，实体和粒子有界', () => {
  let r = start();
  r.stageClear = true;
  r.bosses = 9;
  r.startEndless();
  let bosses = new Set(), curses = new Set(), last, curse;
  for (let i = 0; i < 360; i++) {
    const preview = r.endless.upcoming.boss, hex = r.endless.nextCurse;
    if (!(i % 7)) r = Run.restore(r.checkpoint(), () => {});
    r.endless.arrive();
    const live = r.mobs.filter(e => e.type === 'boss');
    const newest = live.at(-1);
    assert.equal(preview, newest.form.boss);
    assert.equal(hex, newest.curse);
    assert.notEqual(preview, last);
    assert.notEqual(hex, curse);
    bosses.add(last = preview);
    curses.add(curse = hex);
    if (i % 9 === 8) { assert.equal(bosses.size,9); bosses.clear(); }
    if (i % 4 === 3) { assert.equal(curses.size,4); curses.clear(); }
    r.burst(r.p, '#ffffff', 750);
    r.effects(1/60);
    assert.ok(live.length <= 3 && r.mobs.length <= 34 && r.fx.length <= 650);
  }
  assert.equal(r.endless.bosses,0);
});
