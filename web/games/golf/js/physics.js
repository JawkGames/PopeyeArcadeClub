// Popeye Golf top fiziği. Saf modül: DOM kullanmaz, tarayıcıda ve node'da (tools/check-holes.mjs) aynı çalışır.
// Sabit adım: step(H, st, h) her çağrıda h saniye ilerler (oyun 1/120 s kullanır).
export const BALL_R = 9;
export const CUP_R = 15;
// Sürtünme: dv/dt = -(c0 + c1·v). Zemin türüne göre [c0, c1].
export const GROUND = {
  grass: [60, 0.9],
  deck: [52, 0.8], // ıslak / cilalı tahta (az sürtünme)
  ice: [14, 0.22], // yağlı güverte, buz
  sand: [620, 3.2],
};
export const WALL_E = { wood: 0.78, stone: 0.66, rope: 0.5, rail: 0.82 };
export const MAX_V = 1300; // normal vuruş üst sınırı (px/s)
export const SUPER_V = 2000; // ıspanaklı süper vuruş
export const CAPTURE_V = 340; // bu hızın altında delik topu yutar
export const PULL_MAX = 230; // tam güç için parmak çekiş mesafesi (ekran px)
export const PULL_MIN = 18; // altı iptal
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (t) => t * t * (3 - 2 * t);
// 0..1..0 gidip gelme (yumuşak)
export function ping(T, period, phase = 0) {
  const u = (((T / period + phase) % 1) + 1) % 1;
  return smooth(u < 0.5 ? u * 2 : 2 - u * 2);
}

// ---------- şekiller ----------
export function inShape(s, x, y) {
  if (s[0] === 'r') return x >= s[1] && x <= s[1] + s[3] && y >= s[2] && y <= s[2] + s[4];
  if (s[0] === 'c') {
    const dx = x - s[1],
      dy = y - s[2];
    return dx * dx + dy * dy <= s[3] * s[3];
  }
  const p = s[1];
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i],
      [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function shapeBox(s) {
  if (s[0] === 'r') return [s[1], s[2], s[1] + s[3], s[2] + s[4]];
  if (s[0] === 'c') return [s[1] - s[3], s[2] - s[3], s[1] + s[3], s[2] + s[3]];
  let a = [1e9, 1e9, -1e9, -1e9];
  for (const [x, y] of s[1]) a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)];
  return a;
}

// ---------- delik derleme ----------
// Delik tanımı (holes.js) -> çarpışma ve bölge listeleri. Aynı tanımdan çizim de üretilir.
export function compile(def) {
  const H = {
    def,
    w: def.w || 720,
    h: def.h,
    par: def.par,
    tee: def.tee,
    cup: def.cup,
    segs: [],
    circles: [],
    zones: [],
    movers: (def.movers || []).map((m) => ({ ...m })),
    tunnels: def.tunnels || [],
    spinach: def.spinach || null,
    anchor: def.anchor || null,
  };
  const seg = (a, b, m, rad = 4, one = null) =>
    H.segs.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], m, rad, one });
  const chain = (pts, m, closed, rad) => {
    for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) seg(pts[i], pts[(i + 1) % pts.length], m, rad);
  };
  chain(def.fair, def.edge || 'wood', true, 5);
  for (const w of def.walls || []) chain(w.p, w.m || 'wood', !!w.closed, w.rad ?? 5);
  for (const b of def.blocks || []) {
    const [x, y, w, h] = b;
    chain(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      b[4] === 'stone' ? 'stone' : 'wood',
      true,
      2,
    );
  }
  for (const p of def.posts || []) H.circles.push({ x: p[0], y: p[1], r: p[2], e: 0.72, kind: p[3] || 'barrel' });
  for (const p of def.bumpers || []) H.circles.push({ x: p[0], y: p[1], r: p[2], e: 1.32, kind: 'ring', bump: true });
  for (const o of def.oneway || []) seg(o.a, o.b, 'rail', 3, o.dir);
  for (const z of def.zones || []) H.zones.push({ ...z, box: shapeBox(z.s) });
  return H;
}

