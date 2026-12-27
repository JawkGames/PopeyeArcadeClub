// Görseller: sprite sayfaları (assets/sprites) + kodla çizilen gemi güvertesi, fıçılar, tencere kask,
// kaptan şapkası, POW patlaması, bomba patlaması ve kapak. Her çizim fonksiyonu tuval döndürür.
import { C, THEMES, holes } from './config.js';

// Sprite sayfaları: 4 sütun x 3 satır, kare hücre (tools/sprites.py üretir)
export const SHEETS = {
  hero: { file: 'hero.webp', cell: 256, base: 244 },
  items: { file: 'items.webp', cell: 256, base: 244 },
};
export const UNIT = 220; // tools/sprites.py: grubun en büyük karesinin boyu
export const F = {
  hero: { stand: 0, push: 1, flex: 2, crouch: 3, back: 4, pushUp: 5, hang: 6, crouchBack: 7, fall: 8, dizzy: 9, spinach: 10, win: 11 },
  ball: 0, spinach: 1, barrel: 2, buoy: 3,
  pirate: { stand: 4, walk: 5, jump: 6, back: 7 },
  gull: { sit: 8, fly: 9, back: 10 },
  coin: 11,
};
// Korsan karesinde (stand) başın üstü: hücre koordinatı (kask / şapka buraya oturur)
export const HEAD = { x: 150, y: 40, w: 66 };

export const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function canvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w));
  cv.height = Math.max(1, Math.ceil(h));
  return cv;
}
function grad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
}
function star(g, x, y, n, r0, r1, rot = 0) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i / (n * 2)) * Math.PI * 2,
      r = i % 2 ? r0 : r1;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}

// ---------------- sprite sayfaları ----------------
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
/** Sprite karesini tuvale çizer: (x, y) = ayak noktası, hh = ekrandaki boy */
export function putFrame(g, img, frame, x, y, hh, { flip = false, rot = 0 } = {}) {
  if (!img) return;
  const cell = 256,
    sx = (frame % 4) * cell,
    sy = Math.floor(frame / 4) * cell,
    k = hh / UNIT;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  g.drawImage(img, sx, sy, cell, cell, -cell * 0.5 * k, -244 * k, cell * k, cell * k);
  g.restore();
}

// ---------------- fıçı ----------------
// Fıçı ölçüleri (en bw'ye göre): ağız yarıçapları ve gövde boyu
export const barrelDims = (bw) => ({ rx: bw / 2, ry: bw * 0.17, body: bw * 0.62, pad: Math.ceil(bw * 0.12) });

