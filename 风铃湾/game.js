'use strict';
(() => {
  const B = Bay,
    A = Paint,
    S = FarmSave,
    $ = (q) => document.querySelector(q),
    root = $('#game'),
    canvas = $('#view');
  const pic = (k) => '<img alt="" class="pixel" src="' + A.icon(k) + '">';
  for (const el of document.querySelectorAll('[data-pic]')) el.src = A.icon(el.dataset.pic);
  function logo() {
    const canvas = $('#logo'),
      c = canvas.getContext('2d', { willReadFrequently: true });
    const w = canvas.width,
      h = canvas.height;
    c.font = '900 72px "Microsoft YaHei", "PingFang SC", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    [...'风铃湾'].forEach((letter, i) => c.fillText(letter, 74 + i * 82, i === 1 ? 43 : 48, 74));
    const pixels = c.getImageData(0, 0, w, h).data;
    c.clearRect(0, 0, w, h);
    function paint(dx, dy, r, col) {
      c.fillStyle = col;
      for (let i = 0; i < pixels.length / 4; i++)
        if (pixels[4 * i + 3] > 102) c.fillRect((i % w) + dx - r, Math.floor(i / w) + dy - r, r * 2 + 1, r * 2 + 1);
    }
    for (let d = 8; d >= 0; d -= 2) paint(0, d, 5, '#512c25');
    paint(0, 8, 3, '#9b4925');
    paint(0, 5, 3, '#c9712e');
    paint(0, 2, 3, '#814021');
    paint(0, 0, 3, '#6d391e');
    paint(0, 2, 1, '#ff9826');
    paint(0, 0, 0, '#ffdb77');
    paint(0, -2, 0, '#fff4b5');
    c.scale(2, 2);
    const pixel = (x, y, width, height, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, width, height);
    };
    for (const rot of [0, 1]) {
      c.save();
      if (rot) {
        c.translate(156, 0);
        c.scale(-1, 1);
      }
      const x = 16,
        y = 38;
      for (let i = 0; i < 11; i++) pixel(x - i, y - i, 3, 3, '#593829');
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 7; i++) {
          const size = [3, 5, 7, 8, 8, 6, 4][i];
          let u = 4 + i + j * 6,
            v = 33 + i - 2 * j;
          pixel(u, v - size, 1, size + 2, '#3a562d');
          pixel(u, v - size + 1, 1, size, '#58a534');
          pixel(u, v - size + 1, 1, 2, '#b5db3f');
          pixel(5 + i, 36 + Math.floor(i / 3), 1, size, '#465329');
          pixel(5 + i, 37 + Math.floor(i / 3), 1, size - 2, '#91c53b');
        }
      for (const [a, b] of [
        [14, 12],
        [7, 19],
        [43, 2]
      ]) {
        pixel(a - 2, b, 5, 1, '#fffdd8');
        pixel(a, b - 2, 1, 5, '#fffdd8');
        pixel(a, b, 1, 1, '#ffdb66');
      }
      c.restore();
    }
    c.translate(-1, -3);
    pixel(98, 4, 1, 11, '#6b391f');
    pixel(94, 11, 9, 7, '#673721');
    pixel(92, 16, 13, 4, '#613821');
    pixel(95, 12, 7, 5, '#ffa021');
    pixel(96, 12, 4, 4, '#ffe55b');
    pixel(96, 13, 2, 2, '#fffdeb');
    pixel(93, 17, 11, 1, '#ffdd55');
    pixel(97, 20, 3, 2, '#683229');
  }
  logo();
  for (let i = 0; i < 17; i++) {
    const e = document.createElement('i');
    e.style.cssText =
      '--y:' +
      B.hash(41, i) * 95 +
      '%;--speed:' +
      (9 + B.hash(i, 5) * 17) +
      's;--delay:-' +
      Math.floor(B.hash(i, 7) * 21) +
      's';
    $('#sky').append(e);
  }
  const events = new AbortController();
  const on = (el, name, fn, opts = {}) => el.addEventListener(name, fn, { ...opts, signal: events.signal });
  const track = new Audio('assets/breeze.mp3');
  let muted = S.read(S.slot + ':mute') === '1',
    audio;
  track.loop = true;
  track.volume = 0.58;
  function music() {
    if (muted || document.hidden || state === 'destroyed') track.pause();
    else {
      track.volume = state === 'playing' ? 0.58 : 0.32;
      track.play().catch(() => {});
    }
  }
  const sounds = {
    tap: [510, 320, 0.065],
    dig: [170, 48, 0.14],
    wet: [350, 710, 0.15],
    ok: [620, 1080, 0.24],
    hurt: [145, 45, 0.31],
    sword: [380, 70, 0.15],
    hit: [190, 50, 0.09],
    pick: [700, 1070, 0.12],
    door: [260, 620, 0.32],
    cast: [520, 195, 0.33]
  };
  function tone(k) {
    if (muted || !audio || audio.state !== 'running') return;
    const [start, end, time] = sounds[k] || sounds.tap,
      n = audio.currentTime;
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.type = ['sword', 'hit', 'dig'].includes(k) ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(start, n);
    o.frequency.exponentialRampToValueAtTime(end, n + time);
    g.gain.setValueAtTime(0.0001, n);
    g.gain.linearRampToValueAtTime(0.085, n + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, n + time);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(n + time);
  }
  function enable() {
    if (muted) return;
    if (!audio && window.AudioContext) audio = new AudioContext();
    if (audio?.state === 'suspended') audio.resume();
    if (track.paused) music();
  }
  function sound(value) {
    muted = Boolean(value);
    S.write(S.slot + ':mute', muted ? '1' : '0');
    $('[data-do="audio"] img').src = A.icon(muted ? 'muted' : 'sound');
    if (!muted) enable();
    music();
  }
  if (muted) $('[data-do="audio"] img').src = A.icon('muted');
  const id = 'windbell-bay',
    version = '1.1.0',
    keys = new Set();
  const v = { t: 0, route: [], fx: [], walking: false, act: null, target: null, fish: null, shake: 0, hurt: 0 };
  const joy = { x: 0, y: 0, pointer: null },
    hud = $('#hud'),
    panel = $('#panel'),
    content = $('#content'),
    overlay = $('#overlay');
  let state = 'menu',
    s = null,
    busy = false,
    ready = false,
    frameId = 0,
    lastTime = 0,
    lastSave = 0,
    lastHud = 0,
    goal = null,
    pointer = null;
  let grace = 0,
    toastTime = 0,
    noticeTime = 0,
    lock = null,
    visitor = 0,
    linkIndex = 0,
    imported = null;
  const medals = awardBook(id, [
    ['harvest', '第一篮春天', 3, '亲手收获 3 份作物'],
    ['hundred', '丰收祭', 100, '累计收获 100 份作物'],
    ['quest', '四铃齐鸣', 4, '为村民找回全部 4 串风铃'],
    ['friends', '全村的挚友', 4, '与 4 位村民都达到 5 心'],
    ['perfect', '金色浪尖', 12, '钓鱼 12 次命中金色区域'],
    ['chests', '潮晶常客', 5, '在 5 个不同的日子打开矿底宝箱'],
    ['bestStreak', '风雨无休', 7, '连续 7 天交付每日委托'],
    ['seasonCount', '四季通航', 4, '春夏秋冬各交付至少 1 批季节货单'],
    ['sold', '海湾商人', 10000, '通过出货箱或商店累计卖出 10000 G'],
    ['shipments', '远洋行会', 8, '完成 8 个不同季节的货单']
  ], () => {
    const farm = s || S.latest;
    if (!farm) return {};
    const stats = farm.stats;
    return {
      ...stats, hundred: stats.harvest, quest: farm.quest,
      friends: farm.friends.filter((v) => v === 5).length,
      seasonCount: B.seasons.filter((_, i) => stats.seasons & (1 << i)).length
    };
  });
  function achievements() {
    modal('medals', '海湾成就', medals.html() + button('back', '返回', true, 'wide'));
  }
  const touch = matchMedia('(pointer:coarse)').matches;
  const write = (el, val) => {
    if (el.textContent !== String(val)) el.textContent = String(val);
  };
  const icon = (img, k) => {
    if (img.dataset.pic !== k) {
      img.dataset.pic = k;
      img.src = A.icon(k);
    }
  };
  function snapshot() {
    const base = { id, state, muted, saveMode: S.mode };
    if (!s) return base;
    return {
      ...base,
      day: s.day,
      season: B.seasons[B.season(s)],
      time: B.clock(s),
      seconds: Math.floor(s.seconds),
      level: B.level(s),
      coins: s.coins,
      hp: s.hp,
      energy: s.energy,
      area: s.floor ? '矿洞 ' + s.floor + ' 层' : '风铃湾',
      x: s.x,
      y: s.y,
      quest: s.quest,
      inventory: { ...s.bag },
      friends: [...s.friends],
      stats: { ...s.stats },
      score: s.xp,
      result: s.quest === 4 ? 'won' : null
    };
  }
  const emit = (type) => window.dispatchEvent(new CustomEvent('game:' + type, { detail: snapshot() }));
  function stopWalk() {
    keys.clear();
    pointer = null;
    joy.pointer = null;
    joy.x = joy.y = 0;
    $('#joy i').style.transform = '';
    v.walking = false;
    v.route = [];
    goal = null;
    lock = null;
  }
  function change(next) {
    if (state === next) return;
    state = next;
    stopWalk();
    emit('state');
    music();
  }
  function busyMode(value) {
    busy = value;
    root.classList.toggle('busy', value);
  }
  function save(keep = false) {
    if (!s || !S.active || state === 'moved') return;
    medals.sync();
    lastSave = performance.now();
    return S.save(s, keep);
  }
  function updateSync() {
    const bad = S.desktop ? S.status === '保存失败' : S.mode !== 'cloud' && ['待同步', '本机存储不可用'].includes(S.status);
    write($('#syncStatus'), bad ? S.status : '');
    if ($('#saveState')) write($('#saveState'), S.status);
  }
  function lost() {
    if (!s || state === 'destroyed') return;
    cancelFish();
    modal(
      'moved',
      '存档已交接',
      '<p>农场已在另一台设备上打开。本页已停止写入，新的操作请在那台设备上继续。</p>' +
        button('menu', '返回标题', true, 'wide') +
        button('export', '备份本机进度', false, 'wide')
    );
  }
  function titleButtons() {
    const data = S.latest;
    $('#continue').disabled = !ready;
    write($('#continue strong'), S.mode === 'unpaired' ? '连接电脑' : data ? '继续生活' : '开始新生活');
    $('#resumeInfo').hidden = !data;
    if (data) write($('#resumeInfo'), B.date(data) + '　' + B.clock(data) + '　·　' + data.coins + ' G');
    write(
      $('#source'),
      {
        cloud: S.desktop ? '像素驿站 · 本机存档' : '像素驿站 · 同步存档',
        local: '本机存档',
        host: '电脑存档 · 可扫码',
        phone: '已连接电脑',
        unpaired: '等待配对',
        disconnected: '连接中断'
      }[S.mode]
    );
  }
  async function home(force = false) {
    if (state === 'destroyed' || busy) return;
    if (s && S.active && !force) {
      busyMode(true);
      const ok = await save();
      busyMode(false);
      if (state === 'destroyed' || state === 'moved') return;
      if (!ok) {
        modal(
          'unsaved',
          '还没有保存成功',
          (S.desktop ? '<p>进度还没有写入存档。请检查存档目录是否可写，也可以先导出备份。</p>' :
            '<p>进度还没有写入存档。请恢复连接后再试，也可以先下载一份备份。</p>') +
            button('export', '导出备份', false, 'wide') +
            button('resume', '继续游戏', true, 'wide') +
            button('forceExit', S.desktop ? '放弃未保存进度' : '放弃未同步进度', false, 'wide')
        );
        return;
      }
    }
    S.release();
    cancelFish();
    s = null;
    stopWalk();
    change('menu');
    overlay.hidden = canvas.hidden = hud.hidden = true;
    $('#title').hidden = false;
    root.classList.add('start');
    titleButtons();
    await S.refresh().catch(() => {});
    if (!s && state === 'menu') titleButtons();
  }
  async function start(data) {
    if (!ready || busy || state === 'destroyed') return;
    if (S.mode === 'unpaired') {
      pairing();
      return;
    }
    busyMode(true);
    try {
      const file = data && s && S.active ? s : await S.claim();
      if (state === 'destroyed') return;
      s = data || file || B.fresh();
      medals.sync(true);
      cancelFish();
      stopWalk();
      grace = s.floor ? 2 : 0;
      Object.assign(v, { target: null, act: null, fx: [], shake: 0, hurt: 0 });
      $('#notice').textContent = $('#toast').textContent = '';
      root.classList.remove('start');
      $('#title').hidden = true;
      overlay.hidden = true;
      hud.hidden = canvas.hidden = false;
      A.setSize(canvas);
      change('playing');
      lastTime = performance.now();
      if (s.intro) {
        notice(touch ? '点地面走路 · 点红萝卜收获' : '点击目标自动劳作 · WASD 移动 · E 互动', 7);
        s.intro = false;
      } else notice('欢迎回来 · ' + B.date(s) + '　' + B.clock(s), 2.5);
      updateHUD();
      save();
      tone('door');
    } catch {
      modal(
        'connection',
        S.desktop ? '暂时无法读取存档' : '暂时无法连接',
        (S.desktop ? '<p>请检查存档文件，返回大厅后重试。</p>' : S.mode === 'cloud'
          ? '<p>请检查网络，返回大厅后重试。</p>'
          : '<p>确认电脑上的「启动风铃湾.cmd」窗口还开着，两台设备连着同一个 Wi-Fi。也可以回到电脑重新扫码。</p>') +
          button('start', '重试', true, 'wide') +
          (S.backup ? button('backup', '导出上次的本机备份', false, 'wide') : '')
      );
    } finally {
      busyMode(false);
    }
  }
  const button = (action, label, main = false, classes = '', key = '', disabled = false) =>
    '<button class="' +
    (main ? 'primary ' : '') +
    classes +
    '" data-do="' +
    action +
    '" data-key="' +
    key +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>';
  function modal(type, title, html) {
    if (state === 'destroyed') return;
    if (v.fish) cancelFish();
    const pos = state === type ? content.scrollTop : 0;
    change(type);
    panel.dataset.view = type;
    write($('#heading'), title);
    content.innerHTML = html + '<div id="msg" role="status"></div>';
    content.scrollTop = pos;
    overlay.hidden = false;
    if (s) updateHUD();
  }
  function msg(t) {
    if ($('#msg')) write($('#msg'), t);
  }
  function resume() {
    if (!s || !S.active || state === 'moved' || state === 'destroyed') return;
    overlay.hidden = true;
    change('playing');
    lastTime = performance.now();
    updateHUD();
  }
  function back() {
    if (state === 'moved') return home(true);
    if (state === 'importConfirm') {
      imported = null;
      return pairing();
    }
    if (!s) {
      overlay.hidden = true;
      change('menu');
      titleButtons();
      return;
    }
    if (state === 'medals' || state === 'help' || state === 'sync' || state === 'unsaved') return pause();
    resume();
  }
  function notice(text, n = 3) {
    write($('#notice'), text);
    noticeTime = n;
  }
  function toast(text, n = 1.55) {
    write($('#toast'), text);
    toastTime = n;
  }
  function pause() {
    if (!s || state === 'moved' || state === 'destroyed') return;
    save();
    modal(
      'paused',
      '稍作歇息',
      '<div class="ribbon">' +
        B.date(s) +
        '　' +
        B.clock(s) +
        '　·　<span id="saveState">' +
        S.status +
        '</span></div>' +
        button('resume', pic('play') + '继续游戏', true, 'wide') +
        '<div class="grid">' +
        button('sync', pic('cloud') + (S.desktop ? '存档管理' : '换设备')) +
        button('help', pic('book') + '玩法指南') +
        button('audio', pic(muted ? 'muted' : 'sound') + (muted ? '开启声音' : '关闭声音')) +
        button('full', '切换全屏') +
        '</div>' +
        button('medals', '★ 海湾成就', false, 'wide') +
        button('menu', '保存并返回标题', false, 'wide')
    );
  }
  function help() {
    modal(
      'help',
      '玩法指南',
      '<div class="ribbon">点一下目的地，走近后自动选用工具</div>' +
        '<p><strong>农场第一天</strong><br>先收左上角的红萝卜，给它下方的两棵幼苗浇水。去小屋睡一晚，收够 3 个交给杂货铺门口的小梨。</p>' +
        '<p><strong>电脑和手机</strong><br>WASD 或方向键移动，Shift 加速，E 或空格互动。手机可拖左下摇杆，点右侧行动键。点地面和目标都能自动寻路。</p>' +
        '<p><strong>工具栏</strong><br>点工具或按 1–7，会自动寻找合适的目标。种子袋可换种子。B 背包、J 手账、M 地图、Esc 暂停。地图上的地名可以带路。</p>' +
        '<p><strong>耕作与生计</strong><br>翻地、播种、浇水，过夜后成长。湿土有蓝色水滴。每季 7 天，当季作物加价 25%，换季不会枯萎。用出货箱卖货，吃食物或喝井水恢复体力。</p>' +
        '<p><strong>钓鱼与冒险</strong><br>靠水抛竿，浮标进入绿区时点收竿或按 E，命中金色会多得霞光鲷。矿洞里用 7 或 E 挥剑，清空果冻怪再下楼。午夜会自动回家。</p>' +
        '<p><strong>海湾货运</strong><br>每天去委托板接单。找回四串风铃后，每季还有一批新货单，交付越多，订单越大。</p>' +
        (S.desktop ? '<p class="note">进度保存在像素驿站的「存档」目录中。</p>' :
          '<p class="note">进度自动保存。要在手机和电脑间续玩，打开「换设备」。</p>') +
        button('back', '知道了', true, 'wide')
    );
  }
  function pairing() {
    let body = '';
    if (S.desktop) {
      body = '<p class="ribbon">像素驿站 · 本机存档</p><p>可导出农场存档作为备份，或导入原先的风铃湾存档。导入前请先备份当前农场。</p>';
    } else if (S.mode === 'cloud') {
      body +=
        '<p class="ribbon">像素驿站 · 同步存档</p><p>点上方「保存并退出」，在大厅的「我的存档」里选择「换设备」。用另一台设备扫码后，点击「继续游戏」。</p>' +
        '<p class="note">在其他设备打开游戏后，本页会停止保存。也可以导入单机版导出的农场存档。</p>';
    } else if (S.mode === 'host') {
      const links = S.links;
      if (linkIndex >= links.length) linkIndex = 0;
      body = '<div class="ribbon">一座农场 · 一次在一台设备上玩</div>';
      if (links.length)
        body +=
          '<div class="pair"><canvas id="code"></canvas><div><p><strong>手机连同一个 Wi-Fi 后扫码</strong><br>打开后点「继续生活」，进度会交给手机。回到电脑时同样点继续。</p><div class="addr">' +
          links[linkIndex].url +
          '</div>' +
          button('copy', '复制接力链接') +
          (links.length > 1 ? button('nextLink', '换个地址') : '') +
          '</div></div>';
      else body += '<p>电脑暂时没有可用的局域网地址。连上 Wi-Fi 后刷新标题页再试。</p>';
      body +=
        '<p class="note">请让电脑和启动窗口保持运行。二维码和链接可以读写这份存档，请只在自己的设备上使用。</p>';
    } else if (S.mode === 'phone') {
      body =
        '<p class="ribbon">本机已与电脑配对</p><p>用完后保存并返回标题。在电脑上按「继续生活」即可接回。下次可直接收藏此页，保持两台设备同一 Wi-Fi。</p>';
    } else {
      body =
        '<p><strong>自动同步</strong><br>在电脑的游戏文件夹双击「启动风铃湾.cmd」，打开同步版的「换设备」。手机连同一个 Wi-Fi，用相机扫码即可。</p>' +
        '<p class="note">若已在离线版游玩，请先导出存档，再到同步版导入。不同网络时也可以传送存档文件续玩。</p>';
    }
    if (S.mode !== 'unpaired')
      body +=
        '<div class="grid">' +
        button('export', '导出存档', false, '', '', !(s || S.latest)) +
        button('import', '导入存档') +
        '</div>';
    if (!s && S.backup && S.mode !== 'local') body += button('backup', '导出本机最近备份', false, 'wide');
    body += button('back', '返回', false, 'wide');
    modal('sync', S.desktop ? '存档管理' : '换设备', body);
    if ($('#code')) S.drawQR($('#code'), linkIndex);
  }
  function cost(items) {
    return (
      '<div class="cost">' +
      Object.entries(items)
        .map(
          ([key, n]) =>
            '<span class="' +
            (s.bag[key] >= n ? 'enough' : '') +
            '">' +
            pic(key) +
            B.names[key] +
            ' ' +
            (s.bag[key] || 0) +
            '/' +
            n +
            '</span>'
        )
        .join('') +
      '</div>'
    );
  }
  const wallet = () =>
    '<div class="ribbon">持有 ' + s.coins + ' 金币　·　体力 ' + s.energy + ' / ' + B.maxEnergy(s) + '</div>';
  const row = (k, name, desc, actions) =>
    '<div class="row">' +
    pic(k) +
    '<div class="details"><strong>' +
    name +
    '</strong><small>' +
    desc +
    '</small></div>' +
    actions +
    '</div>';
  const nearPlace = (key, name) => button('go', name, true, 'wide', key);
  function bag() {
    const lv = B.level(s),
      fields = Object.keys(B.names).filter((k) => s.bag[k] > 0),
      foods = fields.filter((k) => B.food[k]);
    const next = lv * lv * 24;
    const goods = fields
      .map((k) => '<div>' + pic(k) + '<b>' + s.bag[k] + '</b><span>' + B.names[k] + '</span></div>')
      .join('');
    modal(
      'bag',
      '随身背包',
      wallet() +
        '<p class="center"><strong>农场主 Lv.' +
        lv +
        '</strong>　经验 ' +
        s.xp +
        (lv < 20 ? ' / ' + next : '　已满级') +
        '　' +
        (lv >= 5 ? '伐木和采矿只需一下' : 'Lv.5 解锁快速采集') +
        '</p>' +
        '<div class="bagGrid">' +
        (goods || '背包空空如也') +
        '</div>' +
        (foods.length
          ? '<h3>食物</h3><div class="stack">' +
            foods
              .map((k) =>
                row(
                  k,
                  B.names[k] + ' ×' + s.bag[k],
                  '体力 +' + B.food[k] + '　生命 +2',
                  button('eat', '食用', false, '', k, s.energy === B.maxEnergy(s) && s.hp === 6)
                )
              )
              .join('') +
            '</div>'
          : '') +
        '<div class="grid">' +
        button('seeds', '换种子') +
        button('resume', '回到农场', true) +
        '</div>'
    );
  }
  function seeds() {
    modal(
      'seeds',
      '选择种子',
      '<p>点选后，靠近翻过的土地即可播种。雨天或有蓝色水滴的地块不用再浇。</p>' +
        '<div class="stack">' +
        Object.entries(B.crops)
          .map(([k, [name, days]]) =>
            row(
              k,
              name + ' ×' + (s.bag[k + 'Seed'] || 0),
              days + ' 夜成熟 · 售价 ' + B.price(s, k) + ' G',
              button('pickSeed', s.seed === k ? '已选' : '选用', s.seed === k, '', k, !s.bag[k + 'Seed'])
            )
          )
          .join('') +
        '</div>' +
        (s.floor ? '' : nearPlace('store', '去杂货铺补货')) +
        button('resume', '返回游戏', false, 'wide')
    );
  }
  function store(sell = false, box = false) {
    const goods = sell ? Object.keys(B.prices).filter((k) => s.bag[k] > 0) : [...Object.keys(B.crops), 'bread'];
    let body =
      wallet() +
      (box
        ? ''
        : '<div class="tabs">' + button('buyTab', '买入', !sell) + button('sellTab', '卖出', sell) + '</div>');
    body +=
      '<p class="note">' +
      (sell
        ? '出货后立刻到账，记得留好委托所需的物品。'
        : '每季 7 天。' + Object.values(B.crops)[B.season(s)][0] + '正当季，卖价提高 25%。') +
      '</p>';
    body +=
      '<div class="stack">' +
      (goods
        .map((k) => {
          if (sell) {
            const n = s.bag[k],
              value = B.price(s, k);
            return row(
              k,
              B.names[k] + ' ×' + n,
              '单价 ' + value + ' G',
              button('sell', '卖 1', false, '', k) +
                (n > 1 ? button('all', '全卖 ' + n * value + ' G', true, '', k) : '')
            );
          }
          const bread = k === 'bread',
            item = bread ? k : k + 'Seed',
            value = bread ? 28 : B.crops[k][2];
          return row(
            item,
            B.names[item],
            '持有 ' + (s.bag[item] || 0) + ' · ' + (bread ? '恢复 60 体力' : B.crops[k][1] + ' 夜成熟'),
            button('buy', '1 份 ' + value + ' G', true, '', k, s.coins < value) +
              (!bread ? button('five', '5 份', false, '', k, s.coins < value * 5) : '')
          );
        })
        .join('') || '<p class="center">没有可出售的物品</p>') +
      '</div>' +
      button('resume', '离开', false, 'wide');
    modal(box ? 'box' : sell ? 'sell' : 'store', box ? '出货箱' : '小梨杂货铺', body);
  }
  function smith() {
    modal(
      'smith',
      '陶陶工坊',
      wallet() +
        '<div class="stack">' +
        Object.entries(B.upgrades)
          .map(([k, [n, v, need, desc]]) =>
            row(
              k,
              n,
              desc +
                (s.up[k]
                  ? ''
                  : Object.entries(need)
                      .map(([key, q]) => '　' + B.names[key] + ' ' + (s.bag[key] || 0) + '/' + q)
                      .join('')),
              button(
                'make',
                s.up[k] ? '已完成' : v + ' G',
                !s.up[k],
                '',
                k,
                s.up[k] || s.coins < v || !B.has(s, need)
              )
            )
          )
          .join('') +
        '</div>' +
        button('resume', '离开', false, 'wide')
    );
  }
  const recipe = { radish: 1, berry: 1 };
  function mill() {
    modal(
      'mill',
      '风车磨坊',
      row('bread', '黄油面包 ×1', '体力 +60 · 生命 +2', '') +
        cost(recipe) +
        button('bake', '烤一份面包', true, 'wide', '', !B.has(s, recipe)) +
        button('resume', '离开', false, 'wide')
    );
  }
  function cargo() {
    if (s.quest < 4) return '';
    const order = B.shipment(s);
    if (!order) return '<p class="ribbon">本季货船已启航 · 累计 ' + s.stats.shipments + ' 批</p>';
    return '<p class="ribbon">' + B.seasons[B.season(s)] + '季货单 · ' + order.port +
      ' · 剩 ' + order.days + ' 天</p>' + cost(order.cost) + '<p>运费 ' + order.reward +
      ' 金币 · 40 经验</p>';
  }
  function daily() {
    const { id, qty } = B.daily(s);
    const order = B.shipment(s);
    const task = s.today.job
      ? '<p class="center">今天的委托已完成，明早会贴出新委托。</p>'
      : '<p class="ribbon">今日委托 · 海湾货船收购' + B.names[id] + '</p>' +
        cost({ [id]: qty }) + '<p>报酬 ' + (B.prices[id] * qty + 36) + ' 金币 · 12 经验</p>' +
        button('task', '交付委托', true, 'wide', '', !(s.bag[id] >= qty));
    modal('board', '海湾委托板', task + cargo() +
      (order ? button('ship', '装船发货', true, 'wide', '', !B.has(s, order.cost)) : ''));
  }
  function talk(i, line = '') {
    visitor = i;
    const p = B.villagers[i],
      q = B.quests[i],
      f = s.friends[i],
      met = f === 5 || s.today[p.id];
    const dialogue = line || p.chat[f >= 4 ? 2 : f > 0 || s.day % 2 === 0 ? 1 : 0];
    let body =
      '<div class="dialog"><div class="portrait" style="background-position:' +
      (i % 2) * 100 +
      '% ' +
      (i > 1 ? 100 : 0) +
      '%"></div>' +
      '<div class="speech"><div class="bond">' +
      '♥'.repeat(f) +
      '♡'.repeat(5 - f) +
      '</div><p>' +
      dialogue +
      '</p></div></div>';
    if (i === s.quest) {
      body +=
        '<p class="ribbon">' +
        q.name +
        '　·　报酬 ' +
        q.reward +
        ' G</p>' +
        cost(q.cost) +
        button('deliver', '交付物品', true, 'wide', '', !B.has(s, q.cost));
    }
    body += button(
      'give',
      pic(p.gift) + (met ? (f === 5 ? '已经是挚友' : '今天已送过礼') : '送' + B.names[p.gift] + ' ×1'),
      false,
      'wide',
      '',
      met || !s.bag[p.gift]
    );
    if (i === 0 || i === 2)
      body += button(i === 0 ? 'shopHere' : 'forgeHere', i === 0 ? '逛逛杂货铺' : '看看工坊', false, 'wide');
    body += button('resume', '再见', false, 'wide');
    modal('talk', p.name + ' · ' + p.job, body);
  }
  function journal() {
    const q = B.quests[s.quest],
      p = B.villagers[s.quest];
    const { id, qty } = B.daily(s);
    const done = s.quest === 4;
    const task = q
      ? '<div class="ribbon">风铃树 ' +
        s.quest +
        ' / 4　·　' +
        q.name +
        '</div><p>' +
        q.tip +
        '</p>' +
        cost(q.cost) +
        (s.floor
          ? nearPlace('exit', '前往矿洞出口')
          : nearPlace(p.id, '去找' + p.name + (B.has(s, q.cost) ? '交付物品' : '')))
      : '<div class="ribbon">四铃齐鸣 · 已完成</div><p>风铃树已开花。去委托板接每季的新货单吧！</p>' + cargo();
    const dailyText = s.today.job
      ? '委托已完成'
      : B.names[id] + ' ×' + qty + ' · 奖励 ' + (B.prices[id] * qty + 36) + ' G';
    const stats = s.stats;
    modal(
      'journal',
      '海湾手账',
      task +
        '<p><strong>今日委托</strong>　' +
        dailyText +
        '</p>' +
        (!s.floor && (!s.today.job || B.shipment(s)) ? button('go', '前往委托板', false, 'wide', 'board') : '') +
        '<h3>村民好感</h3><div class="stack">' +
        B.villagers
          .map((v, i) =>
            row(
              v.gift,
              v.name + '　' + '♥'.repeat(s.friends[i]) + '♡'.repeat(5 - s.friends[i]),
              '喜欢' + B.names[v.gift],
              s.floor ? '' : button('go', '带路', false, '', v.id)
            )
          )
          .join('') +
        '</div>' +
        '<p class="note">每天可给每人送一次礼。交付主线物品也能增加好感。成为挚友会获得回礼。</p>' +
        '<div class="ribbon">生活第 ' +
        s.day +
        ' 天 · 年份 ' +
        (Math.floor((s.day - 1) / 28) + 1) +
        '</div><p class="center">收获 ' +
        stats.harvest +
        ' 份　钓鱼 ' +
        stats.fish +
        ' 次　采矿 ' +
        stats.ore +
        ' 次<br>击败果冻怪 ' +
        stats.foes +
        ' 只　出货 ' +
        stats.sold +
        ' G</p>' +
        button('resume', done ? '继续生活' : '返回', false, 'wide')
    );
  }
  function map() {
    const m = B.maps[s.floor];
    const pins = s.floor
      ? [
          { x: 11, y: 14, id: 'exit', name: '出口' },
          { x: 11, y: 2, id: 'deeper', name: s.floor === 3 ? '宝箱' : '下层' }
        ]
      : B.landmarks.map((key) => {
          const p = B.byId(key);
          return {
            ...B.entrance(p),
            id: key,
            name: {
              home: '小屋',
              store: '杂货铺',
              box: '出货',
              yu: '码头',
              smith: '工坊',
              mine: '矿洞',
              bell: '风铃树',
              mill: '磨坊',
              well: '井',
              coop: '鸡舍',
              board: '委托'
            }[key]
          };
        });
    const markerPosition = {
      mill: [24, 25],
      well: [24, 42],
      home: [38, 36],
      box: [45, 54],
      coop: [55, 34],
      store: [75, 35],
      board: [61, 49]
    };
    const markers = pins
      .map((p) => {
        const [x, y] = markerPosition[p.id] || [(100 * (p.x + 0.5)) / m.w, (100 * (p.y + 0.6)) / m.h];
        return (
          '<button data-do="go" class="pin" data-key="' +
          p.id +
          '" style="left:' +
          x +
          '%;top:' +
          y +
          '%">' +
          p.name +
          '</button>'
        );
      })
      .join('');
    modal(
      'map',
      s.floor ? '潮晶矿洞 · ' + s.floor + ' 层' : '风铃湾地图',
      '<div class="mapWrap"><canvas id="chart"></canvas>' +
        markers +
        '</div><p class="center note">红点是你，点地点自动前往。手动移动可中断。</p>' +
        (s.floor
          ? button('go', '带我去出口', true, 'wide', 'exit')
          : '<div class="grid">' +
            button('go', '回农田', true, '', 'farm') +
            button('journal', '找村民') +
            '</div>')
    );
    A.mini($('#chart'), s);
  }
  function bedtime() {
    const dry = Object.values(s.plots).filter((f) => f.crop && !f.wet && f.age < B.crops[f.crop][1]).length;
    modal(
      'bed',
      '海风小屋',
      '<div class="ribbon">' +
        B.date(s) +
        '　·　' +
        B.clock(s) +
        '</div><p>结束今天，明早 6 点醒来。生命和体力将全部恢复。</p>' +
        '<p><strong>' +
        (dry ? '还有 ' + dry + ' 株没有浇水，今晚不会生长。' : '今天的菜苗都喝饱水了。') +
        '</strong></p>' +
        button('sleep', '睡到明天', true, 'wide') +
        button('resume', '再逛一会儿', false, 'wide')
    );
  }
  function nextDay(late = false) {
    cancelFish();
    const ripe = B.sleep(s);
    v.hurt = 0;
    v.act = null;
    v.fx = [];
    v.shake = 0;
    save();
    tone('door');
    modal(
      'morning',
      '早安，风铃湾',
      '<div class="ribbon">' +
        B.date(s) +
        '　·　' +
        (B.rainy(s) ? '今日有雨' : '晴间多云') +
        '</div>' +
        (late ? '<p>夜深了，米糕把你领回了家。</p>' : '') +
        '<p class="center">生命和体力已恢复。' +
        (ripe ? ripe + ' 株作物可以收获了！' : '又是新的一天。') +
        '</p>' +
        (B.rainy(s) ? '<p class="center">雨水已经浇好了整片菜地。</p>' : '') +
        button('resume', '出门', true, 'wide')
    );
  }
  function finale() {
    tone('ok');
    modal(
      'finale',
      '风又唱起了歌',
      '<div class="ribbon">四串风铃 · 全部寻回</div>' +
        '<p>第一声来自田野，第二声来自海面。铜铃和海晶一齐响起时，风铃树上开满了花。</p>' +
        '<p class="center">第 ' +
        s.day +
        ' 天 · 农场主 Lv.' +
        B.level(s) +
        '　故事完成</p>' +
        '<p class="note">委托板解锁了季节货单！每季有一条新航线，在换季前备齐货物，送上货船。</p>' +
        button('resume', '继续在海湾生活', true, 'wide')
    );
    emit('result');
  }
  const facing = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3);
  const toolFor = (k) => (k === 'crystal' ? 'rock' : k);
  const nearbyEnemy = () => s.floor && s.monsters[s.floor].some((m) => B.dist(s, m) < (s.up.sword ? 2.9 : 2.15));
  function focus() {
    if (v.fish) return v.fish;
    const sword = { x: Math.floor(s.x), y: Math.floor(s.y), id: 'sword' };
    if (nearbyEnemy()) return sword;
    if (lock) {
      const p = B.object(s, lock.x, lock.y);
      if (p && B.near(s, p) && ['seed', 'can', 'rock', 'tree', 'crystal'].includes(p.id)) return p;
    }
    const [dx, dy] = B.directions[s.dir],
      a = Math.floor(s.x),
      b = Math.floor(s.y);
    let best = Infinity,
      chosen = null;
    for (let y = b - 2; y <= b + 2; y++)
      for (let x = a - 2; x <= a + 2; x++) {
        const p = B.object(s, x, y);
        if (!p || !B.near(s, p)) continue;
        const X = p.x + 0.5 - s.x,
          Y = p.y + 0.5 - s.y;
        const score =
          Math.hypot(X, Y) -
          (X * dx + Y * dy) * 0.84 +
          (p.id === 'growing' ? 2.5 : 0) +
          (p.id === 'water' ? 0.24 : 0);
        if (score < best) {
          best = score;
          chosen = p;
        }
      }
    if (s.floor && s.monsters[s.floor].length && (!chosen || chosen.id === 'exit')) return sword;
    return chosen;
  }
  function trailColor(k) {
    if (['can', 'water', 'crystal'].includes(k)) return '#a4f6ff';
    if (['tree', 'seed', 'bush'].includes(k)) return '#a3ea61';
    if (k === 'rock' || k === 'hoe') return '#f6b65a';
    return '#ffea73';
  }
  function spray(x, y, color, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        d = 5 + Math.random() * 17;
      v.fx.push({
        x: x * A.T,
        y: y * A.T - 4,
        color: i % 4 ? color : '#fff8ba',
        dx: Math.cos(a) * d,
        dy: Math.sin(a) * d - 15,
        len: 0.45,
        life: 0.45
      });
    }
  }
  function award(prev) {
    const level = B.level(s);
    if (level > prev) {
      s.energy = B.maxEnergy(s);
      notice('农场主 Lv.' + level + ' · 体力回满' + (level === 5 ? ' · 采集加速' : ''), 3);
      tone('ok');
    }
  }
  function strike() {
    if (v.act || !s.floor) {
      if (!s.floor) toast('进入北边矿洞后可以挥剑');
      return;
    }
    grace = 0;
    v.act = { id: 'sword', left: 0.28, duration: 0.28 };
    const monsters = s.monsters[s.floor],
      lv = B.level(s);
    const range = s.up.sword ? 2.9 : 2.15;
    const targets = monsters.filter((m) => B.dist(s, m) <= range).sort((a, b) => B.dist(a, s) - B.dist(b, s));
    if (targets.length) s.dir = facing(targets[0].x - s.x, targets[0].y - s.y);
    const [dx, dy] = B.directions[s.dir];
    v.fx.push({
      slash: true,
      x: s.x * A.T,
      y: s.y * A.T,
      angle: Math.atan2(dy, dx) - 1.1,
      size: range * 18,
      life: 0.23,
      len: 0.23
    });
    tone(targets.length ? 'hit' : 'sword');
    for (const m of targets) {
      m.hp -= (s.up.sword ? 4 : 2) + (lv >= 8 ? 2 : 0);
      spray(m.x, m.y, '#d384ff');
      v.shake = 1.5;
      if (m.hp <= 0) {
        B.add(s, 'slime');
        s.xp += 10;
        s.stats.foes++;
        if (m.king) {
          B.add(s, 'gem', 2);
          toast('果冻王 · 海晶 +2');
        } else toast('果冻胶 +1');
      } else {
        const d = Math.max(0.1, B.dist(s, m));
        move(m, ((m.x - s.x) / d) * 0.14, ((m.y - s.y) / d) * 0.14);
      }
    }
    s.monsters[s.floor] = monsters.filter((m) => m.hp > 0);
    if (targets.length && !s.monsters[s.floor].length)
      notice(s.floor === 3 ? '北侧宝箱已解锁' : '北侧通往下一层的梯子已开启', 4);
    if (targets.length) {
      award(lv);
      save();
    }
  }
  function foes(dt) {
    if (grace > 0 && !v.walking) {
      grace -= dt;
      return;
    }
    grace = 0;
    for (const m of s.monsters[s.floor]) {
      const d = B.dist(s, m);
      if (d < 0.85 && v.hurt <= 0) {
        s.hp--;
        v.hurt = 1.25;
        v.shake = 3;
        stopRoute();
        tone('hurt');
        spray(s.x, s.y, '#ff5c4a');
        if (s.hp <= 0) {
          B.enter(s, 0);
          s.x = 18.5;
          s.y = 14.6;
          s.hp = 3;
          s.energy = Math.max(5, Math.floor(s.energy * 0.5));
          v.hurt = 0;
          v.fx = [];
          save();
          modal(
            'rescue',
            '在门廊醒来',
            '<p>陶陶把你带回了家。背包里的东西都还在，体力消耗了一半。去井边喝口水，或先休息一晚。</p>' +
              button('resume', '我没事了', true, 'wide')
          );
          return;
        }
        save();
      }
      if (d > 0.64) {
        const speed = (m.king ? 1.65 : 1.22) * dt;
        const dx = ((s.x - m.x) / d) * speed,
          dy = ((s.y - m.y) / d) * speed;
        if (!move(m, dx, dy)) move(m, dy, -dx);
      }
    }
  }
  function cancelFish() {
    v.fish = null;
    $('#reel').hidden = true;
    hud.classList.remove('fishing');
  }
  function fish(o) {
    stopWalk();
    v.fish = { ...o, age: 0, cursor: 0 };
    $('#reel').hidden = false;
    hud.classList.add('fishing');
    write($('#reel em'), touch ? '点击收竿' : '按 E 或点击收竿');
    tone('cast');
  }
  function reel() {
    if (!v.fish) return;
    const delta = Math.abs(v.fish.cursor - 0.5),
      lv = B.level(s);
    if (delta <= 0.16) {
      const perfect = delta <= 0.0384;
      B.catchFish(s, perfect);
      award(lv);
      tone('ok');
      toast(perfect ? '完美！银尾鱼 +1 · 霞光鲷 +1' : '银尾鱼 +1', 2);
      spray(s.x, s.y, '#84deff');
    } else {
      tone('dig');
      toast('鱼溜走了，等浮标进入绿色再试试');
    }
    cancelFish();
    save();
  }
  function perform(o) {
    if (state !== 'playing' || v.act || busy) return;
    if (v.fish) return reel();
    v.route = [];
    goal = null;
    lock = null;
    if (!o) {
      toast('走近农田、人物或建筑，或直接点目标');
      return;
    }
    if (o.id === 'sword') {
      strike();
      return;
    }
    if (!B.near(s, o)) {
      toast('再靠近一点');
      return;
    }
    const dir = facing(o.x + 0.5 - s.x, o.y + 0.5 - s.y);
    s.dir = dir;
    const level = B.level(s),
      out = B.tend(s, o);
    if (out.error) {
      if (o.id === 'seed') {
        seeds();
        msg(out.error);
      } else toast(out.error);
      return;
    }
    if (out.panel) {
      const who = B.villagers.findIndex((p) => p.id === o.id);
      tone('tap');
      if (who !== -1) talk(who);
      else if (o.id === 'water') fish(o);
      else if (o.id === 'home') bedtime();
      else if (o.id === 'store') store();
      else if (o.id === 'box') store(true, true);
      else if (o.id === 'smith') smith();
      else if (o.id === 'board') daily();
      else if (o.id === 'mill') mill();
      else if (o.id === 'bell') journal();
    } else if (['mine', 'exit', 'stairs'].includes(o.id)) {
      stopWalk();
      v.fx = [];
      v.act = null;
      v.hurt = 0;
      grace = s.floor ? 4 : 0;
      notice(
        s.floor ? '潮晶矿洞 ' + s.floor + ' 层 · ' + (touch ? '靠近后点剑攻击' : '靠近后按 E / 7') : '回到风铃湾',
        3
      );
      tone('door');
    } else {
      if (out.msg) toast(out.msg);
      if (out.item) tone('pick');
      else tone(o.id === 'can' ? 'wet' : o.id === 'cat' ? 'ok' : 'dig');
      if (['hoe', 'seed', 'can', 'tree', 'rock', 'crystal', 'harvest', 'bush'].includes(o.id)) {
        v.act = { id: o.id === 'bush' ? 'berry' : o.id, left: 0.24, duration: 0.24 };
        spray(o.x + 0.5, o.y + 0.5, trailColor(o.id));
        if (['hoe', 'seed', 'tree', 'rock', 'crystal'].includes(o.id)) lock = o;
        if (o.id === 'rock' || o.id === 'crystal' || o.id === 'tree') v.shake = 1.4;
      }
    }
    award(level);
    save();
    updateHUD();
  }
  function go(x, y, walkOnly = false) {
    if (state !== 'playing' || v.fish) return;
    const o = walkOnly ? null : B.object(s, x, y),
      target = o || { x, y };
    if (!o && !B.open(s, x, y)) {
      toast('那里走不过去');
      return;
    }
    stopWalk();
    if (o && B.near(s, o) && !v.act) {
      perform(o);
      return;
    }
    const path = B.route(s, target, !!o);
    if (!path) {
      toast('这条路不通，换个方向试试');
      return;
    }
    v.route = path;
    goal = o;
    write($('#notice'), '');
  }
  function locationGo(id) {
    resume();
    if (id === 'exit') return go(11, 14);
    if (id === 'deeper') return go(11, 2);
    if (id === 'farm') return go(18, 15, true);
    const p = B.entrance(B.byId(id));
    go(p.x, p.y);
  }
  function quick(i) {
    if (state !== 'playing' || v.fish) return;
    const tool = B.tools[i];
    if (tool === 'seed') {
      seeds();
      return;
    }
    if (tool === 'sword') return strike();
    if (tool === 'water' && s.floor) {
      toast('到村里的水边钓鱼吧');
      return;
    }
    const m = B.maps[s.floor],
      matches = [];
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        const t = m.get(x, y);
        if (
          t !== tool &&
          !(t === 'soil' && (tool === 'hoe' || tool === 'can')) &&
          !(t === 'crystal' && tool === 'rock')
        )
          continue;
        const o = B.object(s, x, y);
        if (o && toolFor(o.id) === tool) matches.push(o);
      }
    matches.sort((a, b) => B.dist(s, B.center(a)) - B.dist(s, B.center(b)));
    for (const o of matches)
      if (B.route(s, o, true)) {
        go(o.x, o.y);
        return;
      }
    toast(
      { can: '没有需要浇水的幼苗', hoe: '没有空地可翻了', water: '附近没有水域' }[tool] || '这里没有能采集的目标'
    );
  }
  function move(unit, dx, dy) {
    let moved = false;
    const clear = (x, y) => B.open(s, Math.floor(x), Math.floor(y));
    if (dx && clear(unit.x + dx, unit.y)) {
      unit.x += dx;
      moved = true;
    }
    if (dy && clear(unit.x, unit.y + dy)) {
      unit.y += dy;
      moved = true;
    }
    return moved;
  }
  function stopRoute() {
    v.route = [];
    goal = null;
    lock = null;
  }
  function walk(dt) {
    const axis = (...a) => Number(a.some((n) => keys.has(n)));
    let dx = axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft') + joy.x;
    let dy = axis('KeyS', 'ArrowDown') - axis('KeyW', 'ArrowUp') + joy.y;
    const manual = Math.hypot(dx, dy) > 0.13;
    if (manual) stopRoute();
    if (goal?.id === 'sword' && nearbyEnemy() && !v.act) {
      stopRoute();
      strike();
      return;
    }
    const target = v.route[0];
    if (target) {
      dx = target.x - s.x;
      dy = target.y - s.y;
    }
    const len = Math.hypot(dx, dy),
      speed = (target ? 5.8 : keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.6 : 4.35) * dt;
    v.walking = false;
    if (target && len <= speed + 0.001) {
      s.x = target.x;
      s.y = target.y;
      v.route.shift();
      v.walking = true;
    } else if (manual || target) {
      s.dir = facing(dx, dy);
      v.walking = move(s, (dx * speed) / len, (dy * speed) / len);
      if (!v.walking && target) stopRoute();
    }
    if (!v.route.length && goal && !v.act) {
      const o = goal;
      goal = null;
      perform(o);
    }
  }
  $('#quick').innerHTML = B.tools
    .map(
      (k, i) =>
        '<button data-do="quick" data-key="' +
        i +
        '" title="' +
        (i + 1) +
        ' · ' +
        B.verbs[k] +
        '" aria-label="' +
        B.verbs[k] +
        '">' +
        pic(k) +
        '<kbd>' +
        (i + 1) +
        '</kbd>' +
        (i === 1 ? '<b></b>' : '') +
        '</button>'
    )
    .join('');
  const quickButtons = [...document.querySelectorAll('#quick button')];
  function missionLabel() {
    const q = B.quests[s.quest];
    if (s.floor) return '果冻怪 × ' + s.monsters[s.floor].length;
    if (!q) return s.stats.lastShipment === Math.ceil(s.day / 7) ? '本季已发货' : '查看季节货单';
    if (B.has(s, q.cost)) return '找' + B.villagers[s.quest].name + '交付';
    if (s.quest === 0) {
      const n = s.bag.radish || 0,
        planted = Object.values(s.plots).filter((f) => f.crop === 'radish');
      if (planted.some((f) => f.age >= 1)) return '收萝卜 ' + n + '/3';
      if (planted.some((f) => !f.wet)) return '给萝卜浇水';
      if (planted.length + n >= 3) return '回小屋过夜';
      return s.bag.radishSeed ? '播种萝卜 ' + n + '/3' : '去买萝卜种子';
    }
    return (
      q.name +
      '　' +
      Object.entries(q.cost)
        .map(([i, n]) => Math.min(s.bag[i] || 0, n) + '/' + n)
        .join(' · ')
    );
  }
  function updateHUD() {
    if (!s) return;
    v.target = goal || focus();
    const target = v.target;
    write($('#day'), s.floor ? '矿洞 ' + s.floor : B.date(s));
    write($('#clock'), B.clock(s));
    icon($('#weather'), s.floor ? 'gem' : B.rainy(s) ? 'rain' : s.time > 1110 ? 'moon' : 'sun');
    write($('#coins'), s.coins);
    write($('#energy b'), s.energy + ' / ' + B.maxEnergy(s));
    $('#energy i').style.width = (s.energy / B.maxEnergy(s)) * 100 + '%';
    $('#energy').classList.toggle('low', s.energy < 20);
    write($('#hearts'), s.floor || s.hp < 6 ? '♥'.repeat(s.hp) + '♡'.repeat(6 - s.hp) : '');
    const action = target ? target.id : '';
    const active = toolFor(action);
    icon(
      $('#tool'),
      action === 'seed'
        ? s.seed + 'Seed'
        : {
            store: 'bag',
            box: 'coin',
            well: 'can',
            cat: 'heart',
            coop: 'egg',
            board: 'book',
            mine: 'rock',
            smith: 'rock',
            mill: 'bread',
            bush: 'berry',
            home: 'moon',
            growing: target?.crop
          }[action] ||
            action ||
            'bell'
    );
    write($('#act b'), v.fish ? '收竿' : B.verbs[action] || '互动');
    icon(quickButtons[1].querySelector('img'), s.seed + 'Seed');
    write(quickButtons[1].querySelector('b'), s.bag[s.seed + 'Seed'] || 0);
    for (let i = 0; i < 7; i++) quickButtons[i].classList.toggle('current', B.tools[i] === active);
    const q = B.quests[s.quest];
    const summary = missionLabel();
    if ($('#quest').dataset.label !== summary) {
      $('#quest').dataset.label = summary;
      $('#quest').innerHTML = pic(s.floor ? 'slime' : q ? Object.keys(q.cost)[0] : 'bell') + summary;
    }
  }
  function changeItem(a, k) {
    let ok = false;
    if (a === 'deliver') {
      if (!B.deliver(s, visitor)) return;
      if (s.quest === 4) {
        finale();
        return true;
      }
      talk(visitor, B.quests[visitor].line);
      ok = true;
    } else if (a === 'give') {
      ok = B.receive(s, visitor);
      talk(
        visitor,
        ok
          ? s.friends[visitor] === 5
            ? '咱们已经是挚友啦！请收下 5 袋雪铃花种子和 100 金币。'
            : '是我最喜欢的' + B.names[B.villagers[visitor].gift] + '！谢谢你。'
          : ''
      );
    } else if (a === 'task' || a === 'ship') {
      ok = a === 'ship' ? B.ship(s) : B.deliver(s, -1);
      daily();
    } else {
      const kind = { all: 'sell', five: 'buy' }[a] || a;
      const quantity = a === 'all' ? s.bag[k] : a === 'five' ? 5 : 1;
      ok = B.trade(s, kind, k, quantity);
      if (a === 'make') smith();
      else if (a === 'eat') bag();
      else store(kind === 'sell', state === 'box');
    }
    if (ok) tone('ok');
    else msg('需要的物品或金币还不够');
    return ok;
  }
  async function action(a, k) {
    if (!ready || busy || state === 'destroyed') return;
    if (state === 'moved' && !['back', 'menu', 'export'].includes(a)) return;
    if (v.fish && !['act', 'pause', 'reel'].includes(a)) return;
    if (a !== 'act' && a !== 'reel' && a !== 'quick') tone('tap');
    switch (a) {
      case 'start':
        await start();
        break;
      case 'menu':
        await home(state === 'moved');
        break;
      case 'forceExit':
        await home(true);
        break;
      case 'audio':
        sound(!muted);
        if (state === 'paused') pause();
        break;
      case 'medals':
        achievements();
        break;
      case 'full':
        if (S.desktop) return parent.Arcade.fullscreen();
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await root.requestFullscreen();
        } catch {
          if (s) msg('当前浏览器不支持全屏，可在系统菜单隐藏工具栏。');
          else write($('#source'), '当前浏览器不支持全屏');
        }
        break;
      case 'back':
        back();
        break;
      case 'pause':
        pause();
        break;
      case 'resume':
        resume();
        break;
      case 'help':
        help();
        break;
      case 'sync':
        save();
        pairing();
        break;
      case 'nextLink':
        linkIndex++;
        pairing();
        break;
      case 'copy':
        try {
          await navigator.clipboard.writeText(S.links[linkIndex].url);
          msg('已复制，可在自己的手机上打开');
        } catch {
          msg('请长按上方地址复制');
        }
        break;
      case 'export':
        if (s || S.latest) S.exportFile(s || S.latest);
        break;
      case 'backup':
        if (S.backup) S.exportFile(S.backup);
        break;
      case 'import':
        $('#import').value = '';
        $('#import').click();
        break;
      case 'overwrite':
        if (imported) {
          await start(imported);
          imported = null;
        }
        break;
      case 'bag':
        bag();
        break;
      case 'seeds':
        seeds();
        break;
      case 'pickSeed':
        s.seed = k;
        resume();
        save();
        toast('选用' + B.names[k] + '种子');
        break;
      case 'journal':
        journal();
        break;
      case 'map':
        map();
        break;
      case 'go':
        locationGo(k);
        break;
      case 'shopHere':
      case 'buyTab':
        store();
        break;
      case 'sellTab':
        store(true);
        break;
      case 'forgeHere':
        smith();
        break;
      case 'sleep':
        nextDay();
        break;
      case 'bake':
        if (B.has(s, recipe)) {
          const lv = B.level(s);
          B.spend(s, recipe);
          B.add(s, 'bread');
          s.xp += 4;
          award(lv);
          save();
          mill();
          tone('ok');
          msg('面包出炉了 · 背包内有 ' + s.bag.bread + ' 份');
        }
        break;
      case 'deliver':
      case 'give':
      case 'ship':
      case 'task':
      case 'eat':
      case 'all':
      case 'buy':
      case 'five':
      case 'sell':
      case 'make': {
        const lv = B.level(s);
        if (changeItem(a, k)) {
          award(lv);
          save();
        }
        updateHUD();
        break;
      }
      case 'act':
        perform(focus());
        break;
      case 'reel':
        reel();
        break;
      case 'quick':
        quick(Number(k));
        break;
    }
  }
  on($('#import'), 'change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const data = file.size < 128000 && S.parse(await file.text());
    if (state !== 'sync') return;
    if (!data) {
      msg('无法识别此存档，请选择从风铃湾导出的 JSON 文件。');
      return;
    }
    imported = data;
    modal(
      'importConfirm',
      '导入存档',
      '<div class="ribbon">第 ' +
        data.day +
        ' 天　·　Lv.' +
        B.level(data) +
        '　·　' +
        data.coins +
        ' G</div>' +
        '<p>导入会替换' +
        (S.mode === 'local' || S.desktop ? '本机' : '电脑和手机共用') +
        '的当前进度。需要保留旧进度时，请先导出备份。</p>' +
        (s || S.latest ? button('export', '先备份当前存档', false, 'wide') : '') +
        button('overwrite', '确认导入并继续', true, 'wide') +
        button('back', '取消', false, 'wide')
    );
  });
  on(root, 'click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    b.blur();
    action(b.dataset.do, b.dataset.key);
  });
  function tap(x, y) {
    if (v.fish) return reel();
    const a = Math.floor(x),
      b = Math.floor(y);
    for (const p of [...B.villagers, ...B.sites]) {
      if (!s.floor && a === p.x && y >= p.y - (p.job ? 0.65 : 0.18) && b <= p.y) {
        go(a, p.y);
        return;
      }
    }
    if (!s.floor)
      for (const p of B.buildings) {
        if (a >= p.x && a < p.x + p.w && y >= p.y - 1 && b < p.y + p.h) {
          go(p.door, p.y + p.h - 1);
          return;
        }
      }
    const foe = s.floor && s.monsters[s.floor].find((m) => Math.hypot(m.x - x, m.y - 0.15 - y) < 0.95);
    if (foe) {
      if (B.dist(s, foe) <= (s.up.sword ? 2.9 : 2.15)) {
        stopRoute();
        strike();
        return;
      }
      const dest = { x: Math.floor(foe.x), y: Math.floor(foe.y), id: 'sword' };
      const path = B.route(s, dest, true);
      if (path) {
        stopWalk();
        v.route = path;
        goal = dest;
      }
      return;
    }
    if (!s.floor && !B.object(s, a, b)) {
      for (const dy of [1, 2])
        if (B.terrain(s, a, b + dy) === 'tree') {
          go(a, b + dy);
          return;
        }
    }
    go(a, b);
  }
  on(canvas, 'pointerdown', (e) => {
    enable();
    if (e.button !== 0 || state !== 'playing' || busy) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  on(canvas, 'pointerup', (e) => {
    if (pointer?.id !== e.pointerId || state !== 'playing') return;
    const moved = Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY);
    pointer = null;
    if (moved > 20) return;
    const r = canvas.getBoundingClientRect();
    tap(
      (((e.clientX - r.left) * canvas.width) / r.width + v.left) / A.T,
      (((e.clientY - r.top) * canvas.height) / r.height + v.top) / A.T
    );
  });
  on(canvas, 'pointercancel', () => (pointer = null));
  on(content, 'click', (e) => {
    if (e.target.id !== 'chart') return;
    const m = B.maps[s.floor],
      r = e.target.getBoundingClientRect(),
      x = Math.floor(((e.clientX - r.left) * m.w) / r.width),
      y = Math.floor(((e.clientY - r.top) * m.h) / r.height);
    resume();
    go(x, y);
  });
  function steer(e) {
    const r = $('#joy').getBoundingClientRect(),
      dx = e.clientX - r.x - r.width / 2,
      dy = e.clientY - r.y - r.height / 2;
    const max = r.width * 0.33,
      d = Math.max(max, Math.hypot(dx, dy));
    joy.x = dx / d;
    joy.y = dy / d;
    $('#joy i').style.transform = 'translate(' + joy.x * max + 'px,' + joy.y * max + 'px)';
  }
  on($('#joy'), 'pointerdown', (e) => {
    if (v.fish || state !== 'playing') return;
    joy.pointer = e.pointerId;
    $('#joy').setPointerCapture(e.pointerId);
    steer(e);
  });
  on($('#joy'), 'pointermove', (e) => {
    if (joy.pointer === e.pointerId) steer(e);
  });
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on($('#joy'), evt, (e) => {
      if (joy.pointer !== e.pointerId) return;
      joy.x = joy.y = 0;
      joy.pointer = null;
      $('#joy i').style.transform = '';
    });
  on(root, 'pointerdown', enable);
  const motion = [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ShiftLeft',
    'ShiftRight'
  ];
  on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || busy || !ready || state === 'destroyed') return;
    const code = e.code;
    if (motion.includes(code) && state === 'playing') {
      e.preventDefault();
      keys.add(code);
      return;
    }
    if (!['KeyB', 'KeyE', 'KeyM', 'KeyJ', 'Escape', 'Space', 'Enter'].includes(code) && !/^Digit[1-7]$/.test(code))
      return;
    if (code === 'Enter' && e.target.matches?.('button')) return;
    e.preventDefault();
    if (e.repeat) return;
    enable();
    if (state === 'menu') {
      if (code === 'Enter' || code === 'Space') action('start');
      return;
    }
    if (state === 'playing') {
      if (/^Digit[1-7]$/.test(code)) action('quick', Number(code.at(-1)) - 1);
      else action({ KeyB: 'bag', KeyM: 'map', KeyJ: 'journal', Escape: 'pause' }[code] || 'act');
      return;
    }
    if (
      code === 'Escape' ||
      (state === 'map' && code === 'KeyM') ||
      (state === 'bag' && code === 'KeyB') ||
      (state === 'journal' && code === 'KeyJ')
    )
      back();
    else if (code === 'Enter' && ['paused', 'morning', 'rescue', 'finale'].includes(state)) resume();
  });
  on(window, 'keyup', (e) => keys.delete(e.code));
  on(window, 'blur', () => {
    stopWalk();
    if (state === 'playing' && !busy) pause();
  });
  on(document, 'visibilitychange', () => {
    if (document.hidden) {
      if (state === 'playing' && !busy) pause();
      save(true);
    } else if (state === 'menu')
      S.refresh()
        .then(titleButtons)
        .catch(() => {});
    music();
  });
  on(window, 'pagehide', () => save(true));
  on(window, 'resize', () => {
    if (s) {
      A.setSize(canvas);
      A.draw(canvas, s, v);
    }
  });
  function frame(now) {
    const dt = Math.min(0.08, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if (s && state === 'playing' && !busy) {
      v.t += dt;
      if ((noticeTime -= dt) <= 0) write($('#notice'), '');
      if ((toastTime -= dt) <= 0) write($('#toast'), '');
      if (v.act && (v.act.left -= dt) <= 0) v.act = null;
      v.hurt = Math.max(0, v.hurt - dt);
      v.shake = Math.max(0, v.shake - dt * 10);
      if (v.fx.length) v.fx = v.fx.filter((q) => (q.life -= dt) > 0);
      s.seconds += dt;
      s.time += dt * 3;
      if (s.time >= 1440) nextDay(true);
      else if (v.fish) {
        v.fish.age += dt;
        v.fish.cursor = 0.5 - 0.5 * Math.cos(v.fish.age * 2.38);
        $('#reel span b').style.left = 'calc(' + v.fish.cursor * 100 + '% - 4px)';
      } else {
        walk(dt);
        if (state === 'playing' && s.floor) foes(dt);
      }
      if (now - lastHud >= 50) {
        lastHud = now;
        updateHUD();
      }
      A.draw(canvas, s, v);
    }
    if (s && !busy && S.active && S.mode !== 'cloud' && now - lastSave > (S.mode === 'local' ? 3200 : 1050))
      save();
    if (state !== 'destroyed') frameId = requestAnimationFrame(frame);
  }
  function destroy() {
    if (state === 'destroyed') return;
    save(true);
    S.release();
    cancelAnimationFrame(frameId);
    events.abort();
    change('destroyed');
    s = null;
    audio?.close();
    track.removeAttribute('src');
    track.load();
    root.remove();
  }
  let loadError;
  window.GameAPI = Object.freeze({
    id,
    version,
    get loadError() { return loadError; },
    start: async () => {
      await initial;
      if (!s && state !== 'destroyed') await start();
    },
    pause: () => {
      if (state === 'playing') pause();
    },
    resume: () => {
      if (state === 'paused') resume();
    },
    setMuted: sound,
    getState: snapshot,
    getAchievements: medals.list,
    showAchievements: async () => { await initial; achievements(); },
    getSave: () => (s && S.active ? S.packet(s) : null),
    menu: () => home(state === 'moved'),
    destroy
  });
  const initial = S.init(lost, updateSync).then(() => {
    if (state === 'destroyed') return;
    ready = true;
    medals.sync(true);
    if (S.desktop) $('#title [data-do="sync"] span').textContent = '存档管理';
    titleButtons();
    emit('ready');
    frameId = requestAnimationFrame(frame);
  }, (error) => {
    if (!S.desktop) throw error;
    loadError = error.message;
  });
})();