// ---------- hareketli parçalar ----------
// Her parça T (delik saati) ile belirlenir: aynı T -> aynı konum (bot da aynısını görür).
export function pose(m, T) {
  if (m.t === 'arm') {
    const a = (m.phase || 0) + m.speed * T;
    return { a, omega: m.speed };
  }
  if (m.t === 'gate') {
    const s = ping(T, m.period, m.phase || 0);
    const a = m.a0 + (m.a1 - m.a0) * s;
    // açısal hız (sayısal)
    const s2 = ping(T + 0.01, m.period, m.phase || 0);
    return { a, omega: ((m.a1 - m.a0) * (s2 - s)) / 0.01, s };
  }
  if (m.t === 'slide' || m.t === 'boat') {
    const s = ping(T, m.period, m.phase || 0),
      s2 = ping(T + 0.01, m.period, m.phase || 0);
    return {
      x: m.x1 + (m.x2 - m.x1) * s,
      y: m.y1 + (m.y2 - m.y1) * s,
      vx: ((m.x2 - m.x1) * (s2 - s)) / 0.01,
      vy: ((m.y2 - m.y1) * (s2 - s)) / 0.01,
      s,
    };
  }
  if (m.t === 'bridge') {
    const s = ping(T, m.period, m.phase || 0);
    return { up: s, solid: s < 0.5 };
  }
  if (m.t === 'gull') {
    const u = (((T / m.period + (m.phase || 0)) % 1) + 1) % 1;
    let k, fly;
    if (u < 0.4) (k = 0), (fly = 0);
    else if (u < 0.5) (k = smooth((u - 0.4) / 0.1)), (fly = 1);
    else if (u < 0.9) (k = 1), (fly = 0);
    else (k = 1 - smooth((u - 0.9) / 0.1)), (fly = 1);
    return { x: m.x1 + (m.x2 - m.x1) * k, y: m.y1 + (m.y2 - m.y1) * k, fly, dir: u < 0.5 ? 1 : -1 };
  }
  if (m.t === 'wave') {
    const s = 0.5 + 0.5 * Math.sin((T / m.period + (m.phase || 0)) * TAU);
    return { grow: s * m.amp };
  }
  return {};
}
// Dalga bölgesi: su dikdörtgeni zamanla karaya doğru büyür
function zoneShape(H, z, T) {
  if (!z.wave) return z.s;
  const m = H.movers[z.wave - 1];
  const g = pose(m, T).grow;
  const [, x, y, w, h] = z.s;
  if (m.side === 'down') return ['r', x, y, w, h + g];
  if (m.side === 'up') return ['r', x, y - g, w, h + g];
  if (m.side === 'right') return ['r', x, y, w + g, h];
  return ['r', x - g, y, w + g, h];
}
export { zoneShape };

// ---------- top durumu ----------
export function newBall(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    moving: false,
    air: null,
    super: false,
    sunk: 0,
    rest: 0,
    time: 0,
    tunnelCD: 0,
    launchCD: 0,
    lipped: false,
    inSand: false,
    water: false,
  };
}
// açı (radyan) ve güç (0..1) ile vuruş
export function shoot(b, angle, power, superShot = false) {
  const v = (superShot ? SUPER_V : MAX_V) * clamp(power, 0, 1);
  b.vx = Math.cos(angle) * v;
  b.vy = Math.sin(angle) * v;
  b.moving = true;
  b.super = superShot;
  b.rest = 0;
  b.time = 0;
  b.lipped = false;
  b.water = false;
}

