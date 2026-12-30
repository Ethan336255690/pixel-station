'use strict';

// Source: 公共组件/awards.js. Each game ships a local copy and owns its saved counters.
function awardBook(gameId, rows, progress) {
  const seen = new Set();
  function list() {
    const scores = progress();
    return rows.map(([id, title, goal, description]) => {
      const value = Math.min(goal, Math.max(0, Math.floor(scores[id]) || 0));
      return { id, title, goal, description, progress: value, unlocked: value >= goal };
    });
  }

  function sync(silent = false) {
    const titles = [];
    if (silent) seen.clear();
    for (const item of list()) {
      if (!item.unlocked || seen.has(item.id)) continue;
      seen.add(item.id);
      if (silent) continue;
      titles.push(item.title);
      window.dispatchEvent(new CustomEvent('game:achievement', {
        detail: { id: gameId, achievementId: item.id, title: item.title }
      }));
    }
    if (titles.length) {
      const host = document.querySelector('dialog[open]') || document.body;
      let toast = document.querySelector('.award-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.className = 'award-toast';
        toast.setAttribute('role', 'status');
        toast.addEventListener('animationend', () => toast.remove());
      }
      host.append(toast);
      toast.textContent = '★  成就达成　' + titles.join(' · ');
    }
  }

  function html() {
    const items = list();
    const count = items.filter(item => item.unlocked).length;
    return '<div class="award-count">已达成 ' + count + ' / ' + items.length + '</div>' +
      '<div class="award-grid">' + items.map(({ title, description, progress, goal, unlocked }) =>
        '<div class="award-tile' + (unlocked ? ' earned' : '') + '">' +
        '<div class="award-head"><span class="award-star">' + (unlocked ? '★' : '☆') + '</span>' +
        title + '<span class="award-value">' + (unlocked ? '达成' : progress + ' / ' + goal) + '</span></div>' +
        '<div class="award-text">' + description + '</div>' +
        '<div class="award-bar"><div style="width:' + progress / goal * 100 + '%"></div></div></div>'
      ).join('') + '</div>';
  }
  return { list, sync, html };
}
