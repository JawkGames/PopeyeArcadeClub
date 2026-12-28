import {pose as moverPose,moverGeom,zoneShape} from './physics.js';
import { Golf3D, loadRig } from "../../../club3d/world.js";
// Popeye Golf: sahne, akış, kontroller, kamera, arayüz.
import { C, AD_CONFIG } from './config.js';
import { HOLES, COURSES } from './holes.js';
import { compile, newBall, shoot, step, BALL_R, PULL_MAX, PULL_MIN, MAX_V } from './physics.js';
import { View, PAD, SKINS, SKIN_NEED } from './view.js';
import { platform } from './platform.js';
import { LANGUAGES } from './languages.js';
import { t, lang, rtl, select, resultName } from './i18n.js';
import { read, save } from './save.js';
import { ads } from './ads.js';
import { audio } from './audio.js';

platform.applyBodyClass();
const web = !platform.isNativeApp();
const W = C.width;
// Ekran yüksekliği cihaz oranına göre (kenarda boşluk yerine sahne uzar)
const Hs = (() => {
  const a = innerHeight / innerWidth;
  return a > 1 ? Math.round(Math.min(1640, Math.max(1080, W * a))) : C.height;
})();
document.documentElement.style.setProperty('--ar', String(Hs / W));

let mode = 'menu',
  v,
  cover,
  canvas,
  clock = 0,
  acc = 0,
  lowTime = 0,
  error = 0,
  game = null;
const buttons = [];
const keys = new Set();
const cam = { x: 360, y: 600, z: 1, manual: false };
// kayıtlar
let unlocked = +read('unlocked', 1);
const bests = JSON.parse(read('bests', '{}'));
const anchors = new Set(JSON.parse(read('anchors', '[]')));
let skin = +read('skin', 0);
let holesPlayed = 0;