function hitSeg(b, ax, ay, bx, by, rad, e, vx0, vy0) {
  const dx = bx - ax,
    dy = by - ay,
    L = dx * dx + dy * dy || 1;
  const t = clamp(((b.x - ax) * dx + (b.y - ay) * dy) / L, 0, 1);
  const px = ax + dx * t,
    py = ay + dy * t;
  const ox = b.x - px,
    oy = b.y - py,
    R = BALL_R + rad,
    d2 = ox * ox + oy * oy;
  if (d2 >= R * R) return 0;
  const d = Math.sqrt(d2) || 1e-4,
    nx = ox / d,
    ny = oy / d;
  b.x = px + nx * R;
  b.y = py + ny * R;
  const rvx = b.vx - vx0,
    rvy = b.vy - vy0,
    vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const tx = rvx - vn * nx,
    ty = rvy - vn * ny;
  b.vx = tx * 0.96 - vn * e * nx + vx0;
  b.vy = ty * 0.96 - vn * e * ny + vy0;
  return -vn;
}
function hitCircle(b, cx, cy, r, e, vx0 = 0, vy0 = 0, minOut = 0) {
  const ox = b.x - cx,
    oy = b.y - cy,
    R = r + BALL_R,
    d2 = ox * ox + oy * oy;
  if (d2 >= R * R) return 0;
  const d = Math.sqrt(d2) || 1e-4,
    nx = ox / d,
    ny = oy / d;
  b.x = cx + nx * R;
  b.y = cy + ny * R;
  const rvx = b.vx - vx0,
    rvy = b.vy - vy0,
    vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const tx = rvx - vn * nx,
    ty = rvy - vn * ny;
  const out = Math.max(-vn * e, minOut);
  b.vx = tx * 0.97 + out * nx + vx0;
  b.vy = ty * 0.97 + out * ny + vy0;
  return -vn;
}
// Hareketli parçayı çarpışma geometrisine çevirir (çizim de kullanır)
export function moverGeom(m, T) {
  const p = pose(m, T);
  if (m.t === 'arm' || m.t === 'gate') {
    const arms = [];
    const n = m.arms || 1;
    for (let i = 0; i < n; i++) {
      const a = p.a + (i * TAU) / n;
      arms.push([m.x, m.y, m.x + Math.cos(a) * m.len, m.y + Math.sin(a) * m.len]);
    }
    return { p, arms };
  }
  if (m.t === 'slide' || m.t === 'boat') {
    const hw = m.w / 2,
      hh = m.h / 2;
    return {
      p,
      rect: [
        [p.x - hw, p.y - hh],
        [p.x + hw, p.y - hh],
        [p.x + hw, p.y + hh],
        [p.x - hw, p.y + hh],
      ],
    };
  }
  return { p };
}

function inWater(H, b, T) {
  for (const z of H.zones) {
    if (z.t !== 'water') continue;
    const s = zoneShape(H, z, T);
    if (!inShape(s, b.x, b.y)) continue;
    if (z.except && z.except.some((e) => inShape(e, b.x, b.y))) continue;
    // indirilmiş köprünün üstü kara sayılır
    let dry = false;
    for (const m of H.movers)
      if (m.t === 'bridge' && pose(m, T).solid && inShape(['r', ...m.r], b.x, b.y)) dry = true;
    if (!dry) return true;
  }
  return false;
}
export { inWater };

