'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomBytes } = require('node:crypto');
const QR = require('./vendor/qrcode');
const Bay = require('./world');

const port = Number(process.env.PORT || 4178);
const store = process.env.WINDBELL_DATA || path.join(__dirname, '存档');
const file = path.join(store, 'farm.json'),
  keyfile = path.join(store, 'device.key');
const randomKey = () => randomBytes(16).toString('hex');
fs.mkdirSync(store, { recursive: true });
if (!fs.existsSync(keyfile)) fs.writeFileSync(keyfile, randomKey(), { flag: 'wx', mode: 0o600 });
const key = fs.readFileSync(keyfile, 'utf8').trim();
let saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { data: null, at: 0, revision: 0 };
if (!/^[a-f0-9]{32}$/.test(key) || (saved.data && !Bay.valid(saved.data)))
  throw Error('存档或配对密钥无法读取，已保留原文件。');

const publicFiles = [
  'index.html',
  'world.js',
  'paint.js',
  'game.js',
  'sync.js',
  'awards.js',
  'awards.css',
  'style.css',
  'game.json',
  'assets/bay.png',
  'assets/neighbors.png',
  'assets/breeze.mp3',
  'assets/mark.svg'
];
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};
function addresses() {
  return Object.entries(os.networkInterfaces())
    .filter(([name]) => !/vmware|virtual|vEthernet|loopback|bluetooth/i.test(name))
    .flatMap(([, adapters]) =>
      adapters
        .filter(
          (n) =>
            n.family === 'IPv4' && !n.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)
        )
        .map((n) => n.address)
    );
}
function pairLink(ip) {
  const url = 'http://' + ip + ':' + port + '/#pair=' + key;
  const qr = new QR(-1, 0);
  qr.addData(url);
  qr.make();
  return { url, modules: qr.modules };
}
const localHosts = ['localhost', '127.0.0.1'];
let writer = null,
  seq = 0,
  last = 0,
  transfer;
function commit(data) {
  const next = { data, at: Date.now(), revision: saved.revision + 1 };
  fs.writeFileSync(file + '.tmp', JSON.stringify(next), { mode: 0o600 });
  fs.renameSync(file + '.tmp', file);
  saved = next;
}
function reply(res, n, obj) {
  res.writeHead(n, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function handoff(res) {
  if (transfer) return reply(res, 409, { error: 'busy' });
  function take() {
    transfer = null;
    if (res.destroyed) return;
    writer = randomKey();
    seq = 0;
    last = Date.now();
    reply(res, 200, { ...saved, writer });
  }
  // Ask the old page for its next heartbeat before giving the farm to a new tab.
  if (writer && Date.now() - last < 2500) {
    const timer = setTimeout(take, 1700);
    transfer = () => {
      clearTimeout(timer);
      take();
    };
  } else take();
}
function sync(body, res) {
  if (!body || body.key !== key) return reply(res, 403, { error: 'pair' });
  if (body.op === 'read') return reply(res, 200, saved);
  if (body.op === 'claim') return handoff(res);
  if (body.op !== 'save') return reply(res, 400, { error: 'operation' });
  if (!writer || body.writer !== writer) return reply(res, 409, { error: 'moved' });
  if (!Number.isSafeInteger(body.seq) || body.seq <= seq) return reply(res, 409, { error: 'late' });
  if (!Bay.valid(body.data)) return reply(res, 422, { error: 'invalid' });
  if (!saved.data || JSON.stringify(saved.data) !== JSON.stringify(body.data)) commit(body.data);
  seq = body.seq;
  last = Date.now();
  reply(res, 200, { at: saved.at, revision: saved.revision, moved: !!transfer });
  if (transfer) transfer();
}
const server = http.createServer(async (req, res) => {
  try {
    const ip = req.socket.remoteAddress.replace(/^::ffff:/, '');
    const host = req.headers.host || '';
    const local = localHosts.includes(ip) && localHosts.some((h) => host === h + ':' + port);
    const lan = addresses();
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!local && !lan.some((h) => host === h + ':' + port)) return reply(res, 403, {});
    const url = req.url.split('?')[0];
    if (url === '/api/device' && req.method === 'GET') {
      return reply(res, 200, local ? { key, links: lan.map(pairLink) } : { links: [] });
    }
    if (url === '/api/sync' && req.method === 'POST') {
      if (
        (req.headers.origin && req.headers.origin !== 'http://' + host) ||
        req.headers['content-type'] !== 'application/json'
      )
        return reply(res, 403, {});
      let data = '';
      req.setEncoding('utf8');
      for await (const part of req) {
        data += part;
        if (data.length > 128000) return reply(res, 413, {});
      }
      try {
        sync(JSON.parse(data), res);
      } catch (e) {
        if (e instanceof SyntaxError || e instanceof TypeError) return reply(res, 400, {});
        throw e;
      }
      return;
    }
    const name = url === '/' ? 'index.html' : url.slice(1);
    if (!['GET', 'HEAD'].includes(req.method) || !publicFiles.includes(name)) return reply(res, 404, {});
    const f = path.join(__dirname, name),
      size = fs.statSync(f).size;
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = range ? Number(range[1]) : 0,
      end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size });
      return res.end();
    }
    if (range) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
    res.writeHead(range ? 206 : 200, {
      'Content-Type': types[path.extname(name)],
      'Content-Length': end - start + 1,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(f, { start, end })
      .on('error', () => res.destroy())
      .pipe(res);
  } catch (err) {
    console.error(err.message);
    if (!res.headersSent) reply(res, 500, { error: 'disk' });
    else res.destroy();
  }
});
const landing = 'http://127.0.0.1:' + port + '/';
function show() {
  if (process.argv.includes('--open') && process.platform === 'win32')
    require('node:child_process')
      .spawn('explorer.exe', [landing], { windowsHide: true, stdio: 'ignore', detached: true })
      .unref();
}
server.on('error', async (e) => {
  if (e.code === 'EADDRINUSE') {
    try {
      const r = await fetch(landing + 'game.json', { signal: AbortSignal.timeout(1500) });
      if ((await r.json()).id === 'windbell-bay') {
        show();
        return;
      }
    } catch {}
  }
  console.error('启动失败', e.message);
  process.exitCode = 1;
});
server.listen(port, '0.0.0.0', () => {
  console.log('风铃湾 · 在电脑上打开 ' + landing);
  console.log('手机连同一 Wi-Fi，扫描游戏里「换设备」的二维码。游玩时请保留此窗口。');
  show();
});
