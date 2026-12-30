'use strict';

const player = $('#player'), veil = $('#cover'), statusText = $('#status');
let session = null;

function status(name, message) {
  statusText.className = name === 'TriangleAlert' ? 'warning' : 'connected';
  statusText.replaceChildren(icon(name), message);
}
function loading(message) {
  veil.hidden = $('.loading', veil).hidden = false;
  $('.message', veil).hidden = true;
  $('.loading span', veil).textContent = message;
}
function problem(title, reason, retry) {
  veil.hidden = $('.message', veil).hidden = false;
  $('.loading', veil).hidden = true;
  $('.message h2', veil).textContent = title;
  $('.message p', veil).textContent = reason;
  $('.message .action', veil).textContent = retry ? '重试保存并退出' : '返回大厅';
  $('.message .action', veil).onclick = () => exitGame();
  const back = $('.message .quiet', veil);
  back.hidden = $('#discard').hidden = !retry;
  back.textContent = '回到游戏';
  back.onclick = () => { veil.hidden = true; session.frame.focus(); };
}

// A snapshot is copied immediately. Repeated pause / exit events share one pending write.
function save(s, packet) {
  if (session !== s || s.stopped) return Promise.resolve(false);
  if (!packet && s.failed) packet = JSON.parse(s.failed);
  if (!packet) return s.writing;
  try {
    const text = JSON.stringify(packet);
    const badges = s.api?.getAchievements?.() || [];
    const earned = badges.filter(item => item.unlocked).length, total = badges.length;
    if (s.previous === text && s.earned === earned && s.total === total) return s.writing;
    const content = JSON.stringify({ game: s.game.id, updated: Date.now(), data: packet.data,
      earned, total,
      summary: packet.summary || '已保存', resumable: packet.resumable !== false });
    s.previous = text;
    s.earned = earned;
    s.total = total;
    s.failed = null;
    s.writing = request('save', { id: s.game.id, content }).then(() => {
      if (s === session && s.previous === text) status('CircleCheck', '已保存');
      return true;
    }).catch(err => {
      if (s === session && s.previous === text) {
        s.failed = text;
        s.previous = null;
        s.error = err.message;
        status('TriangleAlert', '未能保存');
      }
      return false;
    });
    return s.writing;
  } catch (error) {
    s.error = error.message;
    status('TriangleAlert', '未能保存');
    return Promise.resolve(false);
  }
}
function snapshot(s) {
  try { return save(s, s.api?.getSave()); }
  catch (error) {
    s.error = error.message;
    status('TriangleAlert', '未能保存');
    return Promise.resolve(false);
  }
}
async function play(game, target = 'play') {
  if (session) return;
  details.close();
  const s = session = { game, writing: Promise.resolve(true), scroll: window.scrollY };
  $('#lobby').hidden = true;
  $('#toast').hidden = true;
  player.hidden = false;
  $('.bar strong').textContent = game.title;
  $('#exit span').textContent = game.apiVersion === 1 ? '保存并退出' : '返回大厅';
  status('HardDrive', game.apiVersion === 1 ? '本地存档' : '离线运行');
  loading('正在进入' + game.title);
  try {
    const slot = await request('open', { id: game.id });
    if (s !== session || s.closing) return;
    s.game = game = slot.game;
    $('.bar strong').textContent = game.title;
    if (slot.fallback) toast('主存档无法读取，已载入备份。');
    const frame = s.frame = document.createElement('iframe');
    if (game.apiVersion === 1) {
      const current = slot.content ? JSON.parse(slot.content) : null;
      const data = current?.data ?? null;
      if (current && !slot.fallback) {
        s.previous = JSON.stringify({ data, summary: current.summary, resumable: current.resumable });
        s.earned = current.earned;
        s.total = current.total;
      }
      frame.dataset.arcade = '';
      window.Arcade = Object.freeze({
        desktop: true,
        load: id => id === game.id ? data : null,
        save: packet => save(s, packet),
        fullscreen,
        exportFile: file => request('export', { id: game.id, content: JSON.stringify(file) })
          .then(path => toast('已导出到 ' + path), err => toast('导出失败 · ' + err.message))
      });
    }
    frame.title = game.title;
    frame.allow = 'fullscreen; autoplay';
    frame.addEventListener('load', async () => {
      if (s !== session || s.closing) return;
      const child = frame.contentWindow;
      child.addEventListener('keydown', onKey);
      if (game.apiVersion === 1) {
        const api = child.GameAPI;
        if (api?.loadError) {
          problem('无法读取游戏进度', api.loadError + ' 已保留原存档，请确认游戏版本。');
          return;
        }
        if (api?.id !== game.id || typeof api.getSave !== 'function' || typeof api.start !== 'function') {
          problem('无法启动游戏', '请检查游戏接口、存档版本和 game.json 中的编号。');
          return;
        }
        try {
          s.api = api;
          if (target === 'play') await api.start();
          else if (target === 'medals') {
            if (typeof api.showAchievements !== 'function') throw Error('游戏尚未提供成就页面。');
            await api.showAchievements();
          }
          if (s !== session || s.closing) return;
          const tick = () => { if (!s.closing && !s.stopped) snapshot(s); };
          child.addEventListener('game:state', tick);
          child.addEventListener('game:achievement', tick);
          s.timer = setInterval(tick, 5000);
          tick();
        } catch (error) {
          s.api = null;
          problem('无法读取游戏进度', error.message || '请检查游戏版本和存档。');
          return;
        }
      }
      veil.hidden = true;
      child.focus();
    }, { once: true });
    frame.src = game.entry;
    player.append(frame);
  } catch (error) {
    problem('无法打开游戏', error.message);
  }
}
function exitGame(discard = false) {
  const s = session;
  if (!s) return Promise.resolve(true);
  if (s.closing) return s.closing;
  s.closing = Promise.resolve().then(() => finish(s, discard));
  return s.closing;
}
async function finish(s, discard) {
  loading('正在返回大厅');
  if (document.fullscreenElement) await document.exitFullscreen();
  if (!discard) {
    try {
      s.api?.pause?.();
      if (!await snapshot(s)) throw new Error(s.error || '请检查存档目录是否可写。');
    } catch (err) {
      s.closing = null;
      problem('进度还没有保存', err.message + ' 修复后可以在这里重试。', true);
      return false;
    }
  }
  s.stopped = true;
  clearInterval(s.timer);
  try { s.api?.destroy?.(); } catch (err) { console.warn(err); }
  s.frame?.remove();
  delete window.Arcade;
  await request('leave');
  await scan();
  session = null;
  player.hidden = true;
  $('#lobby').hidden = false;
  window.scrollTo(0, s.scroll);
  $('[data-game="' + s.game.id + '"] .action', library)?.focus({ preventScroll: true });
  return true;
}
$('#discard').onclick = () => {
  if (confirm('确定放弃上次成功保存之后的进度并返回大厅吗？')) exitGame(true);
};
$('#exit').onclick = () => exitGame();
$('#full').onclick = fullscreen;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && session?.api && !session.closing) {
    session.api.pause?.();
    snapshot(session);
  }
});