const total = (g) => g.scores.reduce((s, x, i) => (x == null ? s : s + x - HOLES[g.ci * 9 + i].par), 0);
const fmt = (n) => (n > 0 ? '+' + n : n === 0 ? 'E' : String(n));
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
function change(m) {
  if(m==='menu'&&window.Club?.enabled&&window.Club.started){window.Club.exit();return;}
  mode = m;
  buttons.length = 0;
  pointers.clear();
  drag = null;
  error = 0;
}
// ---------- oyun akışı ----------
function startCourse(ci, spinach = false) {
  game = { ci, hi: 0, scores: Array(9).fill(null), creditedHoles:new Set(), spinachBonus: spinach };
  audio.course(COURSES[ci].music);
  startHole();
  change('play');
}
function startHole(again = false) {
  const g = game,
    idx = g.ci * 9 + g.hi,
    def = HOLES[idx];
  g.idx = idx;
  g.H = compile(def);
  v.build(g.H, g.ci);
  g.ball = newBall(...def.tee);
  g.T = 0;
  g.strokes = 0;
  g.phase = again ? 'aim' : 'fly';
  g.timer = 0;
  if (!again) g.free = false;
  g.superNext = !!(g.spinachBonus && g.hi === 0 && !again);
  g.spinachUsed = false;
  g.anchorHad = anchors.has(idx);
  g.last = [...def.tee];
  g.aim = null;
  g.kick = null;
  g.pop = { state: 'idle', until: 0 };
  g.offer = null;
  g.result = null;
  // varsayılan yakınlık: dar parkurda top daha büyük görünsün
  const xs = def.fair.map((p) => p[0]);
  g.zoom = clamp(600 / (Math.max(...xs) - Math.min(...xs)), 1, 1.4);
  cam.manual = false;
  cam.z = g.zoom;
  if (!again) {
    cam.x = def.cup[0];
    cam.y = def.cup[1];
  } else focusBall(true);
  for (const e of v.fx) e.life = 0;
  for (const p of v.trail) p.a = 0;
}
function pose(state, sec = 1.6) {
  game.pop = { state, until: clock + sec };
}
function label(txt, col = '#fff6b0', size = 40, x = game.ball.x, y = game.ball.y - 40) {
  v.add('label', x, y, 0, -40, 1.4, [txt, col, size]);
}
function events(e, d) {
  const g = game;
  if (e === 'wall') {
    const vol = Math.min(1, d.v / 700);
    audio.play(d.m === 'stone' ? 'stone' : 'wood', 0.3 + vol * 0.7, 0.9 + Math.random() * 0.2);
    if (d.v > 300) v.add('ring', d.x, d.y, 0, 0, 0.25, 18);
  } else if (e === 'bumper') {
    audio.play('bumper');
    v.add('ring', d.x, d.y, 0, 0, 0.35, 34);
    navigator.vibrate?.(12);
  } else if (e === 'sand') {
    audio.play('sand');
    v.burst('dust', g.ball.x, g.ball.y, 10, 110, 0.5);
  } else if (e === 'water') {
    audio.play('pop', 1, 0.8);
    v.add('splash', g.ball.x, g.ball.y, 0, 0, 0.8);
    v.burst('drop', g.ball.x, g.ball.y, 14, 220, 0.7);
  } else if (e === 'cup') {
    audio.play('cup');
  } else if (e === 'lip') audio.play('stone', 0.6, 1.4);
  else if (e === 'tunnel') {
    audio.play('tunnel');
    v.add('ring', g.ball.x, g.ball.y, 0, 0, 0.4, 30);
  } else if (e === 'launch') audio.play('launch');
  else if (e === 'land') {
    audio.play('wood', 0.7, 0.8);
    v.burst('dust', g.ball.x, g.ball.y, 8, 90, 0.4);
  } else if (e === 'spinach') {
    audio.play('pickup');
    g.superNext = true;
    g.spinachUsed = true;
    pose('cheer', 2.2);
    label(t.super, '#8dff7a');
    v.burst('spark', g.ball.x, g.ball.y, 16, 200, 0.6);
  } else if (e === 'anchor') {
    audio.play('anchor');
    if(!anchors.has(g.idx))window.Club?.wallet?.adjust(12,'Golf · anchor '+(g.idx+1));
    anchors.add(g.idx);
    save('anchors', JSON.stringify([...anchors]));
    label('⚓ ' + anchors.size, '#ffd84a');
    v.burst('spark', g.ball.x, g.ball.y, 16, 200, 0.6);
  } else if (e === 'gull') audio.play('bumper', 0.6, 1.5);
}
// Popeye kicks the ball: the shot leaves his foot after a short swing (g.phase 'kick').
const KICK_T = 0.1;
function takeShot(angle, power) {
  const g = game;
  if (power <= 0) return;
  g.kick = { t: KICK_T, d: KICK_T, angle, power, wait: g.kickReady === false }; // wait until Popeye stands behind the ball
  g.phase = 'kick';
  g.aim = null;
  pose('swing', 0.9);
}
function kickShot(angle, power) {
  const g = game;
  g.kick = null;
  g.last = [g.ball.x, g.ball.y];
  const sup = g.superNext;
  g.superNext = false;
  shoot(g.ball, angle, power, sup);
  g.strokes++;
  g.phase = 'roll';
  g.aim = null;
  cam.manual = false;
  g.offer = null;
  audio.play(power > 0.55 ? 'drive' : 'putt', 0.5 + power * 0.5);
  navigator.vibrate?.(15);
}
function settle() {
  const g = game,
    b = g.ball;
  if (b.sunk) {
    finishHole(g.strokes);
    return;
  }
  if (b.water) {
    g.strokes++; // ceza vuruşu
    g.phase = 'water';
    g.timer = 0;
    label(t.splash, '#bfe9ff', 36);
    pose('sad', 1.8);
    return;
  }
  g.phase = 'aim';
  if (g.strokes >= 10) limit();
}
function limit() {
  const g = game;
  if (!g.free) {
    g.phase = 'limit';
  } else finishHole(Math.max(10, g.strokes), true);
}
function finishHole(strokes, capped = false) {
  const g = game,
    par = g.H.par;
  g.scores[g.hi] = strokes;
  if(!capped && !g.creditedHoles.has(g.hi)){
    const earned=Math.max(15,Math.min(65,30+(par-strokes)*7+(strokes===1?15:0)));
    if(window.Club?.wallet?.adjust(earned,'Golf · hole '+(g.idx+1)))g.creditedHoles.add(g.hi);
  }
  g.result = capped ? t.limit : resultName(strokes, par);
  g.phase = 'sunk';
  g.timer = 0;
  holesPlayed++;
  navigator.vibrate?.(40);
  const d = strokes - par;
  if (!capped && (strokes === 1 || d <= -1)) {
    audio.play('birdie');
    audio.play('popper');
    if (strokes === 1 || d <= -2) audio.play('applause');
    pose('cheer', 3);
    const [x, y] = g.H.cup;
    v.burst('confetti', x, y, strokes === 1 ? 70 : 36, 420, 2.2);
  } else if (!capped && d === 0) {
    audio.play('clear');
    pose('cheer', 2);
  } else {
    audio.play('bogey');
    pose('sad', 2.4);
  }
}
async function nextHole() {
  const g = game;
  if (holesPlayed % AD_CONFIG.every === 0) await ads.maybeInterstitial();
  if (g.hi === 8) {
    endCourse();
    return;
  }
  g.hi++;
  startHole();
}
function endCourse() {
  const g = game,
    tot = total(g),
    key = 'c' + g.ci;
  if (bests[key] == null || tot < bests[key]) {
    bests[key] = tot;
    save('bests', JSON.stringify(bests));
  }
  if (unlocked < g.ci + 2 && g.ci < 3) {
    unlocked = g.ci + 2;
    save('unlocked', unlocked);
  }
  audio.play('tick');
  change('card');
}
function retryHole() {
  startHole(true);
  change('play');
}
// ---------- kamera ----------
function focusBall(now = false) {
  const g = game;
  const tx = cam.z > 1.02 ? g.ball.x : 360,
    ty = g.ball.y - (g.phase === 'aim' ? 60 : 0);
  if (now) {
    cam.x = tx;
    cam.y = ty;
  } else {
    cam.x += (tx - cam.x) * 0.12;
    cam.y += (ty - cam.y) * 0.12;
  }
}
function clampCam() {
  const H = game.H,
    hw = W / 2 / cam.z,
    hh = Hs / 2 / cam.z;
  cam.z = clamp(cam.z, 0.72, 1.7);
  const x0 = -PAD + hw,
    x1 = H.w + PAD - hw,
    y0 = -PAD + hh + 120 / cam.z,
    y1 = H.h + PAD - hh;
  cam.x = x0 > x1 ? H.w / 2 : clamp(cam.x, x0, x1);
  cam.y = y0 > y1 ? H.h / 2 : clamp(cam.y, y0, y1);
}
// ---------- nişan önizleme ----------
function aimFrom(angle, power) {
  const g = game,
    b = { ...newBall(g.ball.x, g.ball.y), gotSpinach: true, gotAnchor: true };
  shoot(b, angle, power, g.superNext);
  const pts = [];
  let hit = false,
    traveled = 0,
    px = b.x,
    py = b.y;
  for (let i = 0; i < 160 && b.moving && !hit; i++) {
    step(g.H, b, g.T, C.step, (e) => {
      if (e === 'wall' || e === 'bumper' || e === 'gull') hit = true;
    });
    traveled += Math.hypot(b.x - px, b.y - py);
    px = b.x;
    py = b.y;
    if (i % 4 === 0 || hit) pts.push([b.x, b.y]);
    if (traveled > 240) break;
  }
  g.aim = { angle, power, preview: pts };
}
// ---------- girdi ----------
const pointers = new Map();
let drag = null; // {kind:'aim'|'pan'|'pinch', ...}
function pt(e) {
  const b = canvas.getBoundingClientRect();
  return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * Hs];
}
function hitButton(x, y) {
  return buttons.findLast((b) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2);
}
function bind() {
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    e.preventDefault();
    if (ads.busy) return;
    audio.init();
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = pt(e);
    pointers.set(e.pointerId, [x, y]);
    const b = hitButton(x, y);
    if (b && pointers.size === 1) {
      audio.play('click');
      b.fn();
      return;
    }
    if (mode !== 'play') return;
    const g = game;
    if (g.phase === 'fly') {
      g.phase = 'aim';
      focusBall(true);
      return;
    }
    if (pointers.size === 2) {
      const [a, c2] = [...pointers.values()];
      drag = { kind: 'pinch', d0: Math.hypot(a[0] - c2[0], a[1] - c2[1]), z0: cam.z };
      g.aim = null;
      return;
    }
    if (g.phase === 'aim') {
      const [bx, by] = v.toScreen(g.ball.x, g.ball.y);
      if (Math.hypot(x - bx, y - by) < 115) {
        drag = { kind: 'aim', id: e.pointerId, x0: x, y0: y };
        pose('aim', 99);
        return;
      }
    }
    drag = { kind: 'pan', id: e.pointerId, x, y };
  };
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return;
    const [x, y] = pt(e);
    pointers.set(e.pointerId, [x, y]);
    if (!drag || mode !== 'play') return;
    if (drag.kind === 'pinch' && pointers.size >= 2) {
      const [a, c2] = [...pointers.values()];
      cam.z = clamp((drag.z0 * Math.hypot(a[0] - c2[0], a[1] - c2[1])) / (drag.d0 || 1), 0.72, 1.7);
      cam.manual = true;
    } else if (drag.kind === 'pan' && e.pointerId === drag.id) {
      cam.x -= (x - drag.x) / cam.z;
      cam.y -= (y - drag.y) / cam.z;
      drag.x = x;
      drag.y = y;
      cam.manual = true;
    } else if (drag.kind === 'aim' && e.pointerId === drag.id && game.phase === 'aim') {
      const dx = drag.x0 - x,
        dy = drag.y0 - y,
        L = Math.hypot(dx, dy);
      if (L < PULL_MIN) game.aim = null;
      else aimFrom(Math.atan2(dy, dx), clamp((L - PULL_MIN) / (PULL_MAX - PULL_MIN), 0.04, 1));
    }
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    if (!drag) return;
    if (drag.kind === 'aim' && e.pointerId === drag.id && mode === 'play') {
      const g = game;
      if (g.aim && g.phase === 'aim' && e.type === 'pointerup') takeShot(g.aim.angle, g.aim.power);
      else {
        g.aim = null;
        pose('idle', 0);
      }
    }
    if (drag.kind !== 'pinch' || pointers.size === 0) drag = null;
  };
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (mode !== 'play') return;
      cam.z = clamp(cam.z * (e.deltaY < 0 ? 1.1 : 0.91), 0.72, 1.7);
      cam.manual = true;
    },
    { passive: true },
  );
  if (web) {
    window.onkeydown = (e) => {
      if (ads.busy) return;
      audio.init();
      keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'KeyP' && (mode === 'play' || mode === 'pause')) pause();
      if (e.code === 'KeyO') full();
      if (e.code === 'Escape') back();
      if (e.code === 'Space' && mode === 'play') {
        const g = game;
        if (g.phase === 'fly') (g.phase = 'aim'), focusBall(true);
        else if (g.phase === 'aim' && g.aim) takeShot(g.aim.angle, g.aim.power);
      }
    };
    window.onkeyup = (e) => keys.delete(e.code);
  }
  const background = () => {
    pointers.clear();
    drag = null;
    keys.clear();
    if (mode === 'play' && (!window.Club?.enabled || document.hidden || !window.parent.document.hasFocus())) change('pause');
  };
  window.addEventListener('blur', background);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      background();
      audio.ctx?.suspend();
    } else if (!ads.busy) audio.ctx?.resume();
  });
}
function keyboardAim(dt) {
  const g = game;
  if (g.phase !== 'aim') return;
  const turn = keys.has('ArrowRight') - keys.has('ArrowLeft'),
    pw = keys.has('ArrowUp') - keys.has('ArrowDown');
  if (!turn && !pw) return;
  const a = g.aim || { angle: -Math.PI / 2, power: 0.4 };
  aimFrom(a.angle + turn * dt * 1.6, clamp(a.power + pw * dt * 0.6, 0.04, 1));
}
function pause() {
  if (mode === 'play') change('pause');
  else if (mode === 'pause') change('play');
}
function back() {
  if (ads.busy) return true;
  if (mode === 'menu') return false;
  if (mode === 'play' || mode === 'pause') pause();
  else change('menu');
  return true;
}
window.golfBack = back;
// Test kancası (yalnız tarayıcı sürümü; tools/smoke.mjs kullanır)
if (web)
  window.__golf = {
    get game() {
      return game;
    },
    get mode() {
      return mode;
    },
    startCourse,
    takeShot,
    change,
    finishHole,
    nextHole,
    endCourse,
    pause,
  };
