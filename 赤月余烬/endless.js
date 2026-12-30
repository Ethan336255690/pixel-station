const endlessUpgrades = {
  meteor: ['陨星雨', '每 3 秒召来陨星，每级多 1 颗，优先锁定首领', 'star', '#ffa45b', 4],
  ward: ['星辉护盾', '抵挡一次伤害，12 秒后恢复，每次升级再缩短 2 秒', 'armor', '#79f1ff', 4],
  familiar: ['剑灵随行', '增加一位剑灵，持续发射追踪飞剑', 'swords', '#c0a0ff', 3],
  thunder: ['踏雷破阵', '冲刺时每级追加一道连锁雷击，优先攻击首领', 'bolt', '#83bfff', 3],
  fury: ['燃血战意', '全伤害增幅 +18%', 'fire', '#ff785d', Infinity],
  heart: ['龙血之心', '生命上限 +32，立即回复 48 点', 'heart', '#6ce99b', Infinity],
  edge: ['极夜锋芒', '暴击伤害倍率 +0.6', 'gem', '#f9a5ff', Infinity],
  surge: ['风暴共鸣', '天剑风暴和涅槃的伤害增幅 +55%', 'moon', '#ffce63', Infinity]
};
const bossInterval = 30;
const curses = [
  ['血契', '击杀两名牵线护卫，解除首领减伤'],
  ['星坠', '连续陨击，离开脚下的红圈'],
  ['潮汐', '弹墙交替扫过，寻找空隙'],
  ['镜域', '对侧镜像也会发射扇形弹幕']
];
const endlessArena = { name: '永夜祭坛', floor: 'eclipse', strength: 7, color: '#ff395b', rank: 4 };
// A shuffle bag keeps the next preview stable across saves and avoids repeats at the seam.
function rotation(size, last) {
  const bag = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  if (bag[0] === last) [bag[0], bag[1]] = [bag[1], bag[0]];
  return bag;
}
class Endless {
  constructor(run) {
    this.run = run;
    this.baseLevel = run.level;
    this.bosses = 0;
    this.round = 0;
    this.lords = rotation(stages.length);
    this.hexes = rotation(curses.length);
    this.awakened = false;
    this.ward = 0;
    this.meteorCD = 0;
    this.meteors = [];
    this.sprites = [];
    this.spiritCD = 0;
    this.moonCD = 0;
    this.notice = '永夜祭坛 · 无尽降临';
    this.noticeTime = 2;
  }
  get levels() {
    return this.run.level - this.baseLevel;
  }
  get nextBoss() {
    return clamp((this.round + 1) * bossInterval - this.run.roomTime, 0, bossInterval);
  }
  get foeHealth() {
    return 1 + 0.24 * this.round + 0.032 * this.round ** 2;
  }
  get foeDamage() {
    return 1 + 0.14 * this.round + 0.006 * this.round ** 2;
  }
  get upcoming() {
    return stages[this.lords?.[0] ?? (2 + 5 * this.round) % stages.length];
  }
  get nextCurse() {
    return this.hexes?.[0] ?? this.round % curses.length;
  }
  announce(text) {
    this.notice = text;
    this.noticeTime = 2;
  }
  onUpgrade(key) {
    const r = this.run;
    if (key === 'heart') {
      r.p.max += 32;
      r.heal(48);
    }
    if (key === 'ward') this.ward = 0;
    if (!this.awakened && (this.levels >= 12 || (this.levels >= 8 && r.roomTime <= 75))) {
      this.awakened = true;
      r.p.hp = r.p.max;
      r.p.inv = 2.5;
      r.energy = 100;
      r.ready = true;
      r.stormCD = 0;
      r.sfx('awaken');
      r.effect('ring', r.p, 0.65, '#ff2553', 430);
      r.burst(r.p, '#ff4455', 46);
    } else if (!this.awakened && this.levels === 5) {
      this.announce('月光正在回应你的心跳…');
    }
  }
  wave(dt) {
    const r = this.run;
    this.noticeTime -= dt;
    this.ward = Math.max(0, this.ward - dt);
    if (this.nextBoss <= 1e-7) this.arrive();
    r.spawnTime -= dt;
    if (r.spawnTime > 0) return;
    r.wave++;
    const count = Math.min(106 - r.mobs.length, 24 + 2 * this.round, 44);
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count + r.wave * 0.71;
      const pos = offset(r.p, a, 280 + Math.random() * 190);
      const inside = pos.x > 36 && pos.y > 60 && pos.x < r.w - 36 && pos.y < r.h - 52;
      const pick = Math.random();
      const type =
        i === 0 && r.wave % 3 === 0
          ? 'knight'
          : pick < 0.1
            ? 'witch'
            : pick < 0.26
              ? 'brute'
              : pick < 0.53
                ? 'bat'
                : 'imp';
      r.spawn(type, inside ? pos : null);
    }
    if (r.wave % 5 === 0) r.wall(r.wave % 2 === 0, r.wave % 3 === 0);
    r.spawnTime = Math.max(1.05, 1.78 - this.round * 0.06);
  }
  arrive() {
    const r = this.run,
      form = this.upcoming,
      curse = this.nextCurse;
    this.lords?.shift();
    this.hexes?.shift();
    if (!this.lords?.length) this.lords = rotation(stages.length, stages.indexOf(form));
    if (!this.hexes?.length) this.hexes = rotation(curses.length, curse);
    this.round++;
    const lords = r.mobs.filter((m) => m.type === 'boss' && m.hp > 0);
    if (lords.length >= 3) {
      // A retreat grants no kills, experience or loot.
      const first = lords[0];
      first.hp = 0;
      for (const guard of first.guards || []) guard.hp = 0;
      r.mobs = r.mobs.filter((m) => m.hp > 0);
      r.boss = lords[1];
    }
    const pos = { x: r.w * (r.p.x > r.w / 2 ? 0.24 : 0.76), y: r.h * (r.p.y > r.h / 2 ? 0.32 : 0.68) };
    const e = r.spawn('boss', pos, form);
    e.curse = curse;
    e.max = e.hp = Math.round(140000 * (1 + 0.44 * this.round + 0.117 * this.round ** 2));
    e.special = 1.3;
    if (curse === 0) {
      e.guards = [-1, 1].map((sign) => {
        const guard = r.spawn('knight', { x: pos.x + sign * 98, y: pos.y });
        guard.hp = guard.max = Math.round(e.hp * 0.065);
        return guard;
      });
    }
    this.announce(curses[curse][1]);
    r.sfx('wave');
    r.effect('ring', e, 0.6, form.color, 170);
  }
  special(e, dt) {
    const r = this.run;
    e.special -= dt;
    if (e.special > 0) return;
    e.special = e.enraged ? 3 : 4.5;
    switch (e.curse) {
      case 1:
        r.mark(r.p, 4, 92);
        r.mark(offset(r.p, Math.atan2(r.p.dy, r.p.dx), 145), 1, 75);
        break;
      case 2:
        e.horizontal = !e.horizontal;
        r.wall(e.horizontal, e.step % 3 === 0);
        if (e.enraged) r.wall(!e.horizontal, e.step % 3 !== 0);
        break;
      case 3: {
        const mirror = { x: r.w - e.x, y: r.h - e.y, r: e.r };
        r.effect('mirror', mirror, 0.72, e.form.color, 0, { skin: e.form.skin });
        r.fan(mirror, angle(mirror, r.p), e.enraged ? 13 : 9, 0.22, 220);
        break;
      }
    }
  }
  lightning() {
    const r = this.run;
    for (let i = 0; i < r.skills.thunder; i++) {
      let from = r.p,
        target = r.boss || r.nearest(from);
      const hit = [];
      while (target && target.hp > 0 && hit.length < 5) {
        r.effect('bolt', from, 0.25, '#8bbaff', 0, { tx: target.x, ty: target.y });
        hit.push(target);
        r.hit(target, 130);
        from = target;
        target = r.nearest(from, hit, 380);
      }
    }
    if (r.skills.thunder) r.sfx('zap');
  }
  attack(dt, near) {
    const r = this.run,
      s = r.skills,
      p = r.p;
    this.meteorCD -= dt;
    this.spiritCD -= dt;
    this.moonCD -= dt;
    if (near && this.awakened && this.moonCD <= 0) {
      this.moonCD = 6;
      r.shots = [];
      r.effect('eclipse', p, 0.56, '#ff304d', Math.hypot(r.w, r.h) * 0.76);
      r.sfx('eclipse');
      r.shake = Math.max(6, r.shake);
      for (const e of r.mobs) r.hit(e, 325, true);
    }
    this.sprites = [];
    for (let i = 0; i < s.familiar; i++) {
      const a = r.t * 1.8 + (i * TAU) / s.familiar,
        pos = offset(p, a, 76);
      this.sprites.push(pos);
      if (near && this.spiritCD <= 0) {
        const target = r.nearest(pos);
        if (target) r.sword(pos, angle(pos, target), 'spirit', target);
      }
    }
    if (near && this.spiritCD <= 0) this.spiritCD = 0.24;
    if (near && s.meteor && this.meteorCD <= 0) {
      this.meteorCD = 3;
      const picked = [];
      for (let i = 0; i < s.meteor; i++) {
        const target = i === 0 && r.boss ? r.boss : r.nearest(p, picked) || near;
        picked.push(target);
        this.meteors.push({ x: target.x, y: target.y, left: 0.48 });
      }
    }
    for (const m of this.meteors) {
      m.left -= dt;
      if (m.left > 0) continue;
      r.effect('ring', m, 0.34, '#ff8747', 144);
      r.burst(m, '#ff9b36', 16);
      r.sfx('boom');
      for (const e of r.mobs) if (dist(m, e) < 144 + e.r) r.hit(e, 225);
    }
    this.meteors = this.meteors.filter((m) => m.left > 0);
  }
}
