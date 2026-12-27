// Popeye Volley fiziği (saf modül, node'da da çalışır). Birim: piksel / saniye, y yukarı, file dibi (0,0).
// Arcade voleybol: top kafaya / omza (çarpışma dairesi) değerek seker, her tarafa en çok 3 dokunuş.
export const G = {
  WALL: 600, // saha yarı genişliği (duvar)
  NET_H: 222, // file yüksekliği
  NET_R: 5, // file kalınlığının yarısı
  BALL_R: 27,
  GRAV: 1180,
  CEIL: 1100,
  P_HEAD: 128, // çarpışma dairesinin ayaktan yüksekliği
  P_R: 50,
  P_HALF: 34,
  SPEED: 440,
  JUMP: 930,
  P_GRAV: 2750,
  MAX_BALL: 1320,
  MIN_OUT: 560,
  SPIKE: 1120,
  MAX_UP: 1040,
  SUPER: 1.45,
  TARGET: 11,
  CAP: 15,
};
export const STEP = 1 / 120;
const SUB = 3;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export function newPlayer(side) {
  return { side, x: side * G.WALL * 0.5, y: 0, vx: 0, vy: 0, ground: true, face: -side, run: 0, hitT: 0, superArmed: false, land: 0, jumpT: 0 };
}
export function newWorld(server = -1) {
  const w = {
    t: 0,
    players: [newPlayer(-1), newPlayer(1)],
    ball: { x: 0, y: 300, vx: 0, vy: 0, spin: 0, ang: 0, fire: false, touchSide: 0, touches: 0, last: -1 },
    score: [0, 0],
    target:G.TARGET, cap:G.CAP,
    server,
    phase: 'serve', // serve → rally → point → (serve | over)
    timer: 0,
    winner: -1,
    pointTo: -1,
    reason: '',
    rally: 0,
  };
  resetServe(w);
  return w;
}
export function resetServe(w) {
  const s = w.server;
  w.players.forEach((p) => {
    p.x = p.side * G.WALL * (p.side === s ? 0.66 : 0.5);
    p.y = 0;
    p.vx = p.vy = 0;
    p.ground = true;
    p.face = -p.side;
  });
  const b = w.ball;
  Object.assign(b, { x: s * G.WALL * 0.66 - s * 14, y: 360, vx: 0, vy: 0, spin: 0, fire: false, touchSide: s, touches: 0, last: -1 });
  w.phase = 'serve';
  w.timer = 0;
  w.rally = 0;
  w.reason = '';
}
const sideIdx = (s) => (s < 0 ? 0 : 1);

// in: [{move:-1..1, jump:bool, target:x|null}, …] oyuncu başına. ev(e, d): olay geri çağrısı.
export function step(w, dt, input, ev = () => {}) {
  w.t += dt;
  w.timer += dt;
  for (let i = 0; i < 2; i++) movePlayer(w, w.players[i], input[i] || {}, dt, ev);
  if (w.phase === 'serve') {
    // top serviscinin üstünde bekler, sonra düşer
    const b = w.ball;
    if (w.timer < 0.9) {
      b.y = 360 + Math.sin(w.timer * 6) * 4;
      return;
    }
    w.phase = 'rally';
    ev('serve', {});
  }
  if (w.phase === 'rally') {
    const h = dt / SUB;
    for (let k = 0; k < SUB && w.phase === 'rally'; k++) ballStep(w, h, ev);
  } else if (w.phase === 'point') {
    const b = w.ball;
    // sayıdan sonra top kumda biraz seker
    b.vy -= G.GRAV * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < G.BALL_R) {
      b.y = G.BALL_R;
      b.vy = Math.abs(b.vy) * 0.35;
      b.vx *= 0.6;
    }
    if (Math.abs(b.x) > G.WALL - G.BALL_R) b.vx = -b.vx * 0.5;
    b.x = clamp(b.x, -G.WALL + G.BALL_R, G.WALL - G.BALL_R);
    if (w.timer > 1.6) {
      if (w.winner >= 0) w.phase = 'over';
      else resetServe(w);
    }
  }
}

