'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./world.js');

test('旧农场无扩展计数也能继续，新字段拒绝损坏的输入', () => {
  const s = B.fresh();
  assert.ok(B.valid(s));
  assert.equal(B.shipment(s), null);
  assert.equal(B.ship(s), false);
  s.stats.seasons = 16;
  assert.equal(B.valid(s), false);
  delete s.stats.seasons;
  s.stats.perfect = -1;
  assert.equal(B.valid(s), false);
});

test('委托仅交付一次，跨周连续计数，错过一天重置当前连胜', () => {
  const s = B.fresh();
  for (let i = 0; i < 8; i++) {
    const { id, qty } = B.daily(s);
    B.add(s, id, qty * 2);
    assert.ok(B.deliver(s, -1));
    assert.equal(B.deliver(s, -1), false);
    B.sleep(s);
  }
  assert.equal(s.stats.streak, 8);
  B.sleep(s);
  assert.equal(s.stats.streak, 0);
  assert.equal(s.stats.bestStreak, 8);
  for (let i = 0; i < 100; i++) {
    assert.notEqual(B.daily(s).id, 'egg');
    B.sleep(s);
  }
});

test('故事后 200 个季节生成可复现的航线，跨季换单，存档不随历史增长', () => {
  const s = B.fresh();
  s.quest = 4;
  const types = new Set();
  for (let i = 0; i < 200; i++) {
    const order = B.shipment(s);
    types.add(JSON.stringify([order.port, order.cost]));
    assert.equal(order.days, 7);
    assert.ok(order.cost[Object.keys(B.crops)[B.season(s)]]);
    assert.equal(B.ship(s), false);
    const coins = s.coins;
    B.sleep(s);
    assert.deepEqual(B.shipment(structuredClone(s)), { ...order, days: 6 });
    for (const [k, n] of Object.entries(order.cost)) B.add(s, k, n);
    assert.ok(B.ship(s));
    assert.equal(B.shipment(s), null);
    assert.ok(!B.ship(s));
    assert.equal(s.coins, coins + order.reward);
    assert.equal(s.stats.shipments, i + 1);
    assert.ok(B.valid(s));
    for (let j = 0; j < 6; j++) B.sleep(s);
  }
  assert.ok(types.size > 90);
  assert.equal(s.stats.seasons, 15);
  assert.ok(JSON.stringify(s).length < 2500);
});

test('金色渔获和矿底宝箱以实际成功次数计数', () => {
  const s = B.fresh();
  B.catchFish(s, true);
  B.catchFish(s, false);
  assert.equal(s.stats.perfect, 1);
  B.enter(s, 3);
  s.y = 3.5;
  const chest = { id: 'treasure', x: 11, y: 2 };
  B.tend(s, chest);
  assert.equal(s.stats.chests, undefined);
  s.monsters[3] = [];
  B.tend(s, chest);
  B.tend(s, chest);
  assert.equal(s.stats.chests, 1);
  assert.ok(B.valid(s));
});
