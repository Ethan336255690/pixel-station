'use strict';
const Paint = (() => {
  const B = Bay,
    T = 24,
    ink = '#492d30',
    cream = '#fff1bd',
    gold = '#ffc24e';
  const cache = new Map(),
    icons = new Map();
  let c;
  const rnd = B.hash;
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function line(x, y, X, Y, col, t = 1) {
    const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
    for (let i = 0; i <= n; i++) rect(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, t, t, col);
  }
  function oval(x, y, rx, ry, col) {
    for (let j = -ry; j <= ry; j++) {
      const a = Math.round(rx * Math.sqrt(1 - (j / (ry + 0.35)) ** 2));
      rect(x - a, y + j, 2 * a + 1, 1, col);
    }
  }
  function box(x, y, w, h, col, edge = ink) {
    rect(x, y, w, h, edge);
    rect(x + 1, y + 1, w - 2, h - 2, col);
  }
  function block(x, y, w, h, col) {
    rect(x + 1, y, w - 2, h, col);
    rect(x, y + 1, w, h - 2, col);
  }
  function stamp(x, y, fn) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    fn();
    c.restore();
  }
  function make(w, h, fn, img = document.createElement('canvas')) {
    const prev = c;
    if (img.width !== w) img.width = w;
    if (img.height !== h) img.height = h;
    c = img.getContext('2d');
    c.clearRect(0, 0, w, h);
    c.imageSmoothingEnabled = false;
    fn();
    c = prev;
    return img;
  }
  function sprite(key, w, h, x, y, fn) {
    if (!cache.has(key)) cache.set(key, make(w, h, fn));
    c.drawImage(cache.get(key), Math.round(x), Math.round(y));
  }
  function flower(x, y, col) {
    rect(x - 1, y - 2, 2, 5, col);
    rect(x - 3, y, 6, 1, col);
    rect(x - 2, y - 1, 4, 3, col);
    rect(x - 1, y, 2, 1, '#ffa939');
  }
  function leaf(x, y, light = '#9dc83f', dark = '#337443') {
    rect(x - 2, y - 1, 4, 3, dark);
    rect(x - 1, y - 2, 4, 3, dark);
    rect(x - 1, y - 1, 3, 1, light);
    rect(x + 1, y - 2, 2, 1, light);
  }
  function bell(x, y) {
    rect(x - 1, y - 6, 3, 2, ink);
    block(x - 4, y - 5, 9, 9, ink);
    rect(x - 5, y + 2, 11, 3, ink);
    rect(x - 1, y + 5, 3, 2, ink);
    block(x - 3, y - 4, 7, 7, '#db7731');
    rect(x - 2, y - 4, 4, 6, gold);
    rect(x - 3, y - 2, 2, 3, cream);
    rect(x - 4, y + 3, 9, 1, gold);
    rect(x, y + 5, 1, 1, gold);
  }
  function heart(x, y, col) {
    for (let i = 0; i < 5; i++) rect(x + i, y + i, 10 - 2 * i, 1, col);
    block(x, y - 3, 5, 4, col);
    block(x + 5, y - 3, 5, 4, col);
    rect(x + 1, y - 2, 2, 1, '#ffdcc7');
  }
  function rock(x, y, kind) {
    const [shade, mid, light, tip] =
      kind === 'gem'
        ? ['#513397', '#5176e0', '#52f4fa', '#e3ffff']
        : kind === 'ore'
          ? ['#843638', '#c75c3a', '#f99a46', '#ffe698']
          : ['#53516a', '#807b8a', '#bbb0a3', '#f1dbc1'];
    for (let i = -6; i <= 7; i++) {
      const w = i < 0 ? 7 + Math.ceil(i * 0.83) : 7 - Math.floor(i * 0.9);
      rect(x - w, y + i, w * 2 + 1, 1, shade);
      rect(x - w + 1, y + i, Math.max(1, w * 2 - 3), 1, i < -2 ? light : mid);
      if (i > -3) rect(x - w + 1, y + i, Math.max(1, w - 1), 1, light);
    }
    rect(x - 2, y - 5, 5, 2, tip);
    rect(x - 4, y - 3, 2, 1, tip);
    rect(x - 5, y - 1, 2, 4, tip);
  }
  function fruit(x, y, id) {
    if (id === 'lily') {
      rect(x, y - 4, 1, 10, '#387043');
      leaf(x + 2, y + 3);
      flower(x, y - 2, '#8883cc');
      flower(x - 3, y - 4, '#fffcea');
      flower(x + 3, y - 4, '#ded8ff');
      return;
    }
    if (id === 'berry') {
      for (const [dx, dy] of [
        [-3, 0],
        [3, -1],
        [0, 3]
      ]) {
        oval(x + dx, y + dy, 3, 3, '#882f58');
        oval(x + dx, y + dy - 1, 2, 2, '#e54a75');
        rect(x + dx - 1, y + dy - 2, 2, 1, '#ffb690');
      }
      leaf(x, y - 4);
      return;
    }
    if (id === 'pumpkin') {
      for (const [u, r] of [
        [-4, 4],
        [4, 4],
        [0, 4]
      ]) {
        oval(x + u, y + 1, r, 5, '#af4b28');
        oval(x + u, y, r - 1, 4, '#f98b21');
        rect(x + u - 1, y - 3, 2, 4, '#ffc338');
      }
      rect(x - 1, y - 6, 2, 4, '#617033');
      leaf(x + 2, y - 5);
      return;
    }
    oval(x, y + 1, 6, 5, '#ae3737');
    oval(x - 1, y, 5, 4, id === 'radish' ? '#fc5070' : '#fa512e');
    rect(x - 4, y - 2, 3, 2, '#ffb596');
    if (id === 'radish') {
      rect(x - 3, y + 4, 7, 2, '#ffe4bc');
      rect(x - 1, y + 6, 2, 2, cream);
      leaf(x + 2, y - 6);
      leaf(x - 2, y - 5, '#c1ed5a');
    } else {
      leaf(x - 2, y - 4);
      leaf(x + 2, y - 3);
    }
  }
  function pict(k) {
    if (k.endsWith('Seed') || k === 'seed') {
      const plant = k === 'seed' ? 'radish' : k.slice(0, -4);
      box(3, 2, 14, 16, '#d08c44');
      rect(4, 3, 12, 12, '#ffdc83');
      rect(4, 4, 12, 2, '#e58536');
      rect(5, 3, 10, 1, cream);
      c.save();
      c.translate(10, 11);
      c.scale(0.6, 0.6);
      fruit(0, 0, plant);
      c.restore();
      return;
    }
    if (B.crops[k] || k === 'berry' || k === 'harvest') {
      fruit(10, 10, k === 'harvest' ? 'radish' : k);
      return;
    }
    const handle = () => {
      line(2, 15, 13, 4, ink, 4);
      line(3, 15, 14, 4, '#af5832', 2);
      line(3, 15, 14, 4, '#ffd07a');
    };
    switch (k) {
      case 'hoe':
      case 'rock':
      case 'tree':
      case 'sword':
        handle();
        if (k === 'sword') {
          line(6, 12, 15, 3, '#31546b', 4);
          line(6, 12, 16, 2, '#9fdae0', 3);
          line(6, 12, 16, 2, '#fffdde');
          line(3, 9, 9, 15, ink, 3);
          line(4, 9, 10, 15, gold, 2);
          rect(2, 16, 3, 2, gold);
        } else if (k === 'tree') {
          for (let i = 0; i < 8; i++) {
            const j = Math.abs(i - 4);
            rect(9 + i, 4 + j, 3, 6, ink);
            rect(9 + i, 5 + j, 2, 4, '#8cb3c2');
            rect(9 + i, 7 + j, 2, 2, cream);
          }
          box(9, 2, 4, 6, '#b47545');
        } else if (k === 'hoe') {
          line(7, 2, 15, 9, ink, 4);
          line(8, 3, 15, 9, '#91aab7', 2);
          box(11, 7, 7, 6, '#7195ae');
          rect(12, 10, 5, 2, '#e2eee2');
        } else {
          for (let i = 0; i <= 12; i++) {
            const v = Math.round(i * i * 0.07);
            rect(5 + i, 2 + v, 3, 4, '#394057');
            rect(5 + i, 3 + v, 2, 2, '#b8d5d5');
          }
          rect(10, 3, 4, 4, '#a65d32');
          rect(11, 4, 2, 2, gold);
        }
        break;
      case 'can':
      case 'sprinkler':
        box(7, 2, 8, 6, '#8cd5dc');
        box(9, 4, 4, 3, '#74a4b7');
        box(14, 7, 5, 7, '#67b3bb');
        line(2, 8, 6, 12, '#284b60', 4);
        line(2, 9, 6, 13, '#99dce7', 2);
        box(5, 6, 11, 11, '#3986ab');
        rect(6, 7, 8, 6, '#6ac2d1');
        rect(7, 7, 2, 7, '#caffef');
        rect(10, 14, 5, 1, '#88dfe7');
        rect(1, 7, 4, 2, '#548cb0');
        break;
      case 'water':
        line(2, 16, 10, 4, ink, 3);
        line(3, 16, 11, 4, '#efa84b');
        line(11, 4, 15, 3, '#864732', 2);
        line(16, 4, 16, 14, '#654544');
        rect(15, 11, 3, 4, '#f44337');
        rect(15, 13, 3, 2, cream);
        rect(4, 14, 4, 3, '#447a89');
        break;
      case 'bag':
        box(6, 1, 8, 5, '#9a4d2f');
        box(3, 3, 14, 15, '#995034');
        rect(4, 7, 12, 9, '#c87937');
        box(1, 10, 4, 7, '#f3ae52');
        box(15, 10, 4, 7, '#f3ae52');
        box(3, 4, 14, 7, '#e88f38');
        rect(4, 5, 10, 2, '#ffc563');
        box(8, 9, 4, 4, gold);
        rect(7, 15, 6, 1, '#eea549');
        break;
      case 'book':
      case 'guide':
        box(3, 2, 14, 16, '#b44132');
        rect(4, 13, 12, 4, cream);
        rect(4, 3, 11, 10, '#ed7848');
        rect(5, 3, 1, 10, '#a54335');
        rect(8, 5, 6, 5, '#ffdf86');
        rect(9, 6, 4, 1, '#b04732');
        rect(12, 14, 2, 5, '#2f927a');
        break;
      case 'map':
        for (let i = 0; i < 3; i++) {
          box(1 + i * 5, i === 1 ? 2 : 4, 7, 13, i === 1 ? '#eeb566' : '#ffe398');
        }
        line(3, 12, 9, 6, '#6ca657', 2);
        line(7, 6, 14, 11, '#53aabc', 2);
        oval(13, 7, 3, 3, '#a13730');
        rect(12, 5, 3, 3, '#ff7751');
        line(11, 8, 13, 11, '#b73728');
        line(15, 8, 13, 11, '#b73728');
        break;
      case 'pause':
        for (const i of [4, 11]) box(i, 3, 5, 14, '#865135');
        break;
      case 'close':
        line(4, 4, 14, 14, '#783e2c', 3);
        line(4, 14, 14, 4, '#783e2c', 3);
        break;
      case 'play':
        for (let i = 0; i < 11; i++)
          rect(5 + i, 3 + Math.floor(i * 0.6), 1, 14 - Math.floor(i * 0.6) * 2, '#80402b');
        break;
      case 'coin':
        oval(10, 10, 7, 8, '#ad4e1a');
        oval(10, 9, 6, 7, '#ffbb25');
        oval(10, 9, 4, 5, '#d9721f');
        oval(10, 10, 3, 4, '#ffab1a');
        rect(9, 6, 2, 6, '#ffed82');
        rect(5, 5, 3, 2, cream);
        break;
      case 'sun':
        for (let i = 0; i < 8; i++) rect(9 + Math.cos(i * 0.785) * 8, 9 + Math.sin(i * 0.785) * 8, 2, 2, '#cf6827');
        oval(10, 10, 6, 6, '#dd7326');
        oval(10, 10, 5, 5, '#ffbd27');
        rect(7, 7, 4, 2, '#fff187');
        break;
      case 'moon':
        oval(9, 10, 7, 8, '#9494c4');
        oval(9, 9, 6, 7, '#fff7bb');
        oval(12, 6, 5, 5, '#79739b');
        rect(14, 6, 2, 2, cream);
        break;
      case 'rain':
        for (const x of [4, 10, 16]) line(x, 13, x - 2, 17, '#367eb2', 2);
        for (const x of [5, 10, 15]) oval(x, x === 10 ? 6 : 9, 4, 4, '#536d92');
        for (const x of [5, 10, 14]) oval(x, x === 10 ? 6 : 8, 3, 3, '#b9e1ee');
        break;
      case 'heart':
        heart(5, 9, '#ef4b41');
        break;
      case 'ore':
      case 'gem':
        rock(10, 9, k);
        break;
      case 'wood':
        for (let i = 0; i < 3; i++) {
          line(3 + i * 3, 10 + i * 2, 10 + i * 3, 4 + i * 2, '#6c3629', 5);
          line(4 + i * 3, 10 + i * 2, 10 + i * 3, 5 + i * 2, '#af5f2c', 3);
          oval(5 + i * 3, 12 + i * 2, 2, 2, '#fac16c');
        }
        break;
      case 'bread':
        oval(10, 10, 8, 6, '#a54a27');
        oval(10, 9, 7, 5, '#ffa949');
        for (let i = 0; i < 3; i++) line(6 + i * 4, 6, 4 + i * 4, 9, cream, 2);
        break;
      case 'egg':
        oval(10, 11, 6, 7, '#b87c45');
        oval(10, 10, 5, 6, cream);
        rect(8, 5, 4, 7, '#ffffff');
        break;
      case 'fish':
      case 'bream':
        for (let i = 0; i < 5; i++) rect(2 + i, 5 + i, 1, 11 - 2 * i, '#337794');
        oval(11, 10, 7, 5, '#345b75');
        oval(11, 10, 6, 4, k === 'fish' ? '#62cde4' : '#ff9860');
        rect(8, 12, 7, 2, cream);
        rect(14, 8, 2, 2, ink);
        rect(7, 8, 4, 1, cream);
        break;
      case 'slime':
        oval(10, 11, 7, 6, '#7e549d');
        oval(10, 10, 6, 5, '#c188db');
        rect(7, 7, 5, 2, '#fbe4ff');
        break;
      case 'cloud':
        for (const x of [5, 10, 15]) oval(x, x === 10 ? 8 : 11, 4, 4, '#2a6571');
        for (const x of [5, 10, 15]) oval(x, x === 10 ? 8 : 11, 3, 3, '#b2f7e5');
        line(9, 9, 9, 16, '#27737c', 2);
        line(6, 11, 9, 8, '#27737c', 2);
        line(9, 8, 12, 11, '#27737c', 2);
        break;
      case 'sound':
      case 'muted':
        for (let i = 0; i < 7; i++) rect(3 + i, 8 - Math.floor(i * 0.7), 1, 5 + 2 * Math.floor(i * 0.7), ink);
        if (k === 'sound') {
          line(12, 6, 12, 13, ink, 2);
          line(15, 4, 15, 15, ink);
          rect(16, 6, 1, 8, ink);
        } else {
          line(11, 7, 16, 12, '#bc4637', 2);
          line(11, 12, 16, 7, '#bc4637', 2);
        }
        break;
      default:
        bell(10, 10);
    }
  }
  function icon(key) {
    if (!icons.has(key)) icons.set(key, make(20, 20, () => pict(key)).toDataURL());
    return icons.get(key);
  }
  const meadow = [
    ['#91ca59', '#7db94b', '#acd95f', '#64a657', '#e5ed8b', '#447d47'],
    ['#78bf53', '#65b04d', '#9ad956', '#479556', '#d3ed73', '#306d46'],
    ['#d9ac4e', '#c89543', '#f1c561', '#ac7b38', '#ffe89c', '#885d31'],
    ['#e1ede8', '#c6dee0', '#fffdf1', '#97c3c4', '#ffffff', '#5b8796']
  ];
  const leaves = [
    ['#21493c', '#286342', '#3c8338', '#58a63a', '#84c63c', '#b9e055', '#e5f476'],
    ['#183f40', '#226345', '#2a8542', '#57a231', '#72bf37', '#9ed747', '#d0ea65'],
    ['#703b39', '#994938', '#c96830', '#e07d23', '#ef9928', '#ffbd39', '#ffdf70'],
    ['#325060', '#42737e', '#5b9b96', '#87b9b5', '#c2ded4', '#e6f2ea', '#fffde9']
  ];
  const pink = ['#843b49', '#ad4851', '#d45e63', '#f5807c', '#ff9b91', '#ffc4a9', '#ffecc9'];
  function patch(x, y, rx, ry, cols, seed) {
    for (let j = 0; j < 21; j++) {
      const a = j * 0.932,
        r = rnd(j, seed, 4) * 0.7 + 0.3;
      oval(
        x + Math.cos(a) * rx * r,
        y + Math.sin(a) * ry * r,
        Math.max(2, Math.round(rx * 0.35)),
        Math.max(2, Math.round(ry * 0.35)),
        cols[j % cols.length]
      );
    }
  }
  function grass(x, y, p) {
    rect(0, 0, T, T, p[0]);
    if (rnd(x, y, 1) < 0.43) patch(11, 10, 11, 10, [p[1], p[0], p[0]], x + y * 31);
    for (let i = 0; i < 25; i++) {
      const a = Math.floor(rnd(x, y, i) * 22),
        b = Math.floor(rnd(x, y, i + 67) * 23);
      const col = p[[0, 1, 2, 1, 2, 1, 0, 0, 1, 2, 3][i % 11]];
      rect(a, b, 1 + (i % 3), 1, col);
      if (i % 5 === 0) {
        rect(a - 1, b - 2, 1, 2, col);
        rect(a + 2, b - 1, 1, 1, col);
        rect(a, b - 1, 1, 1, p[2]);
      }
    }
    if (rnd(x, y, 34) > 0.52) {
      const bloom = [cream, '#fff694', '#fff5ea', '#ff9886', '#feb64c', '#bf9dea'][Math.floor(rnd(x, y, 11) * 6)];
      for (let i = 0; i < 3; i++) {
        const a = 2 + Math.floor(rnd(x, y, i + 71) * 19),
          b = 4 + Math.floor(rnd(x, y, i + 82) * 16);
        rect(a, b, 1, 3, p[3]);
        rect(a - 1, b + 2, 3, 1, p[3]);
        rect(a, b - 1, 1, 3, bloom);
        rect(a - 1, b, 3, 1, bloom);
        rect(a, b, 1, 1, '#e19b3d');
      }
    }
  }
  function ground(m, x, y, p) {
    const t = m.get(x, y),
      n = rnd(x, y, 8),
      above = m.get(x, y - 1);
    const dots = (n, col) => {
      for (let i = 0; i < n; i++)
        rect(rnd(x, y, i) * 21, rnd(x, y, 70 + i) * 21, (i % 3) + 1, 1, col[i % col.length]);
    };
    if (
      t === 'floor' ||
      t === 'crystal' ||
      t === 'stairs' ||
      t === 'exit' ||
      t === 'treasure' ||
      (t === 'rock' && m.w === 23)
    ) {
      rect(0, 0, T, T, '#493e57');
      dots(12, ['#42364f', '#584561', '#392f49']);
      if (n < 0.24) block(3, 6, 14, 6, '#53415e');
      if (above === 'wall') {
        rect(0, 0, 24, 6, '#2e2840');
        dots(6, ['#66527b']);
      }
      return;
    }
    if (t === 'cliff' || t === 'wall') {
      const dark = t === 'wall',
        colors = dark ? ['#201c33', '#302842', '#463959', '#685478'] : ['#79443d', '#a85f3b', '#cb7e45', '#edaa61'];
      rect(0, 0, T, T, colors[0]);
      for (let i = 0; i < 4; i++) {
        const h = Math.floor(rnd(x, y, i) * 8),
          px = i * 6;
        rect(px, 0, 5, 23 - h / 2, colors[1]);
        rect(px, 2, 4, 16 - h, colors[2]);
        rect(px, 3, 2, 8 - h, colors[3]);
        rect(px, 22 - h, 6, 2, colors[2]);
      }
      if (m.get(x, y + 1) === t || dark) {
        block(0, 1, 24, 22, colors[1]);
        block(1, 0, 22, 20, colors[2]);
        block(3, 1, 17, 5, colors[3]);
        rect(4, 7, 4, 1, colors[3]);
        rect(16, 14, 6, 3, colors[1]);
      }
      if (!dark) {
        rect(0, 0, 24, 4, p[3]);
        for (let i = 0; i < 6; i++) rect(i * 4, 0, 4, 3 + rnd(x, y, i) * 4, p[i % 3]);
      }
      return;
    }
    if (t === 'plank') {
      rect(0, 0, T, T, '#874b34');
      for (let i = 0; i < 4; i++) {
        const col = ['#c58148', '#dd9b57', '#da9554'][Math.floor(rnd(x, y, i) * 3)];
        rect(i * 6, 1, 5, 22, col);
        rect(i * 6 + 1, 1, 1, 19, '#f1b974');
        rect(i * 6 + 1, 4, 2, 1, ink);
        rect(i * 6 + 1, 19, 2, 1, ink);
        rect(i * 6 + 3, 6 + i, 1, 6, '#ae6541');
      }
      return;
    }
    if (t === 'water') {
      const sea = y > 26;
      rect(0, 0, T, T, sea ? '#2997bc' : '#32abba');
      dots(10, ['#51c6c5', '#36b4c3', '#41c0be']);
      for (let i = 0; i < 4; i++) {
        const [dx, dy] = B.directions[i],
          next = m.get(x + dx, y + dy);
        if (['water', 'void', 'plank'].includes(next)) continue;
        const edge = (d, w, col, j, len) =>
          rect(
            dx > 0 ? 24 - d - w : dx < 0 ? d : j,
            dy > 0 ? 24 - d - w : dy < 0 ? d : j,
            dx ? w : len,
            dy ? w : len,
            col
          );
        edge(0, 7, '#65d9c7', 0, T);
        for (let j = 0; j < 6; j++) {
          const v = Math.floor(rnd(x, y, j) * 4);
          edge(0, v + 5, '#8ce2c1', j * 4, 4);
          edge(v + 3, 1, '#e0ffdb', j * 4, 3);
          edge(0, v + 2, dy === -1 ? '#a76a3f' : '#d7a456', j * 4, 4);
          edge(0, v + 1, next === 'sand' ? '#f6d787' : p[(j % 2) + 1], j * 4, 4);
        }
      }
      if (n > 0.82 && !sea) {
        oval(9, 15, 5, 3, '#1c9092');
        oval(8, 14, 5, 3, '#7caf45');
        rect(6, 12, 3, 1, '#c0db65');
        rect(8, 14, 5, 1, '#309c9c');
        if (n > 0.91) flower(6, 12, '#ffb7d5');
      }
      return;
    }
    if (t === 'soil') {
      rect(0, 0, T, T, '#b5763d');
      dots(21, ['#d7924a', '#99512f', '#c67b3b']);
      for (let i = 0; i < 3; i++) {
        block(2, 2 + i * 7, 20, 5, '#cd8546');
        rect(5, i * 7 + 2, 10, 1, '#e49b50');
      }
      rect(0, 23, 24, 1, '#ad6539');
      rect(23, 2, 1, 21, '#ab6335');
      return;
    }
    if (t === 'path' || t === 'sand') {
      const sand = t === 'sand';
      rect(0, 0, T, T, sand ? '#f6d787' : '#efbd70');
      dots(19, sand ? ['#ffe897', '#e9c372'] : ['#f8cf81', '#dca25e', '#f9d189']);
      if (n < 0.35) {
        block(5, 8, 6, 4, '#cd9157');
        rect(5, 8, 5, 2, '#ffe39c');
        rect(13, 11, 4, 2, '#dba166');
      }
      for (const [dx, dy] of B.directions) {
        const t2 = m.get(x + dx, y + dy);
        if (['water', 'plank', 'path', 'sand', 'soil', 'void'].includes(t2)) continue;
        for (let i = 0; i < 8; i++) {
          const h = Math.floor(rnd(x, y, i) * 4) + 1,
            j = i * 3;
          rect(
            dx > 0 ? 24 - h : dx < 0 ? 0 : j,
            dy > 0 ? 24 - h : dy < 0 ? 0 : j,
            dx ? h : 3,
            dy ? h : 3,
            '#d09a57'
          );
          rect(
            dx > 0 ? 25 - h : dx < 0 ? 0 : j,
            dy > 0 ? 25 - h : dy < 0 ? 0 : j,
            dx ? h - 1 : 3,
            dy ? h - 1 : 3,
            p[i % 3]
          );
        }
      }
      return;
    }
    grass(x, y, p);
  }
  let villageSeason;
  function groundLayer(m, season) {
    // Cave tiles are season independent. Repaint the village in the same canvas on season change.
    if (!cache.has(m) || (m === B.maps[0] && villageSeason !== season)) {
      if (m === B.maps[0]) villageSeason = season;
      const groundImage = make(m.w * T, m.h * T, () => {
        for (let y = 0; y < m.h; y++)
          for (let x = 0; x < m.w; x++) stamp(x * T, y * T, () => ground(m, x, y, meadow[season]));
      }, cache.get(m));
      cache.set(m, groundImage);
    }
    return cache.get(m);
  }
  function shadow(x, y, rx, ry, alpha = 0.25) {
    c.save();
    c.globalAlpha = alpha;
    oval(x, y, rx, ry, '#30263a');
    c.restore();
  }
  function tree(x, y, p, variant, large = false) {
    const w = large ? 98 : 64,
      h = large ? 110 : 78;
    shadow(x + 4, y, large ? 33 : 19, large ? 9 : 6);
    sprite('tree' + p[1] + variant + large, w, h, x - w / 2, y - h + 4, () => {
      c.translate(w / 2, h - 4);
      if (large) c.scale(1.5, 1.5);
      line(-1, -20, -4, -6, '#563236', 8);
      line(-1, -20, -4, -7, '#995133', 5);
      line(-3, -5, -9, -1, '#673a2d', 3);
      line(3, -6, 7, 0, '#713a29', 3);
      rect(-4, -23, 8, 24, '#60322b');
      rect(-3, -21, 4, 18, '#955232');
      rect(-2, -19, 2, 14, '#c07739');
      line(-1, -12, -13, -26, '#703627', 3);
      line(1, -13, 13, -22, '#522c25', 3);
      const puff = (a, b, r, q, l) => {
        oval(a, b, r, q, p[0]);
        oval(a, b - 2, r - 1, q - 1, p[1]);
        oval(a - 1, b - 4, r - 2, q - 2, p[2]);
        oval(a - 2, b - 6, r - 4, q - 4, p[3]);
        for (let i = 0; i < 45; i++) {
          const dx = Math.round((rnd(i, l, variant) * 2 - 1) * (r - 3)),
            dy = Math.round((rnd(l, i, variant) * 2 - 1) * (q - 2));
          if ((dx / r) ** 2 + (dy / q) ** 2 > 1) continue;
          const u = a + dx,
            v = b + dy - 3,
            shade = Math.min(5, Math.max(1, Math.round(3 - dy * 0.25 - dx * 0.1 + rnd(i, variant, l))));
          block(u - 2, v - 1, 6, 4, p[shade - 1]);
          rect(u - 1, v - 2, 4, 2, p[shade]);
          rect(u, v - 3, 2, 1, p[shade + 1]);
          rect(u + 3, v, 2, 1, p[shade]);
        }
      };
      puff(0, -31, 20, 16, 1);
      puff(14, -34, 13, 13, 2);
      puff(-14, -35, 14, 13, 3);
      puff(4, -42, 17, 14, 4);
      puff(-9, -46, 14, 13, 6);
      puff(8, -49, 13, 12, 7);
      puff(-2, -55, 15, 12, 5);
      for (let i = 0; i < 9; i++) {
        const a = rnd(i, variant) * 34 - 17,
          b = rnd(variant, i) * 23 - 53;
        if (large) flower(a, b, cream);
        else if (variant === 1) {
          rect(a, b, 3, 3, '#b53927');
          rect(a, b, 2, 2, '#ff7e3d');
          rect(a, b - 1, 1, 1, ink);
        }
      }
    });
  }
  function shrub(x, y, p, fruits) {
    shadow(x, y, 12, 4);
    oval(x, y - 7, 12, 7, p[0]);
    oval(x, y - 9, 11, 7, p[2]);
    oval(x - 3, y - 12, 7, 5, p[4]);
    for (let i = 0; i < 10; i++)
      leaf(x + Math.round(rnd(i, x) * 18) - 9, y - 5 - i, p[4 + (i % 2)], p[1 + (i % 3)]);
    if (fruits)
      for (let i = 0; i < 5; i++) {
        const a = x + i * 4 - 9,
          b = y - 6 - (i % 3) * 3;
        rect(a, b, 3, 3, '#9c2649');
        rect(a, b, 2, 2, '#ff6062');
        rect(a, b, 1, 1, cream);
      }
  }
  function fence(x, y) {
    shadow(x + 2, y, 12, 3, 0.16);
    for (const h of [7, 13]) {
      rect(x - 12, y - h, 24, 5, '#804331');
      rect(x - 12, y - h, 24, 3, '#bc6536');
      rect(x - 12, y - h, 24, 1, '#ffbf63');
    }
    box(x - 4, y - 17, 8, 18, '#bc6232', '#763c2a');
    rect(x - 3, y - 16, 3, 16, '#e19341');
    rect(x - 2, y - 9, 1, 6, '#bd5e32');
    rect(x - 3, y - 17, 6, 2, '#ffda82');
    rect(x - 1, y - 12, 2, 2, ink);
    rect(x - 1, y - 6, 2, 2, ink);
  }
  function lamp(x, y, lit) {
    shadow(x, y, 7, 3);
    box(x - 2, y - 34, 5, 36, '#8d5442');
    box(x - 4, y - 5, 9, 6, '#88504a');
    box(x - 6, y - 36, 13, 15, lit ? '#fff799' : '#f4ac4b');
    box(x - 7, y - 38, 15, 4, '#4e5261');
    box(x - 4, y - 41, 9, 4, '#805748');
    rect(x - 3, y - 33, 4, 10, '#fff3ad');
    rect(x, y - 33, 1, 11, '#a4592a');
  }
  function windowFrame(x, y, night) {
    box(x - 11, y - 11, 22, 24, '#ac6238');
    box(x - 9, y - 9, 18, 18, night ? '#ffaf48' : '#32647a');
    rect(x - 7, y - 7, 14, 5, night ? '#fff588' : '#59bed0');
    rect(x - 6, y - 6, 4, 2, cream);
    rect(x + 3, y - 7, 2, 1, '#fff8d7');
    for (const i of [-1, 1]) {
      const u = x + i * 13;
      box(u - 3, y - 9, 7, 19, '#247688');
      for (let j = -7; j <= 6; j += 4) rect(u - 2, y + j, 5, 1, '#49b0b6');
    }
    rect(x - 1, y - 8, 2, 18, '#eeca86');
    rect(x - 8, y - 1, 16, 2, '#eec983');
    box(x - 13, y + 10, 26, 5, '#9f5337');
    for (let i = 0; i < 6; i++) leaf(x - 11 + i * 4, y + 8 + (i % 3));
    for (let i = 0; i < 5; i++) flower(x - 10 + i * 5, y + 6 - (i % 2), ['#ed7368', '#ffeac8', '#ffc436'][i % 3]);
  }
  function roof(x, y, w, h, tone) {
    const [base, shadow, mid, light, shine] = tone;
    for (let j = 0; j < h; j++) {
      const u = Math.round((h - j) * 0.39);
      rect(x + u, y + j, w - u * 2, 1, base);
      if (j === 0 || j >= h - 2) continue;
      const width = w - u * 2 - 6;
      rect(x + u + 3, y + j, width, 1, j % 6 === 0 ? shadow : j % 6 === 1 ? light : mid);
      for (let i = 0; i < width; i++) {
        const a = x + u + 3 + i,
          b = y + j,
          offset = Math.abs(Math.floor(i + u - w / 2));
        const stripe = (offset - Math.floor(j * 0.25)) % 10;
        if (stripe === 0) rect(a, b, 1, 1, shadow);
        if (stripe === 1 && j % 6 > 0) rect(a, b, 1, 1, light);
        if (stripe === 3 && j % 6 === 1) rect(a, b, 3, 1, shine);
        if (stripe === 8 && j % 6 > 4) rect(a, b, 2, 1, shadow);
      }
    }
    box(x - 1, y + h - 3, w + 2, 6, shadow);
    rect(x, y + h - 2, w, 1, light);
    rect(x + 2, y + h + 3, w - 4, 2, '#824531');
    box(x + Math.floor(h * 0.38) - 2, y - 2, w - 2 * Math.floor(h * 0.38) + 4, 5, light);
  }
  const red = ['#632b2a', '#a0392c', '#d14f31', '#ed7441', '#ffc569'];
  const teal = ['#163a4a', '#1d5367', '#247385', '#3a9e9c', '#66ccc4'];
  const navy = ['#302942', '#423f5a', '#55536c', '#787694', '#9face1'];
  function building(p, night, built, t) {
    const X = p.x * T,
      Y = (p.y + p.h) * T,
      W = p.w * T,
      D = (p.door - p.x) * T + 12,
      id = p.id;
    shadow(X + W / 2, Y - 2, W / 2 + 6, 9, 0.2);
    if (id === 'mine') {
      stamp(X + D, Y, () => {
        for (let j = -2; j < 3; j++)
          for (let i = 0; i < 4; i++) rock(j * 16, -8 - i * 14 + (Math.abs(j) === 2 ? 5 : 0));
        block(-24, -47, 48, 43, '#563a38');
        block(-18, -40, 36, 41, '#261d33');
        box(-25, -45, 50, 8, '#a06338');
        for (const a of [-23, 16]) {
          box(a, -40, 8, 40, '#ac693e');
          rect(a + 2, -39, 2, 37, '#da9650');
          box(a - 2, -28, 11, 13, '#ffc044');
          rect(a, -26, 6, 7, '#fff4a8');
        }
        for (let i = 0; i < 3; i++) {
          rect(-16, -2 - i * 4, 32, 3, '#563847');
          rect(-12, -2 - i * 4, 24, 1, '#aa7450');
        }
      });
      return;
    }
    const mill = id === 'mill',
      coop = id === 'coop',
      store = id === 'store',
      smith = id === 'smith';
    const h = mill ? 84 : coop ? 31 : 45,
      r = coop ? 26 : mill ? 32 : 42;
    const tone = store || mill ? teal : smith ? navy : red;
    sprite(id + night + built, W + 28, 154, X - 14, Y - 150, () => {
      c.translate(14, 150);
      box(0, -h, W, h, '#e8ac61');
      rect(4, -h, W - 8, h - 11, '#ffda8e');
      for (let i = -h + 2; i < -9; i += 6) {
        rect(3, i, W - 6, 1, '#ebac62');
        rect(3, i + 1, W - 6, 1, '#ffe8a7');
      }
      for (let i = 0; i < 2; i++)
        for (let j = 1; j < W - 2; j += 11) {
          rect(j, -9 + i * 4, 10, 4, '#7a473b');
          rect(j, -9 + i * 4, 9, 3, ['#b77451', '#cc8854', '#dd9655'][j % 3]);
        }
      for (const u of [0, W - 6, D - 15, D + 10]) {
        box(u, -h, 6, h, '#ae5b32');
        rect(u + 1, -h + 1, 2, h - 3, '#ed9751');
      }
      box(D - 12, -32, 24, 32, '#874121');
      box(D - 10, -30, 20, 30, night ? '#ffa53e' : '#246474');
      for (let a = -8; a < 9; a += 4) rect(D + a, -14, 3, 12, '#42949b');
      box(D - 7, -27, 14, 12, night ? '#fff6b2' : '#83d4cf');
      rect(D - 5, -25, 4, 4, '#e2ffff');
      rect(D, -27, 1, 11, ink);
      rect(D - 6, -22, 12, 1, ink);
      rect(D + 5, -12, 3, 3, gold);
      rect(D - 15, -2, 30, 4, '#7d462e');
      rect(D - 14, -2, 28, 2, '#f0ae65');
      rect(D - 18, 2, 36, 2, '#ad633c');
      if (!coop) {
        windowFrame(D < 65 ? W - 29 : 28, -24, night);
        if (W > 130) windowFrame(D < 65 ? 27 : W - 27, -24, night);
      } else if (!built) {
        for (const dy of [-20, -10]) {
          line(D - 13, dy, D + 10, dy + 2, '#693827', 5);
          line(D - 12, dy + 1, D + 10, dy + 3, '#c28346', 3);
        }
      }
      if (!mill && !coop) {
        box(W - 38, -h - r - 14, 18, 42, '#ba6943');
        for (let i = -13; i < 17; i += 5) rect(W - 37, -h - r + i, 16, 1, '#ffbd71');
        box(W - 40, -h - r - 16, 22, 6, '#bc6240');
      }
      roof(-9, -h - r, W + 18, r, tone);
      if (!mill && !coop) {
        const g = D;
        for (let j = 0; j < 31; j++) {
          const ww = j + 1;
          rect(g - ww, -h - 26 + j, ww * 2, 1, '#76352a');
          if (j > 4) rect(g - ww + 5, -h - 26 + j, 2 * ww - 10, 1, '#ffd47d');
        }
        for (const side of [-1, 1]) {
          line(g - 1, -h - 29, g + side * 32, -h + 3, ink, 4);
          line(g - 1, -h - 29, g + side * 32, -h + 3, tone[3], 2);
        }
        oval(g, -h - 6, 9, 9, ink);
        oval(g, -h - 6, 7, 7, '#a84d28');
        oval(g, -h - 6, 6, 6, tone[1]);
        bell(g, -h - 6);
      }
      if (mill) {
        windowFrame(W / 2, -49, night);
      }
      if (store) {
        for (let j = 0; j < 12; j++) {
          const x = j * 12;
          rect(x, -39, 12, 12, j % 2 ? '#f5d788' : '#df6440');
          block(x, -31, 12, 8, j % 2 ? cream : '#f77a4b');
        }
      }
      if (!mill)
        for (let i = 0; i < 28; i++) {
          const x = (i % 2 ? W - 9 : 3) + Math.round(rnd(i, W) * 10) - 5,
            y = -h + 2 + Math.round(rnd(i, W, 4) * (i % 2 ? 18 : 28));
          leaf(x, y);
          if (i % 4 === 0) flower(x - 1, y - 2, i % 3 ? '#ff8179' : cream);
        }
      for (let i = 0; i < 3; i++) {
        leaf(4 + i * 4, -3 - (i % 2) * 3);
        leaf(W - 4 - i * 4, -4 + (i % 2) * 2);
      }
    });
    if (mill)
      stamp(X + W / 2, Y - 83, () => {
        for (let i = 0; i < 4; i++) {
          c.save();
          c.rotate(t * 0.36 + (i * Math.PI) / 2);
          box(-2, -61, 4, 61, '#cf8c49');
          box(-10, -60, 10, 38, cream);
          for (let j = 0; j < 6; j++) rect(-10, -60 + j * 6, 10, 1, '#985636');
          c.restore();
        }
        oval(0, 0, 7, 7, ink);
        oval(0, 0, 5, 5, '#ce763e');
        rect(-2, -3, 4, 4, gold);
      });
    else if (!coop) {
      for (let i = 0; i < 3; i++) {
        const v = (t * 0.23 + i / 3) % 1;
        c.save();
        c.globalAlpha = 0.55 * (1 - v);
        oval(
          X + W - 30 + v * 16 + Math.sin(v * 8) * 4,
          Y - h - r - 18 - v * 34,
          Math.round(2 + v * 8),
          Math.round(2 + v * 5),
          '#fff0ce'
        );
        c.restore();
      }
    }
  }
  function chest(x, y, goldChest) {
    shadow(x, y, 11, 4);
    box(x - 10, y - 14, 21, 15, '#a15027');
    rect(x - 8, y - 10, 16, 4, '#cc7334');
    rect(x - 8, y - 4, 16, 3, '#df8b43');
    box(x - 11, y - 17, 23, 9, goldChest ? '#f0ac2f' : '#d88134');
    rect(x - 9, y - 15, 19, 2, '#ffce6d');
    for (const a of [-8, 6]) box(x + a, y - 16, 3, 16, goldChest ? cream : '#754836');
    box(x - 2, y - 11, 6, 6, gold);
    rect(x, y - 10, 2, 3, '#7e3a2e');
  }
  function pet(x, y, t, chicken) {
    shadow(x, y, 8, 3);
    y -= Math.round(Math.cos(t * 2));
    if (chicken) {
      oval(x, y - 6, 8, 6, ink);
      oval(x, y - 7, 7, 5, cream);
      oval(x + 4, y - 12, 5, 5, ink);
      oval(x + 4, y - 12, 4, 4, '#fff3d2');
      rect(x + 3, y - 18, 4, 3, '#dd4836');
      rect(x + 6, y - 13, 1, 2, ink);
      rect(x + 8, y - 11, 4, 2, gold);
      rect(x - 5, y - 7, 5, 3, '#e8b25e');
      return;
    }
    line(x + 5, y - 4, x + 9, y - 8, ink, 3);
    line(x + 9, y - 8, x + 8, y - 11, '#fa9439', 2);
    oval(x + 1, y - 4, 6, 5, ink);
    oval(x + 1, y - 5, 5, 4, '#f79f49');
    for (const i of [-6, 2]) {
      rect(x + i, y - 16, 4, 5, ink);
      rect(x + i + 1, y - 14, 2, 3, '#ff8868');
    }
    block(x - 7, y - 13, 13, 10, ink);
    block(x - 6, y - 12, 11, 8, '#fff3ce');
    rect(x - 6, y - 12, 4, 3, '#ec803a');
    rect(x + 2, y - 12, 3, 5, '#774233');
    for (const i of [-4, 2]) rect(x + i, y - 9, 1, 2, ink);
    rect(x - 1, y - 7, 1, 1, '#b94449');
    rect(x - 4, y - 3, 3, 3, cream);
    rect(x + 1, y - 3, 3, 3, cream);
  }
  function human(x, y, i, dir, step, t, action) {
    const player = i < 0;
    const coats = ['#209394', '#69a345', '#317197', '#a74739', '#277776'];
    const hems = ['#1d5665', '#cc6634', '#213b65', '#662c2a', '#44375a'];
    const hair = ['#693326', '#953e21', '#233553', '#bd4231', '#86849b'][i + 1];
    const hi = ['#9d4e29', '#d76b30', '#35718e', '#f56833', '#e4d8c9'][i + 1];
    const side = dir === 1 || dir === 2;
    const back = dir === 3;
    const skin = '#ffcd8b';
    const shirt = coats[i + 1],
      hem = hems[i + 1];
    const feet = step ? Math.round(Math.sin(t * 14) * 2) : 0;
    shadow(x, y, 9, 3, 0.34);
    stamp(x, y, () => {
      if (dir === 1) c.scale(-1, 1);
      for (const a of [-1, 1]) {
        const l = a * (side ? 2 : 4) + (side ? feet * a : 0),
          v = feet * a > 0 ? -2 : 0;
        block(l - 2, -8 + v, 6, 9, ink);
        rect(l - 1, -7 + v, 4, 5, i === 3 ? '#75618b' : '#5b6066');
        rect(l - 1, -5 + v, 3, 3, '#a1734e');
        rect(l - 1, -2 + v, 4, 2, '#85432a');
        rect(l, -2 + v, 2, 1, '#d38a45');
      }
      c.translate(0, Math.abs(feet) === 2 ? -1 : 0);
      block(-7, -17, 15, 12, ink);
      block(-6, -16, 13, 9, hem);
      rect(-5, -15, 11, 7, shirt);
      rect(-3, -13, 3, 5, '#7ac8a0');
      for (const a of [-1, 1]) {
        if (side && a === 1) continue;
        const l = side ? -3 : a * 7 - 2,
          u = side ? -feet : -Math.round(feet * a * 0.5);
        block(l, -15 + u, 6, 10, ink);
        rect(l + 1, -14 + u, 4, 4, shirt);
        rect(l + 1, -10 + u, 4, 2, cream);
        rect(l + 1, -8 + u, 4, 2, skin);
      }
      if (i === 0 || i === 2) {
        rect(-4, -12, 9, 6, i === 2 ? '#884628' : '#ffe097');
        rect(-5, -8, 11, 2, i === 2 ? '#653323' : cream);
      }
      if (player) {
        line(-5, -15, 5, -6, ink, 2);
        line(-5, -15, 4, -6, '#bf5a25');
        const pos = side ? -9 : back ? -6 : 3;
        box(pos, -12, back ? 13 : 7, 8, '#a04823');
        rect(pos + 1, -11, back ? 11 : 5, 3, '#d37b32');
        rect(pos + 3, -9, 2, 2, gold);
        rect(-6, -16, 13, 3, '#c03828');
        rect(-6, -15, 8, 2, '#ec5524');
        if (side) {
          line(-5, -16, -13, -14 + feet, '#922923', 3);
          line(-5, -15, -13, -13 + feet, '#e54f30', 2);
        }
      }
      block(-8, -28, 17, 15, ink);
      block(-7, -28, 15, 13, hair);
      if (!back) {
        block(-6 + (side ? 2 : 0), -23, 14 - (side ? 2 : 0), 10, ink);
        block(-5 + (side ? 2 : 0), -23, 12 - (side ? 2 : 0), 9, '#d07c53');
        block(-5 + (side ? 2 : 0), -22, 12 - (side ? 2 : 0), 7, skin);
        rect(-7 + (side ? 3 : 0), -19, 2, 3, skin);
        for (const a of side ? [5] : [-3, 4]) {
          rect(a, -20, 2, Math.sin(t * 2 + i) > 0.99 ? 1 : 3, ink);
          rect(a - 1, -17, 3, 1, '#f59069');
          if (i === 3) {
            rect(a - 2, -21, 5, 1, '#694353');
            rect(a - 2, -18, 5, 1, '#694353');
            rect(a - 2, -20, 1, 2, ink);
            rect(a + 2, -20, 1, 2, ink);
          }
        }
        rect(side ? 6 : 0, -16, 2, 1, '#bd5a42');
        for (let a = -6; a <= 5; a += 3) {
          rect(a, -24, 3, 2 + ((a + 6) % 4), hair);
          rect(a, -25, 2, 2, hi);
        }
        if (side) {
          rect(-7, -22, 5, 6, hair);
          rect(-4, -19, 2, 2, skin);
        }
      } else {
        rect(-6, -20, 13, 4, hair);
        rect(-5, -18, 3, 1, hi);
        rect(2, -18, 3, 1, hi);
      }
      if (player) {
        block(-9, -33, 19, 11, ink);
        block(-8, -32, 17, 9, '#e39330');
        rect(-6, -32, 12, 5, '#ffc64e');
        rect(-5, -32, 9, 2, '#ffe794');
        rect(-8, -27, 17, 3, '#ac3522');
        rect(-6, -27, 11, 2, '#ec4b25');
        block(-12, -25, 26, 5, ink);
        block(-11, -25, 24, 4, '#c4792e');
        rect(-10, -24, 21, 2, '#ffca53');
        rect(-8, -24, 11, 1, '#ffec99');
        for (let j = -8; j < 12; j += 4) rect(j, -23, 1, 1, '#d87d1e');
        if (back) {
          rect(-4, -26, 8, 3, '#b23422');
          rect(0, -26, 2, 2, '#ff7046');
        }
      } else if (i === 0) {
        block(-9, -30, 19, 8, hair);
        rect(-6, -29, 12, 4, hi);
        for (const j of [-8, 7])
          for (let a = 0; a < 3; a++) {
            block(j, -20 + a * 4, 5, 5, ink);
            rect(j + 1, -19 + a * 4, 3, 3, hi);
          }
        flower(-7, -25, '#ffe355');
        flower(-5, -27, '#ffb126');
      } else if (i === 1) {
        block(-9, -32, 19, 9, ink);
        block(-8, -31, 17, 8, '#167282');
        block(-9, -27, 19, 4, '#318d98');
        for (let j = -8; j < 9; j += 3) rect(j, -26, 1, 3, '#7ab8ac');
      } else if (i === 2) {
        block(-11, -33, 12, 14, ink);
        block(-10, -32, 11, 12, hair);
        rect(-8, -32, 6, 7, hi);
        block(-7, -30, 15, 6, hi);
        for (const u of [-6, 1]) {
          box(u, -28, 7, 6, '#ffbf45');
          rect(u + 2, -27, 4, 4, '#547786');
          rect(u + 2, -27, 2, 2, cream);
        }
      } else {
        block(-5, -34, 12, 9, ink);
        block(-4, -33, 10, 8, hi);
        rect(-6, -28, 15, 2, hi);
        rect(-8, -26, 4, 9, hi);
        rect(6, -26, 3, 6, hi);
        rect(-5, -13, 10, 2, '#8c71a6');
        rect(0, -12, 2, 2, gold);
      }
    });
    if (action) {
      const pct = 1 - action.left / action.duration;
      stamp(x + (dir === 1 ? -6 : 7), y - 11, () => {
        if (dir === 1) c.scale(-1, 1);
        c.rotate(-1.35 + pct * 2.8);
        c.translate(-3, -16);
        pict(action.id === 'crystal' ? 'rock' : action.id);
      });
    }
  }
  function soil(x, y, f, t) {
    if (!f) return;
    const wet = f.wet;
    const p = wet ? ['#522f30', '#6b3b33', '#814333', '#985840'] : ['#84432a', '#a35630', '#bd693b', '#d58447'];
    block(x - 12, y - 12, 24, 24, p[0]);
    block(x - 11, y - 11, 22, 21, p[1]);
    for (let i = -9; i <= 8; i += 6) {
      block(x - 10, y + i, 20, 5, p[2]);
      rect(x - 8, y + i, 9, 1, p[3]);
      rect(x + 4, y + i + 2, 4, 1, p[3]);
      rect(x - 6, y + i + 3, 3, 1, p[1]);
    }
    if (f.crop) {
      const ready = f.age >= B.crops[f.crop][1];
      shadow(x, y + 4, 8, 3);
      if (ready) {
        leaf(x - 6, y + 2);
        leaf(x + 5, y + 4);
        fruit(x, y - 2, f.crop);
        const h = y - 17 + Math.round(Math.sin(t * 3 + x) * 1.4);
        rect(x - 3, h, 7, 1, ink);
        rect(x - 2, h + 1, 5, 2, '#ffec65');
        rect(x - 1, h + 3, 3, 1, gold);
        rect(x, h + 4, 1, 1, ink);
      } else {
        const ht = f.age * 3;
        rect(x - 1, y - 2 - ht, 2, 7 + ht, '#477e35');
        leaf(x - 3, y - 1 - ht, '#bde94c');
        leaf(x + 2, y - 3 - ht);
        if (f.age) {
          leaf(x + 3, y + 1);
          leaf(x - 3, y - 3);
          flower(x, y - 5 - ht, cream);
        }
      }
    }
    if (wet) {
      rect(x + 7, y + 5, 1, 2, '#8acedd');
      block(x + 5, y + 6, 5, 4, '#48a1cd');
      rect(x + 6, y + 7, 2, 1, '#cafff8');
    }
  }
  function enemy(x, y, m, t, floor) {
    const king = m.king,
      w = king ? 16 : 10,
      h = king ? 13 : 8;
    shadow(x, y, w + 1, 4, 0.35);
    y -= Math.round(Math.abs(Math.sin(t * 4 + m.y)) * 4);
    oval(x, y - h, w, h, king ? '#593055' : '#382753');
    oval(x, y - h - 1, w - 1, h - 1, king ? '#d63b78' : '#8151bc');
    oval(x - 1, y - h - 3, w - 2, h - 2, king ? '#f37994' : '#ac80ea');
    rect(x - w + 3, y - h * 2 + 2, 5, 3, '#ffe9ff');
    for (const dx of [-4, 3]) {
      rect(x + dx, y - h - 1, 2, 4, ink);
      rect(x + dx, y - h, 1, 1, cream);
    }
    if (king) {
      box(x - 6, y - h * 2 - 6, 13, 6, gold);
      for (let i = -5; i <= 5; i += 5) rect(x + i, y - h * 2 - 8, 2, 4, gold);
    }
    box(x - 10, y - h * 2 - 13, 21, 4, '#902844');
    rect(x - 9, y - h * 2 - 12, Math.round((19 * m.hp) / (m.king ? 11 : 2 + floor)), 2, '#ff9164');
  }
  function scenery(p, x, y, t, s, l) {
    switch (p.id) {
      case 'box':
        chest(x, y);
        break;
      case 'board':
        for (let j = -9; j <= 9; j += 18) box(x + j - 2, y - 20, 4, 20, '#a6532a');
        box(x - 13, y - 25, 27, 17, '#b87537');
        box(x - 15, y - 28, 31, 5, '#994023');
        for (let j = 0; j < 2; j++) {
          box(x - 10 + j * 10, y - 22 + j, 10, 12, cream);
          rect(x - 8 + j * 10, y - 19, 5, 1, '#ad6631');
          rect(x - 8 + j * 10, y - 17, 4, 1, '#ca7634');
        }
        break;
      case 'well':
        shadow(x, y, 13, 5);
        box(x - 12, y - 13, 25, 13, '#94807a');
        oval(x, y - 13, 12, 4, ink);
        oval(x, y - 13, 10, 3, '#4aafcb');
        for (const j of [-10, 9]) box(x + j - 1, y - 29, 4, 18, '#9f6434');
        roof(x - 15, y - 37, 31, 10, red);
        rect(x, y - 24, 1, 11, ink);
        break;
      case 'cat':
        pet(x, y, t);
        break;
      case 'bell':
        tree(x, y, s.quest === 4 ? pink : l, 4, true);
        for (let i = 0; i < 4; i++) {
          const a = x - 24 + i * 16,
            b = y - 33 - (i === 0 || i === 3 ? 7 : 0);
          rect(a, b - 12, 1, 13, ink);
          if (i < s.quest) bell(a + Math.round(Math.sin(t * 2 + i)), b);
          else {
            rect(a - 1, b, 3, 4, '#c47e3e');
            rect(a, b, 1, 6, cream);
          }
        }
        break;
      default: {
        const i = B.villagers.findIndex((v) => v.id === p.id);
        human(x, y, i, 0, false, t);
        if (i === s.quest) {
          const h = y - 49 + Math.round(Math.sin(t * 3) * 1.5);
          oval(x, h + 4, 6, 7, ink);
          oval(x, h + 3, 5, 6, B.has(s, B.quests[i].cost) ? '#7dffc4' : '#ffdd54');
          rect(x - 1, h - 1, 3, 5, ink);
          rect(x - 1, h + 5, 3, 2, ink);
        }
      }
    }
  }
  function brackets(x, y, t, col) {
    const w = 11 + Math.round(Math.sin(t * 4));
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const a = x + u * w,
          b = y + v * w;
        const dx = u === 1 ? -5 : 0,
          dy = v === 1 ? -5 : 0;
        rect(a + dx - 1, b - 1, 9, 4, ink);
        rect(a - 1, b + dy - 1, 4, 9, ink);
        rect(a + dx, b, 7, 2, col);
        rect(a, b + dy, 2, 7, col);
      }
  }
  function setSize(canvas) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const tile = Math.max(33, Math.min(82, w > h ? Math.min(w / 17, h / 11.6) : w / 9.5));
    canvas.width = Math.round((w * T) / tile);
    canvas.height = Math.round((h * T) / tile);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function draw(canvas, s, v) {
    c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    const w = canvas.width,
      h = canvas.height,
      t = v.t,
      map = B.maps[s.floor],
      season = B.season(s),
      l = leaves[season];
    const rain = B.rainy(s) && !s.floor,
      night = s.time >= 1110 || s.floor,
      heroX = Math.round(s.x * T),
      heroY = Math.round(s.y * T) + 5;
    const follow = (pos, half, size, edge) =>
      size < half * 2 ? (size - half * 2) / 2 : clamp(pos - half, -edge, size - half * 2 + edge);
    v.left = Math.round(follow(heroX, w * 0.5, map.w * T, 24));
    v.top = Math.round(follow(heroY + (w < h ? 22 : 0), h * 0.5, map.h * T, 32));
    const left = v.left,
      top = v.top;
    const near = (x, y) => x >= left - 64 && x <= left + w + 64 && y >= top - 40 && y <= top + h + 140;
    const shaken = v.shake > 0 ? Math.round(Math.sin(t * 151) * v.shake) : 0;
    c.save();
    c.translate(-left + shaken, -top);
    rect(left - 3, top, w + 6, h, s.floor ? '#171525' : '#247fa6');
    c.drawImage(groundLayer(map, season), 0, 0);
    if (!s.floor) {
      const bottom = map.h * T;
      for (let j = 0; j < 32; j += 4) rect(left, bottom + j, w, 4, j < 16 ? '#2997bc' : '#278eb3');
    }
    const objects = [],
      lights = [];
    const layer = (y, fn) => objects.push([y, fn]);
    for (let y = Math.max(0, Math.floor(top / T) - 1); y < Math.min(map.h, (top + h + 110) / T); y++)
      for (let x = Math.max(0, Math.floor(left / T) - 1); x < Math.min(map.w, (left + w + 50) / T); x++) {
        const a = x * T + 12,
          b = y * T + 12,
          k = B.terrain(s, x, y),
          p = rnd(x, y, 2),
          q = b + 8;
        switch (k) {
          case 'water': {
            const wave = t * 1.6 + x * 44 + y * 10;
            if (Math.sin(wave) > 0.2) {
              rect(a + Math.round(Math.sin(t * 2 + p) * 4) - 5, b + p * 11 - 6, 6, 1, '#7fe4df');
              if (Math.sin(wave) > 0.83)
                rect(a + Math.round(Math.sin(t * 2 + p) * 4) - 1, b + p * 11 - 8, 4, 1, '#fffccd');
            }
            if (p < 0.09 && Math.sin(t + x) > 0) {
              rect(a - 2, b, 6, 1, cream);
              rect(a, b - 3, 1, 6, cream);
            }
            break;
          }
          case 'tree':
            layer(q, () => {
              c.save();
              if (Math.abs(heroX - a) < 27 && heroY < q && heroY > q - 68) c.globalAlpha = 0.47;
              const variant = Math.floor(p * 5),
                size = 0.83 + variant * 0.055;
              c.translate(a, q);
              c.scale(size, size);
              tree(0, 0, l, variant);
              c.restore();
            });
            break;
          case 'bush':
          case 'shrub':
            layer(q, () => shrub(a, q, l, k === 'bush'));
            break;
          case 'stump':
            layer(q, () => {
              shadow(a, q, 8, 3);
              block(a - 7, q - 8, 15, 9, '#81412a');
              oval(a, q - 7, 7, 3, '#ffba64');
              oval(a, q - 7, 4, 2, '#cc7136');
              rect(a - 2, q - 7, 4, 1, cream);
            });
            break;
          case 'rock':
          case 'crystal':
            layer(q, () => {
              shadow(a, q, 10, 4);
              if (k === 'rock') {
                rock(a - 2, q - 7, 'stone');
                rock(a + 5, q - 6, 'stone');
                for (const j of [-6, 0, 4]) {
                  rect(a + j, q - 6 + (j % 4), 4, 4, '#a14e32');
                  rect(a + j, q - 7 + (j % 4), 3, 3, '#ff9a45');
                }
              } else {
                rock(a, q - 12, 'gem');
                rock(a - 6, q - 6, 'gem');
                lights.push([a, q - 12, '#18dbe8', 30]);
              }
              if (s.damage[B.coord(s, x, y)]) {
                line(a - 2, q - 14, a + 2, q - 9, ink, 2);
                line(a + 2, q - 9, a - 2, q - 2, ink, 2);
              }
            });
            break;
          case 'fence':
            layer(q, () => fence(a, q));
            break;
          case 'lamp':
            layer(q, () => lamp(a, q, night));
            if (night) lights.push([a, q - 28, '#ffc045', 48]);
            break;
          case 'soil':
            soil(a, b, s.plots[B.idx(x, y)], t);
            break;
          case 'stairs':
          case 'exit':
            box(a - 12, b - 12, 24, 24, '#2a1c32');
            for (let j = 0; j < 4; j++) {
              rect(a - 9, b - 10 + j * 5, 18, 3, '#cb8849');
              rect(a - 9, b - 10 + j * 5, 17, 1, gold);
            }
            for (const n of [-8, 6]) rect(a + n, b - 11, 2, 21, '#80553a');
            for (const sign of [-1, 1]) line(a + sign * 5, b - 17, a, b - 13, k === 'exit' ? '#8af9d4' : gold, 2);
            lights.push([a, b - 4, '#ffc156', 36]);
            break;
          case 'treasure':
            chest(a, q, true);
            break;
          case 'wall':
            if (p < 0.12) {
              rect(a - 1, b - 2, 3, 7, '#8474cf');
              rect(a, b - 4, 2, 5, '#e3aaff');
            }
            break;
        }
        if (s.damage[B.coord(s, x, y)] && k === 'tree')
          layer(q, () => {
            rect(a - 6, q - 7, 12, 2, '#fcc455');
            rect(a - 4, q - 5, 10, 1, '#ce562e');
          });
      }
    if (!s.floor) {
      for (const p of B.buildings) {
        const x = (p.x + p.w * 0.5) * T,
          y = (p.y + p.h) * T;
        if (x + (p.w * T) / 2 < left - 10 || x - (p.w * T) / 2 > left + w + 10) continue;
        layer(y - 5, () => {
          c.save();
          if (s.x >= p.x - 0.4 && s.x < p.x + p.w + 0.4 && s.y < p.y && s.y > p.y - 3) c.globalAlpha = 0.53;
          building(p, night, !!s.up.coop, t);
          c.restore();
        });
        if (night) lights.push([(p.door + 0.5) * T, y - 12, '#ffac3c', 58]);
      }
      for (const p of [...B.sites, ...B.villagers]) {
        const a = p.x * T + 12,
          b = p.y * T + 19;
        if (near(a, b)) layer(b, () => scenery(p, a, b, t, s, l));
      }
      if (s.up.coop)
        for (let i = 0; i < 2; i++) {
          const x = (25.5 + i * 1.6) * T + Math.sin(t * 0.55 + i) * 7;
          layer(14 * T + 5, () => pet(x, 14 * T + 5, t + i, true));
        }
    }
    if (v.route.length)
      for (let i = 0; i < v.route.length; i++) {
        const p = v.route[i];
        rect(p.x * T - 1, p.y * T - 1, 3, 3, i === v.route.length - 1 ? gold : cream);
      }
    if (v.target)
      brackets(v.target.x * T + 12, v.target.y * T + 12, t, v.target.id === 'growing' ? '#b2eefd' : '#ffef79');
    for (const m of s.monsters[s.floor] || []) layer(m.y * T + 6, () => enemy(m.x * T, m.y * T + 6, m, t, s.floor));
    if (s.floor) lights.push([heroX, heroY - 9, '#ffbb58', 94]);
    layer(heroY, () => {
      c.save();
      if (v.hurt > 0 && Math.cos(t * 30) > 0.1) c.globalAlpha = 0.45;
      human(heroX, heroY, -1, s.dir, v.walking, t, v.act);
      c.restore();
    });
    objects.sort((a, b) => a[0] - b[0]);
    for (const [, fn] of objects) fn();
    if (v.fish) {
      const a = v.fish.x * T + 12,
        b = v.fish.y * T + 12 + Math.round(1.3 * Math.sin(t * 7));
      line(heroX, heroY - 12, (a + heroX) / 2, heroY - 26, ink, 2);
      line((a + heroX) / 2, heroY - 26, a, b, '#fff4de');
      oval(a, b + 2, 6, 2, '#b4fbf8');
      rect(a - 2, b - 4, 4, 5, '#ff5950');
      rect(a - 1, b - 5, 2, 3, cream);
    }
    for (const q of v.fx) {
      const pct = 1 - q.life / q.len;
      if (q.slash) {
        for (let i = 0; i < 36; i++) {
          const a = q.angle - 1.85 + pct * 3.7 + i * 0.06;
          rect(
            q.x + Math.cos(a) * q.size,
            q.y + Math.sin(a) * q.size * 0.8,
            i < 12 ? 2 : 3,
            i < 12 ? 1 : 3,
            i < 20 ? '#ffbd44' : '#fffad9'
          );
        }
      } else rect(q.x + q.dx * pct, q.y + q.dy * pct + 20 * pct * pct, 2, 2, q.color);
    }
    if (s.floor) rect(left - 4, top, w + 8, h, '#170d3a33');
    else {
      if (s.time >= 1000 && s.time < 1170) {
        c.save();
        c.globalAlpha = Math.sin(((s.time - 1000) / 170) * Math.PI) * 0.22;
        rect(left - 4, top, w + 8, h, '#ff6816');
        c.restore();
      }
      if (s.time >= 1080 || rain) {
        c.save();
        c.globalAlpha = clamp((s.time - 1080) / 180, 0, 0.52) + (rain ? 0.15 : 0);
        rect(left - 4, top, w + 8, h, '#192555');
        c.restore();
      }
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = s.floor ? 0.24 : 0.38;
    for (const [x, y, col, r] of lights) {
      if (!near(x, y)) continue;
      const g = c.createRadialGradient(x, y, 0, x, y, r + Math.sin(t * 5 + x) * 2);
      g.addColorStop(0, col);
      g.addColorStop(1, col + '00');
      rect(x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6, g);
    }
    c.restore();
    c.restore();
    if (!s.floor) {
      if (rain)
        for (let i = 0; i < 100; i++) {
          const x = (rnd(i, 17) * w * 3 - ((t * 76) % w) + w) % w,
            y = (rnd(i, 77) * h + t * 200) % h;
          if (season === 3) rect(x, y, 2, 2, '#ffffffca');
          else line(x, y, x - 2, y + 5, '#dbfeff80');
        }
      else
        for (let i = 0; i < 20; i++) {
          const x = (rnd(i, 8) * w + t * (6 + i * 0.3) + Math.sin(t + i * 3) * 5) % w;
          const y = (rnd(i, 75) * h + t * 3 + Math.cos(t * 0.6 + i) * 9 + h) % h;
          if (night) rect(x, y, 2, 2, Math.sin(t * 3 + i) > 0.3 ? '#fcff72' : '#faff7d62');
          else if (i % 4 === 0 && season < 3) {
            const a = Math.sin(t * 14 + i) > 0 ? 2 : 1;
            rect(x - 2, y, 2, a, '#fff0bb');
            rect(x + 1, y, 2, a, '#ffc6cc');
          } else rect(x, y, 2, 1, ['#ffedb8', '#cefa79', '#ffb43c', '#fffdfb'][season]);
        }
    }
  }
  function mini(canvas, s) {
    const m = B.maps[s.floor],
      scale = 8;
    canvas.width = m.w * scale;
    canvas.height = m.h * scale;
    const colors = {
      water: '#43aabb',
      plank: '#a57342',
      soil: '#c87d3e',
      tree: '#50804a',
      bush: '#679045',
      cliff: '#8a664b',
      rock: '#8e7f7c',
      sand: '#fbd888',
      path: '#ebc684',
      floor: '#665470',
      wall: '#302642',
      crystal: '#64e4ee',
      stairs: gold,
      treasure: gold,
      exit: '#ecfdaf'
    };
    const prev = c;
    c = canvas.getContext('2d');
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        const type = B.terrain(s, x, y);
        rect(x * scale, y * scale, scale, scale, colors[type] || '#94bd5a');
      }
    if (!s.floor) {
      for (const p of B.buildings) box(p.x * scale, p.y * scale, p.w * scale, p.h * scale, '#d85f39');
      for (const p of B.villagers) {
        rect(p.x * scale, p.y * scale, 7, 7, ink);
        rect(p.x * scale + 1, p.y * scale + 1, 5, 5, cream);
      }
      oval(28 * scale + 4, 22 * scale, 10, 9, '#f4898d');
    }
    const x = s.x * scale,
      y = s.y * scale;
    oval(x, y, 6, 6, ink);
    oval(x, y, 5, 5, '#fffdf0');
    oval(x, y, 3, 3, '#ff4f24');
    c = prev;
  }
  return { setSize, draw, icon, mini, T };
})();