// Tek adım. emit(olay, veri) ses / efekt için.
export function step(H, b, T, h, emit = () => {}) {
  if (b.sunk || !b.moving) return;
  b.time += h;
  if (b.tunnelCD > 0) b.tunnelCD -= h;
  if (b.launchCD > 0) b.launchCD -= h;
  // havada (mancınık)
  if (b.air) {
    const a = b.air;
    a.t += h;
    const k = Math.min(1, a.t / a.dur);
    b.x = a.x0 + (a.x1 - a.x0) * k;
    b.y = a.y0 + (a.y1 - a.y0) * k;
    b.z = Math.sin(k * Math.PI) * a.peak;
    if (k >= 1) {
      b.air = null;
      b.z = 0;
      b.vx = a.dx * a.land;
      b.vy = a.dy * a.land;
      b.launchCD = 0.6;
      emit('land', b);
      if (!b.super && inWater(H, b, T)) {
        b.water = true;
        b.moving = false;
        emit('water', b);
      }
    }
    return;
  }
  // zemin ve eğimler
  let ground = 'grass',
    ax = 0,
    ay = 0,
    sand = false;
  for (const z of H.zones) {
    const [x0, y0, x1, y1] = z.box;
    if (z.t !== 'water' && (b.x < x0 - 2 || b.x > x1 + 2 || b.y < y0 - 2 || b.y > y1 + 2)) continue;
    if (z.t === 'water') continue;
    if (!inShape(z.s, b.x, b.y)) continue;
    if (z.t === 'sand') {
      if (!b.super) (ground = 'sand'), (sand = true);
    } else if (z.t === 'ice') ground = 'ice';
    else if (z.t === 'deck') {
      if (ground === 'grass') ground = 'deck';
    } else if (z.t === 'slope' || z.t === 'belt') {
      ax += z.g[0];
      ay += z.g[1];
    } else if (z.t === 'bump') {
      const dx = b.x - z.s[1],
        dy = b.y - z.s[2],
        d = Math.hypot(dx, dy) || 1,
        k = (z.k || 420) * (1 - d / z.s[3]);
      ax += (dx / d) * k * (z.dip ? -1 : 1);
      ay += (dy / d) * k * (z.dip ? -1 : 1);
    } else if (z.t === 'launch' && b.launchCD <= 0) {
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 60) {
        const [dx, dy] = z.dir,
          L = Math.hypot(dx, dy);
        const dist = z.dist * clamp(0.55 + sp / 1400, 0.6, 1.15);
        b.air = {
          t: 0,
          dur: 0.55 + dist / 900,
          x0: b.x,
          y0: b.y,
          x1: b.x + (dx / L) * dist,
          y1: b.y + (dy / L) * dist,
          dx: dx / L,
          dy: dy / L,
          land: Math.min(sp * 0.45, 320),
          peak: 40 + dist * 0.18,
        };
        emit('launch', b);
        return;
      }
    }
  }
  if (sand && !b.inSand) emit('sand', b);
  b.inSand = sand;
  b.vx += ax * h;
  b.vy += ay * h;
  const [c0, c1] = GROUND[ground];
  let sp = Math.hypot(b.vx, b.vy);
  const dec = (c0 + c1 * sp) * h;
  if (dec >= sp) b.vx = b.vy = 0;
  else {
    const k = (sp - dec) / sp;
    b.vx *= k;
    b.vy *= k;
  }
  sp = Math.hypot(b.vx, b.vy);
  // tünelleme olmasın: alt adımlar
  const n = Math.max(1, Math.ceil((sp * h) / 4));
  const sh = h / n;
  for (let i = 0; i < n; i++) {
    b.x += b.vx * sh;
    b.y += b.vy * sh;
    collide(H, b, T, emit);
  }
  // tüneller
  if (b.tunnelCD <= 0)
    for (const t of H.tunnels) {
      if (Math.hypot(b.x - t.a[0], b.y - t.a[1]) < 17) {
        const s = Math.max(Math.hypot(b.vx, b.vy), 240) * 0.92;
        const L = Math.hypot(t.dir[0], t.dir[1]);
        b.x = t.b[0] + (t.dir[0] / L) * 20;
        b.y = t.b[1] + (t.dir[1] / L) * 20;
        b.vx = (t.dir[0] / L) * s;
        b.vy = (t.dir[1] / L) * s;
        b.tunnelCD = 0.5;
        emit('tunnel', b);
        break;
      }
    }
  // ıspanak ve altın çapa
  if (H.spinach && !b.gotSpinach && Math.hypot(b.x - H.spinach[0], b.y - H.spinach[1]) < 24) {
    b.gotSpinach = true;
    emit('spinach', b);
  }
  if (H.anchor && !b.gotAnchor && Math.hypot(b.x - H.anchor[0], b.y - H.anchor[1]) < 24) {
    b.gotAnchor = true;
    emit('anchor', b);
  }
  // delik
  const cx = H.cup[0] - b.x,
    cy = H.cup[1] - b.y,
    cd = Math.hypot(cx, cy);
  sp = Math.hypot(b.vx, b.vy);
  if (cd < CUP_R) {
    if (sp < CAPTURE_V) {
      b.sunk = 1;
      b.moving = false;
      b.vx = b.vy = 0;
      emit('cup', b);
      return;
    }
    if (!b.lipped) {
      b.lipped = true;
      // ağızdan dönme: hız biraz düşer, yön deliğe doğru kırılır
      b.vx = b.vx * 0.82 + (cx / cd) * 60;
      b.vy = b.vy * 0.82 + (cy / cd) * 60;
      emit('lip', b);
    }
  } else {
    if (cd > CUP_R + 4) b.lipped = false;
    if (cd < CUP_R + 10 && sp < 160) {
      b.vx += (cx / cd) * 520 * h;
      b.vy += (cy / cd) * 520 * h;
    }
  }
  // su
  if (!b.super && inWater(H, b, T)) {
    b.water = true;
    b.moving = false;
    emit('water', b);
    return;
  }
  // durma
  if (sp < 6) {
    b.rest += h;
    if (b.rest > 0.22) {
      b.vx = b.vy = 0;
      b.moving = false;
      if (b.super && inWater(H, b, T)) {
        b.water = true;
        emit('water', b);
      }
      b.super = false;
    }
  } else b.rest = 0;
  if (b.time > 30) {
    b.vx = b.vy = 0;
    b.moving = false;
  }
}

