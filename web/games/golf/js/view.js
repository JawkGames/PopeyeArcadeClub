// Çizim: kuşbakışı parkur (statik katman bir kez çizilir), hareketli parçalar, top, efektler, Popeye paneli ve arayüz parçaları.
import { BALL_R, CUP_R, moverGeom, pose, zoneShape, shapeBox } from './physics.js';
const { sin, cos, PI, hypot, min, max } = Math;
const TAU = PI * 2;
export const PAD = 170; // statik katmanın parkur dışındaki payı

// rastgele ama tekrarlanabilir
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function path(c, s) {
  c.beginPath();
  if (s[0] === 'r') c.rect(s[1], s[2], s[3], s[4]);
  else if (s[0] === 'c') c.arc(s[1], s[2], s[3], 0, TAU);
  else {
    c.moveTo(...s[1][0]);
    for (const p of s[1].slice(1)) c.lineTo(...p);
    c.closePath();
  }
}
function poly(c, pts, close = true) {
  c.beginPath();
  c.moveTo(...pts[0]);
  for (const p of pts.slice(1)) c.lineTo(...p);
  if (close) c.closePath();
}
// Parkur temaları: halı rengi, çevre zemini, gökyüzü ışığı
const THEMES = [
  { carpet: ['#3fae4f', '#4cbc5a'], around: 'pier', tint: null, light: 0 },
  { carpet: ['#2f9f63', '#38ad6d'], around: 'cobble', tint: 'rgba(255,240,200,0.06)', light: 0 },
  { carpet: ['#4aa54a', '#57b153'], around: 'rocks', tint: 'rgba(255,120,60,0.16)', light: 0 },
  { carpet: ['#2b7a4b', '#318554'], around: 'storm', tint: 'rgba(10,20,60,0.35)', light: 1 },
];

