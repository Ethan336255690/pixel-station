'use strict';

const $ = (selector, node = document) => node.querySelector(selector);
const all = (selector, node = document) => [...node.querySelectorAll(selector)];
const bridge = window.chrome.webview;
const pending = new Map();
let nextSequence = 0;

function request(op, fields = {}) {
  return new Promise((resolve, reject) => {
    const seq = ++nextSequence;
    pending.set(seq, { resolve, reject });
    bridge.postMessage({ seq, op, ...fields });
  });
}
bridge.addEventListener('message', async ({ data }) => {
  if (data.event === 'close') {
    const ok = await exitGame();
    bridge.postMessage({ op: ok ? 'close' : 'cancelClose' });
    return;
  }
  const task = pending.get(data.seq);
  if (!task) return;
  pending.delete(data.seq);
  if (data.error) task.reject(new Error(data.error));
  else task.resolve(data.result);
});

function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', 'icons.svg#' + name);
  svg.append(use);
  svg.setAttribute('aria-hidden', 'true');
  if (name === 'Play') svg.classList.add('play');
  return svg;
}
function icons(node) {
  for (const mark of all('[data-icon]', node)) mark.replaceWith(icon(mark.dataset.icon));
}
icons(document);
icons($('#card').content);

let toastTimer;
function toast(text) {
  clearTimeout(toastTimer);
  $('#toast').textContent = text;
  $('#toast').hidden = false;
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 2800);
}
let games = [], savedTab = false, listView = false;
const search = $('#search'), library = $('#library'), details = $('#details'), install = $('#install');
const label = game => game.progress?.resumable ? '继续游戏' : '开始游戏';
const when = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
function setCover(image, game) {
  image.classList.toggle('fallback', !game.cover);
  image.src = game.cover || 'favicon.svg';
}
function showDetails(game) {
  details.dataset.game = game.id;
  setCover($('.detail-cover'), game);
  $('#gameTitle').textContent = game.title;
  $('small', details).textContent = game.version ? 'v' + game.version : '';
  $('#description').textContent = game.description || game.intro || game.genre || '';
  $('.hint', details).hidden = !game.guide;
  $('.hint', details).textContent = game.guide;
  $('.detail-save span').textContent = game.progress?.summary ||
    (game.apiVersion === 1 ? '本机自动存档' : '由游戏自行保存进度');
  $('.action span', details).textContent = label(game);
  $('.action', details).onclick = () => play(game);
  $('#menu').hidden = game.apiVersion !== 1;
  $('#menu').onclick = () => play(game, 'menu');
  details.showModal();
}
function card(game) {
  const el = $('#card').content.firstElementChild.cloneNode(true);
  const at = selector => $(selector, el);
  el.dataset.game = game.id;
  at('h2').textContent = game.title;
  at('.subtitle').textContent = game.subtitle || game.id.toUpperCase();
  at('.version').textContent = game.version ? 'v' + game.version : '';
  setCover(at('img'), game);
  const tags = game.tags || [];
  at('.genre').append(icon(tags.includes('农场') ? 'Sprout' : tags.includes('动作') ? 'Swords' : 'Gamepad2'),
    game.genre || '独立游戏');
  const slot = game.progress;
  if (game.achievements && game.apiVersion === 1) {
    const honors = at('.honors');
    honors.hidden = false;
    const progress = slot?.total ? slot.earned + ' / ' + slot.total : '成就';
    at('.honors span').textContent = progress;
    honors.setAttribute('aria-label', game.title + ' · 查看成就' + (slot?.total ? ' ' + progress : ''));
    honors.title = '查看' + game.title + '成就';
    honors.onclick = () => play(game, 'medals');
  }
  at('.desc').textContent = slot && (savedTab || slot.resumable)
    ? slot.summary : game.intro || game.description || game.genre || '离线游戏';
  if (savedTab || slot?.fallback) {
    at('.stamp').hidden = false;
    at('.stamp span').textContent = (slot.fallback ? '已读取备份 · ' : '上次保存 · ') + when.format(slot.updated);
  }
  at('.action span').textContent = label(game);
  at('.action').setAttribute('aria-label', label(game) + ' ' + game.title);
  at('.action').onclick = () => play(game);
  for (const button of [at('.more'), at('.cover')]) {
    button.setAttribute('aria-label', '查看' + game.title + '详情');
    button.onclick = () => showDetails(game);
  }
  return el;
}
function render() {
  const query = search.value.trim().toLowerCase();
  const visible = savedTab
    ? games.filter(game => game.progress).sort((a, b) => b.progress.updated - a.progress.updated)
    : games.filter(g => [g.title, g.subtitle, g.genre, g.id, g.intro, g.description, ...(g.tags || [])].join(' ').toLowerCase().includes(query));
  library.classList.toggle('compact', savedTab || listView);
  library.replaceChildren(...visible.map(card));
  $('#empty').hidden = !!visible.length;
  $('.keys').hidden = !visible.length;
  if (!visible.length) {
    const empty = !savedTab && !games.length;
    $('#empty h2').textContent = savedTab ? '还没有存档，去玩一局吧' : empty ? '游戏库里还没有游戏' : '没有找到匹配的游戏';
    $('#empty button').textContent = savedTab ? '前往游戏大厅' : empty ? '添加游戏' : '清除搜索';
    $('#empty button').onclick = empty ? () => install.showModal() : () => { search.value = ''; tab(false); };
  }
}
function tab(showSaves) {
  savedTab = showSaves;
  $('#heading').textContent = savedTab ? '我的存档' : '选择游戏';
  $('#filters').hidden = savedTab;
  $('#folder').hidden = $('#about').hidden = !savedTab;
  $('#games').removeAttribute('aria-current');
  $('#saves').removeAttribute('aria-current');
  $(savedTab ? '#saves' : '#games').setAttribute('aria-current', 'page');
  render();
}
async function scan(announce = false) {
  const notice = $('#notice');
  try {
    const catalog = await request('list');
    games = catalog.games;
    $('#workspace').hidden = !catalog.workspace;
    notice.hidden = !catalog.warnings.length;
    notice.textContent = catalog.warnings.join('\n');
    if (announce) {
      search.value = '';
      tab(false);
      toast(catalog.updated?.length ? '已更新 · ' + catalog.updated.join('、') : '已刷新 · 共 ' + games.length + ' 款游戏');
    } else {
      render();
      if (catalog.updated?.length) toast('已更新 · ' + catalog.updated.join('、'));
    }
  } catch (err) {
    notice.hidden = false;
    notice.textContent = '无法读取游戏库。' + err.message;
  }
}
for (const dialog of all('dialog')) {
  $('.close', dialog).onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
}
$('#games').onclick = () => tab(false);
$('#saves').onclick = () => tab(true);
$('#add').onclick = () => install.showModal();
$('#refresh').onclick = () => scan(true);
$('#scan').onclick = () => { install.close(); scan(true); };
$('#openGames').onclick = () => request('games');
$('#folder').onclick = () => request('saves');
search.addEventListener('input', render);
for (const mode of ['grid', 'list']) {
  $('#' + mode).onclick = () => {
    listView = mode === 'list';
    $('#grid').setAttribute('aria-pressed', !listView);
    $('#list').setAttribute('aria-pressed', listView);
    render();
  };
}

function fullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen();
  return request('fullscreen');
}
function onKey(event) {
  if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.key;
  if (key === 'F11') {
    event.preventDefault();
    if (!event.repeat) fullscreen();
    return;
  }
  if ($('#lobby').hidden || details.open || install.open) return;
  if (key === 'F5') {
    event.preventDefault();
    if (!event.repeat) scan(true);
    return;
  }
  const buttons = all('.action', library);
  if (event.target === search) {
    if (key === 'Escape') { search.value = ''; search.blur(); render(); }
    if (key === 'Enter') buttons[0]?.click();
  } else if (key === '/' && !savedTab) {
    event.preventDefault();
    search.focus();
  } else if (buttons.length && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
    event.preventDefault();
    const current = buttons.indexOf(document.activeElement);
    const columns = getComputedStyle(library).gridTemplateColumns.split(' ').length;
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[key];
    const index = current < 0 ? (delta < 0 ? buttons.length - 1 : 0) : (current + delta + buttons.length) % buttons.length;
    buttons[index].focus();
  } else if (key === 'Enter' && !event.repeat && event.target === document.body) buttons[0]?.click();
}
window.addEventListener('keydown', onKey);
scan();