function collide(H, b, T, emit) {
  for (const s of H.segs) {
    if (s.one) {
      const [dx, dy] = s.one;
      if (b.vx * dx + b.vy * dy >= 0) continue;
      if ((b.x - s.ax) * dx + (b.y - s.ay) * dy < 0) continue;
    }
    const v = hitSeg(b, s.ax, s.ay, s.bx, s.by, s.rad, WALL_E[s.m] ?? 0.75, 0, 0);
    if (v > 40) emit('wall', { m: s.m, v, x: b.x, y: b.y });
  }
  for (const c of H.circles) {
    const v = hitCircle(b, c.x, c.y, c.r, c.e, 0, 0, c.bump ? 520 : 0);
    if (v > 25) emit(c.bump ? 'bumper' : 'wall', { m: 'wood', v, x: b.x, y: b.y, c });
  }
  for (const m of H.movers) {
    if (m.t === 'arm' || m.t === 'gate') {
      const g = moverGeom(m, T);
      for (const [x0, y0, x1, y1] of g.arms) {
        // temas noktasının hızı: ω × r
        const px = b.x - m.x,
          py = b.y - m.y;
        const vx0 = -g.p.omega * py,
          vy0 = g.p.omega * px;
        const v = hitSeg(b, x0, y0, x1, y1, m.w / 2, 0.7, vx0, vy0);
        if (v > 40) emit('wall', { m: 'wood', v, x: b.x, y: b.y });
      }
    } else if (m.t === 'slide' || m.t === 'boat') {
      const g = moverGeom(m, T),
        r = g.rect;
      for (let i = 0; i < 4; i++) {
        const v = hitSeg(b, r[i][0], r[i][1], r[(i + 1) % 4][0], r[(i + 1) % 4][1], 2, 0.72, g.p.vx, g.p.vy);
        if (v > 40) emit('wall', { m: m.t === 'boat' ? 'wood' : 'wood', v, x: b.x, y: b.y });
      }
    } else if (m.t === 'gull') {
      const p = pose(m, T);
      if (!p.fly) {
        const v = hitCircle(b, p.x, p.y, 15, 1.05);
        if (v > 30) emit('gull', { v, x: b.x, y: b.y, m });
      }
    }
  }
}

// Bütün atışı (durana kadar) simüle eder; bot ve nişan önizlemesi kullanır.
export function simulate(H, b, T0, h = 1 / 120, maxT = 30, emit) {
  let T = T0;
  while (b.moving && !b.sunk && T - T0 < maxT) {
    step(H, b, T, h, emit);
    T += h;
  }
  return T;
}