export class View {
  constructor(ctx, image, frames, W, Hs) {
    this.c = ctx;
    this.image = image;
    this.frames = frames;
    this.W = W;
    this.Hs = Hs;
    this.low = false;
    this.fx = Array.from({ length: 140 }, () => ({ life: 0 }));
    this.trail = Array.from({ length: 22 }, () => ({ x: 0, y: 0, a: 0 }));
    this.trailI = 0;
    this.rain = Array.from({ length: 90 }, (_, i) => ({ x: (i * 97) % 720, y: (i * 151) % 1640, s: 0.6 + (i % 5) / 6 }));
    this.patterns = {};
    this.makePatterns();
  }
  // ---------- dokular ----------
  makePatterns() {
    const P = this.patterns;
    const mk = (w, h, draw) => {
      const cv = canvas(w, h);
      draw(cv.getContext('2d'), w, h);
      return this.c.createPattern(cv, 'repeat');
    };
    const speck = (g, w, h, n, cols, size, seed) => {
      const R = rng(seed);
      for (let i = 0; i < n; i++) {
        g.fillStyle = cols[(R() * cols.length) | 0];
        const s = size * (0.5 + R());
        g.fillRect(R() * w, R() * h, s, s * (0.6 + R()));
      }
    };
    THEMES.forEach((th, i) => {
      P['carpet' + i] = mk(160, 160, (g, w, h) => {
        g.fillStyle = th.carpet[0];
        g.fillRect(0, 0, w, h);
        g.fillStyle = th.carpet[1];
        g.fillRect(0, 0, w / 2, h); // biçme şeritleri
        speck(g, w, h, 900, ['rgba(255,255,255,0.07)', 'rgba(0,40,0,0.09)', 'rgba(20,90,20,0.12)'], 1.6, 7 + i);
      });
    });
    P.planks = mk(240, 192, (g, w, h) => {
      const R = rng(3);
      for (let j = 0; j < 6; j++) {
        const y = j * 32,
          off = (j * 97) % w;
        for (let k = -1; k < 2; k++) {
          const x = off + k * 160;
          const tone = 120 + R() * 30;
          g.fillStyle = `rgb(${tone + 30},${tone - 15},${tone - 60})`;
          g.fillRect(x, y, 160, 31);
          g.strokeStyle = 'rgba(60,30,10,0.35)';
          g.lineWidth = 1;
          for (let q = 0; q < 4; q++) {
            g.beginPath();
            g.moveTo(x, y + 6 + q * 6 + R() * 3);
            g.bezierCurveTo(x + 50, y + 4 + q * 6, x + 110, y + 9 + q * 6, x + 160, y + 6 + q * 6);
            g.stroke();
          }
          g.fillStyle = 'rgba(40,20,10,0.55)';
          g.fillRect(x + 6, y + 8, 3, 3);
          g.fillRect(x + 6, y + 21, 3, 3);
          g.fillRect(x + 151, y + 8, 3, 3);
          g.fillRect(x + 151, y + 21, 3, 3);
          g.fillStyle = 'rgba(30,14,6,0.8)';
          g.fillRect(x, y, 2, 31);
        }
        g.fillStyle = 'rgba(25,12,5,0.85)';
        g.fillRect(0, y + 31, w, 1.5);
      }
    });
    P.wetplanks = mk(240, 192, (g, w, h) => {
      g.fillStyle = '#7fb6c9';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 6; j++) {
        g.fillStyle = j % 2 ? '#86c0d3' : '#78adc0';
        g.fillRect(0, j * 32, w, 31);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect((j * 53) % w, j * 32 + 6, 70, 3);
        g.fillStyle = 'rgba(20,50,70,0.7)';
        g.fillRect(0, j * 32 + 31, w, 1.5);
      }
    });
    P.sand = mk(128, 128, (g, w, h) => {
      g.fillStyle = '#e9cd8c';
      g.fillRect(0, 0, w, h);
      speck(g, w, h, 700, ['#d8b874', '#f5dea4', '#c9a35e', '#fff1c8'], 1.4, 11);
      g.strokeStyle = 'rgba(160,120,60,0.25)';
      g.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.arc(64, 64, 10 + i * 12, 0.2, 2.6);
        g.stroke();
      }
    });
    P.cobble = mk(120, 120, (g, w, h) => {
      g.fillStyle = '#6d6458';
      g.fillRect(0, 0, w, h);
      const R = rng(5);
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 6; i++) {
          const x = i * 20 + (j % 2) * 10 + R() * 3,
            y = j * 20 + R() * 3,
            t = 135 + R() * 45;
          g.fillStyle = `rgb(${t},${t - 8},${t - 22})`;
          g.beginPath();
          g.ellipse(x, y, 9, 8, R(), 0, TAU);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.12)';
          g.beginPath();
          g.ellipse(x - 2, y - 3, 5, 3, 0, 0, TAU);
          g.fill();
        }
    });
    P.rocks = mk(160, 160, (g, w, h) => {
      g.fillStyle = '#d9bf86';
      g.fillRect(0, 0, w, h);
      speck(g, w, h, 500, ['#c8aa6e', '#e8d29d', '#b99a5f'], 1.6, 21);
      const R = rng(9);
      for (let i = 0; i < 7; i++) {
        const x = R() * w,
          y = R() * h,
          s = 8 + R() * 14;
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.beginPath();
        g.ellipse(x + 3, y + 4, s, s * 0.8, 0, 0, TAU);
        g.fill();
        g.fillStyle = `rgb(${120 + R() * 40},${115 + R() * 30},${105 + R() * 30})`;
        g.beginPath();
        g.ellipse(x, y, s, s * 0.8, R(), 0, TAU);
        g.fill();
      }
    });
    P.sea = mk(256, 256, (g, w, h) => {
      g.fillStyle = '#1d79b4';
      g.fillRect(0, 0, w, h);
      const R = rng(13);
      for (let i = 0; i < 60; i++) {
        g.strokeStyle = R() > 0.5 ? 'rgba(150,220,255,0.35)' : 'rgba(10,60,110,0.35)';
        g.lineWidth = 2;
        const x = R() * w,
          y = R() * h,
          l = 14 + R() * 30;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + l / 2, y - 4, x + l, y);
        g.stroke();
      }
    });
    P.stormsea = mk(256, 256, (g, w, h) => {
      g.fillStyle = '#123b5c';
      g.fillRect(0, 0, w, h);
      const R = rng(17);
      for (let i = 0; i < 70; i++) {
        g.strokeStyle = R() > 0.6 ? 'rgba(200,230,255,0.28)' : 'rgba(0,20,40,0.4)';
        g.lineWidth = 2;
        const x = R() * w,
          y = R() * h,
          l = 14 + R() * 34;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + l / 2, y - 6, x + l, y);
        g.stroke();
      }
    });
  }
  // ---------- statik katman ----------
  build(H, course) {
    this.H = H;
    this.course = course;
    this.theme = THEMES[course];
    const def = H.def,
      P = PAD,
      sc = this.low ? 0.7 : 1;
    this.sc = sc;
    const cv = canvas(Math.ceil((H.w + P * 2) * sc), Math.ceil((H.h + P * 2) * sc));
    const g = cv.getContext('2d');
    g.scale(sc, sc);
    g.translate(P, P);
    const R = rng(course * 100 + def.par * 7 + H.h);
    const pat = this.patterns,
      th = this.theme;
    // çevre
    const around = { pier: pat.sea, cobble: pat.cobble, rocks: pat.sea, storm: pat.stormsea }[th.around];
    g.fillStyle = around;
    g.fillRect(-P, -P, H.w + P * 2, H.h + P * 2);
    const fair = ['p', def.fair];
    if (th.around === 'pier' || th.around === 'storm') {
      // iskele: halının altından taşan tahta güverte + kazıklar
      g.save();
      g.lineJoin = 'round';
      path(g, fair);
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 92;
      g.translate(8, 12);
      g.stroke();
      g.restore();
      g.save();
      path(g, fair);
      g.lineJoin = 'round';
      g.strokeStyle = pat.planks;
      g.lineWidth = 80;
      g.stroke();
      g.fillStyle = pat.planks;
      g.fill();
      g.restore();
      for (const [x, y] of def.fair) this.piling(g, x, y);
      if (th.around === 'storm') {
        g.fillStyle = 'rgba(10,20,40,0.25)';
        g.fillRect(-P, -P, H.w + P * 2, H.h + P * 2);
      }
    } else if (th.around === 'rocks') {
      // kumsal ve kıyı köpüğü
      g.save();
      path(g, fair);
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.setLineDash([18, 12]);
      g.lineWidth = 182;
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = pat.rocks;
      g.lineWidth = 170;
      g.stroke();
      g.fillStyle = pat.rocks;
      g.fill();
      g.restore();
    } else {
      // pazar: tezgâhlar ve sepetler (süs)
      for (let i = 0; i < 26; i++) {
        const side = i % 2,
          x = side ? H.w + 70 + R() * 60 : -70 - R() * 60,
          y = (i / 26) * H.h + R() * 40;
        this.crateDeco(g, x, y, 40 + R() * 30, R());
      }
    }
    // halı
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.35)';
    g.shadowOffsetX = 5;
    g.shadowOffsetY = 8;
    g.shadowBlur = 10;
    path(g, fair);
    g.fillStyle = pat['carpet' + course];
    g.fill();
    g.restore();
    g.save();
    path(g, fair);
    g.clip();
    // bölgeler
    for (const z of H.zones) {
      if (z.t === 'water' || z.t === 'belt') continue;
      if (z.t === 'sand') {
        g.save();
        g.shadowColor = 'rgba(80,50,10,0.45)';
        g.shadowBlur = 8;
        path(g, z.s);
        g.fillStyle = pat.sand;
        g.fill();
        g.restore();
        path(g, z.s);
        g.strokeStyle = 'rgba(140,100,40,0.55)';
        g.lineWidth = 3;
        g.stroke();
      } else if (z.t === 'ice') {
        path(g, z.s);
        g.fillStyle = pat.wetplanks;
        g.globalAlpha = 0.85;
        g.fill();
        g.globalAlpha = 1;
      } else if (z.t === 'slope') {
        path(g, z.s);
        g.fillStyle = 'rgba(0,60,0,0.12)';
        g.fill();
        this.chevrons(g, z.box, z.g, 'rgba(255,255,255,0.45)');
      } else if (z.t === 'bump') {
        const [, x, y, r0] = z.s;
        const gr = g.createRadialGradient(x - r0 * 0.25, y - r0 * 0.25, 0, x, y, r0);
        if (z.dip) {
          gr.addColorStop(0, 'rgba(0,40,0,0.38)');
          gr.addColorStop(1, 'rgba(0,40,0,0)');
        } else {
          gr.addColorStop(0, 'rgba(255,255,230,0.35)');
          gr.addColorStop(0.7, 'rgba(255,255,230,0.08)');
          gr.addColorStop(1, 'rgba(0,30,0,0.18)');
        }
        g.fillStyle = gr;
        path(g, z.s);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.18)';
        g.setLineDash([6, 8]);
        g.lineWidth = 2;
        for (let k = 0.45; k < 1; k += 0.27) {
          g.beginPath();
          g.arc(x, y, r0 * k, 0, TAU);
          g.stroke();
        }
        g.setLineDash([]);
      } else if (z.t === 'launch') {
        this.ramp(g, z);
      }
    }
    // başlangıç matı
    const [tx, ty] = def.tee;
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.beginPath();
    g.roundRect(tx - 40, ty - 26, 80, 52, 10);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
    // gölgeler (duvar, direk, sandık)
    g.save();
    g.translate(6, 9);
    g.strokeStyle = 'rgba(0,0,0,0.28)';
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 16;
    poly(g, def.fair);
    g.stroke();
    for (const w of def.walls || []) {
      poly(g, w.p, !!w.closed);
      w.closed ? g.fill() : g.stroke();
    }
    for (const b of def.blocks || []) g.fillRect(b[0], b[1], b[2], b[3]);
    for (const c of H.circles) {
      g.beginPath();
      g.arc(c.x, c.y, c.r, 0, TAU);
      g.fill();
    }
    g.restore();
    // kenar ve iç duvarlar
    this.rail(g, def.fair, true, def.edge || 'wood');
    for (const w of def.walls || []) {
      if (w.closed) this.stoneBlock(g, w.p, w.m);
      else this.rail(g, w.p, false, w.m || 'wood');
    }
    for (const o of def.oneway || []) this.oneway(g, o);
    for (const b of def.blocks || []) this.crate(g, b[0], b[1], b[2], b[3]);
    for (const c of H.circles) {
      if (c.bump) this.lifeRing(g, c.x, c.y, c.r);
      else if (c.kind === 'bollard') this.bollard(g, c.x, c.y, c.r);
      else this.barrel(g, c.x, c.y, c.r);
    }
    for (const t of H.tunnels) {
      this.pipe(g, t.a[0], t.a[1], true);
      this.pipe(g, t.b[0], t.b[1], false, t.dir);
    }
    this.st = cv;
  }
  cup(cx, cy) {
    const g = this.c;
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.beginPath();
    g.arc(cx, cy, CUP_R + 7, 0, TAU);
    g.fill();
    const cg = g.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, CUP_R);
    cg.addColorStop(0, '#000');
    cg.addColorStop(0.8, '#0b1a0d');
    cg.addColorStop(1, '#2f4a33');
    g.fillStyle = cg;
    g.beginPath();
    g.arc(cx, cy, CUP_R, 0, TAU);
    g.fill();
    g.strokeStyle = '#e8e8e8';
    g.lineWidth = 2.5;
    g.stroke();
  }
  piling(g, x, y) {
    const px = x + Math.sign(x - 360) * 40,
      py = y;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.arc(px + 4, py + 6, 15, 0, TAU);
    g.fill();
    g.fillStyle = '#6b4223';
    g.beginPath();
    g.arc(px, py, 14, 0, TAU);
    g.fill();
    g.strokeStyle = '#3d220f';
    g.lineWidth = 2;
    for (let r0 = 4; r0 < 14; r0 += 4) {
      g.beginPath();
      g.arc(px, py, r0, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = '#c9a36b';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(px, py, 14, PI * 1.1, PI * 1.6);
    g.stroke();
  }
  rail(g, pts, closed, m) {
    g.save();
    g.lineCap = g.lineJoin = 'round';
    const cols =
      m === 'stone'
        ? ['#4b4f57', '#8c919b', '#b8bcc4']
        : m === 'rope'
          ? ['#6d5228', '#c9a15a', '#ead2a0']
          : ['#4a2a12', '#9a5f2e', '#d79b5d'];
    for (const [w, c, dy] of [
      [17, cols[0], 0],
      [11, cols[1], -1],
      [3, cols[2], -4],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.save();
      g.translate(0, dy);
      poly(g, pts, closed);
      g.stroke();
      g.restore();
    }
    if (m === 'stone') {
      // taş derzleri
      g.strokeStyle = 'rgba(40,40,46,0.7)';
      g.lineWidth = 2;
      const n = pts.length - (closed ? 0 : 1);
      for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[(i + 1) % pts.length],
          L = hypot(bx - ax, by - ay),
          nx = -(by - ay) / L,
          ny = (bx - ax) / L;
        for (let d = 22; d < L; d += 30) {
          const x = ax + ((bx - ax) * d) / L,
            y = ay + ((by - ay) * d) / L;
          g.beginPath();
          g.moveTo(x - nx * 7, y - ny * 7 - 1);
          g.lineTo(x + nx * 7, y + ny * 7 - 1);
          g.stroke();
        }
      }
    } else if (m === 'wood') {
      // perçin / çivi
      g.fillStyle = '#2b1608';
      const n = pts.length - (closed ? 0 : 1);
      for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[(i + 1) % pts.length],
          L = hypot(bx - ax, by - ay);
        for (let d = 30; d < L - 10; d += 60) g.fillRect(ax + ((bx - ax) * d) / L - 1.5, ay + ((by - ay) * d) / L - 2.5, 3, 3);
      }
    }
    g.restore();
  }
  stoneBlock(g, pts, m) {
    g.save();
    poly(g, pts);
    const [x0, y0, x1, y1] = shapeBox(['p', pts]);
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    if (m === 'stone') {
      gr.addColorStop(0, '#a9aeb7');
      gr.addColorStop(1, '#6c717b');
    } else {
      gr.addColorStop(0, '#b67a42');
      gr.addColorStop(1, '#6e4220');
    }
    g.fillStyle = gr;
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = m === 'stone' ? '#3e424a' : '#3d220f';
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0 + 6, y1 - 6);
    g.lineTo(x0 + 6, y0 + 6);
    g.lineTo(x1 - 6, y0 + 6);
    g.stroke();
    g.restore();
  }
  oneway(g, o) {
    const [ax, ay] = o.a,
      [bx, by] = o.b,
      [dx, dy] = o.dir;
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = '#2a2a2a';
    g.lineWidth = 9;
    g.setLineDash([10, 8]);
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo(bx, by);
    g.stroke();
    g.strokeStyle = '#f6c629';
    g.lineWidth = 5;
    g.stroke();
    g.setLineDash([]);
    const L = hypot(bx - ax, by - ay);
    for (let d = 20; d < L; d += 36) {
      const x = ax + ((bx - ax) * d) / L,
        y = ay + ((by - ay) * d) / L;
      g.fillStyle = 'rgba(255,230,90,0.85)';
      g.beginPath();
      g.moveTo(x + dx * 14, y + dy * 14);
      g.lineTo(x - dy * 7 + dx * 2, y + dx * 7 + dy * 2);
      g.lineTo(x + dy * 7 + dx * 2, y - dx * 7 + dy * 2);
      g.closePath();
      g.fill();
    }
    g.restore();
  }
  chevrons(g, b, dir, col) {
    const [x0, y0, x1, y1] = b,
      a = Math.atan2(dir[1], dir[0]);
    g.save();
    g.strokeStyle = col;
    g.lineWidth = 4;
    g.lineCap = 'round';
    for (let y = y0 + 24; y < y1 - 10; y += 44)
      for (let x = x0 + 24; x < x1 - 10; x += 44) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.beginPath();
        g.moveTo(-6, -9);
        g.lineTo(4, 0);
        g.lineTo(-6, 9);
        g.stroke();
        g.restore();
      }
    g.restore();
  }
  ramp(g, z) {
    const [x0, y0, x1, y1] = z.box,
      [dx, dy] = z.dir;
    g.save();
    g.fillStyle = '#8a5a2e';
    g.strokeStyle = '#3d220f';
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(x0, y0, x1 - x0, y1 - y0, 6);
    g.fill();
    g.stroke();
    for (let x = x0 + 8; x < x1 - 4; x += 16) {
      g.fillStyle = 'rgba(255,220,160,0.25)';
      g.fillRect(x, y0 + 4, 6, y1 - y0 - 8);
    }
    this.chevrons(g, [x0, y0, x1, y1], [dx, dy], '#ffd84a');
    g.restore();
  }
  crate(g, x, y, w, h) {
    g.save();
    g.fillStyle = '#a8703b';
    g.fillRect(x, y, w, h);
    g.strokeStyle = '#4a2a12';
    g.lineWidth = 3;
    g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    g.strokeStyle = 'rgba(70,40,15,0.6)';
    g.lineWidth = 2;
    for (let yy = y + 12; yy < y + h - 4; yy += 12) {
      g.beginPath();
      g.moveTo(x + 3, yy);
      g.lineTo(x + w - 3, yy);
      g.stroke();
    }
    g.strokeStyle = '#5c3617';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x + 6, y + 6);
    g.lineTo(x + w - 6, y + h - 6);
    g.moveTo(x + w - 6, y + 6);
    g.lineTo(x + 6, y + h - 6);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(x + 3, y + 3, w - 6, 3);
    g.restore();
  }
  crateDeco(g, x, y, s, r0) {
    g.save();
    g.translate(x, y);
    g.rotate((r0 - 0.5) * 0.5);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fillRect(-s / 2 + 5, -s / 2 + 7, s, s);
    this.crate(g, -s / 2, -s / 2, s, s);
    // buzlu balık sepeti
    g.fillStyle = '#cfe9f2';
    g.fillRect(-s / 2 + 6, -s / 2 + 6, s - 12, s - 12);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#7d9fb3', '#c06b4b', '#9fb6c0'][i];
      g.beginPath();
      g.ellipse(-s / 4 + i * (s / 4), 0, s / 7, s / 3.4, 0.5, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  barrel(g, x, y, r0) {
    const gr = g.createRadialGradient(x - r0 * 0.3, y - r0 * 0.3, 2, x, y, r0);
    gr.addColorStop(0, '#d79a5a');
    gr.addColorStop(1, '#6b3d18');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r0, 0, TAU);
    g.fill();
    g.strokeStyle = '#3a3f47';
    g.lineWidth = 4;
    g.stroke();
    g.beginPath();
    g.arc(x, y, r0 * 0.62, 0, TAU);
    g.lineWidth = 3;
    g.stroke();
    g.strokeStyle = 'rgba(60,30,10,0.5)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.beginPath();
      g.moveTo(x + cos(a) * r0 * 0.62, y + sin(a) * r0 * 0.62);
      g.lineTo(x + cos(a) * r0, y + sin(a) * r0);
      g.stroke();
    }
  }
  bollard(g, x, y, r0) {
    const gr = g.createRadialGradient(x - r0 * 0.35, y - r0 * 0.35, 1, x, y, r0);
    gr.addColorStop(0, '#8b95a3');
    gr.addColorStop(1, '#1d2229');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r0, 0, TAU);
    g.fill();
    g.strokeStyle = '#0d1014';
    g.lineWidth = 3;
    g.stroke();
    // bağlı halat
    g.strokeStyle = '#d2b071';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, r0 * 0.7, 0.3, 2.4);
    g.stroke();
  }
  lifeRing(g, x, y, r0) {
    for (let i = 0; i < 8; i++) {
      g.strokeStyle = i % 2 ? '#ffffff' : '#e8382c';
      g.lineWidth = r0 * 0.55;
      g.beginPath();
      g.arc(x, y, r0 * 0.72, (i / 8) * TAU, ((i + 1) / 8) * TAU);
      g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, r0, 0, TAU);
    g.stroke();
    g.beginPath();
    g.arc(x, y, r0 * 0.44, 0, TAU);
    g.stroke();
    g.strokeStyle = '#e9d7a8';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, r0 + 2, -0.3, 0.3);
    g.stroke();
  }
  pipe(g, x, y, entry, dir) {
    g.fillStyle = '#5a6068';
    g.beginPath();
    g.arc(x, y, 22, 0, TAU);
    g.fill();
    g.strokeStyle = '#2a2e33';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#9ea6b0';
    g.beginPath();
    g.arc(x - 3, y - 3, 18, 0, TAU);
    g.fill();
    g.fillStyle = entry ? '#060606' : '#22272c';
    g.beginPath();
    g.arc(x, y, 14, 0, TAU);
    g.fill();
    if (!entry && dir) {
      const L = hypot(dir[0], dir[1]),
        dx = dir[0] / L,
        dy = dir[1] / L;
      g.fillStyle = '#ffd84a';
      g.beginPath();
      g.moveTo(x + dx * 40, y + dy * 40);
      g.lineTo(x + dx * 28 - dy * 9, y + dy * 28 + dx * 9);
      g.lineTo(x + dx * 28 + dy * 9, y + dy * 28 - dx * 9);
      g.closePath();
      g.fill();
    }
  }
  // ---------- kare çizimi ----------
  sprite(id, x, y, w, angle = 0, flip = false, height = 0, alpha = 1) {
    const f = this.frames[id];
    if (!f) return;
    const [sx, sy, sw, sh] = f,
      h = height || (w * sh) / sw,
      c = this.c;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    if (angle) c.rotate(angle);
    if (flip) c.scale(-1, 1);
    c.drawImage(this.image, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
    c.restore();
  }
  box(x, y, w, h, color, stroke = '', rad = 16) {
    const c = this.c;
    c.beginPath();
    c.roundRect(x - w / 2, y - h / 2, w, h, rad);
    c.fillStyle = color;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 3;
      c.stroke();
    }
  }
  text(str, x, y, size = 26, color = 'white', maxW = 700, align = 'center') {
    const c = this.c;
    c.font = size + 'px Lilita, sans-serif';
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#052041';
    c.lineWidth = Math.min(8, size * 0.17);
    c.strokeText(str, x, y, maxW);
    c.fillStyle = color;
    c.fillText(str, x, y, maxW);
  }
  // kamera: dünya -> ekran
  camera(cam) {
    this.cam = cam;
    this.ox = this.W / 2 - cam.x * cam.z;
    this.oy = this.Hs / 2 - cam.y * cam.z;
  }
  toWorld(sx, sy) {
    return [(sx - this.ox) / this.cam.z, (sy - this.oy) / this.cam.z];
  }
  toScreen(x, y) {
    return [x * this.cam.z + this.ox, y * this.cam.z + this.oy];
  }
  world(g, now) {
    const c = this.c,
      H = this.H,
      z = this.cam.z,
      T = g.T;
    c.save();
    c.fillStyle = '#0b2235';
    c.fillRect(0, 0, this.W, this.Hs);
    c.setTransform(z, 0, 0, z, this.ox, this.oy);
    c.drawImage(this.st, -PAD, -PAD, this.st.width / this.sc, this.st.height / this.sc);
    // su bölgeleri (hareketli)
    for (const zn of H.zones) {
      if (zn.t === 'water') this.water(zn, T, now);
      else if (zn.t === 'belt') this.belt(zn, now);
    }
    // hareketliler
    for (const m of H.movers) this.mover(m, T, now);
    // ıspanak ve çapa
    if (H.spinach && !g.ball.gotSpinach && !g.spinachUsed) {
      const [x, y] = H.spinach;
      this.glow(x, y, 34, 'rgba(120,255,120,0.35)');
      this.sprite('can', x, y - 4 + sin(now * 3) * 3, 42);
    }
    if (H.anchor && !g.ball.gotAnchor && !g.anchorHad) this.anchor(H.anchor[0], H.anchor[1], now);
    // delik (adada da görünsün diye su katmanından sonra)
    this.cup(H.cup[0], H.cup[1]);
    // bayrak
    this.flag(H.cup[0], H.cup[1], now, g.ball);
    // iz
    for (const p of this.trail)
      if (p.a > 0) {
        c.fillStyle = `rgba(255,255,255,${p.a * 0.35})`;
        c.beginPath();
        c.arc(p.x, p.y, BALL_R * (0.4 + p.a * 0.5), 0, TAU);
        c.fill();
      }
    // nişan
    if (g.aim) this.aimLine(g);
    // top
    this.ball(g.ball, g.skin, now, g);
    // efektler
    this.effects(0);
    c.restore();
    // tema ışığı / hava
    this.weather(now, g);
  }
  glow(x, y, r0, col) {
    const c = this.c,
      gr = c.createRadialGradient(x, y, 0, x, y, r0);
    gr.addColorStop(0, col);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr;
    c.beginPath();
    c.arc(x, y, r0, 0, TAU);
    c.fill();
  }
  water(zn, T, now) {
    const c = this.c,
      s = zoneShape(this.H, zn, T);
    c.save();
    path(c, s);
    c.clip();
    const [x0, y0, x1, y1] = shapeBox(s);
    const gr = c.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, '#2aa3d8');
    gr.addColorStop(1, '#0e5d9a');
    c.fillStyle = gr;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (zn.except) {
      for (const e of zn.except) {
        // ada
        c.save();
        c.shadowColor = 'rgba(0,0,0,0.4)';
        c.shadowBlur = 10;
        path(c, e);
        c.fillStyle = this.patterns['carpet' + this.course];
        c.fill();
        c.restore();
        path(c, e);
        c.strokeStyle = 'rgba(255,255,255,0.6)';
        c.lineWidth = 5;
        c.stroke();
      }
    }
    if (!this.low) {
      c.strokeStyle = 'rgba(200,245,255,0.45)';
      c.lineWidth = 2.5;
      for (let y = y0 + 10; y < y1; y += 22)
        for (let x = x0 - 40 + ((now * 18 + y * 1.7) % 60); x < x1; x += 60) {
          if (zn.except && zn.except.some((e) => e[0] === 'r' && x > e[1] - 10 && x < e[1] + e[3] + 10 && y > e[2] - 10 && y < e[2] + e[4] + 10)) continue;
          c.beginPath();
          c.moveTo(x, y + sin(now * 2 + x * 0.05) * 2);
          c.quadraticCurveTo(x + 10, y - 4, x + 20, y + sin(now * 2 + x * 0.05) * 2);
          c.stroke();
        }
    }
    c.restore();
    // kıyı köpüğü
    c.save();
    path(c, s);
    c.strokeStyle = `rgba(255,255,255,${0.55 + sin(now * 3) * 0.15})`;
    c.lineWidth = 4;
    c.setLineDash([12, 7]);
    c.lineDashOffset = -now * 20;
    c.stroke();
    c.restore();
  }
  belt(zn, now) {
    const c = this.c,
      [x0, y0, x1, y1] = zn.box,
      [gx, gy] = zn.g,
      L = hypot(gx, gy),
      dx = gx / L,
      dy = gy / L;
    c.save();
    path(c, zn.s);
    c.fillStyle = '#3a3f46';
    c.fill();
    c.clip();
    const sp = L * 0.12,
      off = (now * sp) % 28;
    c.strokeStyle = '#575e68';
    c.lineWidth = 12;
    if (Math.abs(dx) > Math.abs(dy))
      for (let x = x0 - 28 + off * Math.sign(dx); x < x1 + 28; x += 28) {
        c.beginPath();
        c.moveTo(x, y0);
        c.lineTo(x, y1);
        c.stroke();
      }
    else
      for (let y = y0 - 28 + off * Math.sign(dy); y < y1 + 28; y += 28) {
        c.beginPath();
        c.moveTo(x0, y);
        c.lineTo(x1, y);
        c.stroke();
      }
    c.restore();
    this.c.save();
    this.chevrons(c, zn.box, zn.g, 'rgba(255,210,70,0.75)');
    c.strokeStyle = '#1c1f24';
    c.lineWidth = 4;
    path(c, zn.s);
    c.stroke();
    c.restore();
  }
  mover(m, T, now) {
    const c = this.c;
    if (m.t === 'arm' || m.t === 'gate') {
      const g = moverGeom(m, T);
      for (const [x0, y0, x1, y1] of g.arms) {
        c.save();
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(0,0,0,0.3)';
        c.lineWidth = m.w + 2;
        c.beginPath();
        c.moveTo(x0 + 7, y0 + 10);
        c.lineTo(x1 + 7, y1 + 10);
        c.stroke();
        if (m.kind === 'crane') {
          c.strokeStyle = '#2a2a2a';
          c.lineWidth = m.w + 4;
          c.beginPath();
          c.moveTo(x0, y0);
          c.lineTo(x1, y1);
          c.stroke();
          c.strokeStyle = '#f2b81e';
          c.lineWidth = m.w;
          c.stroke();
          c.setLineDash([10, 10]);
          c.strokeStyle = '#1d1d1d';
          c.lineWidth = m.w - 4;
          c.stroke();
          c.setLineDash([]);
        } else {
          c.strokeStyle = '#3d220f';
          c.lineWidth = m.w + 4;
          c.beginPath();
          c.moveTo(x0, y0);
          c.lineTo(x1, y1);
          c.stroke();
          c.strokeStyle = m.t === 'gate' ? '#b5773e' : '#f1efe8';
          c.lineWidth = m.w;
          c.stroke();
          if (m.t !== 'gate') {
            c.strokeStyle = '#d23b2f';
            c.lineWidth = m.w * 0.5;
            c.beginPath();
            c.moveTo(x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6);
            c.lineTo(x1, y1);
            c.stroke();
          }
        }
        c.restore();
      }
      // göbek
      c.fillStyle = m.kind === 'crane' ? '#3b3f46' : '#c33a2e';
      c.beginPath();
      c.arc(m.x, m.y, m.t === 'gate' ? 9 : 15, 0, TAU);
      c.fill();
      c.strokeStyle = '#111';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = '#ffe9a0';
      c.beginPath();
      c.arc(m.x - 3, m.y - 3, 4, 0, TAU);
      c.fill();
    } else if (m.t === 'slide') {
      const p = pose(m, T);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(p.x - m.w / 2 + 6, p.y - m.h / 2 + 9, m.w, m.h);
      this.crate(c, p.x - m.w / 2, p.y - m.h / 2, m.w, m.h);
    } else if (m.t === 'boat') {
      const p = pose(m, T),
        dir = Math.sign(p.vx || 1);
      c.save();
      c.translate(p.x, p.y);
      c.scale(dir, 1);
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.beginPath();
      c.ellipse(-m.w * 0.55, 0, m.w * 0.18, m.h * 0.4, 0, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.beginPath();
      c.ellipse(5, 8, m.w / 2, m.h / 2, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(-m.w / 2, -m.h / 2);
      c.lineTo(m.w * 0.25, -m.h / 2);
      c.quadraticCurveTo(m.w / 2 + 6, 0, m.w * 0.25, m.h / 2);
      c.lineTo(-m.w / 2, m.h / 2);
      c.closePath();
      c.fillStyle = '#c4382c';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#4a120c';
      c.stroke();
      c.fillStyle = '#8a5a2e';
      c.beginPath();
      c.moveTo(-m.w / 2 + 6, -m.h / 2 + 6);
      c.lineTo(m.w * 0.22, -m.h / 2 + 6);
      c.quadraticCurveTo(m.w / 2 - 4, 0, m.w * 0.22, m.h / 2 - 6);
      c.lineTo(-m.w / 2 + 6, m.h / 2 - 6);
      c.closePath();
      c.fill();
      c.fillStyle = '#6b4223';
      for (const k of [-0.25, 0.05]) c.fillRect(m.w * k - 4, -m.h / 2 + 6, 8, m.h - 12);
      c.restore();
    } else if (m.t === 'bridge') {
      const p = pose(m, T),
        [x, y, w, h] = m.r,
        lift = p.up;
      c.save();
      c.fillStyle = `rgba(0,0,0,${0.25 + lift * 0.25})`;
      c.fillRect(x + 6 + lift * 14, y + 8 + lift * 18, w, h);
      c.translate(x + w / 2, y + h / 2);
      const s = 1 + lift * 0.12;
      c.scale(s, s);
      c.globalAlpha = 1 - lift * 0.15;
      c.fillStyle = this.patterns.planks;
      c.fillRect(-w / 2, -h / 2, w, h);
      c.strokeStyle = '#3d220f';
      c.lineWidth = 4;
      c.strokeRect(-w / 2, -h / 2, w, h);
      c.strokeStyle = '#d2b071';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-w / 2, -h / 2);
      c.lineTo(-w / 2, h / 2);
      c.moveTo(w / 2, -h / 2);
      c.lineTo(w / 2, h / 2);
      c.stroke();
      c.restore();
      if (lift > 0.5) {
        this.text('⬆', x + w / 2, y + h / 2, 30, '#ffd84a');
      }
    } else if (m.t === 'gull') {
      const p = pose(m, T);
      this.gull(p.x, p.y, p.fly, now, p.dir);
    } else if (m.t === 'wave') {
      /* dalga su bölgesinde çizilir */
    }
  }
  gull(x, y, fly, now, dir) {
    const c = this.c,
      h = fly ? 30 : 0;
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.beginPath();
    c.ellipse(x + 4 + h * 0.6, y + 6 + h, 15, 9, 0, 0, TAU);
    c.fill();
    c.save();
    c.translate(x, y - h * 0.3);
    c.scale(dir, 1);
    const flap = fly ? sin(now * 20) * 0.9 : 0.15;
    c.fillStyle = '#f4f4f2';
    c.strokeStyle = '#555';
    c.lineWidth = 2;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(-2, 0);
      c.quadraticCurveTo(-6, s * (16 + flap * 10), -18, s * (22 + flap * 14));
      c.quadraticCurveTo(-4, s * 8, 6, 0);
      c.fill();
      c.stroke();
    }
    c.beginPath();
    c.ellipse(0, 0, 14, 7, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = '#f0b52c';
    c.beginPath();
    c.moveTo(13, -2);
    c.lineTo(21, 0);
    c.lineTo(13, 2);
    c.fill();
    c.fillStyle = '#222';
    c.beginPath();
    c.arc(9, -2, 1.6, 0, TAU);
    c.fill();
    c.restore();
  }
  anchor(x, y, now) {
    const c = this.c;
    this.glow(x, y, 32, 'rgba(255,215,80,0.45)');
    c.save();
    c.translate(x, y + sin(now * 2.5) * 2);
    c.rotate(sin(now * 1.7) * 0.12);
    c.strokeStyle = '#6a4500';
    c.lineWidth = 7;
    c.lineCap = 'round';
    const draw = () => {
      c.beginPath();
      c.arc(0, -13, 5, 0, TAU);
      c.moveTo(0, -8);
      c.lineTo(0, 14);
      c.moveTo(-8, -3);
      c.lineTo(8, -3);
      c.moveTo(-13, 6);
      c.quadraticCurveTo(-10, 16, 0, 15);
      c.quadraticCurveTo(10, 16, 13, 6);
      c.stroke();
    };
    draw();
    c.strokeStyle = '#ffd24a';
    c.lineWidth = 4;
    draw();
    c.restore();
  }
  flag(x, y, now, ball) {
    const c = this.c;
    const near = hypot(ball.x - x, ball.y - y) < 120 && !ball.sunk;
    const lift = near ? 0.4 : 1; // top yaklaşınca bayrak yarı saydam
    c.save();
    c.globalAlpha = lift;
    c.strokeStyle = 'rgba(0,0,0,0.28)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x + 3, y + 3);
    c.lineTo(x + 46, y + 34);
    c.stroke();
    c.strokeStyle = '#f5f5f5';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y - 86);
    c.stroke();
    c.fillStyle = '#e2352c';
    c.beginPath();
    c.moveTo(x, y - 86);
    for (let i = 0; i <= 8; i++) c.lineTo(x + i * 6, y - 86 + 12 + sin(now * 6 - i * 0.7) * 3 - i * 0.2 + (i === 8 ? 0 : 0));
    for (let i = 8; i >= 0; i--) c.lineTo(x + i * 6, y - 86 + 30 + sin(now * 6 - i * 0.7) * 3);
    c.closePath();
    c.fill();
    c.strokeStyle = '#7a1510';
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();
  }
  aimLine(g) {
    const c = this.c,
      a = g.aim,
      b = g.ball;
    const len = 50 + a.power * 230;
    // kısa öngörü (ilk sekmeye kadar)
    c.save();
    c.lineCap = 'round';
    const pts = a.preview;
    c.setLineDash([2, 12]);
    c.lineWidth = 6;
    c.strokeStyle = 'rgba(255,255,255,0.9)';
    c.beginPath();
    c.moveTo(b.x, b.y);
    for (const p of pts) c.lineTo(p[0], p[1]);
    c.stroke();
    c.setLineDash([]);
    // güç oku
    const col = a.power < 0.5 ? '#7cff6b' : a.power < 0.85 ? '#ffd84a' : '#ff5a3c';
    c.translate(b.x, b.y);
    c.rotate(a.angle);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath();
    c.roundRect(14, -7, len, 14, 7);
    c.fill();
    const gr = c.createLinearGradient(14, 0, 14 + len, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.2)');
    gr.addColorStop(1, col);
    c.fillStyle = gr;
    c.beginPath();
    c.roundRect(14, -5, len * a.power, 10, 5);
    c.fill();
    c.beginPath();
    c.moveTo(18 + len * a.power + 12, 0);
    c.lineTo(10 + len * a.power, -12);
    c.lineTo(10 + len * a.power, 12);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.restore();
  }
  ball(b, skin, now, g) {
    if (b.sunk > 0.99) return;
    const c = this.c,
      z = b.z || 0,
      s = 1 - (b.sunk || 0) * 0.6;
    c.fillStyle = `rgba(0,0,0,${0.32 - z * 0.002})`;
    c.beginPath();
    c.ellipse(b.x + 3 + z * 0.5, b.y + 4 + z * 0.8, BALL_R * s, BALL_R * 0.8 * s, 0, 0, TAU);
    c.fill();
    const x = b.x,
      y = b.y - z,
      R = BALL_R * s * (1 + z / 160);
    if (b.super || g.superNext) this.glow(x, y, R * 3.2, 'rgba(120,255,110,0.55)');
    const sk = SKINS[skin] || SKINS[0];
    const gr = c.createRadialGradient(x - R * 0.4, y - R * 0.45, R * 0.1, x, y, R);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.55, sk[0]);
    gr.addColorStop(1, sk[1]);
    c.fillStyle = gr;
    c.beginPath();
    c.arc(x, y, R, 0, TAU);
    c.fill();
    if (sk[2]) {
      c.save();
      c.clip();
      c.strokeStyle = sk[2];
      c.lineWidth = R * 0.5;
      const a = (b.x + b.y) * 0.08;
      c.beginPath();
      c.moveTo(x + cos(a) * R * 2, y + sin(a) * R * 2);
      c.lineTo(x - cos(a) * R * 2, y - sin(a) * R * 2);
      c.stroke();
      c.restore();
    }
    c.strokeStyle = 'rgba(40,50,60,0.55)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(x, y, R, 0, TAU);
    c.stroke();
  }
  pushTrail(x, y) {
    const p = this.trail[this.trailI++ % this.trail.length];
    p.x = x;
    p.y = y;
    p.a = 1;
  }
  fadeTrail(dt) {
    for (const p of this.trail) p.a = max(0, p.a - dt * 2.2);
  }
  // efekt havuzu
  add(kind, x, y, vx, vy, life, extra) {
    const e = this.fx.find((e) => e.life <= 0);
    if (!e) return;
    Object.assign(e, { kind, x, y, vx, vy, life, dur: life, extra });
  }
  burst(kind, x, y, n, speed, life, extra) {
    n = this.low ? Math.ceil(n / 3) : n;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        s = speed * (0.4 + Math.random() * 0.8);
      this.add(kind, x, y, cos(a) * s, sin(a) * s - speed * 0.3, life * (0.6 + Math.random() * 0.6), extra ?? (Math.random() * 6) | 0);
    }
  }
  effects(dt) {
    const c = this.c;
    for (const e of this.fx) {
      if (e.life <= 0) continue;
      if (dt) {
        e.life -= dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.kind === 'confetti') (e.vy += 300 * dt), (e.vx *= 0.98);
        if (e.kind === 'drop' || e.kind === 'dust') e.vy += 200 * dt;
        if (e.kind === 'smoke') (e.vx *= 0.97), (e.vy *= 0.97);
        continue;
      }
      const k = e.life / e.dur;
      if (e.kind === 'confetti') {
        c.fillStyle = ['#ff4d4d', '#ffd84a', '#4dd2ff', '#7cff6b', '#ff8af0', '#ffffff'][e.extra];
        c.save();
        c.translate(e.x, e.y);
        c.rotate(e.life * 9 + e.extra);
        c.fillRect(-5, -3, 10, 6);
        c.restore();
      } else if (e.kind === 'drop') {
        c.fillStyle = `rgba(150,225,255,${k})`;
        c.beginPath();
        c.arc(e.x, e.y, 4 * k + 1, 0, TAU);
        c.fill();
      } else if (e.kind === 'dust') {
        c.fillStyle = `rgba(214,182,112,${k * 0.8})`;
        c.beginPath();
        c.arc(e.x, e.y, 6 * (1.5 - k), 0, TAU);
        c.fill();
      } else if (e.kind === 'spark') {
        c.fillStyle = `rgba(255,240,150,${k})`;
        c.fillRect(e.x - 2, e.y - 2, 4, 4);
      } else if (e.kind === 'ring') {
        c.strokeStyle = `rgba(255,255,255,${k})`;
        c.lineWidth = 4 * k;
        c.beginPath();
        c.arc(e.x, e.y, (1 - k) * (e.extra || 40) + 6, 0, TAU);
        c.stroke();
      } else if (e.kind === 'splash') {
        this.sprite('splash', e.x, e.y - 20 * (1 - k), 90 * (1.2 - k * 0.4), 0, false, 0, k);
      } else if (e.kind === 'label') {
        const [txt, col, size] = e.extra;
        c.save();
        c.globalAlpha = Math.min(1, k * 2);
        this.text(txt, e.x, e.y, size, col);
        c.restore();
      }
    }
  }
  weather(now, g) {
    const c = this.c,
      th = this.theme;
    // bulut gölgeleri
    if (!this.low && th.light === 0) {
      c.fillStyle = 'rgba(0,30,20,0.09)';
      for (let i = 0; i < 3; i++) {
        const x = ((now * 14 + i * 300) % 1200) - 240,
          y = ((i * 467 + now * 6) % (this.Hs + 300)) - 150;
        c.beginPath();
        c.ellipse(x, y, 170, 90, 0.3, 0, TAU);
        c.ellipse(x + 110, y + 30, 120, 70, 0.3, 0, TAU);
        c.fill();
      }
    }
    if (th.tint) {
      c.fillStyle = th.tint;
      c.fillRect(0, 0, this.W, this.Hs);
    }
    if (th.light) {
      // gece: topun ve deliğin çevresi aydınlık (fener ışığı)
      const [bx, by] = this.toScreen(g.ball.x, g.ball.y),
        [cx, cy] = this.toScreen(this.H.cup[0], this.H.cup[1]);
      const z = this.cam.z;
      c.save();
      const dark = 'rgba(2,8,26,0.5)';
      const gr = c.createRadialGradient(bx, by, 40 * z, bx, by, 330 * z);
      gr.addColorStop(0, 'rgba(2,8,26,0)');
      gr.addColorStop(1, dark);
      c.fillStyle = gr;
      c.fillRect(0, 0, this.W, this.Hs);
      c.globalCompositeOperation = 'lighter';
      this.glow(cx, cy, 90 * z, 'rgba(255,220,140,0.25)');
      // dönen fener huzmesi
      const a = now * 0.6;
      c.fillStyle = 'rgba(255,240,180,0.06)';
      c.beginPath();
      c.moveTo(this.W + 40, -40);
      c.arc(this.W + 40, -40, 1600, a % TAU, (a % TAU) + 0.25);
      c.closePath();
      c.fill();
      c.restore();
      if (!this.low) {
        c.strokeStyle = 'rgba(190,210,255,0.35)';
        c.lineWidth = 1.5;
        c.beginPath();
        for (const r0 of this.rain) {
          const y = (r0.y + now * 900 * r0.s) % (this.Hs + 40),
            x = (r0.x + now * 120 * r0.s) % (this.W + 40);
          c.moveTo(x, y);
          c.lineTo(x - 6, y - 22 * r0.s);
        }
        c.stroke();
        // şimşek
        const f = (now % 9) / 9;
        if (f > 0.97) {
          c.fillStyle = `rgba(230,240,255,${(1 - f) * 8 * 0.35})`;
          c.fillRect(0, 0, this.W, this.Hs);
        }
      }
    }
  }
  // Popeye paneli (sol alt). Duruma göre poz; nişan ve bekleme pozlarında golf sopası kodla çizilir.
  popeye(x, y, state, now, super_) {
    const c = this.c;
    const id = { idle: 'p0', aim: 'p0', swing: 'p1', cheer: 'flex', sad: 'p4', super: 'p2' }[state] || 'p0';
    const bob = sin(now * 2.2) * 2;
    if (super_) this.glow(x, y, 120, 'rgba(120,255,110,0.45)');
    if (state === 'idle' || state === 'aim') {
      // sopa: omuzdan yere doğru
      c.save();
      c.lineCap = 'round';
      const sw = state === 'aim' ? sin(now * 3) * 0.08 : 0;
      c.translate(x + 50, y + 30 + bob);
      c.rotate(0.35 + sw);
      c.strokeStyle = '#10141f';
      c.lineWidth = 11;
      c.beginPath();
      c.moveTo(0, -40);
      c.lineTo(0, 80);
      c.stroke();
      c.strokeStyle = '#c9cfd9';
      c.lineWidth = 6;
      c.stroke();
      c.fillStyle = '#10141f';
      c.beginPath();
      c.roundRect(-8, 74, 36, 16, 5);
      c.fill();
      c.fillStyle = '#9aa3b3';
      c.beginPath();
      c.roundRect(-5, 77, 30, 10, 4);
      c.fill();
      c.restore();
    }
    this.sprite(id, x, y + bob, state === 'cheer' ? 205 : 180);
    // pipo dumanı
    if (!this.low && (state === 'idle' || state === 'aim') && Math.random() < 0.06)
      this.add('smoke', x + 26, y - 36, 10 + Math.random() * 10, -30, 1.6, 0);
  }
  smoke(dt) {
    const c = this.c;
    for (const e of this.fx)
      if (e.kind === 'smoke' && e.life > 0) {
        const k = e.life / e.dur;
        c.fillStyle = `rgba(230,230,235,${k * 0.5})`;
        c.beginPath();
        c.arc(e.x, e.y, 5 + (1 - k) * 10, 0, TAU);
        c.fill();
      }
  }
}
// Top görünümleri: [ana renk, kenar, şerit]  (altın çapa sayısıyla açılır)
export const SKINS = [
  ['#f4f6f8', '#b9c2cc', null],
  ['#fff2c4', '#d9a93a', '#e0a61c'],
  ['#ffffff', '#c7ced6', '#e2352c'],
  ['#d6efff', '#3b8fd4', '#1f6fb5'],
  ['#e8ffe0', '#45b347', '#2b9a3a'],
  ['#ffe2f4', '#e05aa8', '#a03cd0'],
  ['#fff6b0', '#f2b81e', '#c98a00'],
];
export const SKIN_NEED = [0, 6, 12, 18, 24, 30, 36];
