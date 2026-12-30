'use strict';

const Bay = (() => {
  const seasons = ['春', '夏', '秋', '冬'];
  const crops = {
    radish: ['樱桃萝卜', 1, 6, 16],
    tomato: ['蜜番茄', 2, 12, 38],
    pumpkin: ['金南瓜', 3, 20, 68],
    lily: ['雪铃花', 2, 16, 44]
  };
  const names = {
    wood: '木材',
    ore: '铜矿',
    gem: '海晶',
    slime: '果冻胶',
    fish: '银尾鱼',
    bream: '霞光鲷',
    berry: '野莓',
    egg: '鲜鸡蛋',
    bread: '黄油面包'
  };
  const prices = { wood: 5, ore: 9, gem: 65, slime: 15, fish: 22, bream: 76, berry: 7, egg: 26, bread: 12 };
  const food = { berry: 16, egg: 30, bread: 60, radish: 14, tomato: 24, pumpkin: 45, fish: 25, bream: 52 };
  for (const [id, [name, , , value]] of Object.entries(crops)) {
    names[id] = name;
    names[id + 'Seed'] = name + '种子';
    prices[id] = value;
  }
  const villagers = [
    {
      id: 'li',
      name: '小梨',
      job: '种子店主',
      x: 32,
      y: 14,
      gift: 'radish',
      chat: [
        '第一茬萝卜我替你种好了。叶子底下露出红果，就能拔啦！',
        '浇过水的土颜色深一些。雨天嘛，连浇水壶也能放假。',
        '我在窗台留了一盆雪铃花。每次看见它，就会想起你。'
      ]
    },
    {
      id: 'yu',
      name: '阿屿',
      job: '摆渡人',
      x: 21,
      y: 28,
      gift: 'fish',
      chat: [
        '水里那一圈圈波纹，看到了吗？浮标进了绿色就提竿。',
        '听说金色那一小格里，藏着落日的颜色。',
        '下次退潮一起去捡贝壳吧。我知道一片没人去过的沙滩。'
      ]
    },
    {
      id: 'tao',
      name: '陶陶',
      job: '工匠',
      x: 39,
      y: 20,
      gift: 'ore',
      chat: [
        '北边矿坑的石头里有铜，敲两下就碎了。再往深处走，当心果冻怪。',
        '我会用铜管做洒水器。想早上多睡会儿，来工坊找我。',
        '我把最好的锤子借给你。放心，借多久都行！'
      ]
    },
    {
      id: 'lan',
      name: '兰婆婆',
      job: '守铃人',
      x: 28,
      y: 23,
      gift: 'lily',
      chat: [
        '一场大风吹散了树上的四串铃铛。每寻回一串，这儿就会热闹一点。',
        '仍记得从前，海上的人听着风铃就能找到回家的路。',
        '你看，家的声音，原来可以从这么远的地方传过来。'
      ]
    }
  ];
  const quests = [
    {
      name: '初来风铃湾',
      cost: { radish: 3 },
      reward: 65,
      tip: '照料屋前的菜地，给小梨送去 3 个樱桃萝卜。成熟要浇水后过一夜，去小屋就能休息。',
      line: '这是第一串铃铛，菜园里捡到的。阿屿说他也捞到了一串！'
    },
    {
      name: '潮声里的银铃',
      cost: { fish: 2 },
      reward: 85,
      tip: '在水边钓 2 条银尾鱼，交给南码头的阿屿。浮标进入绿区时再次点击收竿。',
      line: '铃铛缠在了渔网上。我解了好久，听，它还会响。'
    },
    {
      name: '铜与木的歌',
      cost: { wood: 6, ore: 4 },
      reward: 110,
      tip: '砍树收集木材，敲碎岩石采铜。把材料交给东边的工匠陶陶。',
      line: '新铃舌刚刚好！最后一串还缺两颗海晶，北边矿洞里能找到。'
    },
    {
      name: '让风再来',
      cost: { gem: 2 },
      reward: 260,
      tip: '进入北部矿洞，击败果冻怪后下到第二层或更深处，采集两颗海晶，交给兰婆婆。',
      line: '风从海上回来了。你听，四串风铃终于一起唱起了歌。'
    }
  ];
  const upgrades = {
    can: ['铜嘴水壶', 90, { wood: 4, ore: 3 }, '一次浇灌同排相邻三格'],
    sword: ['潮汐剑', 120, { wood: 3, ore: 5 }, '攻击力翻倍，斩击范围扩大'],
    coop: ['修好鸡舍', 170, { wood: 10, ore: 4 }, '每天清晨，小鸡会留下一枚蛋'],
    sprinkler: ['晨露喷灌', 240, { ore: 8, gem: 2 }, '每天清晨自动浇灌全部农田']
  };
  const field = { x: 15, y: 16, w: 7, h: 5 };
  const buildings = [
    { id: 'home', name: '海风小屋', x: 16, y: 11, w: 6, h: 3, door: 18 },
    { id: 'coop', name: '鸡舍', x: 25, y: 12, w: 3, h: 2, door: 26 },
    { id: 'store', name: '小梨杂货铺', x: 31, y: 11, w: 6, h: 3, door: 34 },
    { id: 'smith', name: '陶陶工坊', x: 38, y: 17, w: 5, h: 3, door: 40 },
    { id: 'mill', name: '风车磨坊', x: 11, y: 7, w: 4, h: 3, door: 13 },
    { id: 'mine', name: '潮晶矿洞', x: 23, y: 3, w: 3, h: 2, door: 24 }
  ];
  const sites = [
    { id: 'box', name: '出货箱', x: 22, y: 15 },
    { id: 'bell', name: '风铃树', x: 28, y: 22 },
    { id: 'well', name: '老水井', x: 13, y: 13 },
    { id: 'cat', name: '米糕', x: 20, y: 14 },
    { id: 'board', name: '委托板', x: 29, y: 14 }
  ];
  const points = [...buildings, ...sites, ...villagers];
  const landmarks = ['home', 'store', 'box', 'yu', 'smith', 'mine', 'bell', 'mill', 'well', 'coop', 'board'];
  const idx = (x, y) => y * 100 + x;
  const at = (x, y) => ({ x, y });
  const hash = (x, y, n = 0) => {
    let t = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ Math.imul(n, 2654435761);
    t = Math.imul(t ^ (t >>> 16), 2246822507);
    return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
  };
  const inField = (x, y) => x >= field.x && y >= field.y && x < field.x + field.w && y < field.y + field.h;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const center = (tile) => at(tile.x + 0.5, tile.y + 0.5);
  const byId = (id) => points.find((p) => p.id === id);
  const entrance = (p) => at(p.door ?? p.x, p.y + (p.h || 1) - 1);
  const directions = [
    [0, 1],
    [-1, 0],
    [1, 0],
    [0, -1]
  ];
  const walkTiles = new Set(['grass', 'path', 'soil', 'plank', 'sand', 'floor', 'flower']);
  function makeMap(w, h, ground) {
    const tiles = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => ground(x, y)));
    const features = new Map();
    const get = (x, y) => tiles[y]?.[x] ?? 'void';
    const put = (x, y, t) => {
      if (x >= 0 && x < w && y >= 0 && y < h) tiles[y][x] = t;
    };
    const rect = (x, y, width, height, t) => {
      for (let i = 0; i < width; i++) for (let j = 0; j < height; j++) put(x + i, y + j, t);
    };
    return { w, h, tiles, features, get, put, rect };
  }
  function village() {
    const m = makeMap(48, 35, (x, y) => {
      const river = 7 + Math.round(Math.sin(y * 0.34) * 1.4);
      const shore = 29 + Math.round(1.3 * Math.sin(x * 0.41));
      if (
        y >= shore ||
        Math.abs(x - river) <= 1 ||
        (x - 9) ** 2 + 1.65 * (y - 24) ** 2 < 14 ||
        (x - 40) ** 2 + 1.5 * (y - 7) ** 2 < 13
      )
        return 'water';
      if (y >= shore - 2) return 'sand';
      if (y <= 3 || x === 0 || x === 47) return 'cliff';
      return 'grass';
    });
    const { rect, put, get, features } = m;
    rect(2, 14, 39, 2, 'path');
    rect(4, 14, 7, 2, 'plank');
    rect(23, 5, 2, 18, 'path');
    rect(13, 10, 1, 3, 'path');
    rect(11, 11, 3, 1, 'path');
    rect(32, 15, 2, 10, 'path');
    rect(29, 20, 14, 1, 'path');
    rect(39, 15, 2, 5, 'path');
    rect(17, 21, 7, 2, 'path');
    rect(20, 23, 2, 6, 'path');
    rect(20, 24, 15, 1, 'path');
    rect(19, 28, 4, 4, 'plank');
    rect(20, 27, 2, 2, 'path');
    rect(26, 22, 5, 3, 'path');
    rect(15, 16, 7, 5, 'soil');
    rect(3, 20, 8, 1, 'plank');
    rect(11, 20, 3, 1, 'path');
    for (const x of [14, 15, 16, 17, 19, 20, 21, 22]) put(x, 21, 'fence');
    for (const y of [16, 17, 19, 20]) {
      put(14, y, 'fence');
      put(22, y, 'fence');
    }
    for (const x of [25, 26, 27, 28, 29, 30]) {
      put(x, 10, 'fence');
      if (x !== 26) put(x, 14, 'fence');
    }
    for (const x of [32, 33, 35, 36]) put(x, 10, 'fence');
    for (const [x, y] of [
      [15, 14],
      [22, 13],
      [30, 15],
      [31, 20],
      [25, 24],
      [19, 29],
      [22, 29],
      [38, 14],
      [23, 8],
      [17, 23]
    ])
      put(x, y, 'lamp');
    for (const p of points) {
      for (let i = 0; i < (p.w || 1); i++)
        for (let j = 0; j < (p.h || 1); j++) features.set(idx(p.x + i, p.y + j), p);
    }
    const forest = [
      [2, 4, 5, 12],
      [1, 17, 5, 25],
      [10, 4, 11, 6],
      [15, 4, 21, 9],
      [27, 4, 35, 9],
      [43, 4, 46, 13],
      [44, 16, 46, 23],
      [35, 22, 46, 25],
      [11, 23, 16, 25],
      [25, 17, 30, 18],
      [11, 16, 12, 19]
    ];
    for (const [a, b, c, d] of forest)
      for (let y = b; y <= d; y++)
        for (let x = a; x <= c; x++) {
          if (get(x, y) !== 'grass' || features.has(idx(x, y))) continue;
          const v = hash(x, y, 45);
          if (v < 0.48) put(x, y, v < 0.074 ? 'rock' : v < 0.14 ? 'bush' : 'tree');
        }
    for (const [x, y, t] of [
      [13, 16, 'tree'],
      [12, 18, 'tree'],
      [12, 14, 'path'],
      [11, 13, 'bush'],
      [15, 12, 'bush'],
      [26, 16, 'bush'],
      [27, 17, 'tree'],
      [29, 11, 'tree'],
      [16, 23, 'bush'],
      [18, 24, 'tree'],
      [12, 22, 'rock'],
      [13, 23, 'rock'],
      [20, 7, 'rock'],
      [21, 8, 'rock'],
      [22, 8, 'rock'],
      [26, 5, 'rock'],
      [27, 6, 'rock'],
      [26, 8, 'tree'],
      [29, 16, 'tree'],
      [43, 20, 'bush']
    ])
      put(x, y, t);
    return m;
  }
  function cave(floor) {
    const m = makeMap(23, 17, (x, y) => {
      const edge = Math.min(x, 22 - x, y, 16 - y);
      if (edge < 1 || (edge < 3 && hash(x, y, floor) < 0.26)) return 'wall';
      if (x === 11 || y === 8 || y === 14 || x === 10 || x === 12) return 'floor';
      const v = hash(x, y, 22 + floor);
      return v < 0.065 ? 'wall' : v < 0.16 ? (floor > 1 && v < 0.1 ? 'crystal' : 'rock') : 'floor';
    });
    m.rect(9, 1, 5, 3, 'floor');
    m.rect(9, 13, 5, 3, 'floor');
    m.put(11, 14, 'exit');
    m.put(11, 2, floor === 3 ? 'treasure' : 'stairs');
    for (const [x, y] of [
      [9, 7],
      [13, 8],
      [12, 5]
    ])
      m.put(x, y, floor > 1 ? 'crystal' : 'rock');
    return m;
  }
  const maps = [village(), cave(1), cave(2), cave(3)];
  const season = (s) => Math.floor((s.day - 1) / 7) % 4;
  const date = (s) => seasons[season(s)] + ' ' + (((s.day - 1) % 7) + 1) + ' 日';
  const rainy = (s) => s.day % 7 === 3 || s.day % 7 === 6;
  const clock = (s) =>
    [Math.floor(s.time / 60), Math.floor(s.time % 60)].map((v) => String(v).padStart(2, '0')).join(':');
  const level = (s) => Math.min(20, 1 + Math.floor(Math.sqrt(s.xp / 24)));
  const maxEnergy = (s) => 90 + level(s) * 10;
  const price = (s, k) => (k === Object.keys(crops)[season(s)] ? Math.ceil(prices[k] * 1.25) : prices[k]);
  const coord = (s, x, y) => s.floor * 10000 + idx(x, y);
  function daily(s) {
    if (s.day === 1) return { id: 'wood', qty: 3 };
    const goods = ['wood', 'berry', 'fish', 'ore', 'radish'];
    if (s.day >= 4) goods.push('tomato', Object.keys(crops)[season(s)]);
    const id = goods[Math.floor(hash(s.day, 29) * goods.length)];
    const qty = 1 + Math.floor(hash(s.day, 14) * (id === 'fish' ? 2 : id === 'wood' ? 4 : 3));
    return { id, qty };
  }
  // A voyage lasts one season. Inventory changes and reloading cannot reroll the contract.
  function shipment(s) {
    if (s.quest !== quests.length) return null;
    const period = Math.ceil(s.day / 7);
    if (s.stats.lastShipment === period) return null;
    const tier = Math.min(5, Math.floor((s.stats.shipments || 0) / 2));
    const port = ['雾松岛', '灯塔港', '蓝鲸湾', '月牙滩'][Math.floor(hash(period, 2) * 4)];
    const crop = Object.keys(crops)[season(s)];
    const mineral = hash(period, 3) > 0.65 ? 'gem' : 'ore';
    const supply = ['wood', 'berry', 'fish', 'slime'][Math.floor(hash(period, 4) * 4)];
    const cost = {
      [crop]: 3 + tier + Math.floor(hash(period, 5) * 4),
      [mineral]: (mineral === 'gem' ? 1 : 3) + Math.floor(tier / 2),
      [supply]: 2 + Math.floor(hash(period, 6) * 3) + Math.floor(tier / 2)
    };
    const value = Object.entries(cost).reduce((sum, [k, n]) => sum + n * price(s, k), 0);
    return { period, port, cost, reward: Math.ceil(value * 1.4) + 80, days: period * 7 - s.day + 1 };
  }
  function ship(s) {
    const order = shipment(s);
    if (!order || !has(s, order.cost)) return false;
    spend(s, order.cost);
    s.stats.lastShipment = order.period;
    s.stats.shipments = (s.stats.shipments || 0) + 1;
    s.stats.seasons = (s.stats.seasons || 0) | (1 << season(s));
    s.coins += order.reward;
    s.xp += 40;
    return true;
  }
  const has = (s, cost) => Object.entries(cost).every(([k, n]) => (s.bag[k] || 0) >= n);
  const add = (s, k, n = 1) => (s.bag[k] = (s.bag[k] || 0) + n);
  const spend = (s, cost) => {
    for (const [k, n] of Object.entries(cost)) add(s, k, -n);
  };
  function fresh() {
    const s = {
      format: 'windbell/1',
      day: 1,
      time: 390,
      x: 18.5,
      y: 15.35,
      dir: 0,
      floor: 0,
      hp: 6,
      energy: 100,
      coins: 110,
      xp: 0,
      quest: 0,
      seed: 'radish',
      bag: { radishSeed: 9, tomatoSeed: 3, bread: 2 },
      plots: {},
      cleared: {},
      damage: {},
      up: {},
      today: {},
      friends: [0, 0, 0, 0],
      monsters: {},
      seconds: 0,
      stats: { harvest: 0, fish: 0, ore: 0, foes: 0, sold: 0 },
      intro: true
    };
    for (let x = 15; x <= 17; x++)
      for (let y = 16; y <= 18; y++)
        s.plots[idx(x, y)] = { crop: x === 15 ? 'radish' : '', age: x === 15 && y === 16 ? 1 : 0, wet: false };
    return s;
  }
  function terrain(s, x, y) {
    let t = maps[s.floor].get(x, y);
    if (s.cleared[coord(s, x, y)])
      return s.floor ? 'floor' : t === 'tree' ? 'stump' : t === 'bush' ? 'shrub' : 'grass';
    return t;
  }
  function open(s, x, y) {
    return walkTiles.has(terrain(s, x, y)) && !maps[s.floor].features.has(idx(x, y));
  }
  function object(s, x, y) {
    const p = maps[s.floor].features.get(idx(x, y));
    if (p) return { ...entrance(p), id: p.id, name: p.name };
    const t = terrain(s, x, y);
    if (t === 'soil') {
      const f = s.plots[idx(x, y)];
      const op = !f ? 'hoe' : !f.crop ? 'seed' : f.age >= crops[f.crop][1] ? 'harvest' : !f.wet ? 'can' : 'growing';
      return { x, y, id: op, crop: f?.crop };
    }
    if (['water', 'tree', 'bush', 'rock', 'crystal', 'exit', 'stairs', 'treasure'].includes(t))
      return { x, y, id: t };
    return null;
  }
  function near(s, p, r = 1.6) {
    return dist(s, center(p)) <= r;
  }
  // A target can be a walkable tile, or an interaction reachable from a neighbor.
  function route(s, target, touch) {
    const here = at(Math.floor(s.x), Math.floor(s.y)),
      queue = [here],
      prev = new Map([[idx(here.x, here.y), null]]);
    for (let n = 0; n < queue.length; n++) {
      const v = queue[n];
      if (dist(v, target) <= (touch ? 1.43 : 0)) {
        const path = [];
        for (let cur = v; cur; cur = prev.get(idx(cur.x, cur.y))) path.unshift(center(cur));
        if (path.length > 1 || (!touch && dist(s, path[0]) < 0.1)) path.shift();
        return path;
      }
      for (const [dx, dy] of directions) {
        const x = v.x + dx,
          y = v.y + dy,
          k = idx(x, y);
        if (!prev.has(k) && open(s, x, y)) {
          queue.push(at(x, y));
          prev.set(k, v);
        }
      }
    }
    return null;
  }
  function sleep(s) {
    if (!s.today.job) s.stats.streak = 0;
    s.day++;
    s.time = 360;
    s.x = 18.5;
    s.y = 14.65;
    s.dir = 0;
    s.floor = 0;
    s.hp = 6;
    s.energy = maxEnergy(s);
    s.today = {};
    s.damage = {};
    s.monsters = {};
    for (const [k, day] of Object.entries(s.cleared)) {
      if (+k >= 10000 || s.day - day >= 2) delete s.cleared[k];
    }
    let ready = 0;
    for (const f of Object.values(s.plots)) {
      if (f.crop && f.wet && f.age < crops[f.crop][1]) {
        f.age++;
        if (f.age === crops[f.crop][1]) ready++;
      }
      f.wet = rainy(s) || !!s.up.sprinkler;
    }
    return ready;
  }
  function enter(s, floor) {
    s.floor = floor;
    s.x = floor ? 11.5 : 24.5;
    s.y = floor ? 13.3 : 5.6;
    s.dir = floor ? 3 : 0;
    if (floor && !s.monsters[floor]) {
      const group = [
        [10, 9],
        [12, 7],
        [11, 4],
        [12, 11]
      ];
      s.monsters[floor] = group.slice(0, floor + 1).map(([x, y], i) => ({
        x: x + 0.5,
        y: y + 0.5,
        hp: 2 + floor + (i === 2 && floor === 3 ? 6 : 0),
        king: i === 2 && floor === 3
      }));
    }
  }
  const tools = ['hoe', 'seed', 'can', 'tree', 'rock', 'water', 'sword'];
  const verbs = {
    hoe: '翻地',
    seed: '播种',
    can: '浇水',
    tree: '伐木',
    rock: '采矿',
    crystal: '采晶',
    water: '钓鱼',
    sword: '挥剑',
    bush: '摘野莓',
    harvest: '收获',
    growing: '查看',
    exit: '出矿洞',
    stairs: '下一层',
    treasure: '开宝箱',
    store: '买卖',
    smith: '打造',
    mill: '做面包',
    coop: '鸡舍',
    home: '休息',
    well: '饮水',
    box: '出售',
    board: '委托',
    bell: '风铃树',
    cat: '摸米糕',
    li: '交谈',
    yu: '交谈',
    tao: '交谈',
    lan: '交谈'
  };
  const costs = { hoe: 2, seed: 1, can: 1, tree: 3, rock: 3, crystal: 3, water: 3 };
  function tend(s, o) {
    const { x, y, id } = o,
      k = idx(x, y),
      f = s.plots[k],
      t = coord(s, x, y);
    const fail = (msg) => ({ error: msg });
    if (!near(s, o) || object(s, x, y)?.id !== id) return fail('再靠近一点');
    if (id === 'seed' && !s.bag[s.seed + 'Seed']) return fail('这袋种子用完了，点种子袋换一种吧');
    if (id === 'growing') return fail(names[f.crop] + '已浇水 · 还需 ' + (crops[f.crop][1] - f.age) + ' 夜');
    if (s.energy < (costs[id] || 0)) return fail('体力不够，打开背包吃点东西吧');
    s.energy -= costs[id] || 0;
    const out = {};
    const loot = (item, n = 1) => {
      add(s, item, n);
      out.msg = names[item] + ' +' + n;
      out.item = item;
    };
    switch (id) {
      case 'hoe':
        s.plots[k] = { crop: '', age: 0, wet: rainy(s) || !!s.up.sprinkler };
        s.xp++;
        break;
      case 'seed':
        f.crop = s.seed;
        f.age = 0;
        add(s, s.seed + 'Seed', -1);
        s.xp++;
        out.msg = names[s.seed] + '已播种';
        break;
      case 'can':
        f.wet = true;
        if (s.up.can) for (const j of [k - 1, k + 1]) if (s.plots[j]) s.plots[j].wet = true;
        s.xp++;
        break;
      case 'harvest':
        loot(f.crop);
        f.crop = '';
        f.age = 0;
        s.stats.harvest++;
        s.xp += 6;
        break;
      case 'tree':
      case 'rock':
      case 'crystal':
        if (!s.damage[t] && level(s) < 5) {
          s.damage[t] = 1;
          out.msg = '再来一下';
          break;
        }
        delete s.damage[t];
        s.cleared[t] = s.day;
        s.xp += 5;
        if (id === 'tree') loot('wood', 3);
        else {
          s.stats.ore++;
          if (id === 'crystal') loot('gem');
          else loot('ore', 2);
        }
        break;
      case 'bush':
        s.cleared[t] = s.day;
        loot('berry', 2);
        s.xp += 2;
        break;
      case 'well':
        if (s.today.well) return fail('今天喝过泉水了，明天再来');
        if (s.energy >= maxEnergy(s) && s.hp === 6) return fail('已经精神满满啦');
        s.today.well = true;
        s.energy = Math.min(maxEnergy(s), s.energy + 45);
        s.hp = 6;
        out.msg = '清泉恢复 45 体力 · 生命回满';
        break;
      case 'cat':
        if (!s.today.cat) {
          s.today.cat = true;
          s.energy = Math.min(maxEnergy(s), s.energy + 10);
          out.msg = '米糕蹭了蹭你 · 体力 +10';
        } else out.msg = '米糕发出满足的呼噜声…';
        break;
      case 'coop':
        if (!s.up.coop) return fail('去陶陶工坊修好鸡舍，就能每天捡蛋');
        if (s.today.egg) return fail('小鸡在打盹，明天再来吧');
        s.today.egg = true;
        loot('egg');
        s.xp += 5;
        break;
      case 'mine':
        enter(s, 1);
        break;
      case 'exit':
        enter(s, 0);
        break;
      case 'stairs':
      case 'treasure':
        if (s.monsters[s.floor].length) return fail('先清除本层的果冻怪');
        if (id === 'stairs') enter(s, s.floor + 1);
        else if (!s.today.chest) {
          s.today.chest = true;
          s.stats.chests = (s.stats.chests || 0) + 1;
          s.coins += 130;
          loot('gem', 3);
          out.msg = '潮晶宝藏 · 海晶 +3　金币 +130';
        } else return fail('宝箱明天会再次装满');
        break;
      default:
        out.panel = id;
    }
    return out;
  }
  function trade(s, kind, k, n = 1) {
    if (!Number.isInteger(n) || n < 1) return false;
    if (kind === 'buy') {
      const cost = k === 'bread' ? 28 : crops[k]?.[1] ? crops[k][2] : 0;
      if (!cost || s.coins < n * cost) return false;
      s.coins -= n * cost;
      add(s, k === 'bread' ? k : k + 'Seed', n);
    } else if (kind === 'sell') {
      if (!prices[k] || !(s.bag[k] >= n)) return false;
      const value = price(s, k) * n;
      s.coins += value;
      s.stats.sold += value;
      add(s, k, -n);
    } else if (kind === 'make') {
      const [, value, need] = upgrades[k];
      if (s.up[k] || s.coins < value || !has(s, need)) return false;
      s.coins -= value;
      spend(s, need);
      s.up[k] = true;
      s.xp += 12;
      if (k === 'coop') s.today.egg = true;
    } else if (kind === 'eat') {
      if (!food[k] || !s.bag[k] || (s.energy === maxEnergy(s) && s.hp === 6)) return false;
      add(s, k, -1);
      s.energy = Math.min(maxEnergy(s), s.energy + food[k]);
      s.hp = Math.min(6, s.hp + 2);
    } else return false;
    return true;
  }
  function deliver(s, i) {
    if (i === -1) {
      const { id, qty } = daily(s);
      if (s.today.job || !(s.bag[id] >= qty)) return false;
      add(s, id, -qty);
      s.today.job = true;
      s.stats.streak = (s.stats.streak || 0) + 1;
      s.stats.bestStreak = Math.max(s.stats.bestStreak || 0, s.stats.streak);
      s.coins += qty * prices[id] + 36;
      s.xp += 12;
      return true;
    }
    const q = quests[i];
    if (!q || s.quest !== i || !has(s, q.cost)) return false;
    spend(s, q.cost);
    s.coins += q.reward;
    s.friends[i] = Math.min(5, s.friends[i] + 1);
    s.xp += 18;
    s.quest++;
    return true;
  }
  function receive(s, i) {
    const { id, gift } = villagers[i];
    if (s.today[id] || !s.bag[gift] || s.friends[i] >= 5) return false;
    s.today[id] = true;
    add(s, gift, -1);
    s.friends[i]++;
    s.xp += 6;
    if (s.friends[i] === 5) {
      add(s, 'lilySeed', 5);
      s.coins += 100;
    }
    return true;
  }
  function catchFish(s, perfect) {
    add(s, 'fish');
    if (perfect) {
      add(s, 'bream');
      s.stats.perfect = (s.stats.perfect || 0) + 1;
    }
    s.xp += perfect ? 15 : 8;
    s.stats.fish++;
  }
  // Validate the complete save before accepting a file or replacing a paired device's progress.
  const mapLike = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const count = (v, n = 1e9) => Number.isSafeInteger(v) && v >= 0 && v <= n;
  const numeric = (v, n) => Number.isFinite(v) && v >= 0 && v <= n;
  function valid(s) {
    if (
      !mapLike(s) ||
      s.format !== 'windbell/1' ||
      !count(s.day) ||
      !s.day ||
      !numeric(s.time, 1440) ||
      s.time < 360 ||
      !numeric(s.seconds, 1e10) ||
      !count(s.floor, 3) ||
      !numeric(s.x, maps[s.floor].w) ||
      !numeric(s.y, maps[s.floor].h) ||
      !count(s.dir, 3) ||
      !count(s.quest, 4) ||
      !count(s.hp, 6) ||
      !count(s.coins) ||
      !count(s.xp) ||
      !count(s.energy, maxEnergy(s)) ||
      !Object.hasOwn(crops, s.seed) ||
      typeof s.seed !== 'string' ||
      typeof s.intro !== 'boolean'
    )
      return false;
    const keys = ['bag', 'stats', 'cleared', 'damage', 'plots', 'up', 'today', 'monsters'];
    if (keys.some((k) => !mapLike(s[k]))) return false;
    if (!Array.isArray(s.friends) || s.friends.length !== 4 || s.friends.some((n) => !count(n, 5))) return false;
    if (['harvest', 'fish', 'ore', 'foes', 'sold'].some((k) => !count(s.stats[k]))) return false;
    if (['streak', 'bestStreak', 'chests', 'perfect', 'shipments', 'lastShipment'].some(
      (k) => k in s.stats && !count(s.stats[k]))) return false;
    if (!count(s.stats.seasons ?? 0, 15) || s.stats.lastShipment > Math.ceil(s.day / 7)) return false;
    for (const [k, n] of Object.entries(s.bag)) if (!Object.hasOwn(names, k) || !count(n)) return false;
    for (const [k, f] of Object.entries(s.plots)) {
      if (
        !/^\d{4}$/.test(k) ||
        !inField(+k % 100, Math.floor(k / 100)) ||
        !mapLike(f) ||
        typeof f.wet !== 'boolean' ||
        typeof f.crop !== 'string' ||
        (f.crop !== '' && !Object.hasOwn(crops, f.crop)) ||
        !count(f.age, f.crop ? crops[f.crop][1] : 0)
      )
        return false;
    }
    for (const k of ['cleared', 'damage'])
      for (const [id, n] of Object.entries(s[k])) if (!/^\d{1,5}$/.test(id) || !count(n)) return false;
    for (const k of ['up', 'today'])
      for (const [id, v] of Object.entries(s[k])) if (!/^[a-z]+$/.test(id) || v !== true) return false;
    if (s.floor && !Array.isArray(s.monsters[s.floor])) return false;
    for (const [id, list] of Object.entries(s.monsters)) {
      if (!/^[123]$/.test(id) || !Array.isArray(list) || list.length > 4) return false;
      for (const m of list)
        if (
          !mapLike(m) ||
          !numeric(m.x, 23) ||
          !numeric(m.y, 17) ||
          !count(m.hp, 11) ||
          typeof m.king !== 'boolean'
        )
          return false;
    }
    return open(s, Math.floor(s.x), Math.floor(s.y));
  }
  return {
    seasons,
    crops,
    names,
    prices,
    food,
    villagers,
    quests,
    upgrades,
    field,
    buildings,
    sites,
    points,
    landmarks,
    maps,
    directions,
    tools,
    verbs,
    idx,
    at,
    hash,
    inField,
    dist,
    center,
    byId,
    entrance,
    season,
    date,
    rainy,
    clock,
    level,
    maxEnergy,
    price,
    coord,
    daily,
    shipment,
    ship,
    has,
    add,
    spend,
    fresh,
    terrain,
    open,
    object,
    near,
    route,
    sleep,
    enter,
    tend,
    trade,
    deliver,
    receive,
    catchFish,
    valid
  };
})();
if (typeof module !== 'undefined') module.exports = Bay;