function movePlayer(w, p, inp, dt, ev) {
  let mv = inp.move || 0;
  if (inp.target != null) {
    const d = inp.target - p.x;
    mv = Math.abs(d) < 8 ? 0 : clamp(d / 60, -1, 1);
  }
  const sp = G.SPEED * (inp.speed || 1);
  p.vx = mv * sp;
  if (inp.jump && p.ground && w.phase !== 'point') {
    p.vy = G.JUMP * (inp.jumpPow || 1);
    p.ground = false;
    p.jumpT = 0;
    ev('jump', { p });
  }
  if (!p.ground) {
    p.vy -= G.P_GRAV * dt;
    p.jumpT += dt;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (p.y <= 0 && !p.ground) {
    p.y = 0;
    p.vy = 0;
    p.ground = true;
    p.land = 0.18;
    ev('land', { p });
  }
  if (p.land > 0) p.land -= dt;
  const lo = p.side < 0 ? -G.WALL + G.P_HALF : G.NET_R + G.P_HALF,
    hi = p.side < 0 ? -G.NET_R - G.P_HALF : G.WALL - G.P_HALF;
  p.x = clamp(p.x, lo, hi);
  if (Math.abs(p.vx) > 5) {
    p.run += dt * 11;
  }
  const b = w.ball;
  // yüz fileye dönük; top arkasına geçerse arkasına döner
  p.face = (b.x - p.x) * p.side > 40 ? p.side : -p.side;
  if (p.hitT > 0) p.hitT -= dt;
}

function ballStep(w, h, ev) {
  const b = w.ball,
    R = G.BALL_R;
  b.vy -= G.GRAV * h;
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.ang += b.spin * h;
  // duvarlar ve tavan
  if (b.x < -G.WALL + R) {
    b.x = -G.WALL + R;
    b.vx = Math.abs(b.vx) * 0.85;
    ev('wall', {});
  } else if (b.x > G.WALL - R) {
    b.x = G.WALL - R;
    b.vx = -Math.abs(b.vx) * 0.85;
    ev('wall', {});
  }
  if (b.y > G.CEIL - R) {
    b.y = G.CEIL - R;
    b.vy = -Math.abs(b.vy) * 0.7;
  }
  // file (kapsül: 0..NET_H)
  {
    const cy = clamp(b.y, 0, G.NET_H),
      dx = b.x,
      dy = b.y - cy,
      d = Math.hypot(dx, dy),
      m = R + G.NET_R;
    if (d < m) {
      const nx = d > 0.001 ? dx / d : Math.sign(b.vx || 1) * -1,
        ny = d > 0.001 ? dy / d : 0;
      b.x += nx * (m - d);
      b.y += ny * (m - d);
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        const e = ny > 0.5 ? 0.6 : 0.45;
        b.vx -= (1 + e) * vn * nx;
        b.vy -= (1 + e) * vn * ny;
        // filenin tepesinde durup kalmasın
        if (ny > 0.9 && Math.abs(b.vx) < 40) b.vx += (b.x >= 0 ? 1 : -1) * 60;
        ev('net', { v: -vn });
      }
    }
  }
  // taraf değişti mi (dokunuş sayacı sıfırlanır)
  const s = b.x < 0 ? -1 : 1;
  if (s !== b.touchSide && Math.abs(b.x) > R) {
    b.touchSide = s;
    b.touches = 0;
    b.last = -1;
    if (b.fire && b.fireSide === s) b.fire = false;
  }
  // oyuncular
  for (let i = 0; i < 2; i++) {
    const p = w.players[i],
      cx = p.x,
      cy = p.y + G.P_HEAD,
      dx = b.x - cx,
      dy = b.y - cy,
      d = Math.hypot(dx, dy),
      m = R + G.P_R;
    if (d >= m) continue;
    const nx = d > 0.001 ? dx / d : 0,
      ny = d > 0.001 ? dy / d : 1;
    b.x = cx + nx * (m + 0.5);
    b.y = cy + ny * (m + 0.5);
    const rvx = b.vx - p.vx,
      rvy = b.vy - p.vy,
      vn = rvx * nx + rvy * ny;
    if (vn >= 0 && p.hitT > 0) continue;
    // yansıma + oyuncunun hızı + en az çıkış hızı
    let ox = rvx - 2 * vn * nx,
      oy = rvy - 2 * vn * ny;
    const sp = Math.hypot(ox, oy),
      want = Math.max(Math.hypot(b.vx, b.vy) * 0.8, G.MIN_OUT + Math.max(0, p.vy) * 0.3);
    ox = (ox / (sp || 1)) * want * 0.55 + nx * want * 0.45 + p.vx * 0.45;
    oy = (oy / (sp || 1)) * want * 0.55 + ny * want * 0.45 + p.vy * 0.35;
    // smaç: havada, fileye yakın, top filenin üstünde ve kafanın üst-önünde → rakip sahaya sert ve aşağı
    const spike = !p.ground && p.y > 50 && Math.abs(p.x) < 300 && b.y > G.NET_H + 30 && ny > 0.15 && nx * -p.side > -0.35;
    if (spike) {
      const pw = G.SPIKE * (0.85 + Math.min(1, p.y / 150) * 0.15);
      ox = -p.side * pw * 0.93;
      oy = -pw * (0.2 + (b.y - G.NET_H) / 1800) + 120;
    }
    if (oy > G.MAX_UP) oy = G.MAX_UP;
    let k = Math.hypot(ox, oy);
    const sup = p.superArmed;
    const max = G.MAX_BALL * (sup ? G.SUPER : 1);
    if (k > max) {
      ox *= max / k;
      oy *= max / k;
      k = max;
    }
    if (sup) {
      ox *= G.SUPER;
      oy *= G.SUPER;
      // süper vuruş: rakip sahaya doğru ve aşağı yönelir
      if (ox * -p.side < 0) ox = -ox;
      if (p.y > 40 && b.y > G.NET_H) oy = Math.min(oy, -120);
      p.superArmed = false;
      b.fire = true;
      b.fireSide = p.side;
    }
    b.vx = ox;
    b.vy = oy;
    b.spin = (ox - p.vx) * 0.02 + nx * 6;
    if (p.hitT <= 0) {
      // dokunuş sayımı
      if (b.touchSide !== p.side) {
        b.touchSide = p.side;
        b.touches = 0;
      }
      b.touches++;
      b.last = i;
      w.rally++;
      ev('hit', { p, i, v: Math.hypot(ox, oy), sup, spike });
      if (b.touches > 3) {
        point(w, -p.side, 'touches', ev);
        return;
      }
    }
    p.hitT = 0.12;
  }
  // yer
  if (b.y < R) {
    b.y = R;
    point(w, b.x < 0 ? 1 : -1, 'ground', ev);
  }
}

