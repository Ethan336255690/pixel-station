const campaignUpgrades = {
  power: ['烬火淬刃', '所有攻击伤害 +28%', 'blade', '#ff8566', 5],
  haste: ['疾风连斩', '飞剑和近身斩的攻速 +30%', 'dash', '#76dfea', 5],
  split: ['万剑齐发', '每轮额外发射 1 把飞剑', 'swords', '#ffcd68', 4],
  pierce: ['破阵之锋', '飞剑多穿透 2 个敌人，伤害 +15%', 'target', '#ffe0a0', 3],
  arc: ['雷霆锁链', '定期释放连锁闪电，每级多击中 2 个目标', 'bolt', '#82d8ff', 4],
  orbit: ['护身月刃', '增加 1 枚持续旋转的月刃，切割近敌', 'moon', '#d5a2ff', 4],
  blast: ['烈焰殉爆', '击杀引爆概率 +30%，可连锁触发', 'fire', '#ff7448', 3],
  frost: ['霜星脉冲', '周期性冰爆，冻结周围敌人，升级扩大范围', 'star', '#7bf6ff', 3],
  leech: ['猩红契约', '每击杀 10 个敌人回复 3 点生命', 'heart', '#ff6985', 3],
  vitality: ['不灭之躯', '生命上限 +25，立即回复 45 点生命', 'cross', '#8ff1b3', 3],
  shadow: ['残影突袭', '冲刺冷却缩短 20%，冲刺伤害 +80%', 'dash', '#c597ff', 3],
  crit: ['致命棱晶', '暴击率 +15%，暴击造成 3 倍伤害', 'gem', '#fdaaff', 4]
};
const upgrades = { ...campaignUpgrades, ...endlessUpgrades };
// Paired skills awaken automatically when both reach level 2.
const pairs = [
  ['split', 'blast', '烽火剑阵', '每四轮飞剑追加一圈火剑'],
  ['orbit', 'frost', '凛冬之环', '月刃数量翻倍，命中附带冰冻'],
  ['arc', 'crit', '天雷裁决', '闪电必定暴击，并向更多敌人传导']
];

const TAU = Math.PI * 2;
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const dist = (a, b) => Math.sqrt(distance2(a, b));
const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const offset = (p, a, r) => ({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r });
const enemies = {
  imp: [19, 72, 14, 10, '#f56766'],
  bat: [12, 128, 12, 8, '#b586ff'],
  brute: [82, 51, 21, 17, '#fc935a'],
  witch: [40, 60, 16, 11, '#df74f9'],
  knight: [310, 75, 26, 20, '#ffb151'],
  boss: [0, 78, 42, 0, '#ff3852']
};

