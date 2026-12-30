(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const root = $('#game'),
    canvas = $('#world'),
    ctx = canvas.getContext('2d'),
    panel = $('#panel');
  const id = 'cinder-moon',
    storageKey = 'arcade:' + id + ':v1';
  const events = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: events.signal });
  const touch = matchMedia('(pointer:coarse)').matches;
  let state = 'menu',
    run,
    raf,
    previous = 0,
    accumulator = 0,
    selection = -1,
    picks = [],
    outro = 0;
  const clock = (t) => [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':');
  const drawIcon = (el, name) => (el.innerHTML = Art.icon(name));
  document.querySelectorAll('[data-icon]').forEach((el) => drawIcon(el, el.dataset.icon));
  let record = { games: 0, wins: 0, best: 0, kills: 0, combo: 0, muted: false, medals: {}, longest: 0 };
  const cloud = window.frameElement?.hasAttribute('data-arcade') && parent.Arcade;
  const archive = cloud && cloud.load(id);
  if (archive && archive.format !== 'cinder/1') {
    window.GameAPI = { id, loadError: '这份征战存档版本不兼容。' };
    return;
  }
  let pending = archive?.checkpoint;
  if (pending) {
    $('[data-action="start"]').lastChild.textContent = '继续征战';
  }
  try {
    if (cloud) {
      Object.assign(record, archive?.record);
      record.muted = localStorage.getItem(storageKey + ':mute') === '1';
    } else Object.assign(record, JSON.parse(localStorage.getItem(storageKey)));
  } catch {}
  function save() {
    if (cloud) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(record));
    } catch {}
  }

  const medals = [
    ['first', '初战告捷', '击败第一关首领', 'swords', 1, (r) => r.bosses],
    ['combo', '百人斩', '一次连斩达到 100', 'fire', 100, (r) => r.bestCombo],
    ['deflect', '弹幕克星', '一局用飞剑抵消 100 枚敌弹', 'dash', 100, (r) => r.deflected],
    ['legend', '金光闪闪', '同时穿戴三件传说装备', 'gem', 3, (r) => r.gear.filter((i) => i?.rank === 4).length],
    ['honest', '老实人', '同一局清完九关所有房间，包括宝箱与圣泉', 'chest', 72, (r) => r.clearedRooms],
    ['victory', '弑月者', '一局击败九位关卡首领', 'crown', 9, (r) => r.bosses],
    ['survive', '长夜未央', '在无尽模式生存 180 秒', 'star', 180, (r) => (r.endless ? Math.floor(r.roomTime) : 0)],
    ['hunt', '诸王终结者', '一局无尽挑战击败 5 位首领', 'skull', 5, (r) => r.endless?.bosses ?? 0],
    ['chain', '三重共鸣', '一局同时激活三套技能连携', 'bolt', 3,
      (r) => pairs.reduce((n, [a, b]) => n + Number(r.skills[a] >= 2 && r.skills[b] >= 2), 0)],
    ['swift', '疾火破晓', '在 7 分钟战斗时间内击败第九关首领', 'dash', 1,
      (r) => Number(r.bosses === stages.length && r.t - (r.endless ? r.roomTime : 0) <= 420)],
    ['triple', '三度斩月', '在三次独立征战中分别通关九关', 'cup', 3, () => record.wins],
    ['heir', '赤月之子', '唤醒体内的赤月之力', 'moon', 1, (r) => Number(!!r.endless?.awakened)]
  ];
  // Older saves only have evidence for wins and peak combo.
  if (record.wins) {
    record.medals.first = 1;
    record.medals.victory = 9;
  }
  record.medals.triple = Math.min(3, record.wins);
  record.medals.combo = Math.max(record.medals.combo || 0, Math.min(100, record.combo));
  const unlocked = () => medals.filter(([key, , , , goal]) => record.medals[key] >= goal);
  let toastUntil = 0,
    creditedKills = null;
  function medalCount() {
    $('#earned').textContent = unlocked().length + ' / ' + medals.length;
  }
  medalCount();
  function checkMedals() {
    const toast = $('#achievement'),
      earned = [];
    for (const [key, name, , , goal, read] of medals) {
      const previous = record.medals[key] || 0;
      if (previous >= goal) continue;
      const value = Math.min(goal, read(run));
      if (value <= previous) continue;
      record.medals[key] = value;
      if (value === goal) {
        earned.push(name);
        window.dispatchEvent(
          new CustomEvent('game:achievement', { detail: { id, achievementId: key, title: name } })
        );
      }
    }
    if (earned.length) {
      save();
      medalCount();
      sfx('medal');
      toast.innerHTML = Art.icon('cup') + '<span>成就达成</span>' + earned.join(' · ');
      toastUntil = run.t + 2.5;
    }
    toast.hidden = run.t >= toastUntil;
  }
  function gallery() {
    modal(
      'medals',
      '成就图鉴',
      '<small>已解锁 ' +
        unlocked().length +
        ' / ' +
        medals.length +
        '　·　单局挑战与历次征战</small><div class="medal-grid">' +
        medals
          .map(([key, name, desc, icon, goal]) => {
            const count = record.medals[key] || 0,
              done = count >= goal,
              secret = key === 'heir' && !done;
            return (
              '<div class="medal ' +
              (done ? 'complete' : '') +
              '"><div>' +
              Art.icon(icon) +
              '<strong>' +
              (secret ? '？？？' : name) +
              '</strong><small>' +
              (done ? '已达成' : secret ? '隐藏' : count + ' / ' + goal) +
              '</small></div><p>' +
              (secret ? '永夜中，月光回应着你的成长。' : desc) +
              '</p><i style="width:' +
              (100 * count) / goal +
              '%"></i></div>'
            );
          })
          .join('') +
        '</div>' +
        back
    );
  }

  // Short synthesized effects, created only after a user gesture.
  let audio;
  const music = new Audio('assets/battle.mp3');
  music.loop = true;
  function syncMusic() {
    if (record.muted || document.hidden || !['playing', 'upgrade'].includes(state)) {
      music.pause();
      return;
    }
    music.volume = state === 'upgrade' ? 0.08 : 0.24;
    if (music.paused) music.play().catch(() => {}); // An embedded page may need a gesture first.
  }
  const sounds = {
    medal: [660, 1540, 0.35, 0.06, 'sine'],
    awaken: [85, 880, 0.96, 0.09, 'triangle'],
    eclipse: [320, 35, 0.58, 0.095, 'sawtooth'],
    parry: [1570, 610, 0.105, 0.045, 'sine'],
    storm: [740, 62, 0.33, 0.067, 'sawtooth'],
    shoot: [690, 180, 0.08, 0.022, 'triangle'],
    slash: [310, 45, 0.17, 0.064, 'sawtooth'],
    kill: [140, 35, 0.12, 0.09, 'triangle'],
    hurt: [129, 27, 0.21, 0.08, 'square'],
    boom: [95, 25, 0.23, 0.12, 'sawtooth'],
    dash: [180, 690, 0.14, 0.047, 'triangle'],
    zap: [1220, 88, 0.19, 0.032, 'sawtooth'],
    pick: [540, 1100, 0.16, 0.057, 'sine'],
    level: [350, 1400, 0.35, 0.08, 'triangle'],
    ready: [900, 1330, 0.19, 0.045, 'sine'],
    wave: [122, 65, 0.68, 0.063, 'sawtooth'],
    volley: [450, 129, 0.14, 0.04, 'triangle'],
    nova: [170, 20, 0.64, 0.16, 'sawtooth'],
    lost: [240, 32, 0.85, 0.1, 'triangle'],
    won: [260, 1250, 0.76, 0.1, 'triangle'],
    menu: [520, 700, 0.08, 0.048, 'sine']
  };
  function unlock() {
    if (music.paused && state === 'playing') syncMusic();
    if (!window.AudioContext || record.muted) return;
    if (!audio) audio = new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  }
  const lastSound = {};
  function sfx(key) {
    if (record.muted || !audio || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (now - lastSound[key] < 0.055) return;
    lastSound[key] = now;
    const [start, end, len, volume, type] = sounds[key];
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(start, now);
    osc.frequency.exponentialRampToValueAtTime(end, now + len);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + len);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(now + len);
  }
  function mute(value) {
    if (state === 'destroyed') return;
    record.muted = !!value;
    if (cloud) {
      try {
        localStorage.setItem(storageKey + ':mute', value ? '1' : '0');
      } catch {}
    }
    save();
    const btn = $('[data-action="sound"]');
    drawIcon(btn, value ? 'muted' : 'sound');
    btn.title = value ? '开启声音' : '关闭声音';
    btn.setAttribute('aria-label', btn.title);
    if (value) audio?.suspend();
    else if (audio?.state === 'suspended') audio.resume();
    syncMusic();
  }
  mute(record.muted);

  const keys = new Set(),
    stick = $('#stick');
  let pointer = null,
    joyX = 0,
    joyY = 0;
  function release() {
    pointer = null;
    joyX = joyY = 0;
    stick.hidden = true;
  }
  function movement() {
    if (pointer) return [joyX, joyY];
    const down = (a, b) => keys.has(a) || keys.has(b);
    return [
      down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp')
    ];
  }
  function snapshot() {
    const base = { id, state, muted: record.muted, achievements: unlocked().map((m) => m[0]) };
    if (!run) return base;
    return {
      ...base,
      seconds: Math.floor(run.t),
      wave: !run.endless && run.boss ? 7 : run.wave,
      mode: run.endless ? 'endless' : 'campaign',
      campaignCleared: run.bosses === stages.length,
      clearedRooms: run.clearedRooms,
      endlessSeconds: run.endless ? Math.floor(run.roomTime) : 0,
      endlessLevels: run.endless?.levels ?? 0,
      endlessBosses: run.endless?.bosses ?? 0,
      nextBossIn: run.endless ? Math.ceil(run.endless.nextBoss) : null,
      moonChild: !!run.endless?.awakened,
      stage: run.stage,
      stageCount: stages.length,
      deflected: run.deflected,
      storms: run.storms,
      abilities: milestones.filter((m) => run.level >= m.level).map((m) => m.name),
      stageName: run.theme.name,
      room: run.room.id,
      roomType: run.room.type,
      cleared: run.room.cleared,
      explored: run.explored,
      bosses: run.bosses,
      equipment: run.gear.map((item) => (item ? { ...item } : null)),
      level: run.level,
      hp: run.p.hp,
      kills: run.kills,
      bestCombo: run.bestCombo,
      score: run.score,
      result: run.result,
      skills: { ...run.skills }
    };
  }
  function emit(type) {
    window.dispatchEvent(new CustomEvent('game:' + type, { detail: snapshot() }));
  }
  function change(next) {
    const choosing = state === 'upgrade' && next === 'playing';
    state = next;
    selection = -1;
    release();
    if (next !== 'upgrade' && !choosing) keys.clear();
    const screen = ['menu', 'guide', 'history', 'medals'].includes(next);
    root.classList.toggle('play', !screen);
    $('#home').hidden = $('footer').hidden = !screen;
    $('#home').inert = next !== 'menu';
    $('#hud').hidden = screen;
    $('#hud').inert = next !== 'playing';
    $('header').hidden = !['menu', 'playing'].includes(next);
    $('[data-action="pause"]').hidden = screen;
    $('#shade').hidden = ['menu', 'playing'].includes(next);
    if ($('#shade').hidden) panel.replaceChildren();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    syncMusic();
    emit('state');
  }
  function modal(next, heading, html) {
    panel.className = next === 'upgrade' ? 'choices' : next === 'map' ? 'atlas' : next;
    panel.innerHTML = '<h2 id="heading">' + heading + '</h2>' + html;
    panel.scrollTop = 0;
    change(next);
  }
  function button(action, text, primary = false) {
    return '<button data-action="' + action + '" class="' + (primary ? 'primary' : '') + '">' + text + '</button>';
  }
  const back = button('home', '返回主菜单');
  function stats(items) {
    return (
      '<div class="stats">' +
      items.map(([n, label]) => '<div><b>' + n + '</b><small>' + label + '</small></div>').join('') +
      '</div>'
    );
  }
  function inventory() {
    return (
      '<div class="equipment">' +
      run.gear
        .map((item, i) => {
          const [type, icon] = gearTypes[i];
          return (
            '<div style="color:' +
            (item?.color ?? '#9895a9') +
            '"><span data-icon>' +
            Art.icon(icon) +
            '</span>' +
            '<div><strong>' +
            (item ? item.name : type) +
            '</strong><br><small>' +
            (item ? item.quality + ' · ' + item.bonus : '未装备') +
            '</small></div></div>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function grid(mini) {
    return (
      '<div class="grid">' +
      run.rooms
        .map((r, i) => {
          if (!r) return '<i></i>';
          const here = i === run.room.id;
          const can = !mini && run.room.cleared && adjacent(i, run.room.id);
          const [name, icon, color] = roomTypes[r.type];
          const visible = r.seen || r.type === 'boss';
          const title = visible ? name : '未知';
          const tag = can ? 'button' : 'div';
          const status = here ? '所在' : r.cleared ? '已清' : title;
          return (
            '<' +
            tag +
            ' class="cell ' +
            (here ? 'here' : '') +
            (r.cleared ? ' done' : '') +
            '" style="--tint:' +
            (visible ? color : '#77728d') +
            '" ' +
            (can ? 'data-action="travel" data-key="' + i + '"' : '') +
            ' title="' +
            title +
            ' · ' +
            status +
            '">' +
            (visible ? Art.icon(icon) : '?') +
            (mini ? '' : '<span>' + title + (here ? ' · 你' : r.cleared ? ' ✓' : '') + '</span>') +
            '</' +
            tag +
            '>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function map() {
    if (state === 'map') {
      resume();
      return;
    }
    if (state !== 'playing' || run.result || run.stageClear) return;
    if (run.endless) {
      const mode = run.endless;
      modal(
        'map',
        '无尽战况',
        stats([
          [clock(run.roomTime), '生存时间'],
          [mode.bosses, '击败首领'],
          ['+' + mode.levels, '提升等级']
        ]) +
          '<p>第 ' +
          (mode.round + 1) +
          ' 阶段　·　怪物生命 ×' +
          mode.foeHealth.toFixed(2) +
          '　·　伤害 ×' +
          mode.foeDamage.toFixed(2) +
          '</p>' +
          '<small>下一位 · ' +
          mode.upcoming.boss +
          '　' +
          clock(Math.ceil(mode.nextBoss)) +
          '</small><p>' +
          curses[mode.nextCurse].join(' · ') +
          '</p>' +
          build() +
          '<p>' +
          (mode.awakened
            ? '赤月之子 · 全伤害 +50%，金环蓄满时自动发动月蚀。'
            : '连斩达到 50 后，每两次击杀额外获得 1 点经验。') +
          '</p>' +
          button('resume', '返回战斗', true)
      );
      return;
    }
    const count = run.rooms.filter((r) => r?.visited).length;
    const cleared = run.rooms.filter((room) => room?.cleared).length;
    const missed = (run.stage - 1) * 8 + cleared - run.clearedRooms + (run.boss ? 7 - cleared : 0);
    const track = missed
      ? '已错过 ' + missed + ' 间'
      : cleared === 7
        ? '支路已清完'
        : '本关已清 ' + cleared + ' / 8 间';
    modal(
      'map',
      run.theme.name,
      '<small>第 ' +
        run.stage +
        ' 关　·　探索 ' +
        count +
        ' / 8　·　' +
        run.theme.boss +
        '</small>' +
        '<div class="room-track">' +
        Art.icon('chest') +
        ' 老实人 · ' +
        run.clearedRooms +
        ' / 72　·　' +
        track +
        '</div>' +
        '<div class="layout">' +
        grid(false) +
        inventory() +
        '</div><p>' +
        (run.room.cleared
          ? run.exits.some((r) => r.type === 'boss') && cleared < 7
            ? '进入首领房后无法返回，还有 ' + (7 - cleared) + ' 间支路房间。'
            : '点击高亮的相邻房间前往，或走入发光出口。'
          : run.boss
            ? '击败' +
              run.theme.boss +
              '，赢取' +
              qualities[run.theme.rank] +
              (run.theme.rank === 4 ? '' : '或更高品质的') +
              '装备。'
            : objective() + '，完成后开放相邻出口。') +
        '</p>' +
        button('resume', '返回战斗')
    );
  }
  function objective() {
    if (run.endless) return '怪潮 ' + run.wave + '　·　强度 ' + (run.endless.round + 1);
    if (run.stageClear) return '首领已击败';
    if (run.room.cleared) return touch ? '走入出口或点小地图' : '走入出口或按 M 选路';
    if (run.room.type === 'spring') return '靠近圣泉回血并蓄满涅槃';
    if (run.room.type === 'chest') return '靠近中央宝箱领取装备';
    if (run.boss) return '击败' + run.theme.boss;
    return roomTypes[run.room.type][0] + '房 · 第 ' + run.wave + ' / ' + run.wavesPerRoom + ' 波';
  }
  function stageReward() {
    if (run.stage === stages.length) {
      credit('won');
      sfx('won');
      modal(
        'stageClear',
        '赤月已陨',
        '<small>九关全破　·　已清理 ' +
          run.clearedRooms +
          ' / 72 间</small>' +
          inventory() +
          '<div class="endless-gate">' +
          Art.icon('moon') +
          '<strong>无尽模式已开启</strong><p>保留装备、等级和技能，满状态进入永夜祭坛。<br>等级无上限，每次四选一，每 30 秒迎战一位首领。</p></div>' +
          '<small>本局胜利已记录，继续挑战不会丢失。</small>' +
          button('endless', '进入无尽', true) +
          button('cashout', '结算胜利')
      );
      return;
    }
    save();
    const item = run.reward;
    modal(
      'stageClear',
      '首领已击败',
      '<small>' +
        run.theme.boss +
        '　·　第 ' +
        run.stage +
        ' 关完成</small>' +
        '<div class="prize" style="color:' +
        item.color +
        '"><span data-icon>' +
        Art.icon(item.icon) +
        '</span>' +
        item.quality +
        ' · ' +
        item.name +
        '<br>' +
        (item === run.gear[item.slot] ? item.bonus : '重复装备 · 转化为治疗') +
        '</div>' +
        inventory() +
        '<p>保留本局强化与装备，进入下一关回复 35 点生命。</p>' +
        button('advance', '前往' + stages[run.stage].name, true)
    );
  }
  function progress() {
    const next = milestones.find((m) => m.level > run.level);
    return (
      '<div class="perks">' +
      milestones
        .map(
          (m) =>
            '<span class="' +
            (run.level >= m.level ? 'on' : '') +
            '" title="' +
            m.desc +
            '" style="--hue:' +
            m.color +
            '">' +
            Art.icon(m.icon) +
            ' ' +
            m.level +
            '级 ' +
            m.name +
            '</span>'
        )
        .join('') +
      '</div>' +
      (next ? '<p class="soon">下一突破 · ' + next.desc + '</p>' : '')
    );
  }
  function build() {
    const skills = Object.keys(run.skills).filter((k) => run.skills[k]);
    const active = pairs.filter(([a, b]) => run.skills[a] >= 2 && run.skills[b] >= 2);
    return (
      inventory() +
      '<div class="build">' +
      skills.map((k) => '<span>' + upgrades[k][0] + ' ×' + run.skills[k] + '</span>').join('') +
      '</div>' +
      active.map((pair) => '<small> ◆ ' + pair[2] + ' </small>').join('')
    );
  }
  function pairing(k) {
    const pair = pairs.find(([a, b]) => a === k || b === k);
    if (!pair) return '';
    const [a, b, name, description] = pair,
      other = k === a ? b : a;
    if (run.skills[k] >= 2 && run.skills[other] >= 2) return '<div class="pair">◆ ' + name + ' 已觉醒</div>';
    if (run.skills[k] >= 1 && run.skills[other] >= 2)
      return '<div class="pair awaken">觉醒 · ' + name + '<br>' + description + '</div>';
    return '<div class="pair">与' + upgrades[other][0] + ' 均达 Lv.2<br> 觉醒 · ' + name + '</div>';
  }
  function guide() {
    modal(
      'guide',
      '战斗指南',
      '<p>探索九关地牢，击败每关的首领。<br>清空房间后走入发光出口，皇冠标记首领。</p><dl>' +
        '<dt>地图</dt><dd>M / 点击小地图，查看路线与装备</dd>' +
        '<dt>掉落</dt><dd>击杀与开箱可得装备，自动拾取换强，重复或较弱装备回复 8 生命</dd>' +
        '<dt>品质</dt><dd>普通 → 精良 → 稀有 → 史诗 → 传说</dd>' +
        '<dt>移动</dt><dd>WASD / 方向键，或拖动屏幕</dd>' +
        '<dt>攻击</dt><dd>自动发射飞剑，近身自动挥剑</dd>' +
        '<dt>冲刺斩</dt><dd>Shift / 点击冲刺，短暂无敌并斩穿敌群</dd>' +
        '<dt>涅槃</dt><dd>E / 点击涅槃，击杀蓄满后引爆全场并清除飞弹</dd>' +
        '<dt>强化</dt><dd>击杀自动获得经验，升级时点击卡片或按 1 / 2 / 3</dd>' +
        '<dt>突破</dt><dd>' +
        milestones.map((m) => m.level + ' 级' + m.name).join(' · ') +
        '，升级时自动解锁</dd>' +
        '<dt>无尽</dt><dd>通关后开启，数字键 1 至 4 选强化，M 查看战况。50 连斩后加速升级</dd>' +
        '<dt>暂停</dt><dd>Esc / 点击右上角暂停键</dd></dl>' +
        back
    );
  }
  const outcomes = { won: '胜利', lost: '战败', abandoned: '撤离' };
  function exportRecord() {
    const { muted, ...stats } = record;
    const data = { format: 'cinder-record/1', stats };
    if (cloud?.exportFile) return cloud.exportFile(data);
    const file = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = '赤月余烬-战绩-' + Date.now() + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  let incoming = null;
  function importRecord() {
    if (!cloud) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      let data;
      try {
        if (file.size < 16384) data = JSON.parse(await file.text());
      } catch {}
      if (state !== 'history') return;
      const stats = data?.stats;
      const count = (n) => Number.isSafeInteger(n) && n >= 0;
      const fields = ['games', 'wins', 'best', 'kills', 'combo', 'longest'];
      if (
        data?.format !== 'cinder-record/1' ||
        !fields.every((k) => count(stats?.[k])) ||
        stats.wins > stats.games ||
        !stats.medals ||
        !medals.every(([k]) => count(stats.medals[k] ?? 0))
      )
        return history('请选择从「赤月余烬」导出的战绩文件。');
      incoming = { medals: { ...record.medals } };
      for (const k of fields) incoming[k] = Math.max(record[k], stats[k]);
      for (const [k, , , , goal] of medals)
        incoming.medals[k] = Math.max(record.medals[k] || 0, Math.min(goal, stats.medals[k] || 0));
      incoming.medals.triple = Math.min(3, incoming.wins);
      const last = stats.last;
      if (!record.last && last && Object.hasOwn(outcomes, last.result) && count(last.score) && count(last.seconds))
        incoming.last = { result: last.result, score: last.score, seconds: last.seconds };
      modal(
        'history',
        '合并战绩',
        '<p>文件中有 ' +
          stats.games +
          ' 次征战，最高 ' +
          stats.best +
          ' 分。<br>各项记录与成就进度取较高值，不累加。正在进行的征战会保留。</p>' +
          button('merge', '确认合并', true) +
          button('history', '取消')
      );
    };
    input.click();
  }
  async function mergeRecord() {
    if (!cloud || !incoming || state !== 'history') return;
    Object.assign(record, incoming);
    incoming = null;
    medalCount();
    history('正在合并…');
    const ok = await cloud.save(archivePacket(pending ?? null));
    if (state === 'history') {
      if (cloud.desktop) history(ok ? '战绩已合并到本机存档。' : '写入失败，请检查存档目录。');
      else history(ok ? '战绩已合并到云端。' : '进度待同步，请检查网络。');
    }
  }
  function history(note = '') {
    incoming = null;
    modal(
      'history',
      '征战记录',
      stats([
        [record.games, '征战次数'],
        [record.wins, '胜利'],
        [record.best, '最高分']
      ]) +
        '<p>累计击杀　' +
        record.kills +
        '　　最高连斩　' +
        record.combo +
        '</p>' +
        (record.longest ? '<p>无尽最长生存　' + clock(record.longest) + '</p>' : '') +
        (record.last
          ? '<p>最近一局 · ' +
            outcomes[record.last.result] +
            '　' +
            clock(record.last.seconds) +
            '　' +
            record.last.score +
            ' 分</p>'
          : '<p>还没有已结算的征战</p>') +
        (note ? '<p>' + note + '</p>' : '') +
        button('exportRecord', '导出战绩') +
        (cloud ? button('importRecord', '导入本地战绩') : '') +
        back
    );
  }
  function dimensions() {
    const unit = Math.sqrt((innerWidth * innerHeight) / (1280 * 720));
    return [innerWidth / unit, innerHeight / unit];
  }
  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    if (!run) return;
    const [w, h] = dimensions();
    for (const e of [
      run.p,
      ...run.mobs,
      ...run.bolts,
      ...run.shots,
      ...run.zones,
      ...run.drops,
      ...run.fx,
      ...run.blades,
      ...(run.endless?.meteors ?? []),
      ...(run.endless?.sprites ?? [])
    ]) {
      e.x *= w / run.w;
      e.y *= h / run.h;
      if (e.kind === 'bolt') {
        e.tx *= w / run.w;
        e.ty *= h / run.h;
      }
    }
    run.w = w;
    run.h = h;
    Art.draw(ctx, run);
  }
  function getSave() {
    if (!run) return null;
    return archivePacket(state === 'ended' ? null : { run: run.checkpoint(), state, picks, creditedKills });
  }
  function archivePacket(checkpoint) {
    const { muted, ...stats } = record;
    let summary =
      '最高 ' + record.best + ' 分 · 胜利 ' + record.wins + ' 次 · 成就 ' + unlocked().length + '/' + medals.length;
    if (checkpoint) {
      const r = checkpoint.run;
      const progress = r.endless ? '无尽 ' + clock(r.roomTime) : '第 ' + r.stage + ' 关 · ' + r.theme.name;
      summary = progress + ' · Lv.' + r.level + ' · ' + r.kills + ' 击杀';
    }
    return { data: { format: 'cinder/1', record: stats, checkpoint }, summary, resumable: !!checkpoint };
  }
  function restore(checkpoint) {
    run = Run.restore(checkpoint.run, sfx);
    pending = null;
    $('[data-action="start"]').lastChild.textContent = '开始征战';
    creditedKills = checkpoint.creditedKills;
    previous = performance.now();
    accumulator = outro = 0;
    $('#mini').dataset.view = '';
    // Build the correct screen before emitting the first saveable state.
    state = 'playing';
    resize();
    renderSkills();
    hud();
    if (run.result) finish();
    else if (checkpoint.state === 'stageClear') stageReward();
    else if (run.stageClear) change('playing');
    else if (checkpoint.state === 'upgrade') offer(checkpoint.picks);
    else if (checkpoint.state === 'awakening') awaken();
    else if (checkpoint.state === 'map') map();
    else pause();
  }
  function start() {
    if (state === 'destroyed') return;
    if (pending) return restore(pending);
    run = new Run(...dimensions(), sfx);
    toastUntil = 0;
    creditedKills = null;
    music.currentTime = 0;
    accumulator = 0;
    outro = 0;
    previous = performance.now();
    $('#mini').dataset.view = '';
    $('#skills').replaceChildren();
    $('#perks').replaceChildren();
    change('playing');
    hud();
    sfx('pick');
  }
  function home() {
    if (state === 'destroyed') return;
    if (run) save();
    run = null;
    change('menu');
  }
  function pause() {
    if (state !== 'playing' || run.result || run.stageClear) return;
    modal(
      'paused',
      '征战暂停',
      stats([
        [clock(run.t), '时间'],
        [run.kills, '击杀'],
        [run.score, '得分']
      ]) +
        build() +
        (run.endless
          ? '<p>无尽 · ' +
            clock(run.roomTime) +
            '　首领 ' +
            run.endless.bosses +
            '　等级 ' +
            run.level +
            (run.endless.awakened ? ' · 赤月之子' : '') +
            '</p>'
          : progress()) +
        (touch ? '<p>拖动移动　·　点击冲刺或涅槃</p>' : '<p>自动攻击　·　Shift 冲刺　·　E 涅槃</p>') +
        button('resume', '继续征战', true) +
        button('leave', '结束本局')
    );
  }
  function resume() {
    if (state !== 'paused' && state !== 'map') return;
    previous = performance.now();
    change('playing');
  }
  function offer(savedPicks) {
    const unlock = milestones.find((m) => m.level === run.level + 1);
    const next = milestones.find((m) => m.level > run.level);
    picks = savedPicks ?? run.choices();
    sfx('level');
    modal(
      'upgrade',
      run.endless ? '无尽强化' : '选择强化',
      '<small>等级 ' +
        run.level +
        '　◆　' +
        (run.level + 1) +
        '</small>' +
        (unlock
          ? '<div class="unlock" style="color:' +
            unlock.color +
            '">' +
            Art.icon(unlock.icon) +
            ' 同步解锁 · ' +
            unlock.name +
            '<br><span>' +
            unlock.desc +
            '</span></div>'
          : next
            ? '<div class="soon">' + next.level + ' 级突破 · ' + next.name + '</div>'
            : '') +
        '<div class="cards">' +
        picks
          .map((k, i) => {
            const [name, description, icon, color] = upgrades[k];
            return (
              '<button data-action="choose" data-key="' +
              k +
              '" style="--tint:' +
              color +
              '"><span data-icon>' +
              Art.icon(icon) +
              '</span><strong>' +
              name +
              '</strong><small>[' +
              (i + 1) +
              ']　Lv.' +
              (run.skills[k] + 1) +
              '</small><em>' +
              description +
              '</em>' +
              (endlessUpgrades[k]
                ? '<div class="pair">' +
                  (Number.isFinite(upgrades[k][4])
                    ? '无尽专属 · 上限 ' + upgrades[k][4]
                    : '无尽专属 · 可无限叠加') +
                  '</div>'
                : pairing(k)) +
              '</button>'
            );
          })
          .join('') +
        '</div>'
    );
  }
  function choose(key) {
    if (state !== 'upgrade' || !picks.includes(key)) return;
    const before = run.endless?.awakened;
    run.upgrade(key);
    picks = [];
    renderSkills();
    if (run.endless?.awakened && !before) return awaken();
    previous = performance.now();
    change('playing');
    hud();
  }
  function renderSkills() {
    $('#perks').innerHTML = milestones
      .filter((m) => run.level >= m.level)
      .map(
        (m) =>
          '<span data-icon title="' +
          m.name +
          ' · ' +
          m.desc +
          '" style="color:' +
          m.color +
          '">' +
          Art.icon(m.icon) +
          '</span>'
      )
      .join('');
    const learned = Object.keys(run.skills).filter((k) => run.skills[k]);
    $('#skills').innerHTML = (run.endless ? learned.slice(-10) : learned)
      .map((k) => {
        const [name, description, icon, color] = upgrades[k];
        return (
          '<span data-icon style="color:' +
          color +
          '" title="' +
          name +
          '">' +
          Art.icon(icon) +
          '<b>' +
          run.skills[k] +
          '</b></span>'
        );
      })
      .join('');
  }
  function awaken() {
    hud();
    modal(
      'awakening',
      '赤月之子',
      '<small>隐 秘 觉 醒</small><p>你听见了第二道心跳。<br>赤月在你的胸口升起。</p><div class="power-note"><strong>' +
        Art.icon('moon') +
        ' 月蚀</strong>每 6 秒清除全场飞弹，斩击所有敌人。<br>生命与能量回满，全伤害提升 50%。</div>' +
        button('awaken', '展开血翼', true)
    );
  }
  function credit(result) {
    // Save the campaign win immediately. Only the extra kills are added after endless play.
    if (creditedKills === null) {
      record.games++;
      record.wins += Number(run.bosses === stages.length);
    }
    record.kills += run.kills - (creditedKills ?? 0);
    creditedKills = run.kills;
    record.best = Math.max(record.best, run.score);
    record.combo = Math.max(record.combo, run.bestCombo);
    if (run.endless) record.longest = Math.max(record.longest, Math.floor(run.roomTime));
    record.last = { result, score: run.score, seconds: Math.floor(run.t) };
    checkMedals();
    save();
  }
  function finish() {
    if (!['playing', 'paused', 'stageClear'].includes(state)) return;
    const won = run.result === 'won',
      abandoned = run.result === 'abandoned';
    credit(run.endless ? 'won' : run.result);
    if (!abandoned && !won) sfx(run.result);
    modal(
      'ended',
      run.endless ? (abandoned ? '无尽凯旋' : '永夜落幕') : won ? '赤月已陨' : abandoned ? '撤离地牢' : '征战失利',
      stats([
        [clock(run.t), '时间'],
        [run.kills, '击杀'],
        [run.score, '得分']
      ]) +
        (run.endless
          ? '<p>九关胜利 · 无尽生存 ' +
            clock(run.roomTime) +
            '　击败首领 ' +
            run.endless.bosses +
            (run.endless.awakened ? ' · 赤月之子' : '') +
            '</p>'
          : '') +
        '<p>首领 ' +
        run.bosses +
        '/' +
        stages.length +
        '　·　等级 ' +
        run.level +
        '　·　最高连斩 ' +
        run.bestCombo +
        '<br>消弹 ' +
        run.deflected +
        '　·　剑阵 ' +
        run.storms +
        ' 次</p>' +
        build() +
        button('start', '再战一局', true) +
        back
    );
    emit('result');
  }

  const hp = $('.hp i'),
    health = $('.hp b'),
    xp = $('.xp i'),
    level = $('.xp strong'),
    time = $('.timer b'),
    wave = $('.timer small'),
    kills = $('.kills b'),
    dash = $('#dash i'),
    nova = $('#nova'),
    boss = $('#boss'),
    tips = $('#tips');
  $('#dash b').textContent = touch ? '冲刺' : 'Shift';
  $('#nova b').textContent = touch ? '涅槃' : '涅槃 · E';
  tips.textContent = touch
    ? '拖动移动　·　自动攻击　·　点击冲刺'
    : 'WASD 移动　·　自动攻击　·　Shift 冲刺　·　E 涅槃';
  function write(el, text) {
    if (el.textContent !== String(text)) el.textContent = text;
  }
  function bar(el, fraction) {
    el.style.transform = 'scaleX(' + clamp(fraction, 0, 1).toFixed(4) + ')';
  }
  function hud() {
    const p = run.p;
    $('#hud').classList.toggle('low', p.y > run.h * (touch ? 0.75 : 0.85));
    $('#hud').classList.toggle('high', p.y < run.h * 0.22);
    bar(hp, p.hp / p.max);
    write(health, p.hp + ' / ' + p.max);
    write(level, Number.isFinite(run.need) ? 'Lv.' + run.level : 'MAX');
    bar(xp, Number.isFinite(run.need) ? run.xp / run.need : 1);
    write(time, clock(run.endless ? run.roomTime : run.t));
    checkMedals();
    const mode = run.endless;
    $('#hud').classList.toggle('endless', !!mode);
    $('#hud').classList.toggle('heir', !!mode?.awakened);
    write(
      wave,
      mode
        ? mode.awakened
          ? '无尽 · 赤月之子'
          : '无尽 · 永夜祭坛'
        : run.stage + ' / ' + stages.length + ' · ' + run.theme.name
    );
    if (root.dataset.stage !== run.theme.floor) {
      root.dataset.stage = run.theme.floor;
      root.style.setProperty('--floor', 'url(assets/' + run.theme.floor + '.png)');
    }
    const mini = $('#mini'),
      gear = $('#gear');
    const mapKey = run.stage + ':' + run.room.id + ':' + run.explored + ':' + run.room.cleared;
    if (mode) {
      if (mini.dataset.view !== 'endless') {
        mini.dataset.view = 'endless';
        mini.title = '无尽战况 (M)';
        mini.setAttribute('aria-label', '无尽战况');
        mini.innerHTML = Art.icon('crown') + '<b></b><small>' + (touch ? '战况' : 'M 战况') + '</small>';
        $('#hud').classList.remove('safe');
      }
      write(mini.querySelector('b'), clock(Math.ceil(mode.nextBoss)));
      mini.classList.toggle('warning', mode.nextBoss <= 5);
    } else if (mini.dataset.view !== mapKey) {
      mini.classList.remove('warning');
      mini.title = '地图与装备 (M)';
      mini.setAttribute('aria-label', '地图与装备');
      $('#hud').classList.toggle('safe', run.room.cleared && !run.stageClear);
      mini.dataset.view = mapKey;
      mini.innerHTML = grid(true) + '<small>' + (touch ? '地图' : 'M 地图') + '</small>';
    }
    const gearKey = run.gear.map((i) => i?.rank ?? '-').join('');
    if (gear.dataset.view !== gearKey) {
      gear.dataset.view = gearKey;
      gear.innerHTML = run.gear
        .map(
          (item, i) =>
            '<span data-icon style="color:' +
            (item?.color ?? '#686479') +
            '">' +
            Art.icon(gearTypes[i][1]) +
            '</span>'
        )
        .join('');
    }
    $('#objective').hidden = !!run.boss;
    write($('#objective'), objective());
    write(kills, run.kills);
    bar(dash, 1 - p.cd / run.dashCD);
    bar(nova.querySelector('i'), run.energy / 100);
    nova.classList.toggle('ready', run.energy >= 100);
    boss.hidden = !run.boss || run.stageClear;
    if (run.boss)
      write(
        boss.querySelector('small'),
        run.boss.form.boss + (mode ? ' · ' + curses[run.boss.curse][0] : '') + (run.boss.enraged ? ' · 狂暴' : '')
      );
    if (run.boss) bar(boss.querySelector('i'), run.boss.hp / run.boss.max);
    tips.hidden = run.t > 3;
  }
  function act(action, key) {
    switch (action) {
      case 'map':
        map();
        break;
      case 'travel':
        if (state === 'map') {
          run.travel(Number(key));
          resume();
          hud();
        }
        break;
      case 'medals':
        gallery();
        break;
      case 'endless':
        if (state === 'stageClear' && run.stage === stages.length) {
          run.startEndless();
          accumulator = 0;
          previous = performance.now();
          change('playing');
          hud();
        }
        break;
      case 'cashout':
        if (state === 'stageClear' && run.stage === stages.length) {
          run.result = 'won';
          finish();
        }
        break;
      case 'awaken':
        if (state === 'awakening') {
          previous = performance.now();
          change('playing');
        }
        break;
      case 'advance':
        if (state === 'stageClear' && run.stage < stages.length) {
          run.nextStage();
          previous = performance.now();
          change('playing');
          hud();
        }
        break;
      case 'start':
        start();
        break;
      case 'guide':
        guide();
        break;
      case 'exportRecord':
        exportRecord();
        break;
      case 'importRecord':
        importRecord();
        break;
      case 'merge':
        mergeRecord();
        break;
      case 'history':
        history();
        break;
      case 'pause':
        pause();
        break;
      case 'resume':
        resume();
        break;
      case 'home':
        home();
        break;
      case 'leave':
        run.result = 'abandoned';
        finish();
        break;
      case 'choose':
        choose(key);
        break;
      case 'dash':
        if (state === 'playing' && !run.result && !run.stageClear) run.dash(...movement());
        break;
      case 'nova':
        if (state === 'playing' && !run.result && !run.stageClear) run.nova();
        break;
      case 'sound':
        mute(!record.muted);
        unlock();
        break;
      case 'full':
        if (cloud?.fullscreen) return cloud.fullscreen();
        if (document.fullscreenElement) document.exitFullscreen();
        else
          root.requestFullscreen().catch(() => {
            full.hidden = true;
          });
    }
  }
  const full = $('[data-action="full"]');
  full.hidden = !cloud?.fullscreen && !document.fullscreenEnabled;
  if (cloud?.fullscreen) full.title = '切换全屏 (F11)';
  on(document, 'fullscreenchange', () => {
    drawIcon(full, document.fullscreenElement ? 'exit' : 'full');
    full.title = document.fullscreenElement ? '退出全屏' : '全屏';
    full.setAttribute('aria-label', full.title);
  });
  on(root, 'click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (e.detail && ['dash', 'nova'].includes(btn.dataset.action)) return;
    unlock();
    act(btn.dataset.action, btn.dataset.key);
    sfx('menu');
  });
  on(root, 'pointerdown', (e) => {
    unlock();
    if (state !== 'playing' || e.button !== 0 || run.stageClear || run.result) return;
    const btn = e.target.closest('[data-action]');
    if (btn && ['dash', 'nova'].includes(btn.dataset.action)) act(btn.dataset.action);
    if (pointer || btn) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    root.setPointerCapture(e.pointerId);
    stick.hidden = false;
    stick.style.left = pointer.x - 49 + 'px';
    stick.style.top = pointer.y - 49 + 'px';
    stick.firstElementChild.style.transform = '';
  });
  on(root, 'pointermove', (e) => {
    if (e.pointerId !== pointer?.id) return;
    const x = e.clientX - pointer.x,
      y = e.clientY - pointer.y,
      d = Math.hypot(x, y);
    joyX = d > 6 ? x / d : 0;
    joyY = d > 6 ? y / d : 0;
    stick.firstElementChild.style.transform = 'translate(' + joyX * 30 + 'px,' + joyY * 30 + 'px)';
  });
  on(root, 'lostpointercapture', (e) => {
    if (e.pointerId === pointer?.id) release();
  });
  on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.code;
    unlock();
    if (k === 'KeyM' && !e.repeat) {
      map();
      return;
    }
    if (k === 'Escape' || k === 'KeyP') {
      if (e.repeat) return;
      if (state === 'playing') pause();
      else if (state === 'paused' || state === 'map') resume();
      else if (['guide', 'history', 'medals'].includes(state)) home();
      return;
    }
    if (state === 'playing') {
      if (run.result || run.stageClear) return;
      const shift = k === 'ShiftLeft' || k === 'ShiftRight';
      if (k.startsWith('Arrow') || k === 'Space' || shift) e.preventDefault();
      keys.add(k);
      if (!e.repeat && shift) run.dash(...movement());
      if (!e.repeat && k === 'KeyE') run.nova();
      return;
    }
    if (e.repeat) return;
    if (state === 'upgrade' && /^(Digit|Numpad)[1234]$/.test(k)) {
      choose(picks[Number(k.at(-1)) - 1]);
      return;
    }
    const buttons = [...(state === 'menu' ? $('nav') : panel).querySelectorAll('button')];
    if (k.startsWith('Arrow')) {
      e.preventDefault();
      const step = k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 1;
      selection = ((selection < 0 ? 0 : selection) + step + buttons.length) % buttons.length;
      buttons[selection]?.focus();
      sfx('menu');
    } else if (k === 'Enter' || k === 'Space') {
      e.preventDefault();
      (document.activeElement.closest('button') || buttons[Math.max(0, selection)])?.click();
    }
  });
  on(window, 'keyup', (e) => keys.delete(e.code));
  on(window, 'blur', () => {
    keys.clear();
    pause();
    music.pause();
  });
  on(document, 'visibilitychange', () => {
    if (document.hidden) pause();
    syncMusic();
  });
  on(window, 'focus', syncMusic);
  on(window, 'resize', resize);
  function frame(t) {
    const delta = clamp((t - previous) / 1000, 0, 0.1);
    previous = t;
    if (!run) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      Art.embers(ctx, canvas.width, canvas.height, t / 1000);
    } else if (state === 'playing') {
      accumulator += delta;
      const [x, y] = movement();
      while (accumulator >= 1 / 60) {
        if (run.result) {
          outro += 1 / 60;
          run.effects(1 / 60);
        } else run.tick(1 / 60, x, y);
        accumulator -= 1 / 60;
        if (!run.stageClear && !run.result && run.xp >= run.need && run.levelDelay <= 0) break;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      Art.draw(ctx, run);
      hud();
      if (run.result) {
        if (outro >= (run.result === 'won' ? 0.72 : 0.36)) finish();
      } else if (run.stageClear) {
        if (run.clearTime > 1.35) stageReward();
      } else if (run.xp >= run.need && run.levelDelay <= 0) offer();
    }
    if (state !== 'destroyed') raf = requestAnimationFrame(frame);
  }
  function destroy() {
    if (state === 'destroyed') return;
    cancelAnimationFrame(raf);
    events.abort();
    audio?.close();
    music.pause();
    music.removeAttribute('src');
    music.load();
    root.remove();
    run = null;
    state = 'destroyed';
    emit('state');
  }
  window.GameAPI = Object.freeze({
    id,
    version: '1.4.0',
    getAchievements: () => medals.map(([key, title, description, , goal]) => ({
      id: key, title, description, goal, progress: record.medals[key] || 0, unlocked: record.medals[key] >= goal
    })),
    showAchievements: gallery,
    start,
    pause,
    resume,
    menu: home,
    setMuted: mute,
    getState: snapshot,
    getSave,
    destroy
  });
  resize();
  raf = requestAnimationFrame(frame);
  emit('ready');
})();
