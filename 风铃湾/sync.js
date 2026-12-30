'use strict';

// Only the device that claimed this save is allowed to change the shared copy.
const FarmSave = (() => {
  const slot = 'arcade:windbell-bay:v1',
    device = slot + ':device';
  const read = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  function write(k, v) {
    try {
      localStorage.setItem(k, v);
      return true;
    } catch {
      return false;
    }
  }
  function parse(str) {
    try {
      const data = JSON.parse(str);
      if (Bay.valid(data)) return data;
    } catch {}
    return null;
  }
  // The hub has already claimed this slot before creating the game frame.
  const cloud = window.frameElement?.hasAttribute('data-arcade') && parent.Arcade;
  const api = new URL('./api/', location.href);
  let key = null,
    links = [],
    lease = null,
    local = parse(read(slot)),
    latest = local,
    mode = 'local',
    status = '',
    serial = 0;
  let moved = () => {},
    change = () => {};
  function signal(text) {
    if (status !== text) {
      status = text;
      change();
    }
  }
  async function request(endpoint, body, keepalive = false) {
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 5000);
    try {
      const options = { signal: abort.signal, cache: 'no-store' };
      if (body)
        Object.assign(options, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, ...body }),
          keepalive
        });
      const r = await fetch(new URL(endpoint, api), options);
      const json = await r.json();
      if (!r.ok) throw Error(json.error || 'unavailable');
      return json;
    } finally {
      clearTimeout(timer);
    }
  }
  async function init(onMoved, onChange) {
    moved = onMoved;
    change = onChange;
    if (cloud) {
      mode = 'cloud';
      latest = cloud.load('windbell-bay');
      if (latest && !Bay.valid(latest)) throw Error('这份农场存档版本不兼容。');
      signal(cloud.desktop ? '本机存档' : latest ? '已同步' : '已连接');
      return;
    }
    if (location.protocol === 'file:') return;
    const hash = location.hash.match(/^#pair=([0-9a-f]{32})$/);
    key = hash?.[1] || read(device);
    if (hash) history.replaceState(null, '', location.pathname + location.search);
    try {
      const info = await request('device');
      if (!Array.isArray(info.links)) return;
      links = info.links;
      if (info.key) {
        key = info.key;
        mode = 'host';
      } else mode = 'phone';
      if (!key) {
        mode = 'unpaired';
        return;
      }
      const result = await request('sync', { op: 'read' });
      write(device, key);
      latest = result.data;
      signal('已连接');
    } catch (e) {
      if (key) mode = e.message === 'pair' ? 'unpaired' : 'disconnected';
    }
  }
  async function refresh() {
    if (!key || mode === 'unpaired') return;
    const r = await request('sync', { op: 'read' });
    latest = r.data;
  }
  async function claim() {
    if (mode === 'cloud') {
      lease = true;
      return latest;
    }
    if (mode === 'local') return local;
    if (mode === 'unpaired') throw Error('请扫描电脑上「换设备」的二维码');
    const r = await request('sync', { op: 'claim' });
    if (mode === 'disconnected') mode = links.length ? 'host' : 'phone';
    lease = r.writer;
    serial = 0;
    latest = r.data;
    signal('已同步');
    return latest;
  }
  function revoke() {
    lease = null;
    signal('已交接');
    moved();
  }
  async function save(s, keepalive = false) {
    if (!s) return false;
    if (mode === 'cloud') {
      if (!lease) return false;
      latest = s;
      const ok = await cloud.save(packet(s), keepalive);
      signal(cloud.desktop ? (ok ? '已保存' : '保存失败') : (ok ? '已同步' : '待同步'));
      return ok;
    }
    const data = JSON.stringify(s);
    if (mode === 'local') {
      local = latest = s;
      const ok = write(slot, data);
      signal(ok ? '已保存' : '本机存储不可用');
      return ok;
    }
    if (!lease) return false;
    latest = s;
    const writer = lease,
      n = ++serial;
    write(slot + ':backup', data);
    try {
      const r = await request('sync', { op: 'save', writer, seq: n, data: s }, keepalive);
      if (lease !== writer) return false;
      if (r.moved) {
        revoke();
        return true;
      }
      if (n === serial) signal('已同步');
      return true;
    } catch (e) {
      if (lease === writer) {
        if (e.message === 'moved' || e.message === 'pair') revoke();
        else if (e.message !== 'late' && n === serial) signal('待同步');
      }
      return false;
    }
  }
  function packet(s) {
    return {
      data: s,
      summary: '第 ' + s.day + ' 天 · ' + Bay.clock(s) + ' · ' + s.coins + ' G · 风铃 ' + s.quest + '/4',
      resumable: true
    };
  }
  function exportFile(s) {
    if (cloud?.desktop) return cloud.exportFile(s);
    const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '风铃湾-第' + s.day + '天-' + Date.now() + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  function drawQR(canvas, i) {
    const a = links[i].modules;
    const ctx = canvas.getContext('2d'),
      n = a.length;
    canvas.width = canvas.height = (n + 8) * 6;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#142524';
    a.forEach((row, y) =>
      row.forEach((on, x) => {
        if (on) ctx.fillRect((4 + x) * 6, (4 + y) * 6, 6, 6);
      })
    );
  }
  return {
    desktop: !!cloud?.desktop,
    init,
    claim,
    save,
    refresh,
    read,
    write,
    parse,
    drawQR,
    exportFile,
    packet,
    slot,
    release() {
      lease = null;
    },
    get mode() {
      return mode;
    },
    get latest() {
      return latest;
    },
    get links() {
      return links;
    },
    get status() {
      return status;
    },
    get backup() {
      return cloud ? null : parse(read(slot + ':backup'));
    },
    get active() {
      return mode === 'local' || !!lease;
    }
  };
})();