/** Fıçının arka yarısı: ağzın arka kenarı + karanlık iç. Ağız merkezi = (cw/2, pad + ry) */
export function barrelBack(bw, theme) {
  const { rx, ry, pad } = barrelDims(bw);
  const cv = canvas(rx * 2 + pad * 2, ry * 2 + pad * 2);
  const g = cv.getContext('2d');
  const cx = cv.width / 2,
    cy = pad + ry;
  // dış çember (ağız kenarı)
  g.fillStyle = shade(theme.wood, -0.25);
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  // iç karanlık
  const gr = g.createRadialGradient(cx, cy + ry * 0.3, 2, cx, cy, rx);
  gr.addColorStop(0, '#05070d');
  gr.addColorStop(0.7, '#1a1008');
  gr.addColorStop(1, '#3a2312');
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(cx, cy + ry * 0.05, rx * 0.86, ry * 0.78, 0, 0, Math.PI * 2);
  g.fill();
  // demir kasnak (arka kenar)
  g.strokeStyle = '#3c3f47';
  g.lineWidth = Math.max(3, bw * 0.035);
  g.beginPath();
  g.ellipse(cx, cy, rx * 0.97, ry * 0.93, 0, Math.PI, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.25)';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(cx, cy - 1, rx * 0.92, ry * 0.86, 0, Math.PI * 1.15, Math.PI * 1.6);
  g.stroke();
  return cv;
}
/** Fıçının ön yarısı: ön ağız dudağı + tahtalı gövde + kasnaklar + gölge. Ağız merkezi = (cw/2, pad + ry) */
export function barrelFront(bw, theme) {
  const { rx, ry, body, pad } = barrelDims(bw);
  const cv = canvas(rx * 2.2 + pad * 2, ry * 3 + body + pad * 2);
  const g = cv.getContext('2d');
  const cx = cv.width / 2,
    cy = pad + ry,
    by = cy + body;
  // güverteye düşen gölge
  g.fillStyle = 'rgba(20,10,0,0.35)';
  g.beginPath();
  g.ellipse(cx + rx * 0.12, by + ry * 0.5, rx * 1.12, ry * 1.05, 0, 0, Math.PI * 2);
  g.fill();
  // gövde: hafif şişkin
  const bulge = rx * 0.08;
  const body0 = () => {
    g.beginPath();
    g.moveTo(cx - rx, cy);
    g.quadraticCurveTo(cx - rx - bulge * 2, cy + body / 2, cx - rx, by);
    g.ellipse(cx, by, rx, ry, 0, Math.PI, 0, true);
    g.quadraticCurveTo(cx + rx + bulge * 2, cy + body / 2, cx + rx, cy);
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI);
    g.closePath();
  };
  body0();
  g.fillStyle = grad(g, cx - rx, 0, cx + rx, 0, [shade(theme.wood, -0.45), shade(theme.wood, -0.05), shade(theme.wood, 0.18), shade(theme.wood, -0.1), shade(theme.wood, -0.5)]);
  g.fill();
  g.save();
  body0();
  g.clip();
  // tahtalar
  g.strokeStyle = 'rgba(40,20,5,0.45)';
  g.lineWidth = Math.max(1.5, bw * 0.012);
  for (let i = 1; i < 7; i++) {
    const u = -1 + (i / 7) * 2;
    const x = cx + u * rx * (1 - 0.05 * Math.abs(u));
    g.beginPath();
    g.moveTo(x, cy + ry * Math.sqrt(1 - u * u));
    g.quadraticCurveTo(x + u * bulge * 1.6, cy + body / 2, x, by + ry * Math.sqrt(1 - u * u));
    g.stroke();
  }
  // tahta damarı
  seed = Math.round(bw);
  g.strokeStyle = 'rgba(255,230,190,0.12)';
  g.lineWidth = 1.2;
  for (let i = 0; i < 14; i++) {
    const x = cx - rx + rnd() * rx * 2,
      y = cy + rnd() * body;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 3, y + 10 + rnd() * 18);
    g.stroke();
  }
  // demir kasnaklar
  for (const v of [0.2, 0.78]) {
    const y = cy + body * v;
    g.fillStyle = grad(g, cx - rx, 0, cx + rx, 0, ['#26282e', '#5d6270', '#9aa0ad', '#5d6270', '#26282e']);
    g.beginPath();
    g.ellipse(cx, y + ry, rx + bulge * (v > 0.5 ? 1 : 1.2), ry, 0, 0, Math.PI);
    g.ellipse(cx, y + ry + bw * 0.07, rx + bulge, ry, 0, Math.PI, 0, true);
    g.closePath();
    g.fill();
    g.fillStyle = '#c9cdd6';
    for (const u of [-0.6, 0, 0.6]) {
      g.beginPath();
      g.arc(cx + u * rx, y + ry + bw * 0.035 + ry * Math.sqrt(1 - u * u) * 0.9, Math.max(1.5, bw * 0.012), 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
  // ön ağız dudağı
  g.strokeStyle = shade(theme.wood, 0.1);
  g.lineWidth = Math.max(4, bw * 0.05);
  g.beginPath();
  g.ellipse(cx, cy, rx * 0.97, ry * 0.93, 0, 0, Math.PI);
  g.stroke();
  g.strokeStyle = '#3c3f47';
  g.lineWidth = Math.max(3, bw * 0.03);
  g.beginPath();
  g.ellipse(cx, cy + 2, rx, ry, 0, 0.05, Math.PI - 0.05);
  g.stroke();
  return cv;
}

// ---------------- başlıklar / efektler ----------------
/** Tencere kask (sert korsan): gri metal, tutacak, sap. Alt kenar ortası = (w/2, h*0.86) */
export function potTex(size = 128) {
  const cv = canvas(size, size * 0.8);
  const g = cv.getContext('2d');
  const w = size,
    cx = w / 2,
    by = cv.height * 0.86;
  g.lineJoin = 'round';
  g.fillStyle = grad(g, cx - w * 0.36, 0, cx + w * 0.36, 0, ['#4f5561', '#b6bcc7', '#eef2f7', '#9aa1ad', '#4a505b']);
  g.strokeStyle = '#1b1f27';
  g.lineWidth = w * 0.04;
  g.beginPath();
  g.moveTo(cx - w * 0.34, by);
  g.lineTo(cx - w * 0.3, by - w * 0.36);
  g.quadraticCurveTo(cx, by - w * 0.44, cx + w * 0.3, by - w * 0.36);
  g.lineTo(cx + w * 0.34, by);
  g.quadraticCurveTo(cx, by + w * 0.06, cx - w * 0.34, by);
  g.fill();
  g.stroke();
  // kenar şeridi
  g.fillStyle = '#7d8492';
  g.beginPath();
  g.ellipse(cx, by - w * 0.02, w * 0.37, w * 0.06, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // sap (yana)
  g.fillStyle = '#2c2f36';
  g.beginPath();
  g.roundRect(cx + w * 0.3, by - w * 0.3, w * 0.2, w * 0.07, w * 0.03);
  g.fill();
  // tepe tutacağı
  g.fillStyle = '#2c2f36';
  g.beginPath();
  g.ellipse(cx, by - w * 0.42, w * 0.07, w * 0.04, 0, 0, Math.PI * 2);
  g.fill();
  // parlama
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.ellipse(cx - w * 0.13, by - w * 0.26, w * 0.05, w * 0.1, 0.3, 0, Math.PI * 2);
  g.fill();
  return cv;
}
/** Kaptan şapkası: siyah üç köşe, altın şerit, beyaz çapraz kemik değil, çapa rozeti. Alt kenar ortası = (w/2, h*0.9) */
export function hatTex(size = 160) {
  const cv = canvas(size, size * 0.62);
  const g = cv.getContext('2d');
  const w = size,
    cx = w / 2,
    by = cv.height * 0.9;
  g.lineJoin = 'round';
  g.strokeStyle = '#0b0b10';
  g.lineWidth = w * 0.03;
  g.fillStyle = grad(g, 0, by - w * 0.5, 0, by, ['#3a2f55', '#1a1426']);
  g.beginPath();
  g.moveTo(cx - w * 0.47, by - w * 0.08);
  g.quadraticCurveTo(cx - w * 0.36, by - w * 0.46, cx, by - w * 0.5);
  g.quadraticCurveTo(cx + w * 0.36, by - w * 0.46, cx + w * 0.47, by - w * 0.08);
  g.quadraticCurveTo(cx, by + w * 0.08, cx - w * 0.47, by - w * 0.08);
  g.fill();
  g.stroke();
  g.strokeStyle = '#f2c14e';
  g.lineWidth = w * 0.035;
  g.beginPath();
  g.moveTo(cx - w * 0.42, by - w * 0.1);
  g.quadraticCurveTo(cx, by + w * 0.03, cx + w * 0.42, by - w * 0.1);
  g.stroke();
  // çapa rozeti
  g.fillStyle = '#f2c14e';
  g.beginPath();
  g.arc(cx, by - w * 0.26, w * 0.09, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#3a2f55';
  g.lineWidth = w * 0.022;
  g.beginPath();
  g.moveTo(cx, by - w * 0.32);
  g.lineTo(cx, by - w * 0.2);
  g.moveTo(cx - w * 0.04, by - w * 0.29);
  g.lineTo(cx + w * 0.04, by - w * 0.29);
  g.moveTo(cx - w * 0.05, by - w * 0.23);
  g.quadraticCurveTo(cx, by - w * 0.18, cx + w * 0.05, by - w * 0.23);
  g.stroke();
  // tüy
  g.fillStyle = '#d8384a';
  g.beginPath();
  g.ellipse(cx + w * 0.24, by - w * 0.4, w * 0.16, w * 0.04, -0.5, 0, Math.PI * 2);
  g.fill();
  return cv;
}
/** Çizgi roman "POW!" patlaması */
export function powTex(size = 180) {
  const cv = canvas(size, size);
  const g = cv.getContext('2d');
  const c = size / 2;
  g.lineJoin = 'round';
  star(g, c, c, 11, size * 0.3, size * 0.47, 0.2);
  g.fillStyle = '#ffde3b';
  g.strokeStyle = '#d23b1f';
  g.lineWidth = size * 0.04;
  g.fill();
  g.stroke();
  star(g, c, c, 9, size * 0.2, size * 0.3, 0.5);
  g.fillStyle = '#fff6c2';
  g.fill();
  g.font = `${Math.round(size * 0.24)}px Lilita, Arial Black, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = size * 0.05;
  g.strokeStyle = '#3a0d05';
  g.save();
  g.translate(c, c);
  g.rotate(-0.15);
  g.strokeText('POW!', 0, 2);
  g.fillStyle = '#e5331c';
  g.fillText('POW!', 0, 2);
  g.restore();
  return cv;
}
/** Bomba patlaması (turuncu bulut) */
export function boomTex(size = 220) {
  const cv = canvas(size, size);
  const g = cv.getContext('2d');
  const c = size / 2;
  seed = 11;
  for (const [col, k] of [['#7a2a12', 1], ['#e2531d', 0.85], ['#ffa62b', 0.62], ['#fff1a6', 0.36]]) {
    g.fillStyle = col;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd();
      g.beginPath();
      g.arc(c + Math.cos(a) * size * 0.2 * k, c + Math.sin(a) * size * 0.2 * k, size * 0.2 * k, 0, Math.PI * 2);
      g.fill();
    }
  }
  return cv;
}
export function puffTex() {
  const cv = canvas(48, 48);
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(24, 24, 2, 24, 24, 24);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)');
  gr.addColorStop(1, 'rgba(230,220,200,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 48, 48);
  return cv;
}
export function glowCanvas(color, size = 96) {
  const cv = canvas(size, size);
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return cv;
}
/** Parıltı */
export function sparkTex() {
  const cv = canvas(40, 40);
  const g = cv.getContext('2d');
  g.fillStyle = '#fffbe0';
  star(g, 20, 20, 4, 4, 19);
  g.fill();
  return cv;
}
/** Sersem yıldızı (sarı, beş köşe) */
export function starTex() {
  const cv = canvas(32, 32);
  const g = cv.getContext('2d');
  g.fillStyle = '#ffe04a';
  g.strokeStyle = '#7a4a00';
  g.lineWidth = 2.5;
  star(g, 16, 16, 5, 6, 14, -Math.PI / 2);
  g.fill();
  g.stroke();
  return cv;
}
/** Tahta kıymığı */
export function chipTex(theme) {
  const cv = canvas(18, 8);
  const g = cv.getContext('2d');
  g.fillStyle = shade(theme.wood, 0.1);
  g.fillRect(0, 1, 18, 6);
  g.fillStyle = shade(theme.wood, -0.4);
  g.fillRect(0, 5, 18, 2);
  return cv;
}
/** Bombanın fitili (küçük kıvılcım tepede): alt orta = fitilin bombaya girdiği yer */
export function fuseTex(size = 64) {
  const cv = canvas(size, size);
  const g = cv.getContext('2d');
  g.strokeStyle = '#d9c48f';
  g.lineWidth = size * 0.07;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(size * 0.5, size);
  g.quadraticCurveTo(size * 0.45, size * 0.6, size * 0.62, size * 0.38);
  g.stroke();
  return cv;
}

// ---------------- manzara ----------------
/** Gök, deniz, uzak ada, gemi küpeştesi, direk ve güverte tahtaları */
export function backTex(W, theme = THEMES[0]) {
  const cv = canvas(W, 720);
  const g = cv.getContext('2d');
  seed = 5;
  const horizon = 196;
  g.fillStyle = grad(g, 0, 0, 0, horizon, theme.sky);
  g.fillRect(0, 0, W, horizon);
  if (theme.night) {
    for (let i = 0; i < 80; i++) {
      g.fillStyle = 'rgba(255,250,230,' + (0.3 + rnd() * 0.7) + ')';
      g.fillRect(rnd() * W, rnd() * horizon * 0.9, 2, 2);
    }
    g.fillStyle = theme.sun;
    g.beginPath();
    g.arc(W * 0.78, 64, 30, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = theme.sky[0];
    g.beginPath();
    g.arc(W * 0.78 + 12, 58, 26, 0, Math.PI * 2);
    g.fill();
  } else {
    const sg = g.createRadialGradient(W * 0.78, 70, 10, W * 0.78, 70, 120);
    sg.addColorStop(0, theme.sun);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg;
    g.fillRect(W * 0.78 - 120, 0, 240, 200);
    g.fillStyle = theme.sun;
    g.beginPath();
    g.arc(W * 0.78, 70, 34, 0, Math.PI * 2);
    g.fill();
    // bulutlar
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 6; i++) {
      const x = rnd() * W,
        y = 40 + rnd() * 90,
        s = 18 + rnd() * 18;
      for (let j = 0; j < 4; j++) {
        g.beginPath();
        g.arc(x + j * s * 0.9, y + (j % 2 ? -s * 0.3 : 0), s * (0.8 + (j % 2) * 0.3), 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // uzak ada
  g.fillStyle = shade(theme.sea[1], 0.1);
  g.beginPath();
  g.moveTo(W * 0.04, horizon);
  g.quadraticCurveTo(W * 0.14, horizon - 70, W * 0.26, horizon);
  g.fill();
  g.fillStyle = shade(theme.sea[1], -0.15);
  g.fillRect(W * 0.13, horizon - 100, 6, 60);
  g.beginPath();
  g.ellipse(W * 0.13 + 3, horizon - 100, 34, 10, -0.3, 0, Math.PI * 2);
  g.fill();
  // deniz
  g.fillStyle = grad(g, 0, horizon, 0, 300, [theme.sea[0], theme.sea[1]]);
  g.fillRect(0, horizon, W, 300 - horizon);
  g.strokeStyle = 'rgba(255,255,255,0.4)';
  g.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W,
      y = horizon + 6 + rnd() * 90;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 10, y - 4, x + 22, y);
    g.stroke();
  }
  // küpeşte (gemi kenarı): kırmızı tahta duvar, korkuluk babaları
  const ry = 236;
  g.fillStyle = grad(g, 0, ry - 34, 0, ry + 30, ['#a23a2c', '#7e2a20', '#5a1c16']);
  g.fillRect(0, ry - 34, W, 64);
  g.fillStyle = '#3b1410';
  for (let y = ry - 20; y < ry + 30; y += 16) g.fillRect(0, y, W, 2);
  g.fillStyle = grad(g, 0, ry - 46, 0, ry - 30, ['#e2b26b', '#9b6a34']);
  g.fillRect(0, ry - 46, W, 14);
  for (let x = 30; x < W; x += 110) {
    g.fillStyle = '#5b3a1c';
    g.fillRect(x, ry - 34, 12, 64);
    g.fillStyle = '#e8d6a8';
    g.beginPath();
    g.arc(x + 6, ry - 6, 4, 0, Math.PI * 2);
    g.fill();
  }
  // halat (küpeşte boyunca sarkan)
  g.strokeStyle = '#d9b978';
  g.lineWidth = 4;
  g.beginPath();
  for (let x = 30; x < W; x += 110) {
    g.moveTo(x + 6, ry - 40);
    g.quadraticCurveTo(x + 61, ry - 18, x + 116, ry - 40);
  }
  g.stroke();
  // güverte: perspektif tahtalar (kaçış noktası ekranın çok üstünde)
  const top = ry + 30;
  g.fillStyle = grad(g, 0, top, 0, 720, [shade(theme.wood, -0.25), theme.wood, shade(theme.wood, 0.08)]);
  g.fillRect(0, top, W, 720 - top);
  const vx = W / 2,
    vy = -900;
  g.strokeStyle = 'rgba(50,25,8,0.55)';
  g.lineWidth = 2.5;
  const step = 62;
  for (let x = -W; x < W * 2; x += step) {
    const k = (720 - vy) / (top - vy);
    g.beginPath();
    g.moveTo(vx + (x - vx) / k, top);
    g.lineTo(x, 720);
    g.stroke();
  }
  // tahta ekleri ve çiviler
  for (let i = 0; i < 70; i++) {
    const y = top + 8 + rnd() * (720 - top - 8);
    const x = rnd() * W;
    g.fillStyle = 'rgba(40,20,5,0.4)';
    g.fillRect(x, y, 2, 14 + (y - top) * 0.04);
    g.fillStyle = 'rgba(30,20,10,0.55)';
    g.beginPath();
    g.arc(x + 9, y + 3, 1.8, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(255,230,180,0.1)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 120; i++) {
    const x = rnd() * W,
      y = top + rnd() * (720 - top);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (x - vx) * 0.02, y + 12 + rnd() * 24);
    g.stroke();
  }
  // küpeştenin güverteye gölgesi
  g.fillStyle = grad(g, 0, top, 0, top + 40, ['rgba(20,8,0,0.45)', 'rgba(20,8,0,0)']);
  g.fillRect(0, top, W, 40);
  // kenarlarda halat kangalı ve direk dibi
  for (const [x, y, s] of [[W * 0.05, 680, 1], [W * 0.95, 660, 0.9]]) {
    g.fillStyle = 'rgba(20,10,0,0.35)';
    g.beginPath();
    g.ellipse(x + 6, y + 10, 56 * s, 16 * s, 0, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = k % 2 ? '#c9a35f' : '#e1c283';
      g.lineWidth = 9 * s;
      g.beginPath();
      g.ellipse(x, y - k * 9 * s, (48 - k * 7) * s, (14 - k * 2) * s, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }
  if (theme.night) {
    g.fillStyle = 'rgba(10,20,60,0.28)';
    g.fillRect(0, 0, W, 720);
    // fener ışığı
    const lg = g.createRadialGradient(W / 2, 330, 40, W / 2, 330, W * 0.55);
    lg.addColorStop(0, 'rgba(255,220,140,0.22)');
    lg.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = lg;
    g.fillRect(0, 200, W, 520);
  }
  return cv;
}

/** Kapak / yükleme ekranı */
export function drawCover(width, height, images) {
  const cv = canvas(width, height);
  const g = cv.getContext('2d');
  const theme = THEMES[0];
  g.drawImage(backTex(width, theme), 0, 0);
  const hs = holes(width, 3, 3);
  const pick = { 1: [F.pirate.stand, 0.62], 3: [F.gull.sit, 0.5], 5: [F.pirate.walk, 0.66], 7: [F.pirate.stand, 0.7], 8: [-1, 0.5] };
  for (const h of hs) {
    const { ry, pad } = barrelDims(h.bw);
    const back = barrelBack(h.bw, theme),
      front = barrelFront(h.bw, theme);
    g.drawImage(back, h.x - back.width / 2, h.y - pad - ry);
    const p = pick[h.i];
    if (p && images.items) {
      const ph = h.bw * 1.25;
      g.save();
      g.beginPath();
      g.rect(0, 0, width, h.y);
      g.clip();
      if (p[0] < 0) putFrame(g, images.items, F.ball, h.x, h.y + ph * 0.2, h.bw * 0.62);
      else putFrame(g, images.items, p[0], h.x, h.y + ph * (1 - p[1]), ph, { flip: h.c === 2 });
      g.restore();
    }
    g.drawImage(front, h.x - front.width / 2, h.y - pad - ry);
  }
  // POW
  const pw = powTex(170);
  g.drawImage(pw, hs[5].x + 40, hs[5].y - 230);
  // büyük Popeye
  if (images.hero) {
    const hx = width * 0.23,
      hy = 712;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(hx, hy - 4, 120, 22, 0, 0, Math.PI * 2);
    g.fill();
    putFrame(g, images.hero, F.hero.win, hx, hy, 410);
  }
  // başlık
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const tx = width * 0.23,
    ty = 112;
  g.lineJoin = 'round';
  g.font = '104px Lilita, Arial Black, sans-serif';
  g.lineWidth = 22;
  g.strokeStyle = '#2a0d07';
  g.strokeText('POPEYE', tx, ty);
  g.fillStyle = grad(g, 0, ty - 50, 0, ty + 50, ['#fff27a', '#ffb32b', '#f07a1d']);
  g.fillText('POPEYE', tx, ty);
  g.font = '112px Lilita, Arial Black, sans-serif';
  g.strokeText('MOLE', tx, ty + 98);
  g.fillStyle = grad(g, 0, ty + 46, 0, ty + 150, ['#ffe3c2', '#ff7b54', '#c42d2d']);
  g.fillText('MOLE', tx, ty + 98);
  return cv;
}
