// Görseller: sprite sayfaları (assets/sprites), kodla çizilen liman arka planı, iskele tahtası, sandıklar, kapak.
import { C } from './config.js';

// Sprite sayfaları: hepsi 4 sütun x 3 satır, kare hücre (tools/sprites.py üretir)
export const SHEETS = {
  hero: { file: 'hero.webp', cell: 256, base: 244 },
  items: { file: 'items.webp', cell: 256, base: 244 },
};
export const UNIT = 220; // tools/sprites.py: grubun en büyük karesinin boyu
// Kare numaraları
export const F = {
  hero: { front: [0, 1, 2, 3], back: [4, 5, 6, 7], fall: 8, dizzy: 9, spinach: 10, win: 11 },
  ball: 0, spinach: 1, barrel: 2, buoy: 3,
  pirate: { front: [4, 5, 6, 5], back: [7, 7, 7, 7] },
  gull: { sit: 8, fly: 9, back: 10 },
  coin: 11,
};

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Deniz / liman arka planı (geniş çizilir, sahne ortalar) */
export function background(width, height) {
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const g = cv.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, height);
  gr.addColorStop(0, '#0b1a3d');
  gr.addColorStop(0.45, '#28356f');
  gr.addColorStop(0.68, '#c0607a');
  gr.addColorStop(0.74, '#f6a35c');
  gr.addColorStop(0.745, '#1c4f7c');
  gr.addColorStop(1, '#0a2440');
  g.fillStyle = gr;
  g.fillRect(0, 0, width, height);
  // yıldızlar
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 160; i++) {
    const x = rnd() * width,
      y = rnd() * height * 0.55,
      r = rnd() * 1.6 + 0.3;
    g.fillStyle = `rgba(255,245,220,${0.25 + rnd() * 0.7})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // ay
  const mx = width * 0.83,
    my = height * 0.17;
  gr = g.createRadialGradient(mx, my, 10, mx, my, 120);
  gr.addColorStop(0, 'rgba(255,240,200,0.5)');
  gr.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = gr;
  g.fillRect(mx - 130, my - 130, 260, 260);
  g.fillStyle = '#fff1c9';
  g.beginPath();
  g.arc(mx, my, 38, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#e6d3a5';
  for (const [dx, dy, r] of [[-12, -8, 7], [10, 6, 9], [-4, 16, 5]]) {
    g.beginPath();
    g.arc(mx + dx, my + dy, r, 0, Math.PI * 2);
    g.fill();
  }
  const horizon = height * 0.745;
  // uzak kıyı ve deniz feneri (sol)
  g.fillStyle = '#16284c';
  g.beginPath();
  g.moveTo(0, horizon);
  g.quadraticCurveTo(width * 0.08, horizon - 50, width * 0.2, horizon - 18);
  g.lineTo(width * 0.24, horizon);
  g.fill();
  const lx = width * 0.1,
    ly = horizon - 40;
  g.fillStyle = '#e9e1cf';
  g.beginPath();
  g.moveTo(lx - 14, ly);
  g.lineTo(lx - 8, ly - 120);
  g.lineTo(lx + 8, ly - 120);
  g.lineTo(lx + 14, ly);
  g.fill();
  g.fillStyle = '#c33b3b';
  for (const k of [0.22, 0.58]) g.fillRect(lx - 13 + k * 4, ly - 120 * k - 16, 26 - k * 8, 16);
  g.fillStyle = '#ffe58a';
  g.fillRect(lx - 9, ly - 140, 18, 18);
  g.fillStyle = '#2a2a3a';
  g.fillRect(lx - 12, ly - 146, 24, 6);
  gr = g.createRadialGradient(lx, ly - 131, 4, lx, ly - 131, 160);
  gr.addColorStop(0, 'rgba(255,230,140,0.45)');
  gr.addColorStop(1, 'rgba(255,230,140,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(lx, ly - 131);
  g.lineTo(lx + 260, ly - 190);
  g.lineTo(lx + 260, ly - 80);
  g.fill();
  // uzak yelkenli (sağ)
  const sx = width * 0.9,
    sy = horizon - 4;
  g.fillStyle = '#132447';
  g.beginPath();
  g.moveTo(sx - 46, sy - 14);
  g.lineTo(sx + 46, sy - 14);
  g.lineTo(sx + 32, sy);
  g.lineTo(sx - 34, sy);
  g.fill();
  g.fillRect(sx - 2, sy - 92, 4, 80);
  g.beginPath();
  g.moveTo(sx + 3, sy - 88);
  g.lineTo(sx + 38, sy - 22);
  g.lineTo(sx + 3, sy - 22);
  g.fill();
  g.beginPath();
  g.moveTo(sx - 3, sy - 76);
  g.lineTo(sx - 30, sy - 22);
  g.lineTo(sx - 3, sy - 22);
  g.fill();
  // dalga çizgileri
  for (let i = 0; i < 26; i++) {
    const y = horizon + 8 + i * i * 0.36 + i * 3;
    g.strokeStyle = `rgba(160,210,255,${0.05 + i * 0.006})`;
    g.lineWidth = 1 + i * 0.08;
    g.beginPath();
    for (let x = -20; x < width + 20; x += 18) {
      const yy = y + Math.sin(x * 0.03 + i * 1.7) * (1.5 + i * 0.2);
      x === -20 ? g.moveTo(x, yy) : g.lineTo(x, yy);
    }
    g.stroke();
  }
  // ay yansıması
  g.fillStyle = 'rgba(255,236,180,0.18)';
  for (let i = 0; i < 14; i++) {
    const y = horizon + 6 + i * 11,
      w = 60 - i * 2.5 + Math.sin(i) * 10;
    g.fillRect(mx - w / 2, y, w, 3);
  }
  return cv;
}


/** İskele tahtası (oyun alanı): yatay kalaslar, çiviler, kalın çerçeve ve köşelerde babalar */
export const FRAME = 22;
export function fieldTexture() {
  const s = C.cell,
    w = C.cols * s,
    h = C.rows * s,
    cv = document.createElement('canvas');
  cv.width = w + FRAME * 2;
  cv.height = h + FRAME * 2;
  const g = cv.getContext('2d');
  seed = 11;
  // gölge + çerçeve
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(6, 10, cv.width - 6, cv.height - 6);
  const fr = g.createLinearGradient(0, 0, 0, cv.height);
  fr.addColorStop(0, '#6b3e1f');
  fr.addColorStop(1, '#3f2211');
  g.fillStyle = fr;
  g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = '#26130a';
  g.lineWidth = 4;
  g.strokeRect(2, 2, cv.width - 4, cv.height - 4);
  // kalaslar
  const woods = ['#c9915a', '#c08550', '#d29c63', '#b97d49', '#cf9760'];
  for (let r = 0; r < C.rows; r++) {
    let x = -rnd() * s * 3;
    while (x < w) {
      const len = s * (4 + Math.floor(rnd() * 4));
      const y = r * s;
      const col = woods[Math.floor(rnd() * woods.length)];
      const gr = g.createLinearGradient(0, FRAME + y, 0, FRAME + y + s);
      gr.addColorStop(0, shade(col, 0.12));
      gr.addColorStop(0.5, col);
      gr.addColorStop(1, shade(col, -0.22));
      g.fillStyle = gr;
      const x0 = Math.max(0, x),
        x1 = Math.min(w, x + len);
      g.fillRect(FRAME + x0, FRAME + y, x1 - x0, s);
      // damarlar
      g.strokeStyle = 'rgba(90,50,20,0.18)';
      g.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        const yy = FRAME + y + 8 + k * 10 + rnd() * 4;
        g.beginPath();
        g.moveTo(FRAME + x0 + 4, yy);
        for (let xx = x0 + 4; xx < x1 - 4; xx += 20) g.lineTo(FRAME + xx, yy + Math.sin(xx * 0.05 + k) * 1.5);
        g.stroke();
      }
      // uç çizgisi + çiviler
      g.fillStyle = 'rgba(40,20,8,0.55)';
      if (x1 < w) g.fillRect(FRAME + x1 - 1, FRAME + y, 2, s);
      g.fillStyle = 'rgba(40,30,25,0.65)';
      for (const xx of [x0 + 7, x1 - 7])
        if (xx > 2 && xx < w - 2)
          for (const yy of [y + 9, y + s - 9]) {
            g.beginPath();
            g.arc(FRAME + xx, FRAME + yy, 1.8, 0, Math.PI * 2);
            g.fill();
          }
      x += len;
    }
    // kalaslar arası koyu çizgi
    g.fillStyle = 'rgba(35,18,6,0.6)';
    g.fillRect(FRAME, FRAME + r * s - 1, w, 2);
  }
  // hafif dama (hücreler seçilsin)
  g.fillStyle = 'rgba(255,240,200,0.05)';
  for (let r = 0; r < C.rows; r++) for (let c = 0; c < C.cols; c++) if ((r + c) % 2) g.fillRect(FRAME + c * s, FRAME + r * s, s, s);
  // iç gölge
  const ins = 14;
  for (const [x, y, ww, hh, gx0, gy0, gx1, gy1] of [
    [FRAME, FRAME, w, ins, 0, FRAME, 0, FRAME + ins],
    [FRAME, FRAME, ins, h, FRAME, 0, FRAME + ins, 0],
  ]) {
    const gr = g.createLinearGradient(gx0, gy0, gx1, gy1);
    gr.addColorStop(0, 'rgba(0,0,0,0.35)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, ww, hh);
  }
  // köşe babaları
  for (const [x, y] of [[FRAME / 2 + 1, FRAME / 2 + 1], [cv.width - FRAME / 2 - 1, FRAME / 2 + 1], [FRAME / 2 + 1, cv.height - FRAME / 2 - 1], [cv.width - FRAME / 2 - 1, cv.height - FRAME / 2 - 1]]) {
    const gr = g.createRadialGradient(x - 4, y - 4, 2, x, y, 16);
    gr.addColorStop(0, '#8a96a8');
    gr.addColorStop(1, '#2b3340');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, 15, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#11161e';
    g.lineWidth = 3;
    g.stroke();
  }
  // kenarlarda halat
  g.strokeStyle = '#e8d6a6';
  g.lineWidth = 5;
  g.setLineDash([9, 5]);
  g.strokeRect(FRAME / 2 + 1, FRAME / 2 + 1, cv.width - FRAME - 2, cv.height - FRAME - 2);
  g.setLineDash([]);
  return cv;
}

/** Tek hücrelik tahta sandık (üstten görünüş), kırılma yüzdesi yok */
export function crateCanvas() {
  const s = C.cell,
    p = 3,
    cv = document.createElement('canvas');
  cv.width = cv.height = s + p * 2 + 4;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(p + 3, p + 5, s, s);
  const gr = g.createLinearGradient(p, p, p + s, p + s);
  gr.addColorStop(0, '#e0a560');
  gr.addColorStop(1, '#8f5426');
  g.fillStyle = gr;
  g.fillRect(p, p, s, s);
  g.strokeStyle = '#3b1f0c';
  g.lineWidth = 3;
  g.strokeRect(p + 1.5, p + 1.5, s - 3, s - 3);
  // iç çerçeve ve çapraz destek
  g.strokeStyle = '#6a3a17';
  g.lineWidth = 4;
  g.strokeRect(p + 6, p + 6, s - 12, s - 12);
  g.beginPath();
  g.moveTo(p + 7, p + 7);
  g.lineTo(p + s - 7, p + s - 7);
  g.stroke();
  g.strokeStyle = 'rgba(255,230,170,0.5)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(p + 4, p + 4);
  g.lineTo(p + s - 4, p + 4);
  g.moveTo(p + 4, p + 4);
  g.lineTo(p + 4, p + s - 4);
  g.stroke();
  g.fillStyle = '#2c2c30';
  for (const [x, y] of [[8, 8], [s - 8, 8], [8, s - 8], [s - 8, s - 8]]) {
    g.beginPath();
    g.arc(p + x, p + y, 2, 0, Math.PI * 2);
    g.fill();
  }
  return cv;
}

/** Yumuşak parıltı (süper ıspanak, güç halkası) */
export function glowCanvas(color, size = 96) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return cv;
}

/** Resimleri indirir (onProgress 0..1) */
export async function loadSheets(onProgress) {
  const names = Object.keys(SHEETS);
  const out = {};
  let done = 0;
  await Promise.all(
    names.map(
      (n) =>
        new Promise((res) => {
          const img = new Image();
          const url = './assets/sprites/' + SHEETS[n].file + '?v=' + C.surum;
          const end = () => {
            if (img.naturalWidth) out[n] = img;
            done++;
            onProgress?.(done / names.length);
            res();
          };
          img.onload = end;
          // Test sunucusu (raw.githack) görselleri başka kökenden verir: CORS ile istenmezse tuval kirlenir ve sahne açılmaz.
          img.onerror = () => {
            if (img.crossOrigin) {
              img.crossOrigin = null;
              img.src = url;
            } else end();
          };
          img.crossOrigin = 'anonymous';
          img.src = url;
        }),
    ),
  );
  return out;
}

/** Sprite karesini tuvale çizer: (x, y) = ayak (taban) noktası, hh = ekrandaki boy */
export function putFrame(g, img, frame, x, y, hh, { flip = false, rot = 0, round = false } = {}) {
  if (!img) return;
  const cell = 256,
    sx = (frame % 4) * cell,
    sy = Math.floor(frame / 4) * cell,
    k = hh / UNIT;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  g.drawImage(img, sx, sy, cell, cell, (-cell / 2) * k, round ? (-cell / 2) * k : -244 * k, cell * k, cell * k);
  g.restore();
}

// Kapak (yükleme + ana menü): liman, Popeye ve peşinden kıvrılan fıçı dizisi, logo. Tuvale bir kez çizilir.
export function drawCover(width, height, images) {
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const g = cv.getContext('2d');
  g.drawImage(background(width, height), 0, 0);
  const u = height / 720;
  // iskele (ön planda kıyıya uzanan tahta platform)
  const dx = width * 0.04,
    dy = height * 0.6,
    dw = width * 0.56,
    dh = height * 0.4;
  g.save();
  g.beginPath();
  g.moveTo(dx + dw * 0.12, dy);
  g.lineTo(dx + dw * 0.92, dy);
  g.lineTo(dx + dw, dy + dh);
  g.lineTo(dx - dw * 0.04, dy + dh);
  g.closePath();
  g.clip();
  const field = fieldTexture();
  g.drawImage(field, dx - dw * 0.05, dy - 10, dw * 1.1, dh * 1.3);
  g.restore();
  g.strokeStyle = '#26130a';
  g.lineWidth = 6 * u;
  g.beginPath();
  g.moveTo(dx + dw * 0.12, dy);
  g.lineTo(dx + dw * 0.92, dy);
  g.stroke();
  // fıçı dizisi (S kıvrımı) + halat
  const pts = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    pts.push([width * (0.43 - t * 0.33), height * (0.79 + Math.sin(t * Math.PI * 1.6) * 0.07 + t * 0.06)]);
  }
  g.strokeStyle = '#e8d6a6';
  g.lineWidth = 6 * u;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y - 18 * u) : g.moveTo(x, y - 18 * u)));
  g.stroke();
  for (let i = pts.length - 1; i >= 1; i--) putFrame(g, images.items, F.barrel, pts[i][0], pts[i][1] - 18 * u, 58 * u, { round: true, rot: (i % 2 ? 0.15 : -0.15) });
  putFrame(g, images.items, F.spinach, width * 0.54, height * 0.84, 70 * u);
  putFrame(g, images.items, F.coin, width * 0.08, height * 0.97, 40 * u);
  putFrame(g, images.hero, F.hero.win, pts[0][0], pts[0][1] + 4 * u, 230 * u);
  // logo
  const lx = width * 0.73,
    ly = height * 0.21,
    fs = height * 0.15;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const word = (text, y, size, c1, c2) => {
    g.font = size + 'px Lilita, Arial';
    g.lineWidth = size * 0.22;
    g.strokeStyle = '#0a1835';
    g.fillStyle = '#a8301f';
    g.strokeText(text, lx, y + size * 0.08);
    g.fillText(text, lx, y + size * 0.08);
    g.strokeText(text, lx, y);
    const gr = g.createLinearGradient(0, y - size / 2, 0, y + size / 2);
    gr.addColorStop(0, c1);
    gr.addColorStop(1, c2);
    g.fillStyle = gr;
    g.fillText(text, lx, y);
  };
  word('POPEYE', ly, fs, '#fff3a6', '#ffb31f');
  word('SNAKE', ly + fs * 0.98, fs * 1.08, '#b8f58a', '#2f9e3c');
  putFrame(g, images.items, F.spinach, lx - fs * 2.15, ly + fs * 1.32, fs * 0.62);
  putFrame(g, images.items, F.barrel, lx + fs * 2.15, ly + fs * 0.98, fs * 0.5, { round: true });
  return cv;
}
