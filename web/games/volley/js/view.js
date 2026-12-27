// Çizim: plaj sahnesi (tema başına bir kez önbelleğe), file, karakterler (Popeye kafası görselden, gövdeler ve
// rakipler kodla), top, efektler ve arayüz parçaları. Dünya → ekran: x * K, zemin GY.
import { G } from './physics.js';
import { THEMES } from './rivals.js';
const { sin, cos, PI, max, min, abs, hypot } = Math;
const TAU = PI * 2;
export const K = 0.95;
export const GY = 612;
const HZ = 336; // ufuk
const SHORE = 472;

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export class View {
  constructor(ctx, image, frames, coast, W, H) {
    this.c = ctx;
    this.image = image;
    this.frames = frames;
    this.coast = coast;
    this.W = W;
    this.H = H;
    this.low = false;
    this.fx = Array.from({ length: 200 }, () => ({ life: 0 }));
    this.bg = [];
    this.shake = 0;
  }
  sx(x) {
    return this.W / 2 + x * K;
  }
  sy(y) {
    return GY - y * K;
  }
  // ---------- temel parçalar ----------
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
  text(str, x, y, size = 26, color = 'white', maxW = 900, align = 'center') {
    const c = this.c;
    c.font = size + 'px Lilita, sans-serif';
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#1a0d05';
    c.lineWidth = Math.min(8, size * 0.17);
    c.strokeText(str, x, y, maxW);
    c.fillStyle = color;
    c.fillText(str, x, y, maxW);
  }
  glow(x, y, r0, col) {
    const c = this.c,
      g = c.createRadialGradient(x, y, 0, x, y, r0);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r0, y - r0, r0 * 2, r0 * 2);
  }
  // ---------- arka plan (tema başına bir kez) ----------
  background(ti) {
    if (this.bg[ti]) return this.bg[ti];
    const th = THEMES[ti],
      W = this.W,
      H = this.H,
      cv = canvas(W, H),
      c = cv.getContext('2d'),
      R = rng(11 + ti * 7);
    let g = c.createLinearGradient(0, 0, 0, HZ);
    g.addColorStop(0, th.sky[0]);
    g.addColorStop(1, th.sky[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, W, HZ + 2);
    if (th.night) {
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgba(255,255,240,${0.3 + R() * 0.7})`;
        const r = R() * 1.6 + 0.4;
        c.fillRect(R() * W, R() * HZ * 0.9, r, r);
      }
      const [mx, my] = th.moon;
      const x = mx * W,
        y = my * H;
      const mg = c.createRadialGradient(x, y, 10, x, y, 120);
      mg.addColorStop(0, 'rgba(230,240,255,0.5)');
      mg.addColorStop(1, 'rgba(230,240,255,0)');
      c.fillStyle = mg;
      c.fillRect(x - 120, y - 120, 240, 240);
      c.fillStyle = '#f3f1e2';
      c.beginPath();
      c.arc(x, y, 34, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(180,180,170,0.5)';
      for (const [ox, oy, r] of [
        [-10, -8, 7],
        [12, 6, 5],
        [-2, 14, 4],
      ]) {
        c.beginPath();
        c.arc(x + ox, y + oy, r, 0, TAU);
        c.fill();
      }
    }
    if (th.sun) {
      const [ux, uy, col] = th.sun,
        x = ux * W,
        y = uy * H;
      const sg = c.createRadialGradient(x, y, 20, x, y, 160);
      sg.addColorStop(0, col);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sg;
      c.fillRect(x - 160, y - 160, 320, 320);
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, 46, 0, TAU);
      c.fill();
    }
    // bulutlar
    const nc = th.night ? 2 : 4 + (th.clouds || 0) * 3;
    for (let i = 0; i < nc; i++) {
      const x = R() * W,
        y = 40 + R() * 200,
        s = 0.6 + R() * 0.8;
      c.fillStyle = th.clouds === 2 ? 'rgba(220,226,234,0.85)' : th.night ? 'rgba(120,140,180,0.35)' : th.key === 'sunset' ? 'rgba(255,214,190,0.8)' : 'rgba(255,255,255,0.85)';
      for (let k = 0; k < 5; k++) {
        c.beginPath();
        c.ellipse(x + k * 34 * s, y + sin(k * 1.7) * 6 * s, (30 + R() * 18) * s, (18 + R() * 8) * s, 0, 0, TAU);
        c.fill();
      }
    }
    // deniz
    g = c.createLinearGradient(0, HZ, 0, SHORE);
    g.addColorStop(0, th.sea[0]);
    g.addColorStop(1, th.sea[1]);
    c.fillStyle = g;
    c.fillRect(0, HZ, W, SHORE - HZ + 2);
    // kıyı kasabası (görsel), temaya göre renk
    if (this.coast) {
      const im = this.coast,
        s = max(W / im.width, 0.8),
        w = im.width * s,
        h = im.height * s;
      const tmp = canvas(W, H),
        tc = tmp.getContext('2d');
      tc.drawImage(im, (W - w) / 2, HZ + 4 - h, w, h);
      if (th.tint) {
        tc.globalCompositeOperation = 'source-atop';
        tc.fillStyle = th.night ? 'rgba(10,20,60,0.55)' : th.tint.length > 7 ? th.tint : th.tint;
        tc.fillRect(0, 0, W, H);
      }
      c.drawImage(tmp, 0, 0);
    }
    // uzak tekneler
    for (let i = 0; i < 3; i++) {
      const x = 80 + R() * (W - 160),
        y = HZ + 20 + R() * 60,
        s = 0.5 + R() * 0.5;
      c.fillStyle = th.night ? '#1a2238' : '#6b4a32';
      c.beginPath();
      c.moveTo(x - 30 * s, y);
      c.lineTo(x + 30 * s, y);
      c.lineTo(x + 22 * s, y + 9 * s);
      c.lineTo(x - 22 * s, y + 9 * s);
      c.fill();
      c.fillStyle = th.night ? '#3a4360' : '#f6f0e2';
      c.beginPath();
      c.moveTo(x, y - 44 * s);
      c.lineTo(x + 24 * s, y - 4 * s);
      c.lineTo(x, y - 4 * s);
      c.fill();
    }
    // kum
    g = c.createLinearGradient(0, SHORE, 0, H);
    g.addColorStop(0, th.sand[0]);
    g.addColorStop(1, th.sand[1]);
    c.fillStyle = g;
    c.fillRect(0, SHORE, W, H - SHORE);
    for (let i = 0; i < (this.low ? 300 : 900); i++) {
      const y = SHORE + R() * (H - SHORE);
      c.fillStyle = R() < 0.5 ? 'rgba(120,80,40,0.18)' : 'rgba(255,255,240,0.25)';
      c.fillRect(R() * W, y, 2, 2);
    }
    // ıslak kum şeridi
    c.fillStyle = 'rgba(120,90,60,0.18)';
    c.fillRect(0, SHORE, W, 10);
    // saha çizgileri (ip): perspektifli dikdörtgen
    const far = GY - 30,
      near = GY + 32,
      L = G.WALL * K,
      cx = W / 2;
    c.strokeStyle = th.night ? '#6fa7ff' : '#2a77d6';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(cx - L + 20, far);
    c.lineTo(cx + L - 20, far);
    c.lineTo(cx + L + 14, near);
    c.lineTo(cx - L - 14, near);
    c.closePath();
    c.stroke();
    // şemsiyeler, kova, ıspanak kasası süsleri (sahanın dışında)
    const deco = (x, kind) => {
      const y = SHORE + 34;
      if (kind === 'umb') {
        c.strokeStyle = '#6b4a32';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x, y + 30);
        c.lineTo(x + 6, y - 50);
        c.stroke();
        for (let k = 0; k < 6; k++) {
          c.fillStyle = k % 2 ? '#ffffff' : ['#e8414f', '#2a77d6', '#f2c53d'][(x | 0) % 3];
          c.beginPath();
          c.moveTo(x + 6, y - 58);
          c.arc(x + 6, y - 50, 58, PI + (k * PI) / 6, PI + ((k + 1) * PI) / 6);
          c.fill();
        }
      } else {
        c.fillStyle = '#8a5a32';
        c.fillRect(x - 22, y + 2, 44, 30);
        c.strokeStyle = '#5a3a1e';
        c.lineWidth = 2;
        c.strokeRect(x - 22, y + 2, 44, 30);
        c.fillStyle = '#3fa34d';
        c.beginPath();
        c.ellipse(x, y + 4, 18, 8, 0, 0, TAU);
        c.fill();
      }
    };
    if (W > 1300) {
      deco(40, 'umb');
      deco(W - 50, 'crate');
    }
    return (this.bg[ti] = cv);
  }
  // ---------- sahne ----------
  scene(ti, now) {
    const c = this.c,
      th = THEMES[ti];
    c.drawImage(this.background(ti), 0, 0);
    // dalga parıltısı ve kıyı köpüğü
    if (!this.low) {
      c.strokeStyle = th.night ? 'rgba(200,220,255,0.25)' : 'rgba(255,255,255,0.4)';
      c.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const y = HZ + 12 + ((i * 37) % (SHORE - HZ - 20)),
          x = (i * 211 + now * (14 + (i % 3) * 6)) % (this.W + 80) - 40;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 18 + (i % 4) * 8, y);
        c.stroke();
      }
    }
    const fo = SHORE - 2 + sin(now * 0.9) * 4;
    c.fillStyle = th.night ? 'rgba(200,220,255,0.35)' : 'rgba(255,255,255,0.7)';
    c.beginPath();
    c.moveTo(0, fo);
    for (let x = 0; x <= this.W; x += 40) c.lineTo(x, fo + sin(x * 0.03 + now * 2) * 3);
    c.lineTo(this.W, fo + 6);
    c.lineTo(0, fo + 6);
    c.fill();
    // kenar çitleri (duvarlar)
    for (const s of [-1, 1]) this.fence(this.sx(s * (G.WALL + 6)), th);
    if (th.night) for (const s of [-1, 1]) this.torch(this.sx(s * (G.WALL + 40)), GY + 40, now);
  }
  fence(x, th) {
    const c = this.c,
      top = this.sy(560);
    c.strokeStyle = th.night ? '#3b3226' : '#8a6a44';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(x, GY + 34);
    c.lineTo(x, top);
    c.stroke();
    c.strokeStyle = th.night ? 'rgba(220,230,255,0.18)' : 'rgba(40,40,40,0.18)';
    c.lineWidth = 1.5;
    for (let y = top + 10; y < GY + 20; y += 22) {
      c.beginPath();
      c.moveTo(x - 9, y);
      c.lineTo(x + 9, y + 8);
      c.stroke();
    }
    c.fillStyle = '#e8414f';
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x + (x < this.W / 2 ? 30 : -30), top + 10);
    c.lineTo(x, top + 20);
    c.fill();
  }
  torch(x, y, now) {
    const c = this.c;
    c.strokeStyle = '#4a3420';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y - 140);
    c.stroke();
    const f = 1 + sin(now * 13 + x) * 0.08;
    this.glow(x, y - 150, 120 * f, 'rgba(255,190,90,0.35)');
    c.fillStyle = '#ffcf5a';
    c.beginPath();
    c.ellipse(x, y - 152, 8 * f, 14 * f, 0, 0, TAU);
    c.fill();
  }
  net(now) {
    const c = this.c,
      cx = this.W / 2,
      nh = G.NET_H * K,
      tf = GY - 30 - nh,
      tn = GY + 30 - nh;
    // direkler
    c.lineWidth = 8;
    c.strokeStyle = '#4b3a2a';
    c.beginPath();
    c.moveTo(cx - 10, GY - 30);
    c.lineTo(cx - 10, tf - 14);
    c.stroke();
    // file ağı (üstten ~1 m)
    const deep = 96;
    c.strokeStyle = 'rgba(25,25,30,0.55)';
    c.lineWidth = 1.4;
    c.beginPath();
    for (let k = 0; k <= 8; k++) {
      const y = k * 12;
      c.moveTo(cx - 10, tf + y);
      c.lineTo(cx + 10, tn + y);
    }
    for (let k = 0; k <= 6; k++) {
      const u = k / 6;
      c.moveTo(cx - 10 + 20 * u, tf + 60 * u);
      c.lineTo(cx - 10 + 20 * u, tf + 60 * u + deep);
    }
    c.stroke();
    c.lineWidth = 6;
    c.strokeStyle = '#fbfbf5';
    c.beginPath();
    c.moveTo(cx - 10, tf);
    c.lineTo(cx + 10, tn);
    c.stroke();
    c.lineWidth = 8;
    c.strokeStyle = '#5a4632';
    c.beginPath();
    c.moveTo(cx + 10, GY + 30);
    c.lineTo(cx + 10, tn - 14);
    c.stroke();
  }
  shadow(x, h, r) {
    const c = this.c,
      k = max(0.25, 1 - h / 700);
    c.fillStyle = `rgba(60,40,20,${0.28 * k})`;
    c.beginPath();
    c.ellipse(this.sx(x), GY + 4, r * K * k, r * 0.28 * K * k, 0, 0, TAU);
    c.fill();
  }
  // ---------- karakter ----------
  // p: fizik oyuncusu, L: görünüş, st: { mood: 'happy'|'sad'|'win', reach: 0..1 (kollar öne/yukarı), now }
  player(p, L, st) {
    const c = this.c,
      f = p.face,
      big = L.big || 1,
      x0 = this.sx(p.x),
      y0 = this.sy(p.y),
      k = K * big,
      air = !p.ground,
      now = st.now;
    this.shadow(p.x, p.y, 44 * big);
    c.save();
    c.translate(x0, y0);
    const sq = p.land > 0 ? 1 - p.land * 0.6 : 1;
    c.scale(k * f, k * sq);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const run = abs(p.vx) > 5 && !air ? sin(p.run) : 0,
      bob = !air ? abs(run) * 3 : 0;
    // bacaklar
    const leg = (sgn, col) => {
      let a = run * 0.55 * sgn,
        kn = air ? 0.9 : max(0, -run * sgn) * 0.8 + 0.1;
      if (air) a = sgn > 0 ? -0.5 : 0.25;
      const hx = sgn * 5,
        hy = -64 - bob,
        kx = hx + sin(a) * 32,
        ky = hy + cos(a) * 32,
        fx = kx + sin(a - kn) * 32,
        fy = ky + cos(a - kn) * 32;
      c.strokeStyle = col;
      c.lineWidth = L.popeye ? 19 : 16;
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(kx, ky);
      c.lineTo(fx, fy);
      c.stroke();
      if (L.lady) {
        c.strokeStyle = L.skin;
        c.lineWidth = 11;
        c.beginPath();
        c.moveTo((hx + kx) / 2, (hy + ky) / 2);
        c.lineTo(kx, ky);
        c.lineTo(fx, fy);
        c.stroke();
      }
      c.fillStyle = L.shoe;
      c.beginPath();
      c.ellipse(fx + 7, fy + 2, 15, 8, 0, 0, TAU);
      c.fill();
    };
    leg(-1, shade(L.pants, -0.25));
    // gövde
    const ty = -94 - bob,
      tw = L.popeye ? 36 : 26,
      thh = L.popeye ? 40 : 36;
    // arka kol
    this.arm(-1, L, st, air, ty, now);
    leg(1, L.pants);
    c.fillStyle = L.shirt;
    c.beginPath();
    c.ellipse(0, ty, tw, thh, 0, 0, TAU);
    c.fill();
    if (L.stripe) {
      c.save();
      c.clip();
      c.fillStyle = L.stripe;
      for (let y = ty - thh; y < ty + thh; y += 14) c.fillRect(-tw, y, tw * 2, 6);
      c.restore();
    }
    if (L.popeye) {
      // kırmızı yaka, düğmeler, kemer
      c.fillStyle = L.collar;
      c.beginPath();
      c.moveTo(-18, ty - 30);
      c.lineTo(20, ty - 32);
      c.lineTo(8, ty - 8);
      c.closePath();
      c.fill();
      c.fillStyle = '#f2c230';
      for (const yy of [-4, 12]) {
        c.beginPath();
        c.arc(12, ty + yy, 3.5, 0, TAU);
        c.fill();
      }
    }
    c.fillStyle = shade(L.pants, -0.15);
    c.fillRect(-tw + 4, ty + thh - 12, tw * 2 - 8, 9);
    // ön kol (kollar yukarıdaysa kafanın önünde çizilir)
    const armUp = air || st.mood === 'win';
    if (!armUp) this.arm(1, L, st, air, ty, now);
    // kafa
    const hy = -148 - bob;
    if (L.popeye) {
      const id = st.mood === 'sad' ? 'popSad' : 'pop';
      const tilt = air ? -0.12 : run * 0.04;
      c.save();
      c.translate(6, hy);
      c.rotate(tilt);
      const fr = this.frames[id];
      const w = 104,
        h = (w * fr[3]) / fr[2];
      c.drawImage(this.image, fr[0], fr[1], fr[2], fr[3], -w / 2 + 2, -h / 2 + 6, w, h);
      c.restore();
    } else if(L.portrait&&this.frames[L.portrait]) {
      const fr=this.frames[L.portrait],w=100,h=w*fr[3]/fr[2];
      c.save();c.translate(0,hy-3);c.rotate(air?-.08:run*.035);
      c.drawImage(this.image,...fr,-w/2,-h/2,w,h);c.restore();
    } else this.head(L, hy, st, p);
    if (armUp) this.arm(1, L, st, air, ty, now);
    c.restore();
  }
  arm(sgn, L, st, air, ty, now) {
    const c = this.c,
      sx = sgn * 4 + 2,
      sy = ty - 22;
    // açı: 0 = aşağı, + = öne
    let a1, a2;
    if (st.mood === 'win') {
      // Popeye pazı gösterir, diğerleri kolunu sallar
      a1 = L.popeye ? 1.75 : 2.6 + sin(now * 10 + sgn) * 0.2;
      a2 = L.popeye ? -1.5 + sin(now * 8) * 0.15 : 0.3;
    } else if (air) {
      a1 = 2.5 - st.reach * 0.4 + sgn * 0.15;
      a2 = 0.25;
    } else if (st.reach > 0) {
      a1 = 0.6 + st.reach * 0.9;
      a2 = 0.15;
    } else {
      a1 = 0.2 + sgn * 0.15 + sin(now * 2) * 0.05;
      a2 = L.popeye ? 0.55 : 0.9;
    }
    const ex = sx + sin(a1) * 26,
      ey = sy + cos(a1) * 26,
      hx = ex + sin(a1 + a2) * 26,
      hy = ey + cos(a1 + a2) * 26;
    c.strokeStyle = sgn < 0 ? shade(L.skin, -0.18) : L.skin;
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(ex, ey);
    c.stroke();
    // kol ağzı
    c.fillStyle = L.shirt;
    c.beginPath();
    c.ellipse(sx + sin(a1) * 6, sy + cos(a1) * 6, 10, 9, -a1, 0, TAU);
    c.fill();
    if (L.popeye) {
      // kocaman ön kol + çapa dövmesi
      const mx = (ex + hx) / 2,
        my = (ey + hy) / 2;
      c.fillStyle = sgn < 0 ? '#e2b08a' : '#f4c9a0';
      c.strokeStyle = '#2a1a10';
      c.lineWidth = 2.5;
      c.beginPath();
      c.ellipse(mx, my, 20, 14, PI / 2 - a1 - a2, 0, TAU);
      c.fill();
      c.stroke();
      if (sgn > 0) {
        c.strokeStyle = '#1d2233';
        c.lineWidth = 2;
        c.save();
        c.translate(mx, my);
        c.rotate(-a1 - a2);
        c.beginPath();
        c.moveTo(0, -7);
        c.lineTo(0, 6);
        c.moveTo(-5, 2);
        c.quadraticCurveTo(0, 9, 5, 2);
        c.moveTo(-3, -4);
        c.lineTo(3, -4);
        c.stroke();
        c.restore();
      }
      c.fillStyle = sgn < 0 ? '#e2b08a' : '#f4c9a0';
      c.beginPath();
      c.arc(hx, hy, 8, 0, TAU);
      c.fill();
      c.stroke();
    } else {
      c.strokeStyle = sgn < 0 ? shade(L.skin, -0.18) : L.skin;
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(ex, ey);
      c.lineTo(hx, hy);
      c.stroke();
      if (L.hook && sgn < 0) {
        c.strokeStyle = '#c9ccd2';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(hx + 4, hy + 4, 7, PI, TAU * 0.95);
        c.stroke();
      } else {
        c.fillStyle = sgn < 0 ? shade(L.skin, -0.18) : L.skin;
        c.beginPath();
        c.arc(hx, hy, 6.5, 0, TAU);
        c.fill();
      }
    }
  }
  head(L, hy, st, p) {
    const c = this.c,
      r = 33,
      skin = L.skin,
      dark = '#24160e';
    // at kuyruğu
    if (L.ponytail) {
      c.fillStyle = L.hair;
      c.beginPath();
      c.ellipse(-30, hy - 6 + sin(st.now * 8) * 2, 12, 22, 0.6, 0, TAU);
      c.fill();
    }
    c.fillStyle = skin;
    c.strokeStyle = dark;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, hy, r, 0, TAU);
    c.fill();
    c.stroke();
    // kulak
    c.strokeStyle = shade(skin, -0.35);
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(-6, hy + 3, 6, -1.2, 1.9);
    c.stroke();
    // saç (yan)
    if (L.hair && !L.hat?.startsWith('tri')) {
      c.fillStyle = L.hair;
      c.beginPath();
      c.ellipse(-18, hy - 10, 14, 16, 0.3, 0, TAU);
      c.fill();
    }
    // sakal
    if (L.beard) {
      c.fillStyle = L.beard;
      c.beginPath();
      c.ellipse(10, hy + 22, 24, 17, 0.15, 0, TAU);
      c.fill();
    }
    // göz
    const sad = st.mood === 'sad',
      win = st.mood === 'win';
    if (L.shades) {
      c.fillStyle = '#121218';
      c.beginPath();
      c.roundRect(6, hy - 12, 26, 12, 5);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.fillRect(10, hy - 10, 8, 3);
    } else {
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(17, hy - 6, 7, sad ? 4 : 8, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = '#111';
      c.beginPath();
      c.arc(19, hy - 5, 3.2, 0, TAU);
      c.fill();
      if (L.eyepatch) {
        c.fillStyle = '#111';
        c.beginPath();
        c.ellipse(17, hy - 6, 9, 10, 0, 0, TAU);
        c.fill();
        c.strokeStyle = '#111';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(-26, hy - 22);
        c.lineTo(26, hy - 10);
        c.stroke();
      }
      // kaş
      c.strokeStyle = L.hair || dark;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(9, hy - (sad ? 14 : 18));
      c.lineTo(26, hy - (sad ? 20 : 16));
      c.stroke();
    }
    // burun
    const nz = L.nose || 1;
    c.fillStyle = shade(skin, -0.08);
    c.strokeStyle = dark;
    c.lineWidth = 2.5;
    c.beginPath();
    c.ellipse(32, hy + 4, 9 * nz, 7 * nz, 0, 0, TAU);
    c.fill();
    c.stroke();
    // ağız
    c.strokeStyle = dark;
    c.lineWidth = 3;
    c.beginPath();
    if (win) {
      c.fillStyle = '#7a1e1e';
      c.arc(20, hy + 15, 9, 0, PI);
      c.fill();
    } else if (sad) c.arc(20, hy + 22, 7, PI * 1.15, PI * 1.85);
    else c.arc(20, hy + 12, 8, PI * 0.15, PI * 0.8);
    c.stroke();
    if (L.lady && !L.shades) {
      c.strokeStyle = dark;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(22, hy - 13);
      c.lineTo(26, hy - 17);
      c.stroke();
    }
    // şapkalar
    const hc = L.hatCol;
    c.fillStyle = hc;
    c.strokeStyle = dark;
    c.lineWidth = 3;
    if (L.hat === 'beanie') {
      c.beginPath();
      c.ellipse(-2, hy - 14, 34, 26, 0, PI, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = shade(hc, -0.2);
      c.fillRect(-36, hy - 18, 70, 9);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(-4, hy - 42, 8, 0, TAU);
      c.fill();
    } else if (L.hat === 'souwester') {
      c.beginPath();
      c.ellipse(-2, hy - 14, 31, 24, 0, PI, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-48, hy - 6);
      c.quadraticCurveTo(0, hy - 26, 42, hy - 12);
      c.quadraticCurveTo(0, hy - 14, -48, hy - 6);
      c.fill();
      c.stroke();
    } else if (L.hat === 'bandana') {
      c.beginPath();
      c.ellipse(0, hy - 12, 34, 24, 0, PI * 1.02, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      for (const [ox, oy] of [
        [-14, -22],
        [4, -28],
        [18, -20],
      ]) {
        c.beginPath();
        c.arc(ox, hy + oy, 2.5, 0, TAU);
        c.fill();
      }
      c.fillStyle = hc;
      c.beginPath();
      c.moveTo(-32, hy - 14);
      c.lineTo(-52, hy - 4 + sin(st.now * 9) * 3);
      c.lineTo(-48, hy + 6);
      c.closePath();
      c.fill();
    } else if (L.hat === 'visor') {
      c.fillStyle = L.hair;
      c.beginPath();
      c.ellipse(-4, hy - 16, 31, 20, 0, PI, TAU);
      c.fill();
      c.fillStyle = hc;
      c.fillRect(-32, hy - 20, 60, 8);
      c.beginPath();
      c.moveTo(20, hy - 20);
      c.lineTo(50, hy - 15);
      c.lineTo(22, hy - 12);
      c.fill();
    } else if (L.hat === 'tricorn') {
      c.beginPath();
      c.moveTo(-50, hy - 12);
      c.quadraticCurveTo(-30, hy - 58, 0, hy - 54);
      c.quadraticCurveTo(30, hy - 58, 50, hy - 12);
      c.quadraticCurveTo(0, hy - 30, -50, hy - 12);
      c.fill();
      c.stroke();
      c.strokeStyle = '#d9b84a';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-46, hy - 14);
      c.quadraticCurveTo(0, hy - 31, 46, hy - 14);
      c.stroke();
      c.fillStyle = '#d9b84a';
      c.beginPath();
      c.arc(0, hy - 40, 5, 0, TAU);
      c.fill();
    }
  }
  // ---------- top ----------
  ball(b, now, frame='ball') {
    const x = this.sx(b.x),
      y = this.sy(b.y),
      d = G.BALL_R * 2 * K * 1.12;
    this.shadow(b.x, b.y, 26);
    if (b.fire) {
      this.glow(x, y, 70, 'rgba(255,150,40,0.45)');
      if (!this.low) this.add('fire', x + (Math.random() - 0.5) * 20, y + (Math.random() - 0.5) * 20, -b.vx * 0.05, b.vy * 0.05 - 30, 0.45, 0);
    }
    this.sprite(this.frames[frame]?frame:'ball', x, y, d, b.ang);
    // ekranın üstüne çıktıysa ok
    if (y < 8) {
      const c = this.c;
      c.fillStyle = '#ffe14a';
      c.strokeStyle = '#1a0d05';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, 6);
      c.lineTo(x - 14, 30);
      c.lineTo(x + 14, 30);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
  // ---------- efektler (ekran koordinatı) ----------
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
  sand(x, n = 10) {
    const sx = this.sx(x);
    for (let i = 0; i < (this.low ? 3 : n); i++) this.add('sand', sx + (Math.random() - 0.5) * 30, GY, (Math.random() - 0.5) * 220, -80 - Math.random() * 200, 0.5 + Math.random() * 0.3, 0);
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
        if (e.kind === 'sand') e.vy += 700 * dt;
        if (e.kind === 'fire') e.vy -= 60 * dt;
        continue;
      }
      const k = e.life / e.dur;
      if (e.kind === 'confetti') {
        c.fillStyle = ['#ff4d4d', '#ffd84a', '#4dd2ff', '#7cff6b', '#ff8af0', '#ffffff'][e.extra];
        c.save();
        c.translate(e.x, e.y);
        c.rotate(e.life * 9 + e.extra);
        c.fillRect(-6, -3, 12, 6);
        c.restore();
      } else if (e.kind === 'sand') {
        c.fillStyle = `rgba(214,180,120,${k})`;
        c.fillRect(e.x - 2.5, e.y - 2.5, 5, 5);
      } else if (e.kind === 'star') {
        c.fillStyle = `rgba(255,236,120,${k})`;
        c.save();
        c.translate(e.x, e.y);
        c.rotate(e.life * 6);
        c.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * TAU) / 5;
          c.lineTo(cos(a) * 9, sin(a) * 9);
          c.lineTo(cos(a + PI / 5) * 4, sin(a + PI / 5) * 4);
        }
        c.fill();
        c.restore();
      } else if (e.kind === 'fire') {
        c.fillStyle = `rgba(255,${(120 + 120 * k) | 0},40,${k * 0.8})`;
        c.beginPath();
        c.arc(e.x, e.y, 4 + (1 - k) * 10, 0, TAU);
        c.fill();
      } else if (e.kind === 'spark') {
        c.fillStyle = `rgba(160,255,140,${k})`;
        c.fillRect(e.x - 3, e.y - 3, 6, 6);
      } else if (e.kind === 'ring') {
        c.strokeStyle = `rgba(255,255,255,${k})`;
        c.lineWidth = 6 * k;
        c.beginPath();
        c.arc(e.x, e.y, (1 - k) * (e.extra || 80) + 6, 0, TAU);
        c.stroke();
      } else if (e.kind === 'label') {
        const [txt, col, size] = e.extra;
        c.save();
        c.globalAlpha = Math.min(1, k * 2);
        const pop = 1 + max(0, (k - 0.85) * 3);
        this.text(txt, e.x, e.y, size * pop, col);
        c.restore();
      }
    }
  }
  clear() {
    for (const e of this.fx) e.life = 0;
  }
}