class Run {
  constructor(w, h, sfx) {
    this.w = w;
    this.h = h;
    this.sfx = sfx;
    this.p = { x: w / 2, y: h / 2, hp: 100, max: 100, face: 1, inv: 0, dash: 0, cd: 0, dx: 1, dy: 0 };
    this.skills = Object.fromEntries(Object.keys(campaignUpgrades).map((k) => [k, 0]));
    this.t = 0;
    this.kills = 0;
    this.xp = 0;
    this.level = 1;
    this.energy = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.streak = 0;
    this.volleyCount = 0;
    this.stormCD = 0;
    this.deflected = 0;
    this.deflectTime = 0;
    this.deflectChain = 0;
    this.storms = 0;
    this.gear = [null, null, null];
    this.stage = 0;
    this.bosses = 0;
    this.explored = 0;
    this.clearedRooms = 0;
    this.endless = null;
    this.drops = [];
    this.lootLog = [];
    this.levelDelay = 0;
    this.fireTime = 0.18;
    this.swing = 0;
    this.arc = 0;
    this.frost = 0;
    this.shake = 0;
    this.flash = 0;
    this.hitStop = 0;
    this.result = null;
    this.nextStage();
  }
  // Preserve shared references (boss, guards, projectiles and room) across JSON.
  // Particles are disposable. Sound and the two model prototypes belong to the new device.
  checkpoint() {
    const seen = new Map();
    return JSON.parse(
      JSON.stringify(this, (key, value) => {
        if (key === 'fx') value = [];
        if (key === 'readout') return undefined;
        if (!value || typeof value !== 'object') return value;
        if (seen.has(value)) return { $ref: seen.get(value) };
        seen.set(value, seen.size);
        return value;
      })
    );
  }
  static restore(data, sfx) {
    const seen = [];
    function link(value) {
      if (!value || typeof value !== 'object') return value;
      if (Object.hasOwn(value, '$ref')) return seen[value.$ref];
      seen.push(value);
      for (const key of Object.keys(value)) value[key] = link(value[key]);
      return value;
    }
    const run = Object.setPrototypeOf(link(data), Run.prototype);
    if (run.endless) Object.setPrototypeOf(run.endless, Endless.prototype);
    // Old snapshots referenced discarded damage labels. Reset them after resolving $ref links.
    for (const enemy of run.mobs) delete enemy.readout;
    run.sfx = sfx;
    return run;
  }
  nextStage() {
    this.stage++;
    this.theme = stages[this.stage - 1];
    const { rooms, start } = newFloor();
    this.rooms = rooms;
    this.stageClear = false;
    this.lootLog = [];
    this.reward = null;
    this.enter(start);
    if (this.stage > 1) this.heal(35);
  }
  startEndless() {
    if (!this.stageClear || this.bosses !== stages.length || this.endless) return;
    this.stageClear = false;
    this.theme = endlessArena;
    this.rooms = [{ id: 0, type: 'endless', visited: true, cleared: false, dropped: true }];
    this.enter(0);
    for (const key of Object.keys(endlessUpgrades)) this.skills[key] = 0;
    this.xp = 0;
    this.levelDelay = 0;
    this.energy = 100;
    this.ready = true;
    this.p.hp = this.p.max;
    this.combo = this.streak = 0;
    this.lootLog = [];
    this.endless = new Endless(this);
    this.endless.wave(0);
    this.sfx('wave');
  }
  get exits() {
    return this.rooms.filter((room) => room && adjacent(room.id, this.room.id));
  }
  door(room) {
    const dx = (room.id % 3) - (this.room.id % 3),
      dy = Math.floor(room.id / 3) - Math.floor(this.room.id / 3);
    return {
      dx,
      dy,
      x: this.w / 2 + dx * (this.w / 2 - 46),
      y: dy === -1 && this.h >= this.w ? this.h * 0.125 : this.h / 2 + dy * (this.h / 2 - 76)
    };
  }
  travel(id) {
    if (!this.room.cleared || this.stageClear || !this.exits.some((r) => r.id === id)) return;
    for (const drop of this.drops) this.equip(drop.item);
    this.drops = [];
    this.enter(id, this.door(this.rooms[id]));
  }
  enter(id, via) {
    const room = (this.room = this.rooms[id]);
    if (!room.visited) this.explored++;
    room.seen = room.visited = true;
    for (const other of this.exits) other.seen = true;
    this.boss = null;
    this.mobs = [];
    this.shots = [];
    this.bolts = [];
    this.fx = [];
    this.blades = [];
    this.zones = [];
    this.deflectTime = 0;
    this.wave = 0;
    this.spawnTime = 0;
    this.roomTime = 0;
    this.banner = room.cleared ? 0 : 1.3;
    const p = this.p;
    p.x = via ? this.w / 2 - via.dx * (this.w / 2 - 176) : this.w / 2;
    p.y = via ? this.h / 2 - via.dy * (this.h / 2 - 176) : this.h / 2;
    p.dash = 0;
    p.inv = 1;
    p.cd = 0;
    if (via) {
      p.dx = via.dx;
      p.dy = via.dy;
      this.sfx('pick');
    }
    if (room.cleared) return;
    if (room.type === 'boss') {
      this.spawn('boss', { x: this.w / 2 + via.dx * this.w * 0.22, y: this.h / 2 + via.dy * this.h * 0.22 });
      this.sfx('wave');
      this.wave = 1;
      this.spawnTime = 3;
    } else if (room.type === 'battle' || room.type === 'elite') {
      this.pack();
    }
  }
  get wavesPerRoom() {
    return Math.max(3, this.stage - 3);
  }
  pack() {
    this.wave++;
    const elite = this.room.type === 'elite';
    const n = 7 + this.stage * 4 + (elite ? 4 : 0) + this.wave + (this.wave >= 4 ? 12 : 0);
    for (let i = 0; i < n; i++) {
      let pos = offset(this.p, (i * TAU) / n, 230 + Math.random() * 115);
      if (pos.x < 32 || pos.x > this.w - 32 || pos.y < 52 || pos.y > this.h - 45) pos = null;
      const r = Math.random();
      this.spawn(
        this.stage >= 2 && r < 0.08
          ? 'witch'
          : (this.stage > 1 || elite || this.wave > 1) && r < 0.23
            ? 'brute'
            : r < 0.46
              ? 'bat'
              : 'imp',
        pos
      );
    }
    if (elite && this.wave === 2) this.spawn('knight');
    if (this.wave >= 4) {
      this.wall(this.wave !== 5, this.wave === 6);
      if (elite && this.wave === this.wavesPerRoom) this.spawn('knight');
    }
    this.spawnTime = 3.4 - this.stage * 0.13;
  }
  drop(p, source) {
    // Drops follow the current region. Bosses fill weak slots first.
    const r = Math.random(),
      tier = this.theme.rank;
    let rank = Math.max(0, tier - 1);
    if (source === 'mob') {
      rank = Math.min(2, r < 0.27 ? tier : rank);
    } else if (source === 'boss') {
      rank = tier;
    } else if (r < 0.55) {
      rank = tier;
    }
    if ((source === 'elite' || source === 'chest') && this.stage % 2 === 0 && r < 0.12)
      rank = Math.min(4, tier + 1);
    let slot = Math.floor(Math.random() * 3);
    if (source === 'boss') {
      const lowest = Math.min(...this.gear.map((item) => item?.rank ?? -1));
      const slots = [0, 1, 2].filter((i) => (this.gear[i]?.rank ?? -1) === lowest);
      slot = slots[Math.floor(Math.random() * slots.length)];
      rank = Math.min(4, Math.max(rank, lowest + 1));
    }
    const item = itemInfo(slot, rank);
    this.drops.push({ x: p.x, y: p.y, item, age: 0 });
    this.burst(p, item.color, 14);
    if (source === 'boss') this.reward = item;
  }
  equip(item) {
    const old = this.gear[item.slot];
    const better = !old || old.rank < item.rank;
    if (better) {
      this.gear[item.slot] = item;
      if (item.slot === 1) {
        const inc = item.value - (old?.value ?? 0);
        this.p.max += inc;
        this.p.hp += inc;
      }
    } else this.heal(8);
    const text = item.quality + ' · ' + item.name + (better ? '  ' + item.bonus : '  转化为治疗');
    this.lootLog.unshift({ text, color: item.color, left: better ? 3 : 1.35 });
    this.lootLog.length = Math.min(this.lootLog.length, 3);
    this.sfx(better ? 'level' : 'pick');
    if (better) this.effect('ring', this.p, 0.35, item.color, 85);
  }
  collect(dt) {
    for (const note of this.lootLog) note.left -= dt;
    this.lootLog = this.lootLog.filter((note) => note.left > 0);
    this.drops = this.drops.filter((drop) => {
      drop.age += dt;
      if (drop.age < 0.35) return true;
      const d = dist(this.p, drop);
      if (d < 65 || drop.age > 2.2 || (this.stageClear && drop.age > 0.95)) {
        this.equip(drop.item);
        return false;
      }
      if (d < 190 || drop.age > 1.15) {
        drop.x += (this.p.x - drop.x) * dt * 10;
        drop.y += (this.p.y - drop.y) * dt * 10;
      }
      return true;
    });
  }
  explore(dt, x, y) {
    this.collect(dt);
    const room = this.room;
    if (room.cleared) {
      for (const target of this.exits) {
        const door = this.door(target);
        const near =
          door.dy === -1 ? this.p.y < door.y + 58 && Math.abs(this.p.x - door.x) < 65 : dist(this.p, door) < 65;
        if (this.roomTime > 0.45 && near && door.dx * x + door.dy * y > 0) {
          this.travel(target.id);
          return;
        }
      }
      return;
    }
    if (room.type === 'spring' || room.type === 'chest') {
      const center = { x: this.w / 2, y: this.h / 2 };
      if (dist(this.p, center) > 85) return;
      if (room.type === 'spring') {
        this.heal(65);
        this.energy = 100;
        this.effect('ring', center, 0.65, '#60ffaa', 185);
        this.sfx('ready');
      } else this.drop(center, 'chest');
    } else if (room.type === 'boss') {
      if (this.boss.hp > 0) return;
      this.stageClear = true;
      this.mobs = [];
      this.shots = [];
      this.zones = [];
      this.bolts = [];
      this.bosses++;
      this.clearTime = 0;
    } else if (this.wave < this.wavesPerRoom || this.mobs.length) return;
    room.cleared = true;
    this.clearedRooms++;
    this.roomTime = 0;
    this.shots = [];
    this.zones = [];
    this.sfx('pick');
  }
  get need() {
    if (this.endless) return 192 + 10 * this.endless.levels;
    return this.level >= 35 ? Infinity : 9 + 8 * (this.level - 1);
  }
  get dashCD() {
    return 1.75 * Math.pow(0.8, this.skills.shadow);
  }
  get score() {
    return (
      this.kills * 10 +
      this.bosses * 1000 +
      this.explored * 120 +
      this.bestCombo * 5 +
      (this.bosses === stages.length ? 3000 : 0) +
      (this.endless?.bosses ?? 0) * 1500
    );
  }
  choices() {
    const pool = Object.keys(this.skills).filter((k) => this.skills[k] < upgrades[k][4]);
    const picks = [];
    if (this.endless) {
      const special = pool.filter((k) => endlessUpgrades[k]);
      const key = special[Math.floor(Math.random() * special.length)];
      picks.push(key);
      pool.splice(pool.indexOf(key), 1);
    }
    while (picks.length < (this.endless ? 4 : 3))
      picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return picks;
  }
  upgrade(key) {
    this.xp -= this.need;
    this.level++;
    this.skills[key]++;
    const ability = milestones.find((m) => m.level === this.level);
    if (ability) {
      this.effect('ring', this.p, 0.5, ability.color, 240);
      this.burst(this.p, ability.color, 24);
      this.sfx('level');
    }
    const unlock = pairs.find(
      ([a, b]) => [a, b].includes(key) && this.skills[key] === 2 && this.skills[a] >= 2 && this.skills[b] >= 2
    );
    if (unlock)
      this.effect('text', { x: this.w / 2, y: this.h * 0.39 }, 1.6, '#ffcf64', 25, { text: '觉醒 · ' + unlock[2] });
    if (key === 'vitality') {
      this.p.max += 25;
      this.heal(45);
    }
    this.endless?.onUpgrade(key);
    this.p.inv = Math.max(this.p.inv, 0.65);
    this.effect('ring', this.p, 0.42, '#ffdb7b', 125);
    this.sfx('pick');
  }
  spawn(type, pos, form = this.theme) {
    const [max, speed, r, dmg, color] = enemies[type];
    if (!pos) {
      const side = Math.floor(Math.random() * 4);
      pos =
        side < 2
          ? { x: side ? this.w - 35 : 35, y: 65 + Math.random() * (this.h - 130) }
          : { x: 55 + Math.random() * (this.w - 110), y: side === 2 ? 52 : this.h - 45 };
      if (dist(pos, this.p) < 200) {
        pos.x = this.w - pos.x;
        pos.y = this.h - pos.y;
      }
    }
    const hp = type === 'boss' ? form.hp : max * this.theme.strength * (this.endless?.foeHealth ?? 1);

    const e = {
      ...pos,
      type,
      r,
      dmg: type === 'boss' ? 14 + 2 * this.stage : dmg + Math.floor(this.stage / 3),
      color,
      hp,
      max: hp,
      speed: speed * (1 + 0.055 * (this.stage - 1) + Math.min(0.82, (this.endless?.round ?? 0) * 0.07)),
      cd: type === 'boss' ? 0.54 : 1 + Math.random(),
      phase: Math.random() * TAU,
      age: 0,
      freeze: 0,
      hit: 0,
      orbitCD: 0,
      pushX: 0,
      pushY: 0,
      step: 0,
      charge: 0
    };
    this.mobs.push(e);
    if (type === 'boss') {
      e.form = form;
      this.boss ??= e;
    }
    return e;
  }
  effect(kind, p, life, color, r = 0, extra = {}) {
    const fx = { kind, x: p.x, y: p.y, life, left: life, color, r, ...extra };
    this.fx.push(fx);
    return fx;
  }
  burst(p, color, num = 8) {
    num = Math.min(num, 480 - this.fx.length);
    for (let i = 0; i < num; i++) {
      const a = Math.random() * TAU,
        v = 50 + Math.random() * 190;
      this.effect('spark', p, 0.15 + Math.random() * 0.28, i % 4 ? color : '#fff4b5', 2 + Math.random() * 4, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v
      });
    }
  }
  heal(n) {
    if (this.p.hp >= this.p.max) return;
    this.p.hp = Math.min(this.p.max, this.p.hp + n);
    this.effect('text', this.p, 0.72, '#68ffa6', 22, { text: '+' + n });
  }
  hurt(n) {
    if (this.p.inv > 0) return;
    if (this.endless) {
      if (this.skills.ward && this.endless.ward <= 0) {
        this.endless.ward = 14 - 2 * this.skills.ward;
        this.p.inv = 0.7;
        this.effect('ring', this.p, 0.34, '#72fcff', 130);
        this.effect('text', this.p, 0.6, '#9affff', 20, { text: '格挡' });
        this.sfx('parry');
        return;
      }
      n = Math.round(n * this.endless.foeDamage);
    }
    this.p.hp = Math.max(0, this.p.hp - n);
    this.combo = 0;
    this.p.inv = 0.78;
    this.shake = 8;
    this.flash = 0.34;
    this.sfx('hurt');
    this.effect('text', this.p, 0.7, '#ff5e54', 28, { text: '−' + n });
    if (!this.p.hp) this.result = 'lost';
  }
  hit(e, damage, forceCrit = false) {
    if (e.hp <= 0 || e.age < 0.4) return;
    const crit = forceCrit || Math.random() < 0.07 + 0.15 * this.skills.crit;
    const n = Math.round(
      damage *
        (1 + (this.gear[0]?.value ?? 0) / 100) *
        (1 + 0.28 * this.skills.power) *
        (1 + 0.18 * (this.skills.fury ?? 0)) *
        (crit ? 3 + 0.6 * (this.skills.edge ?? 0) : 1) *
        (this.endless?.awakened ? 1.5 : 1) *
        (e.guards?.some((g) => g.hp > 0) ? 0.25 : 1)
    );
    e.hp -= n;
    e.hit = 0.065;
    // Merge simultaneous hits to keep the target visible in late-game volleys.
    if (!e.readout || e.readout.left < 0.32) {
      e.readout = this.effect('text', e, 0.47, '#fff1ce', 16, {
        total: 0,
        x: e.x + Math.random() * 44 - 22,
        y: e.type === 'boss' ? Math.max(45, e.y - 45) : e.y
      });
    }
    const f = e.readout;
    f.total += n;
    if (crit) {
      f.color = '#ffda52';
      f.r = 25;
    }
    f.text = f.total + (f.r === 25 ? '!' : '');
    if (e.type === 'boss' && e.hp > 0 && e.hp <= e.max * 0.5 && !e.enraged) {
      e.enraged = true;
      if (e.form.skin === 'boss') {
        this.effect('text', { x: this.w / 2, y: this.h * 0.34 }, 1.45, '#ff7762', 29, {
          text: '赤月降临 · 影卫集结'
        });
        for (let i = 0; i < 28; i++) this.spawn(i % 14 === 0 ? 'knight' : i % 3 ? 'imp' : 'bat');
      }
      this.sfx('wave');
      this.effect('ring', e, 0.4, e.form.color, 140);
      // The second phase starts with a telegraphed strike around the player.
      this.mark(this.p, 1, 87);
      const count = Math.min(8, 2 + this.stage);
      for (let i = 0; i < count; i++) {
        const pos = offset(this.p, (i * TAU) / count, 214);
        this.zones.push({ ...pos, r: 74, left: 1.15 });
      }
    }
    if (e.hp > 0) {
      this.burst(e, '#ffaa44', 3);
      return;
    }
    this.kills++;
    this.combo++;
    this.streak = 2.25;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (this.xp < this.need) this.levelDelay = 0.39;
    if (this.endless || this.level < 35)
      this.xp += e.type === 'knight' ? 8 : e.type === 'boss' ? (this.endless ? 90 : 35) : 1;
    if (this.endless && this.combo >= 50 && this.combo % 2 === 0) this.xp++;
    this.energy = Math.min(100, this.energy + 3);
    if (this.energy === 100 && !this.ready) {
      this.ready = true;
      this.sfx('ready');
    }
    if (this.skills.leech && this.kills % 10 === 0) this.heal(3 * this.skills.leech);
    this.burst(e, e.color, 11);
    this.effect('soul', e, 0.4, '#72efff');
    this.sfx('kill');
    if (e.type === 'boss') {
      this.drop(e, 'boss');
      if (this.endless) {
        this.endless.bosses++;
        this.boss = this.mobs.find((m) => m.type === 'boss' && m.hp > 0) ?? null;
        this.heal(35);
        this.endless.announce(e.form.boss + ' 已击败 · 经验 +90');
      }
      this.shake = 14;
      this.burst(e, '#ff4028', 90);
      this.effect('ring', e, 0.7, '#ff4423', 365);
      this.sfx('nova');
    } else if (
      !this.boss &&
      e.type !== 'knight' &&
      !this.room.dropped &&
      (Math.random() < 0.025 ||
        (this.room.type === 'battle' && this.wave === this.wavesPerRoom && !this.mobs.some((m) => m.hp > 0)))
    ) {
      this.drop(e, 'mob');
      this.room.dropped = true;
    }
    if (e.type === 'knight') {
      if (!this.boss && !this.endless) this.drop(e, 'elite');
      this.heal(15);
      this.shake = 7;
      this.sfx('boom');
    }
    if (Math.random() < 0.3 * this.skills.blast) {
      this.effect('ring', e, 0.3, '#ff652f', 111, { chain: true });
      this.burst(e, '#ff7718');
      this.sfx('boom');
      for (const other of this.mobs) if (other.hp > 0 && dist(e, other) < 111) this.hit(other, 33);
    }
  }
  dash(x, y) {
    const p = this.p;
    if (p.cd > 0) return;
    const d = Math.hypot(x, y);
    if (d) {
      p.dx = x / d;
      p.dy = y / d;
    }
    p.dash = 0.16;
    p.cd = this.dashCD;
    p.inv = Math.max(0.36, p.inv);
    this.shake = 4;
    this.sfx('dash');
    this.endless?.lightning();
    for (const e of this.mobs) e.dashed = false;
    this.effect('ring', p, 0.2, '#fff1a9', 67);
  }
  nova() {
    if (this.energy < 100) return;
    this.energy = this.level >= 25 ? 50 : 0;
    if (this.level >= 25) this.storm();
    this.ready = false;
    this.shake = 13;
    this.hitStop = 0.065;
    this.sfx('nova');
    this.p.inv = Math.max(this.p.inv, this.endless ? 0.65 : 1.1);
    this.shots.length = 0;
    this.effect('ring', this.p, 0.74, '#ff4e23', Math.hypot(this.w, this.h));
    this.effect('ring', this.p, 0.42, '#ffefac', 455);
    this.effect('text', { x: this.w / 2, y: this.h * 0.37 }, 0.9, '#ffb658', 32, { text: '◆  涅 槃  ◆' });
    this.burst(this.p, '#ff721e', 45);
    for (const e of this.mobs) this.hit(e, 255 * (1 + 0.55 * (this.skills.surge ?? 0)));
    this.levelDelay = 0.65;
  }
  nearest(from, excluded = null, limit = Infinity) {
    let target;
    limit *= limit;
    for (const e of this.mobs) {
      if (e.hp <= 0 || e.age < 0.4 || excluded?.includes(e)) continue;
      const d = distance2(from, e);
      if (d < limit) {
        limit = d;
        target = e;
      }
    }
    return target;
  }
  knock(e, force) {
    if (this.level < 5 || e.type === 'boss' || e.hp <= 0 || e.age < 0.4) return;
    const a = angle(this.p, e),
      scale = e.type === 'knight' ? 0.28 : e.type === 'brute' ? 0.66 : 1;
    e.pushX = Math.cos(a) * force * scale;
    e.pushY = Math.sin(a) * force * scale;
  }
  sword(from, a, kind = 'blade', target = null) {
    const speed = kind === 'blade' ? 735 : 920;
    this.bolts.push({
      x: from.x,
      y: from.y,
      a,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      kind,
      target,
      windup: kind === 'storm' ? 0.14 : 0,
      hits: [],
      blocks: kind === 'blade' ? (this.level >= 15 ? 2 : this.level >= 10 ? 1 : 0) : 0
    });
  }
  storm() {
    const targets = this.mobs.filter((e) => e.hp > 0 && e.age >= 0.4);
    if (!targets.length) return;
    this.storms++;
    for (let i = 0; i < 24; i++) {
      const a = (i * TAU) / 24,
        origin = offset(this.p, a, 46);
      this.sword(origin, a, 'storm', targets[i % targets.length]);
    }
    this.effect('ring', this.p, 0.38, '#ffcf52', 190);
    this.sfx('storm');
    this.shake = Math.max(this.shake, 4);
  }
  parry(b, dt) {
    // Closest point of the two moving projectiles during this simulation step.
    for (const shot of this.shots) {
      if (shot.dead) continue;
      const dx = shot.x - b.x,
        dy = shot.y - b.y;
      if (Math.abs(dx) > 42 || Math.abs(dy) > 42) continue;
      const vx = shot.vx - b.vx,
        vy = shot.vy - b.vy;
      const speed2 = vx * vx + vy * vy;
      const t = speed2 ? clamp(-(dx * vx + dy * vy) / speed2, 0, dt) : 0;
      if ((dx + t * vx) ** 2 + (dy + t * vy) ** 2 > 17 ** 2) continue;
      shot.dead = true;
      this.deflected++;
      this.deflectChain = this.deflectTime > 0 ? this.deflectChain + 1 : 1;
      this.deflectTime = 1.5;
      this.sfx('parry');
      this.burst(shot, '#64ffed', 5);
      this.effect('parry', shot, 0.19, '#80ffff', 31);
      if (this.level >= 15) {
        const target = this.nearest(shot);
        if (target) this.sword(shot, angle(shot, target), 'echo', target);
      }
      if (--b.blocks === 0) break;
    }
  }
  attack(dt) {
    const { p, skills: s } = this,
      rate = (1 + 0.3 * s.haste) * (1 + (this.gear[2]?.value ?? 0) / 100);
    this.swing -= dt * rate;
    this.fireTime -= dt * rate;
    this.arc -= dt;
    this.frost -= dt;
    const near = this.nearest(p);
    this.endless?.attack(dt, near);
    if (this.level >= 20 && near) {
      this.stormCD -= dt;
      if (this.stormCD <= 0) {
        this.storm();
        this.stormCD = 4;
      }
    }
    if (near && this.fireTime <= 0) {
      const center = angle(p, near);
      this.volleyCount++;
      const fan = s.split >= 2 && s.blast >= 2 && this.volleyCount % 4 === 0;
      for (let i = 0; i <= s.split + (fan ? 14 : 0); i++) {
        const a =
          i > s.split ? center + ((i - s.split) * TAU) / 14 : center + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.19;
        this.sword(p, a);
      }
      this.fireTime = 0.315;
      this.sfx('shoot');
    }
    if (near && this.swing <= 0 && dist(near, p) < 119 + near.r) {
      const a = angle(p, near);
      p.face = Math.cos(a) > 0 ? 1 : -1;
      this.effect('slash', p, 0.22, '#ff5d30', 143, { a });
      if (this.level >= 5) this.effect('slash', p, 0.17, '#ffad42', 155, { a: a + Math.PI });
      this.swing = 0.93;
      this.shake = Math.max(this.shake, 2.5);
      this.sfx('slash');
      for (const e of this.mobs)
        if (dist(e, p) < 145 + e.r) {
          this.hit(e, 46);
          this.knock(e, 850);
        }
    }
    if (s.arc && this.arc <= 0 && near) {
      let prev = p,
        next = near;
      const chain = [];
      const storm = s.arc >= 2 && s.crit >= 2;
      while (next && chain.length < 2 + s.arc * 2 + (storm ? 4 : 0)) {
        chain.push(next);
        this.effect('bolt', prev, 0.2, '#8edfff', 0, { tx: next.x, ty: next.y });
        this.hit(next, 37 + 5 * s.arc, storm);
        prev = next;
        next = this.nearest(prev, chain, 310);
      }
      this.arc = 1.95;
      this.sfx('zap');
    }
    if (s.frost && this.frost <= 0 && near && dist(near, p) < 205 + s.frost * 50) {
      const r = 205 + s.frost * 50;
      this.effect('ring', p, 0.48, '#76edff', r);
      for (const e of this.mobs)
        if (dist(e, p) < r) {
          e.freeze = e.type === 'boss' ? 0.3 : 1.45;
          this.hit(e, 27 + s.frost * 9);
        }
      this.frost = 4.2;
      this.sfx('zap');
    }
    this.blades = [];
    const ice = s.orbit >= 2 && s.frost >= 2,
      count = s.orbit * (ice ? 2 : 1);
    for (let i = 0; i < count; i++) {
      const a = this.t * 4.2 + (i * TAU) / count,
        b = offset(p, a, 108);
      this.blades.push({ ...b, a, ice });
      for (const e of this.mobs)
        if (e.orbitCD <= 0 && dist(e, b) < e.r + 25) {
          this.hit(e, 44);
          e.orbitCD = 0.22;
          if (ice && e.type !== 'boss') e.freeze = 0.65;
        }
    }
    for (const b of this.bolts) {
      if (b.windup > 0) {
        b.windup -= dt;
        b.x = clamp(b.x + b.vx * dt * 0.65, 8, this.w - 8);
        b.y = clamp(b.y + b.vy * dt * 0.65, 8, this.h - 8);
        continue;
      }
      if (b.target) {
        if (b.target.hp <= 0) b.target = this.nearest(b, b.hits);
        if (b.target) {
          b.a = angle(b, b.target);
          b.vx = Math.cos(b.a) * 920;
          b.vy = Math.sin(b.a) * 920;
        }
      }
      if (b.blocks) this.parry(b, dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      for (const e of this.mobs) {
        if (e.hp <= 0 || e.age < 0.4 || distance2(b, e) > (e.r + 10) ** 2 || b.hits.includes(e)) continue;
        const base =
          b.kind === 'echo'
            ? 64
            : b.kind === 'spirit'
              ? 70
              : b.kind === 'storm'
                ? 39 * (1 + 0.55 * (s.surge ?? 0))
                : 23 * (1 + s.pierce * 0.15);
        this.hit(e, base);
        if (b.target === e) b.target = null;
        b.hits.push(e);
        if (b.hits.length >= (b.kind === 'blade' ? 2 + s.pierce * 2 : 2)) {
          b.dead = true;
          break;
        }
      }
    }
    this.bolts = this.bolts.filter((b) => !b.dead && b.x >= 0 && b.x <= this.w && b.y >= 0 && b.y <= this.h);
  }
  volley(e, n, speed, a) {
    for (let i = 0; i < n; i++) {
      const dir = a + (i * TAU) / n;
      this.shots.push({ ...offset(e, dir, e.r * 0.68), vx: Math.cos(dir) * speed, vy: Math.sin(dir) * speed });
    }
    this.sfx('volley');
  }
  charge(e, a, cooldown) {
    e.aim = a;
    e.charge = 1.04;
    e.cd = cooldown;
  }
  // A fan is aimed at the player. Rings and walls deliberately leave gaps for dodging.
  fan(e, a, n, step, speed) {
    for (let i = 0; i < n; i++) this.volley(e, 1, speed, a + (i - (n - 1) / 2) * step);
  }
  wall(horizontal, reverse) {
    const gap = horizontal ? this.p.y : this.p.x;
    const size = horizontal ? this.h : this.w;
    for (let d = 30; d < size; d += 44) {
      if (Math.abs(d - gap) < 53) continue;
      const speed = reverse ? -240 : 240;
      this.shots.push(
        horizontal
          ? { x: reverse ? this.w : 0, y: d, vx: speed, vy: 0 }
          : { x: d, y: reverse ? this.h : 0, vx: 0, vy: speed }
      );
    }
    this.sfx('volley');
  }
  bossAttack(e, a) {
    const rage = e.enraged,
      step = e.step++,
      odd = step % 2;
    e.cd = rage ? 1.05 : 1.46;
    switch (e.form.skin) {
      case 'sentinel':
        if (odd) this.mark(this.p, rage ? 4 : 2, 98);
        else this.charge(e, a, 2.1);
        break;
      case 'tree':
        if (odd) this.mark(this.p, rage ? 5 : 3, 76);
        else this.fan(e, a, rage ? 9 : 5, 0.24, 188);
        break;
      case 'queen':
        if (step % 3 === 2) this.mark(this.p, 4, 79);
        else this.volley(e, rage ? 20 : 14, odd ? 145 : 195, a + step * 0.26);
        break;
      case 'priest':
        this.volley(e, 10, 165, step * 0.39);
        this.fan(e, a, rage ? 7 : 3, 0.18, 275);
        break;
      case 'crab':
        if (odd) this.charge(e, a, 1.8);
        else this.wall(true, step % 4 === 2);
        break;
      case 'eagle':
        this.wall(!!odd, step % 4 >= 2);
        if (rage || odd) this.mark(this.p, 3, 70);
        break;
      case 'golem':
        if (odd) this.charge(e, a, 1.65);
        else {
          this.mark(this.p, 1, 76);
          for (let i = 0; i < 8; i++)
            this.zones.push({ ...offset(this.p, a + (i * Math.PI) / 2, i < 4 ? 125 : 250), r: 69, left: 1.15 });
          this.volley(e, rage ? 24 : 18, 170, a);
        }
        break;
      case 'eye':
        e.cd = rage ? 0.56 : 0.78;
        this.volley(e, 14, 178, step * 0.19);
        if (step % 3 === 2) this.fan(e, a, 7, 0.14, 295);
        break;
      case 'boss':
        if (step % 4 === 0) this.volley(e, rage ? 32 : 24, 218, a);
        if (step % 4 === 1) {
          this.mark(this.p, 6, 82);
          this.wall(!!(step % 8 > 4), rage);
        }
        if (step % 4 === 2) this.charge(e, a, 1.64);
        if (step % 4 === 3) {
          this.volley(e, 20, 158, step * 0.25);
          this.fan(e, a, 9, 0.2, 295);
        }
        if (e.hp < e.max * 0.25) this.volley(e, 16, 186, step * 0.51);
        break;
    }
  }
  enemyTurn(dt) {
    const { p, mobs } = this;
    for (let i = 0; i < mobs.length; i++) {
      const e = mobs[i];
      e.age += dt;
      e.hit -= dt;
      e.freeze -= dt;
      e.orbitCD -= dt;
      if (e.pushX || e.pushY) {
        e.x = clamp(e.x + e.pushX * dt, 25, this.w - 25);
        e.y = clamp(e.y + e.pushY * dt, 35, this.h - 30);
        e.pushX *= 0.84;
        e.pushY *= 0.84;
        if (Math.abs(e.pushX) + Math.abs(e.pushY) < 4) e.pushX = e.pushY = 0;
      }
      if (e.hp <= 0 || e.age < 0.47 || e.freeze > 0) continue;
      const d = dist(e, p),
        a = angle(e, p);
      let speed = e.speed,
        dir = a;
      e.cd -= dt;
      if (e.type === 'witch') {
        if (d < 295) speed = d < 170 ? -speed * 0.65 : 0;
        if (e.cd <= 0) {
          this.volley(e, this.stage >= 6 ? 6 : 1, 205, a);
          e.cd = 2.65;
        }
      }
      if (e.type === 'bat') dir += 0.39 * Math.sin(this.t * 6 + e.phase);
      if (e.type === 'boss' || e.type === 'knight') {
        const boss = e.type === 'boss';
        if (boss) this.endless?.special(e, dt);
        if (e.cd <= 0) {
          if (boss) this.bossAttack(e, a);
          else this.charge(e, a, 3.7);
        }
        if (e.charge > 0) {
          e.charge -= dt;
          dir = e.aim;
          speed = e.charge > 0.35 ? 0 : 880;
        }
      }
      e.x += Math.cos(dir) * speed * dt;
      e.y += Math.sin(dir) * speed * dt;
      // Soft separation keeps the silhouettes readable in dense waves.
      for (let j = 0; j < i; j++) {
        const o = mobs[j],
          dx = e.x - o.x,
          dy = e.y - o.y,
          min = (e.r + o.r) * 0.91;
        if (Math.abs(dx) >= min || Math.abs(dy) >= min) continue;
        const gap = Math.hypot(dx, dy) || 1;
        if (gap < min) {
          const push = ((min - gap) / gap) * 0.24;
          e.x += dx * push;
          e.y += dy * push;
          o.x -= dx * push;
          o.y -= dy * push;
        }
      }
      e.x = clamp(e.x, 25, this.w - 25);
      e.y = clamp(e.y, 35, this.h - 30);
      if (dist(e, p) < e.r + 12) this.hurt(e.dmg);
      if (this.result) return;
    }
    for (const b of this.shots) {
      if (b.dead) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (dist(b, p) < 18) {
        this.hurt(this.boss ? 16 : 12);
        b.dead = true;
      }
    }
    this.shots = this.shots.filter((b) => !b.dead && b.x > 0 && b.x < this.w && b.y > 0 && b.y < this.h);
    for (const z of this.zones) {
      z.left -= dt;
      if (z.left <= 0) {
        this.effect('ring', z, 0.26, '#ff2148', z.r);
        this.burst(z, '#ff2a3d', 14);
        if (dist(p, z) < z.r) this.hurt(21);
        this.sfx('boom');
      }
    }
    this.zones = this.zones.filter((z) => z.left > 0);
  }
  mark(p, count, r) {
    for (let i = 0; i < count; i++) {
      const pos = i ? offset(p, i * 2.4, 130 + Math.random() * 130) : p;
      this.zones.push({ x: pos.x, y: pos.y, r, left: 1.15 });
    }
  }
  waves(dt) {
    this.roomTime += dt;
    if (this.endless) return this.endless.wave(dt);
    if (this.room.cleared || !this.wave) return;
    this.spawnTime -= dt;
    if (this.boss) {
      if (this.boss.hp > 0 && this.spawnTime <= 0 && this.mobs.length < 25) {
        for (let i = 0; i < 2 + this.stage; i++) this.spawn(i % 2 ? 'bat' : 'imp');
        this.spawnTime = 3;
      }
    } else if (this.wave < this.wavesPerRoom && (this.spawnTime <= 0 || !this.mobs.length)) this.pack();
  }
  effects(dt) {
    this.shake = Math.max(0, this.shake - dt * 32);
    this.flash = Math.max(0, this.flash - dt);
    let live = 0;
    for (const f of this.fx) {
      f.left -= dt;
      if (f.left > 0) this.fx[live++] = f;
    }
    this.fx.length = live;
    if (live > 650) this.fx.splice(0, live - 650);
  }
  tick(dt, x, y) {
    if (this.result) return;
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return;
    }
    this.t += dt;
    this.streak -= dt;
    this.deflectTime -= dt;
    this.banner -= dt;
    this.levelDelay -= dt;
    if (this.streak <= 0) this.combo = 0;
    this.effects(dt);
    if (this.stageClear) {
      this.clearTime += dt;
      this.collect(dt);
      return;
    }
    this.waves(dt);
    const p = this.p,
      d = Math.hypot(x, y);
    p.inv -= dt;
    p.cd = Math.max(0, p.cd - dt);
    if (p.dash > 0) {
      const travel = 1020 * Math.min(dt, p.dash);
      this.effect('ghost', p, 0.18, '#ff352a', 0, { face: p.face, heir: this.endless?.awakened });
      p.x += p.dx * travel;
      p.y += p.dy * travel;
      p.dash -= dt;
      for (const e of this.mobs)
        if (!e.dashed && dist(e, p) < e.r + 45) {
          this.hit(e, 80 * (1 + 0.8 * this.skills.shadow));
          this.knock(e, 1280);
          e.dashed = true;
        }
      if (p.dash <= 0) this.effect('slash', p, 0.19, '#ffcb55', 79, { a: Math.atan2(p.dy, p.dx) });
    } else if (d) {
      p.dx = x / d;
      p.dy = y / d;
      if (x) p.face = Math.sign(x);
      p.x += p.dx * dt * 225;
      p.y += p.dy * dt * 225;
    }
    p.moving = d > 0;
    p.x = clamp(p.x, 42, this.w - 42);
    p.y = clamp(p.y, 80, this.h - 77);
    this.attack(dt);
    this.mobs = this.mobs.filter((e) => e.hp > 0);
    if (this.endless) this.collect(dt);
    else this.explore(dt, x, y);
    if (!this.stageClear) this.enemyTurn(dt);
  }
}