function point(w, toSide, reason, ev) {
  const i = sideIdx(toSide);
  w.score[i]++;
  w.pointTo = i;
  w.reason = reason;
  w.server = toSide;
  w.phase = 'point';
  w.timer = 0;
  const b = w.ball;
  b.vy = Math.abs(b.vy) * 0.3;
  b.vx *= 0.4;
  b.fire = false;
  w.players.forEach((p) => (p.superArmed = false));
  const [a, c] = w.score;
  if ((a >= w.target || c >= w.target) && (Math.abs(a - c) >= 2 || Math.max(a, c) >= w.cap)) w.winner = a > c ? 0 : 1;
  ev('point', { i, reason, over: w.winner >= 0 });
}
export function matchPoint(w) {
  const [a, c] = w.score;
  for (let i = 0; i < 2; i++) {
    const me = w.score[i] + 1,
      o = w.score[1 - i];
    if (me >= w.target && (me - o >= 2 || me >= w.cap)) return i;
  }
  return -1;
}

// Topun yolunu (oyuncular yok sayılarak) yükseklik h'ye inene kadar öngörür: {x, t} ya da null
export function predict(b0, h, maxT = 3) {
  let x = b0.x,
    y = b0.y,
    vx = b0.vx,
    vy = b0.vy,
    t = 0;
  const R = G.BALL_R,
    dt = 1 / 60;
  while (t < maxT) {
    vy -= G.GRAV * dt;
    x += vx * dt;
    y += vy * dt;
    t += dt;
    if (x < -G.WALL + R) {
      x = -G.WALL + R;
      vx = Math.abs(vx) * 0.85;
    } else if (x > G.WALL - R) {
      x = G.WALL - R;
      vx = -Math.abs(vx) * 0.85;
    }
    if (Math.abs(x) < R + G.NET_R && y < G.NET_H + R) {
      if (y < G.NET_H) {
        vx = -vx * 0.45;
        x = Math.sign(x || -vx) * (R + G.NET_R);
      } else vy = Math.abs(vy) * 0.6;
    }
    if (vy < 0 && y <= h) return { x, t, vx };
  }
  return null;
}