async function full() {
  try {
    if (document.fullscreenElement) {
      screen.orientation?.unlock?.();
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
      await screen.orientation?.lock?.('portrait');
    }
  } catch {}
}
// ---------- arayüz ----------
function button(x, y, w, h, label, fn, tone = 'blue', size = 30) {
  const [fill, border, shadow] = {
    gold: ['#f9a41a', '#ffea91', '#aa430c'],
    green: ['#0ba678', '#9cffbd', '#05515c'],
    red: ['#e35441', '#ffad79', '#912f28'],
    dark: ['#21364f', '#8fb6d8', '#0a1626'],
  }[tone] || ['#125482', '#70d6f5', '#06243f'];
  v.box(x, y + 5, w + 4, h + 4, shadow, '#061f38', h * 0.36);
  v.box(x, y, w, h, fill, border, h * 0.36);
  v.box(x, y - h * 0.31, w * 0.78, 3, '#ffffff52');
  if (label) v.text(label, x, y + 1, size, '#fffcef', w - 16);
  buttons.push({ x, y, w, h: h + 6, fn });
}
function toolbar(y) {if(window.Club?.enabled)return;
  button(660, y, 66, 58, ['♫', '♪', '×'][audio.mode], () => audio.cycle(), 'blue', 32);
  if (audio.mode === 1) v.box(660, y, 40, 4, '#ff6a5a', '', 2);
  if (web) {
    const fy = y + 70;
    button(660, fy, 66, 58, '', full);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        v.box(660 + i * 13, fy + j * 8, 4, 14, 'white');
        v.box(660 + i * 8, fy + j * 13, 14, 4, 'white');
      }
  }
}
function drawCover() {
  const s = Math.max(W / cover.width, Hs / cover.height);
  v.c.drawImage(cover, (W - cover.width * s) / 2, (Hs - cover.height * s) / 2, cover.width * s, cover.height * s);
}
function menu() {
  drawCover();
  const y = Hs - 300;
  v.box(360, y + 70, 560, 330, '#062441e0', '#ffdc85', 34);
  const sum = Object.values(bests);
  v.text(t.best + '  ' + (sum.length ? fmt(Math.min(...sum)) : '—') + '     ⚓ ' + anchors.size + '/36', 360, y - 50, 30, '#ffe778', 500);
  button(360, y + 25, 400, 92, t.play.toLocaleUpperCase(lang.code), () => change('courses'), 'green', 52);
  button(360, y + 135, 400, 64, t.language + '  ·  ' + lang.name, () => change('language'), 'blue', 28);
  toolbar(50);
  v.text('v' + C.surum, 60, Hs - 30, 22, '#ffffffcc');
  if (web) v.text('↔ ↕  ·  SPACE  ·  P ' + t.pause + '  ·  O ⛶', 360, Hs - 30, 20, '#c4edff', 560);
}
function modal(w, h, y = Hs / 2) {
  v.box(360, Hs / 2, W, Hs, '#021832b0', '', 0);
  v.box(360, y, w, h, '#082d50f5', '#ffdb8a', 32);
}
function languages() {
  modal(660, 900);
  v.text(t.language, 360, Hs / 2 - 395, 48, '#ffe170');
  button(640, Hs / 2 - 400, 60, 55, '×', () => change('menu'), 'red', 36);
  LANGUAGES.forEach((l, i) => {
    let col = rtl ? 1 - (i % 2) : i % 2;
    button(205 + col * 310, Hs / 2 - 300 + Math.floor(i / 2) * 94, 290, 74, l.flag + '  ' + l.name, () => {
      select(l.code);
      change('menu');
    }, l === lang ? 'green' : 'blue', 28);
  });
}
function courses() {
  drawCover();
  v.box(360, Hs / 2, W, Hs, '#03182bcc', '', 0);
  v.text(t.courses, 360, 110, 54, '#ffe170');
  button(70, 50, 70, 58, '←', () => change('menu'), 'red', 34);
  toolbar(50);
  const top = 210,
    gap = Math.min(220, (Hs - 470) / 4);
  COURSES.forEach((co, i) => {
    const y = top + i * gap + 70,
      open = i < unlocked;
    const got = [...anchors].filter((a) => Math.floor(a / 9) === i).length;
    const best = bests['c' + i];
    if (open)
      button(360, y, 620, gap - 30, '', () => startCourse(i), ['green', 'blue', 'gold', 'dark'][i], 30);
    else v.box(360, y, 620, gap - 30, '#26323fcc', '#6a7a8a', 30);
    v.text((i + 1) + '. ' + t['c' + (i + 1)], 360, y - 22, 38, open ? '#fffcef' : '#9aa7b4', 560);
    v.text(
      open ? t.best + ' ' + (best == null ? '—' : fmt(best)) + '    ⚓ ' + got + '/9' : '🔒 ' + t.locked,
      360,
      y + 26,
      26,
      open ? '#ffe9a6' : '#9aa7b4',
      560,
    );
  });
  // top görünümü (altın çapalarla açılır)
  const sy = Hs - 130;
  v.box(360, sy, 620, 120, '#062441e0', '#ffdc85', 26);
  SKINS.forEach((sk, i) => {
    const x = 120 + i * 80,
      ok = anchors.size >= SKIN_NEED[i];
    const c = v.c;
    c.save();
    c.globalAlpha = ok ? 1 : 0.35;
    const gr = c.createRadialGradient(x - 8, sy - 10, 2, x, sy, 24);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.55, sk[0]);
    gr.addColorStop(1, sk[1]);
    c.fillStyle = gr;
    c.beginPath();
    c.arc(x, sy, 24, 0, 7);
    c.fill();
    if (sk[2]) {
      c.save();
      c.clip();
      c.strokeStyle = sk[2];
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(x - 30, sy + 20);
      c.lineTo(x + 30, sy - 20);
      c.stroke();
      c.restore();
    }
    if (i === skin) {
      c.strokeStyle = '#ffd84a';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(x, sy, 31, 0, 7);
      c.stroke();
    }
    c.restore();
    v.text(ok ? '' : '⚓' + SKIN_NEED[i], x, sy + 40, 18, '#ffe9a6');
    if (ok)
      buttons.push({
        x,
        y: sy,
        w: 70,
        h: 80,
        fn: () => {
          skin = i;
          save('skin', i);
        },
      });
  });
}
function hud() {
  const g = game,
    par = g.H.par;
  v.box(360, 52, 700, 92, '#052643e0', '#b4f8ff', 24);
  if(!window.Club?.enabled){button(56, 52, 66, 60, '', pause, 'blue');
  for (const x of [48, 64]) v.box(x, 52, 9, 26, 'white');}
  v.text(t.hole + ' ' + (g.hi + 1) + '/9', 230, 34, 30, 'white', 210);
  v.text(t.par + ' ' + par + '   ·   ' + t.strokes + ' ' + g.strokes, 230, 70, 26, '#ffe682', 230);
  const tot = total(g),
    best = bests['c' + g.ci];
  v.text(t.total + ' ' + fmt(tot), 470, 34, 28, tot <= 0 ? '#8dff7a' : '#ffb38a', 180);
  v.text(t.best + ' ' + (best == null ? '—' : fmt(best)), 470, 70, 22, 'white', 180);
  toolbar(140);
  // alt: Popeye ve "topa dön"
  const st = clock < g.pop.until ? g.pop.state : g.aim ? 'aim' : 'idle';
  if(!window.Club?.enabled)v.popeye(110, Hs - 120, g.superNext ? (st === 'idle' ? 'super' : st) : st, clock, g.superNext);
  v.smoke();
  if (g.superNext) {
    v.box(330, Hs - 70, 250, 56, '#006c43e8', '#adff76', 26);
    v.sprite('can', 230, Hs - 72, 40);
    v.text(t.super, 350, Hs - 69, 26, '#eaffdf', 190);
  }
  if (g.phase === 'aim' || g.phase === 'roll')
    button(640, Hs - 70, 120, 62, '⦿ ' + t.ball, () => {
      cam.manual = false;
      cam.z = g.zoom;
    }, 'dark', 24);
  if (g.ci === 0 && g.hi === 0 && g.strokes === 0 && g.phase === 'aim' && !g.aim) {
    v.box(320, 290, 560, 56, '#03274aeb', '', 20);
    v.text(t.hint, 320, 290, 27, '#fffdbb', 530);
    // topun yanında el işareti
    const [bx, by] = v.toScreen(g.ball.x, g.ball.y);
    const k = (clock % 1.6) / 1.6;
    v.text('👆', bx + 10, by + 40 + k * 90, 46);
  }
  if (g.phase === 'fly') v.text(t.hole + ' ' + (g.hi + 1) + '  ·  ' + t.par + ' ' + par, 360, Hs / 2 - 200, 58, '#ffe170');
  // ödüllü: cezasız tekrar (suya düşünce)
  if (g.offer && g.offer.until > clock && !g.free && g.phase === 'aim') {
    button(360, 190, 470, 70, (web ? '' : '▶ ' + t.ad + ' · ') + t.free, async () => {
      const ok = await ads.showRewarded();
      if (!ok) {
        error = clock + 2;
        return;
      }
      g.free = true;
      g.strokes = Math.max(0, g.strokes - 2);
      g.offer = null;
    }, 'gold', 28);
  }
  if (error > clock) v.text(t.error, 360, 250, 28, '#ff9684');
}
function limitPanel() {
  const g = game;
  modal(600, 420);
  v.text(t.limit, 360, Hs / 2 - 140, 48, '#ffdf61');
  if (!g.free)
    button(360, Hs / 2 - 30, 520, 80, (web ? '' : '▶ ' + t.ad + ' · ') + t.free, async () => {
      const ok = await ads.showRewarded();
      if (!ok) {
        error = clock + 2;
        return;
      }
      g.free = true;
      startHole(true);
      g.free = true;
    }, 'gold', 30);
  button(360, Hs / 2 + 90, 420, 74, t.next, () => finishHole(10, true), 'green', 32);
  if (error > clock) v.text(t.error, 360, Hs / 2 + 170, 28, '#ff9684');
}
function sunkPanel() {
  const g = game,
    k = Math.min(1, g.timer / 0.5);
  const big = 74 + Math.sin(clock * 6) * 3;
  v.text(g.result, 360, Hs / 2 - 250 - (1 - k) * 60, big, g.scores[g.hi] < g.H.par ? '#ffe14a' : '#ffffff', 660);
  if (g.timer < 1.2) return;
  const y = Hs - 330;
  v.box(360, y, 640, 250, '#082d50f0', '#ffdb8a', 30);
  v.text(t.hole + ' ' + (g.hi + 1) + '   ·   ' + t.par + ' ' + g.H.par + '   ·   ' + t.strokes + ' ' + g.scores[g.hi], 360, y - 80, 30, 'white', 600);
  button(360, y + 5, 460, 78, g.hi === 8 ? t.card : t.next, nextHole, 'green', 34);
  button(360, y + 85, 340, 56, t.retry, () => {
    g.scores[g.hi] = null;
    retryHole();
  }, 'blue', 26);
}
function pausePanel() {
  modal(560, 520);
  v.text(t.pause, 360, Hs / 2 - 180, 54, '#ffdf61');
  button(360, Hs / 2 - 60, 400, 84, t.resume, pause, 'green', 38);
  button(360, Hs / 2 + 50, 360, 66, t.retry, retryHole, 'blue', 28);
  button(360, Hs / 2 + 140, 360, 66, t.menu, () => change('menu'), 'blue', 28);
}
function card() {
  const g = game;
  drawCover();
  v.box(360, Hs / 2, W, Hs, '#03182bd8', '', 0);
  v.text(t.card, 360, 110, 54, '#ffe170');
  v.text(t['c' + (g.ci + 1)], 360, 170, 32, '#bfe9ff');
  const y0 = 240;
  v.box(360, y0 + 300, 640, 640, '#0b3a5ff0', '#ffdb8a', 24);
  v.text(t.hole, 170, y0 + 20, 26, '#ffe682', 150);
  v.text(t.par, 360, y0 + 20, 26, '#ffe682', 150);
  v.text(t.strokes, 550, y0 + 20, 26, '#ffe682', 150);
  let sp = 0,
    ss = 0;
  for (let i = 0; i < 9; i++) {
    const par = HOLES[g.ci * 9 + i].par,
      s = g.scores[i],
      y = y0 + 80 + i * 56;
    sp += par;
    ss += s;
    if (i % 2) v.box(360, y, 600, 50, '#ffffff12', '', 10);
    v.text(String(i + 1), 170, y, 28);
    v.text(String(par), 360, y, 28);
    v.text(String(s), 550, y, 30, s < par ? '#8dff7a' : s > par ? '#ffb38a' : 'white');
    if (anchors.has(g.ci * 9 + i)) v.text('⚓', 630, y, 22, '#ffd84a');
  }
  const yt = y0 + 80 + 9 * 56 + 10;
  v.box(360, yt, 600, 56, '#ffd84a30', '', 12);
  v.text(t.total, 170, yt, 30, '#ffe170');
  v.text(String(sp), 360, yt, 30);
  v.text(ss + '  (' + fmt(ss - sp) + ')', 550, yt, 32, ss <= sp ? '#8dff7a' : '#ffb38a');
  const by = Math.min(Hs - 220, yt + 110);
  if (g.ci < 3) {
    button(360, by, 600, 70, (web ? '' : '▶ ' + t.ad + ' · ') + t.spinStart, async () => {
      const ok = await ads.showRewardedInterstitial();
      if (!ok) {
        error = clock + 2;
        return;
      }
      startCourse(g.ci + 1, true);
    }, 'gold', 26);
    button(360, by + 90, 440, 74, t.nextCourse, () => startCourse(g.ci + 1), 'green', 32);
  } else button(360, by + 90, 440, 74, t.finish, () => change('menu'), 'green', 32);
  button(360, by + 170, 300, 56, t.menu, () => change('menu'), 'blue', 26);
  if (error > clock) v.text(t.error, 360, by - 50, 28, '#ff9684');
}
// ---------- döngü ----------
function update(dt) {
  const g = game;
  if (mode !== 'play') return;
  g.T += dt;
  if (web) keyboardAim(dt);
  if (g.phase === 'fly') {
    g.timer += dt;
    const k = Math.min(1, g.timer / 2.4),
      e = k * k * (3 - 2 * k);
    const [cx, cy] = g.H.cup,
      [tx, ty] = g.H.tee;
    cam.x = cx + (tx - cx) * e;
    cam.y = cy + (ty - 60 - cy) * e;
    cam.z = g.zoom;
    if (k >= 1) g.phase = 'aim';
  } else if (g.phase === 'kick') {
    if (g.kick.wait) g.kick.wait = g.kickReady === false;
    else if ((g.kick.t -= dt) <= 0) kickShot(g.kick.angle, g.kick.power);
  } else if (g.phase === 'roll') {
    acc += dt;
    while (acc >= C.step) {
      acc -= C.step;
      step(g.H, g.ball, g.T, C.step, events);
      if (!g.ball.moving) {
        acc = 0;
        settle();
        break;
      }
    }
    if (Math.random() < 0.6 && g.phase === 'roll') v.pushTrail(g.ball.x, g.ball.y);
  } else if (g.phase === 'water') {
    g.timer += dt;
    if (g.timer > 1) {
      g.ball.x = g.last[0];
      g.ball.y = g.last[1];
      g.ball.water = false;
      g.phase = 'aim';
      g.offer = { until: clock + 6 };
      if (g.strokes >= 10) limit();
    }
  } else if (g.phase === 'sunk') {
    g.timer += dt;
    g.ball.sunk = Math.min(1, (g.ball.sunk || 0) + dt * 4);
  }
  if (g.phase !== 'fly' && !cam.manual) focusBall();
  clampCam();
  v.fadeTrail(dt);
}
function tick(ms) {
  const dt = Math.min(0.05, ms / 1000);
  clock += dt;
  lowTime = Math.max(0, lowTime + (ms > 1000 / C.lowFPS ? dt : -dt * 0.4));
  if (lowTime > 2 && !v.low) v.low = true; // otomatik grafik düşürme (sonraki delikte statik katman da küçülür)
  update(dt);
  v.effects(dt);
  buttons.length = 0;
  v.c.direction = rtl ? 'rtl' : 'ltr';
  document.documentElement.lang = lang.code;
  if (mode === 'menu' || mode === 'language') {
    menu();
    if (mode === 'language') {
      buttons.length = 0;
      languages();
    }
  } else if (mode === 'courses') courses();
  else if (mode === 'card') card();
  else {
    v.camera(cam);
    if(window.Club?.enabled&&v.club3d){v.club3d.draw(game,cam,clock,v.c);v.c.save();v.c.setTransform(cam.z,0,0,cam.z,v.ox,v.oy);if(game.aim)v.aimLine(game);v.effects(0);v.c.restore();}else v.world(game, clock);
    hud();
    if (mode === 'pause') {
      buttons.length = 0;
      pausePanel();
    } else if (game.phase === 'sunk') sunkPanel();
    else if (game.phase === 'limit') {
      buttons.length = 0;
      limitPanel();
    }
  }
}
class Course extends Phaser.Scene {
  preload() {
    this.load.image('atlas', 'assets/atlas.webp');
    this.load.json('frames', 'assets/atlas.json');
    this.load.image('cover', 'assets/cover.webp');
    this.load.on('progress', (p) => {
      const el = document.getElementById('color');
      if (el) el.style.clipPath = 'inset(0 ' + (100 - p * 100) + '% 0 0)';
    });
  }
  create() {
    canvas = this.game.canvas;
    v = new View(canvas.getContext('2d'), this.textures.get('atlas').getSourceImage(), this.cache.json.get('frames'), W, Hs);
    cover = this.textures.get('cover').getSourceImage();
    this.game.events.on('postrender', () => tick(this.game.loop.delta));
    bind();
    if(window.Club?.enabled){
      window.Club.bind({sound:m=>{audio.mode=m;save('sound',m);if(audio.music)audio.music.gain.value=m?0:.22;if(audio.fx)audio.fx.gain.value=m===2?0:1;},unlock:()=>audio.init(),pause:()=>{if(mode==='play')pause()},resume:()=>{if(mode==='pause')pause()},status:()=>({sound:audio.mode,state:mode,three:!!v.club3d,outfit:v.club3d?.player?.outfit})});
      select(window.Club.settings.language==='tr'?'tr':'en');
      loadRig().then(()=>{v.club3d=new Golf3D(W,Hs,{pose:moverPose,moverGeom,zoneShape});startCourse(Math.max(0,Math.min(3,unlocked-1)));window.Club.ready()}).catch(e=>window.Club.error(e));
    }
    ads.init(audio);
    setTimeout(() => document.getElementById('load')?.remove(), 250);
  }
}
Promise.all([document.fonts.load('24px Lilita', 'POPEYE GOLF Ğ'), document.fonts.ready]).then(
  () =>
    new Phaser.Game({
      type: Phaser.CANVAS,
      width: W,
      height: Hs,
      scene: Course,
      audio: { noAudio: true },
      input: { keyboard: false, mouse: false, touch: false },
      fps: { target: C.fps },
      banner: false,
      transparent: true,
    }),
);
