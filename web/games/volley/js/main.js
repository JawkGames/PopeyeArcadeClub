import { Volley3D, loadRig } from "../../../club3d/world.js";
// Popeye Volley: akış, kontroller (düğme / dokunmatik takip, klavye), ekranlar, reklamlar.
import { C } from './config.js';
import { G, STEP, newWorld, step, matchPoint, resetServe } from './physics.js';
import { AI, LEVELS, mix } from './ai.js';
import { RIVALS, POPEYE, THEMES } from './rivals.js';
import { View, K, GY } from './view.js';
import { platform } from './platform.js';
import { LANGUAGES } from './languages.js';
import { t, lang, rtl, select } from './i18n.js';
import { read, save } from './save.js';
import { ads } from './ads.js';
import { audio } from './audio.js';
import { safeIndex,roundInfo,roundAI,SUITS,BALLS,SKILLS,progress,persist,selectedLook,selectedBall,gain,itemPurchase,skillPurchase,effects,dailyState,chest,adsFor,roundReward } from './progression.js';
import { extraWords } from './extra-i18n.js';

platform.applyBodyClass();
const web = !platform.isNativeApp();
const H = C.height;
// Ekran genişliği cihaz oranına göre (kenarda boşluk yerine sahne uzar)
const W = (() => {
  const a = innerWidth / innerHeight;
  return a > 1 ? Math.round(Math.min(1640, Math.max(1280, H * a))) : C.width;
})();
document.documentElement.style.setProperty('--ar', String(W / H));

let mode = 'menu',
  v,
  canvas,
  clock = 0,
  acc = 0,
  lowTime = 0,
  error = 0,
  game = null,
  demo = null;
const buttons = [];
const keys = new Set();
const pointers = new Map();
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// kayıtlar
let beaten = Math.min(Number.MAX_SAFE_INTEGER-1,safeIndex(+read('beaten', 0)));
let tourPage=Math.floor(beaten/RIVALS.length), shopTab='suit', shopPage=0, langBack='menu';
const tx=k=>extraWords(lang.code)[k]||k;
let wins = +read('wins', 0);
let ctrl = read('ctrl', 'buttons');
let tutorial = read('tut', '0') !== '1';
let pick2 = Math.min(RIVALS.length-1,safeIndex(+read('p2', 0)));
function change(m) {
  if(m==='menu'&&window.Club?.enabled&&window.Club.started){window.Club.exit();return;}
  mode = m;
  buttons.length = 0;
  error = 0;
  pointers.clear();
}
function levelOf(lv) {
  return lv < 0.5 ? mix(LEVELS.easy, LEVELS.medium, lv * 2) : mix(LEVELS.medium, LEVELS.hard, (lv - 0.5) * 2);
}
// ---------- maç ----------
function newGame(kind, ri, level, levelKey) {
  const R = kind==='tour'?roundInfo(ri):RIVALS[ri];
  const perks=['1p','tour'].includes(kind)?effects():{speed:0,jump:0,spin:0};
  const g = {
    kind, // '1p' | 'tour' | '2p' | 'demo'
    ri,
    round:kind==='tour'?ri:null,
    level,
    perks,
    award:0, doubled:false, settled:false,
    levelKey,
    looks: [kind==='demo'?POPEYE:selectedLook(), R.look],
    ballFrame:kind==='demo'?'ball':selectedBall(),
    names: ['Popeye', R.name],
    theme: kind === '2p' ? 3 : R.theme,
    w: newWorld(Math.random() < 0.5 ? -1 : 1),
    ai: [kind === 'demo' ? new AI(0, LEVELS.medium) : null, kind === '2p' ? null : new AI(1, level)],
    meter: [perks.spin, 0],
    mood: [
      { m: 'happy', until: 0 },
      { m: 'happy', until: 0 },
    ],
    jumpAt: [-9, -9],
    adSpin: false,
    secondUsed: false,
    hint: tutorial && kind !== 'demo' ? clock + 6 : 0,
    mpShown: -1,
  };
  if(kind==='tour') {g.w.target=R.target;g.w.cap=R.target+4;}
  g.w.timer = kind === 'demo' ? 0 : -1.2;
  return g;
}
function startGame(kind, ri, level, levelKey) {
  game = newGame(kind, ri, level ?? (kind==='tour'?roundAI(roundInfo(ri).lv):levelOf(RIVALS[ri].lv)), levelKey);
  acc = 0;
  v.clear();
  change('play');
}
function human(i) {
  return game && game.kind !== 'demo' && (i === 0 || game.kind === '2p');
}
function label(txt, col = '#fff6b0', size = 64, y = H * 0.3, x = W / 2) {
  v.add('label', x, y, 0, -26, 1.7, [txt, col, size]);
}
function events(g, e, d) {
  const quiet = g.kind === 'demo';
  const vol = quiet ? 0.35 : 1;
  const b = g.w.ball;
  if (e === 'hit') {
    const bx = v.sx(b.x),
      by = v.sy(b.y);
    if (d.sup) {
      audio.play('whoosh', vol, 0.9);
      audio.play('spike', vol);
      v.burst('fire', bx, by, 24, 300, 0.6);
      v.shake = 0.35;
      if (!quiet) label(t.super, '#ffb347', 52, by - 60, bx);
      navigator.vibrate?.(50);
    } else if (d.spike) {
      audio.play('spike', vol, 0.95 + Math.random() * 0.1);
      v.burst('star', bx, by, 8, 220, 0.5);
      v.shake = 0.18;
      if (!quiet) label(t.spike, '#fff3a0', 40, by - 50, bx);
      if (human(d.i)) navigator.vibrate?.(25);
    } else {
      audio.play('hit', vol * clamp(d.v / 900, 0.35, 1), 0.9 + Math.random() * 0.25);
      v.burst('star', bx, by, 3, 120, 0.35);
    }
  } else if (e === 'net') {
    if (d.v > 120) audio.play('net', vol * 0.7);
  } else if (e === 'wall') audio.play('net', vol * 0.4, 1.3);
  else if (e === 'jump') {
    audio.play('whoosh', vol * 0.18, 1.7);
    v.sand(d.p.x, 6);
  } else if (e === 'land') {
    audio.play('thud', vol * 0.25, 1.4);
    v.sand(d.p.x, 5);
  } else if (e === 'serve') {
    if (!quiet) audio.whistle();
  } else if (e === 'point') {
    const i = d.i,
      w = g.w;
    v.sand(b.x, 18);
    audio.play('thud', vol * 0.8);
    g.mood[i] = { m: 'win', until: clock + 1.5 };
    g.mood[1 - i] = { m: 'sad', until: clock + 1.5 };
    if (quiet) return;
    if (d.reason === 'touches') label(t.touches, '#ffb38a', 46, H * 0.26);
    const mine = g.kind === '2p' || i === 0;
    audio.play(mine ? 'point' : 'lose', 0.9);
    if (human(i)) g.meter[i] = Math.min(3, g.meter[i] + 1);
    if (!d.over) {
      const mp = matchPoint(w);
      if (mp >= 0 && g.mpShown !== w.score[0] * 100 + w.score[1]) {
        g.mpShown = w.score[0] * 100 + w.score[1];
        label(t.matchPoint, '#ffe14a', 56, H * 0.36);
      }
    } else audio.whistle(0.6, 0.25);
  }
}
function inputFor(g, i) {
  const w = g.w,
    p = w.players[i];
  if (g.ai[i]) return g.ai[i].think(w, STEP);
  const inp = { move: 0, jump: clock - g.jumpAt[i] < 0.12, speed:i===0?1+g.perks.speed:1, jumpPow:i===0?1+g.perks.jump:1 };
  // klavye
  if (web) {
    const two = g.kind === '2p';
    const L = i === 0 ? ['KeyA', 'KeyD'] : ['ArrowLeft', 'ArrowRight'];
    let mv = keys.has(L[1]) - keys.has(L[0]);
    if (!two && i === 0) mv += keys.has('ArrowRight') - keys.has('ArrowLeft');
    if (mv) inp.move = clamp(mv, -1, 1);
  }
  // dokunmatik
  for (const q of pointers.values()) {
    if (q.p !== i) continue;
    if (q.role === 'left') inp.move = -1;
    else if (q.role === 'right') inp.move = 1;
    else if (q.role === 'follow') inp.target = clamp((q.x - W / 2) / K, p.side < 0 ? -G.WALL : 0, p.side < 0 ? 0 : G.WALL);
  }
  return inp;
}
function jumpPress(i) {
  if (game) game.jumpAt[i] = clock;
}
function eatSpinach(i, free = false) {
  const g = game;
  if (!g || g.w.players[i].superArmed) return;
  if (!free && g.meter[i] < 3) return;
  if (!free) g.meter[i] = 0;
  const p = g.w.players[i];
  p.superArmed = true;
  audio.play('pickup');
  label(t.super, '#8dff7a', 50, H * 0.42, v.sx(p.x));
  v.burst('spark', v.sx(p.x), v.sy(p.y + 140), 20, 260, 0.8);
}
async function adSpinach() {
  const g=game;if(!g||g.adSpin||g.kind==='2p'||g.w.players[0].superArmed||ads.busy)return;
  const ok = await ads.showRewarded();
  if (!ok) {
    error = clock + 2;
    return;
  }
  if(game!==g||!['play','pause'].includes(mode))return;
  g.adSpin = true;
  eatSpinach(0, true);
}
function simulate(g, dt) {
  g.acc = (g.acc || 0) + dt;
  let n = 0;
  while (g.acc >= STEP && n < 12) {
    g.acc -= STEP;
    n++;
    const inp = [inputFor(g, 0), inputFor(g, 1)];
    step(g.w, STEP, inp, (e, d) => events(g, e, d));
    if (g.w.phase === 'over') break;
  }
  if (n >= 12) g.acc = 0;
}
function endGame() {
  const g = game,
    w = g.w;
  g.won = w.winner === 0;
  g.champion = false;
  if (g.kind !== '2p' && g.won && !g.settled) {
    g.settled=true;
    wins++; save('wins', wins);
    g.award=roundReward(g.ri,true,g.kind); gain(progress,g.award);persist();
    if (g.kind==='tour' && g.ri===beaten) {
      beaten=Math.min(Number.MAX_SAFE_INTEGER-1,beaten+1); save('beaten',beaten);
      tourPage=Math.floor(beaten/RIVALS.length);
      if ((g.ri+1)%RIVALS.length===0) g.champion=true;
    }
  }
  if (tutorial) {
    tutorial = false;
    save('tut', '1');
  }
  const happy = g.kind === '2p' || g.won;
  audio.play(happy ? 'win' : 'miss');
  if (happy) {
    audio.play('popper');
    audio.play('applause', 0.8);
    v.burst('confetti', W / 2, H * 0.3, g.champion ? 120 : 60, 520, 2.6);
  }
  change('result');
}
// kaybedilen maçta ikinci şans (ödüllü geçiş): rakibin skoru 3 geri, servis bizde, maç sürer
async function secondChance() {
  const g = game;if(!g||mode!=='result'||g.won||g.secondUsed||g.kind==='2p'||ads.busy)return;
  const ok = await ads.showRewardedInterstitial();
  if (!ok) {
    error = clock + 2;
    return;
  }
  if(game!==g||mode!=='result')return;
  const w = g.w;
  g.secondUsed = true;
  w.score[1] = Math.max(0, w.score[1] - 3);
  w.winner = -1;
  w.server = -1;
  resetServe(w);
  w.timer = -1.2;
  g.acc = 0;
  change('play');
}
// ---------- girdi ----------
function pt(e) {
  const b = canvas.getBoundingClientRect();
  return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H];
}
function hitButton(x, y) {
  return buttons.findLast((b) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2);
}
// 1P düğme bölgeleri (sol alt ◀ ▶, sağ alt zıpla)
const PAD = { lx: 110, rx: 294, y: H - 88, jy: H - 92 };
const jumpX = () => W - 120;
function zone(x, y) {
  if (y > H - 250 && x < 410) return x < (PAD.lx + PAD.rx) / 2 ? 'left' : 'right';
  if (y > H - 255 && x > W - 225) return 'jump';
  return null;
}
function touchMode() {
  return game && (game.kind === '2p' || ctrl === 'touch');
}
function bind() {
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    e.preventDefault();
    if (ads.busy) return;
    audio.init();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
    const [x, y] = pt(e);
    const b = hitButton(x, y);
    if (b) {
      audio.play('click');
      b.fn();
      return;
    }
    if (mode !== 'play' || !game) return;
    if (touchMode()) {
      const p = game.kind === '2p' ? (x < W / 2 ? 0 : 1) : 0;
      const has = [...pointers.values()].some((q) => q.p === p && q.role === 'follow');
      if (has) {
        jumpPress(p);
        pointers.set(e.pointerId, { p, role: 'extra', x, y });
      } else pointers.set(e.pointerId, { p, role: 'follow', x, y, ay: y, t: clock, sx: x });
    } else {
      const z = zone(x, y);
      if (z === 'jump') jumpPress(0);
      pointers.set(e.pointerId, { p: 0, role: z === 'jump' ? 'extra' : z, x, y });
    }
  };
  canvas.onpointermove = (e) => {
    const q = pointers.get(e.pointerId);
    if (!q || mode !== 'play') return;
    const [x, y] = pt(e);
    q.x = x;
    q.y = y;
    if (q.role === 'follow') {
      if (y - q.ay < -42) {
        jumpPress(q.p);
        q.ay = y;
      } else if (y > q.ay) q.ay = y;
    } else if (q.role === 'left' || q.role === 'right') {
      const z = zone(x, y);
      if (z === 'left' || z === 'right') q.role = z;
    }
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    const q = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (!q || mode !== 'play' || e.type !== 'pointerup') return;
    // kısa dokunuş = zıpla (dokunmatik mod)
    if (q.role === 'follow' && clock - q.t < 0.2 && Math.abs(q.x - q.sx) < 24) jumpPress(q.p);
  };
  if (web) {
    window.onkeydown = (e) => {
      if (ads.busy) return;
      audio.init();
      keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'KeyP' && (mode === 'play' || mode === 'pause')) pause();
      if (e.code === 'KeyO') full();
      if (e.code === 'Escape') back();
      if (mode !== 'play' || !game) return;
      const two = game.kind === '2p';
      if (e.code === 'KeyW' || (!two && (e.code === 'ArrowUp' || e.code === 'Space'))) jumpPress(0);
      if (two && e.code === 'ArrowUp') jumpPress(1);
      if (e.code === 'KeyS' || (!two && e.code === 'ArrowDown')) eatSpinach(0);
      if (two && e.code === 'ArrowDown') eatSpinach(1);
    };
    window.onkeyup = (e) => keys.delete(e.code);
  }
  const background = () => {
    pointers.clear();
    keys.clear();
    if (mode === 'play'&&!ads.busy&&(!window.Club?.enabled||document.hidden||!window.parent.document.hasFocus())) change('pause');
    audio.block('background',true);
  };
  window.addEventListener('blur', background);
  window.addEventListener('focus',()=>{if(!document.hidden)audio.block('background',false)});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) background();
    else audio.block('background',false);
  });
}
function pause() {
  if (mode === 'play') change('pause');
  else if (mode === 'pause') change('play');
}
function back() {
  if (ads.busy) return true;
  if (mode === 'menu') return false;
  if (mode === 'play' || mode === 'pause') pause();
  else if (mode === 'result') leave(() => change('menu'));
  else if(mode==='language')change(langBack);
  else change('menu');
  return true;
}
window.volleyBack = back;
// sonuç ekranından çıkarken geçiş reklamı (bekleme süresine uyar)
async function leave(fn) {
  if (mode === 'result' && game?.kind!=='2p' && wins>=2) await ads.maybeInterstitial();
  fn();
}
async function full() {
  try {
    if (document.fullscreenElement) {
      screen.orientation?.unlock?.();
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
      await screen.orientation?.lock?.('landscape');
    }
  } catch {}
}
// Test kancası (yalnız tarayıcı sürümü; tools/smoke.mjs kullanır)
if (web)
  window.__volley = {
    get game() {
      return game;
    },
    get mode() {
      return mode;
    },
    startGame,
    change,
    endGame,
    pause,
    eatSpinach,
    tick: (ms) => tick(ms),
    progress, get beaten(){return beaten;}, get buttons(){return buttons;},
  };
// ---------- arayüz ----------
function button(x, y, w, h, label, fn, tone = 'blue', size = 30) {
  const [fill, border, shadow] = {
    gold: ['#f5ab18', '#ffef8b', '#9f5610'],
    green: ['#27ad58', '#b1ffac', '#075c50'],
    red: ['#e35441', '#ffbd91', '#9c3433'],
    dark: ['#174c6d', '#87c8d7', '#092d48'],
  }[tone] || ['#168fd2', '#92e4ff', '#074d88'];
  const r = Math.min(34, Math.min(w, h) * 0.36);
  v.box(x, y + 5, w + 4, h + 4, shadow, '#0b314a', r);
  v.box(x, y, w, h, fill, border, r);
  v.box(x, y - h * 0.31, w * 0.78, 3, '#ffffff82');
  if (label) v.text(label, x, y + 1, size, '#fffcef', w - 16);
  buttons.push({ x, y, w, h: h + 6, fn });
}
function openLanguage(from){langBack=from;change('language');}
function toolbar(y) {if(window.Club?.enabled)return;
  button(W-48,y,68,58,['🔊','♪','×'][audio.mode],()=>audio.cycle(),'blue',32);
  if (audio.mode === 1) v.box(W-48,y,40,4,'#ff6a5a','',2);
  if(web) button(W-48,y+68,68,58,'⛶',full,'blue',32);
  if(!['play','pause','result','language'].includes(mode))button(W-125,y,70,58,'🌐',()=>openLanguage(mode),'blue',28);
}
function modal(w,h,y=H/2) {
  v.box(W/2,H/2,W,H,'#0c2f468a','',0);
  v.box(W/2,y+8,w,h,'#0b3454','#e8a947',32);
  v.box(W/2,y,w,h,'#fff0ce','#19496a',32);
  v.box(W/2,y-h/2+14,w-36,5,'#ffffffa0','',4);
}
function wallet(x,y){v.box(x,y,178,48,'#123d5b','#ffe79f',24);v.text('◉ '+progress.coins,x,y+1,26,'#ffe990',160);}
function adText(){return ads.webTest?'TEST · '+t.ad:t.ad;}
async function reward(fn){if(ads.busy)return false;const ok=await ads.showRewarded();if(ok){fn();return true;}error=clock+2;return false;}
function drawGame(g) {
  if(window.Club?.enabled&&v.club3d){v.club3d.draw(g,clock,v.c);return;}
  const c = v.c;
  c.save();
  if (v.shake > 0) c.translate((Math.random() - 0.5) * v.shake * 30, (Math.random() - 0.5) * v.shake * 20);
  v.scene(g.theme, clock);
  const w = g.w,
    b = w.ball;
  for (let i = 0; i < 2; i++) {
    const p = w.players[i],
      md = g.mood[i],
      m = clock < md.until ? md.m : 'happy';
    const dx = b.x - p.x,
      dy = b.y - (p.y + G.P_HEAD);
    const reach = w.phase === 'rally' && b.touchSide === p.side && Math.abs(dx) < 230 && dy > -40 ? clamp(1 - Math.hypot(dx, dy) / 260, 0, 1) : 0;
    if (p.superArmed) v.glow(v.sx(p.x), v.sy(p.y + 110), 120, 'rgba(140,255,110,0.4)');
    v.player(p, g.looks[i], { mood: m, reach, now: clock });
  }
  v.net(clock);
  v.ball(b, clock,g.ballFrame);
  c.restore();
}
function hud(g) {
  const w = g.w,
    cx = W / 2;
  // skor tabelası
  v.box(cx,44,520,72,'#123e5df4','#ffe5a0',20);
  v.text(String(w.score[0]), cx - 52, 44, 50, '#ffe778');
  v.text(String(w.score[1]), cx + 52, 44, 50, '#ffe778');
  v.text('—', cx, 44, 30, '#ffffff90');
  v.text(g.names[0], cx - 165, 32, 26, 'white', 160);
  v.text(g.names[1], cx + 165, 32, 26, 'white', 160);
  // dokunuş noktaları ve servis topu
  const b = w.ball;
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      x0 = cx + s * 165;
    for (let k = 0; k < 3; k++) {
      const on = b.touchSide === s && b.touches > k && w.phase === 'rally';
      v.box(x0 + (k - 1) * 22, 62, 14, 14, on ? (b.touches >= 3 ? '#ff6a5a' : '#8fe0ff') : '#ffffff28', '', 7);
    }
    if (w.server === s) v.sprite('ball', cx + s * 280, 44, 30);
  }
  if (g.kind === 'tour') v.text(t.round.replace('{n}',g.ri+1)+'  ·  '+g.w.target+' ★',cx,100,24,'#ffe9c4');
  else if (g.kind === '1p' && g.levelKey) v.text(t[g.levelKey], cx, 100, 24, '#ffe9c4');
  if(!window.Club?.enabled){button(54, 44, 62, 56, '', pause, 'blue');
  for (const x of [46, 62]) v.box(x, 44, 9, 26, 'white');}
  toolbar(44);
  // kontroller
  const c = v.c;
  if (g.kind === '2p' || ctrl === 'touch') {
    if (g.kind === '2p') {
      c.fillStyle = 'rgba(255,255,255,0.25)';
      c.fillRect(W / 2 - 1, H - 100, 2, 100);
    }
    for (const q of pointers.values())
      if (q.role === 'follow') {
        c.strokeStyle = 'rgba(255,255,255,0.6)';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(q.x, q.y, 38, 0, Math.PI * 2);
        c.stroke();
      }
  } else {
    const held = (r) => [...pointers.values()].some((q) => q.role === r) || (r === 'left' ? keys.has('ArrowLeft') || keys.has('KeyA') : keys.has('ArrowRight') || keys.has('KeyD'));
    for (const [r, x, s] of [
      ['left', PAD.lx, '◀'],
      ['right', PAD.rx, '▶'],
    ]) {
      v.box(x,PAD.y,160,130,held(r)?'#1c9ce9dd':'#155478b0','#d9f8ff',30);
      v.text(s, x, PAD.y + 2, 54, '#fffcef');
    }
    const jx = jumpX(),
      jp = clock - g.jumpAt[0] < 0.15;
    c.fillStyle = jp ? '#f8b42cdd' : '#188858ba';
    c.strokeStyle = '#dfffcd';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(jx, PAD.jy, 72, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    v.text('⤒', jx, PAD.jy + 2, 64, '#fffcef');
  }
  // ıspanak
  for (let i = 0; i < 2; i++) {
    if (!human(i)) continue;
    const two = g.kind === '2p',
      mx = two ? (i ? W - 220 : 220) : 150,
      my = two ? 44 : 128;
    const p = w.players[i];
    if (p.superArmed) {
      v.box(mx, my, 190, 58, '#006c43e8', '#adff76', 26);
      v.sprite('can', mx - 64, my - 2, 38);
      v.text(t.super, mx + 18, my + 2, 22, '#eaffdf', 120);
    } else if (g.meter[i] >= 3) {
      const k = 1 + Math.sin(clock * 7) * 0.05;
      button(mx, my, 190 * k, 62 * k, '', () => eatSpinach(i), 'green');
      v.sprite('can', mx - 64, my - 2, 42);
      v.text(t.ready, mx + 20, my + 2, 20, '#eaffdf', 122);
    } else {
      v.box(mx, my, 190, 56, '#140a05c0', '#ffd68a80', 24);
      v.text(t.spinach, mx, my - 14, 18, '#cfffbf', 170);
      for (let k = 0; k < 3; k++) {
        v.box(mx - 54 + k * 54, my + 10, 44, 14, '#ffffff20', '', 7);
        if (g.meter[i] > k) v.box(mx - 54 + k * 54, my + 10, 44, 14, '#57d84a', '', 7);
      }
      if(!two&&!g.adSpin)button(mx,my+58,215,48,'▶ '+t.getSpin,adSpinach,'gold',20);
    }
  }
  if (g.hint > clock) {
    v.box(W / 2, 170, 780, 104, '#140a05e0', '#ffd68a', 22);
    v.text(t.hintHit, W / 2, 148, 30, '#fffdbb', 740);
    v.text(g.kind === '2p' || ctrl === 'touch' ? t.hintTouch : t.hintMove, W / 2, 190, 24, '#bfe9ff', 740);
  }
  if (w.phase === 'serve' && w.timer < 0.9 && w.timer > -0.3 && w.rally === 0) v.text(t.serve, W / 2, H * 0.4, 60 + Math.sin(clock * 10) * 3, '#ffffff');
  if (error > clock) v.text(t.error, W / 2, H * 0.5, 30, '#ff9684');
}
// menü ve seçim ekranları için duran karakter (ayakları x,y'de, s ölçek)
function drawLook(L, x, y, s, mood = 'happy', face = L.popeye ? 1 : -1) {
  const p = { x: 0, y: 0, vx: 0, vy: 0, ground: true, face, run: 0, land: 0 };
  const c = v.c;
  c.save();
  c.translate(x - v.sx(0) * s, y - GY * s);
  c.scale(s, s);
  v.player(p, L, { mood, reach: 0, now: clock });
  c.restore();
}
function menu() {
  // Live demo remains visible and the menu shows the equipped sailor, rather than a fixed cover.
  if(!demo||demo.w.phase==='over')demo=newGame('demo',Math.floor(Math.random()*RIVALS.length),LEVELS.medium);
  simulate(demo,v.dt||.016);drawGame(demo);
  v.box(W/2,H/2,W,H,'#073f6738','',0);
  const lx=(W-520)*.47;
  v.sprite('logo',lx,132,440);
  drawLook(selectedLook(),lx,506,1.8,'win');
  wallet(112,44);
  v.box(lx,580,420,64,'#123d5be0','#ffe59d',22);
  v.text(t.winsLabel+' '+wins+'  •  '+t.round.replace('{n}',beaten+1),lx,580,25,'#fff1ba',400);
  const x=W-306,y=H/2;
  v.box(x,y+12,460,600,'#0c3351','#e2aa45',34);
  v.box(x,y,450,594,'#fff1d5','#173e5b',32);
  v.text(tx('voyage'),x,103,36,'#fce4a0',410);
  button(x,177,398,74,t.quick,()=>change('quick'),'green',36);
  button(x,260,398,70,'🏆 '+t.tour,()=>{tourPage=Math.floor(beaten/RIVALS.length);change('tour')},'gold',31);
  button(x,337,398,62,'👥 '+t.twoP,()=>change('two'),'blue',29);
  button(x-102,410,194,62,tx('wardrobe'),()=>{shopTab='suit';shopPage=0;change('shop')},'blue',25);
  button(x+102,410,194,62,tx('skills'),()=>{shopTab='skill';change('shop')},'blue',25);
  button(x,487,398,62,'🎁 '+tx('daily'),()=>change('daily'),'gold',27);
  button(x-102,560,194,60,'🌐 '+lang.name,()=>openLanguage('menu'),'dark',22);
  button(x+102,560,194,60,ctrl==='touch'?t.touch:t.buttons,()=>{ctrl=ctrl==='touch'?'buttons':'touch';save('ctrl',ctrl);},'dark',22);
  toolbar(44);
  v.text('v'+C.surum,60,H-24,20,'#ffffffcc');
  if(web)v.text('A D W · ← → ↑ · S ↓ · P · O ⛶',lx,H-24,18,'#ffe9c4',520);
  if(ads.privacyRequired)button(lx,H-80,160,50,'🔒 Privacy',()=>ads.privacy(),'dark',20);
}
function languages() {
  modal(840, 620);
  v.text(t.language, W / 2, H / 2 - 262, 46, '#ffe170');
  button(W / 2 + 380, H / 2 - 270, 60, 55, '×', () => change(langBack), 'red', 36);
  LANGUAGES.forEach((l, i) => {
    const col = rtl ? 3 - (i % 4) : i % 4,
      row = Math.floor(i / 4);
    button(W / 2 - 303 + col * 202, H / 2 - 170 + row * 100, 188, 78, l.flag + ' ' + l.name, () => {
      select(l.code);
      change(langBack);
    }, l === lang ? 'green' : 'blue', 22);
  });
}
function backBar(title) {
  v.c.drawImage(v.background(1), 0, 0);
  v.box(W/2,H/2,W,H,'#103f5da4','',0);
  v.text(title, W / 2, 60, 50, '#ffe170');
  button(64, 50, 74, 58, '←', () => change('menu'), 'red', 34);
  toolbar(44);
  wallet(265,50);
}
function quick() {
  backBar(t.quick);
  v.text(t.level, W / 2, 140, 30, '#ffe9c4');
  ['easy', 'medium', 'hard'].forEach((k, i) => {
    const x = W / 2 + (i - 1) * 330,
      ri = [0, 2, 4][i];
    drawLook(RIVALS[ri].look, x, 470, 1.25);
    v.text('★'.repeat(i + 1), x, 500, 30, '#ffd84a');
    button(x, 580, 280, 84, t[k], () => startGame('1p', i < 2 && Math.random() < 0.5 ? ri + 1 : ri, LEVELS[k], k), ['green', 'gold', 'red'][i], 36);
  });
}
function tour(){
  backBar('🏆 '+t.tour);
  const n=RIVALS.length,gap=Math.min(244,(W-100)/n);
  v.text(tx('circuit')+' '+(tourPage+1)+'  ·  ∞',W/2,125,28,'#fff4c5');
  for(let i=0;i<n;i++){
    const stage=tourPage*n+i,R=roundInfo(stage),x=W/2+(i-(n-1)/2)*gap,y=392,open=stage<=beaten,done=stage<beaten;
    if(open)button(x,y,gap-24,404,'',()=>startGame('tour',stage),done?'green':'gold');
    else v.box(x,y,gap-24,404,'#203b50','#8eb9c6',30);
    v.c.save();if(!open)v.c.globalAlpha=.44;
    drawLook(R.look,x,y+92,1.05);v.c.restore();
    v.text(t.round.replace('{n}',stage+1),x,y-175,24,'#fff3c4',gap-36);
    v.text(R.name,x,y+126,26,'#fffcef',gap-36);
    v.text('★'.repeat(1+Math.round(Math.min(1,R.lv)*4)),x,y+165,21,'#ffe14a');
    if(done)v.text('✔',x+gap/2-40,y-162,32,'#b9ff87');
    if(!open)v.text('🔒',x,y-40,48,'#fff');
  }
  if(tourPage>0)button(W/2-314,H-60,120,68,'◀',()=>tourPage--,'blue',35);
  button(W/2,H-60,390,70,tx('current')+' '+(beaten+1),()=>{tourPage=Math.floor(beaten/n);startGame('tour',beaten)},'green',28);
  if(tourPage<Math.floor(beaten/n))button(W/2+314,H-60,120,68,'▶',()=>tourPage++,'blue',35);
}
function shop(){
  backBar(shopTab==='skill'?tx('skills'):tx('wardrobe'));
  const tabs=['suit','ball','skill'];
  tabs.forEach((k,i)=>button(W/2+(i-1)*245,135,226,58,tx(k),()=>{shopTab=k;shopPage=0;},shopTab===k?'green':'blue',26));
  if(shopTab==='skill'){
    SKILLS.forEach((q,i)=>{
      const x=W/2+(i-1)*360,y=373,lv=progress.skills[q.id]||0,cost=q.costs[lv];
      v.box(x,y,328,390,'#fff0ce','#164d6a',24);
      v.text(q.symbol,x,y-120,68,'#ffd453');v.text(tx(q.id),x,y-59,33,'#fff7d7',310);
      v.text(tx('level')+' '+lv+' / '+q.costs.length,x,y-12,26,'#ffe5a0');
      if(cost){button(x,y+63,277,60,'◉ '+cost,()=>{if(skillPurchase(progress,q.id)){persist();audio.play('pickup')}else error=clock+2},'gold',29);
        button(x,y+133,277,60,'▶ '+adText()+' '+(progress.skillAds[q.id]||0)+'/3',()=>reward(()=>{skillPurchase(progress,q.id,true);persist()}),'blue',22);
      }else v.text(tx('max'),x,y+100,30,'#c4ff92');
    });
  }else{
    const arr=shopTab==='suit'?SUITS:BALLS,cols=4,from=shopPage*cols;
    for(let i=from;i<Math.min(arr.length,from+cols);i++){
      const item=arr[i],col=i-from,x=W/2+(col-1.5)*Math.min(294,(W-100)/4),y=390;
      const own=progress.owned[shopTab].includes(i),active=progress.equipped[shopTab]===i;
      const cardW=Math.min(270,(W-120)/4);
      v.box(x,y,cardW,420,'#ffefd1','#194e6a',25);
      if(shopTab==='suit'){
        const [shirt,collar,pants,shoe]=item.colors;
        drawLook({...POPEYE,shirt,collar,pants,shoe},x,y+25,1.3);
      }else v.sprite(v.frames[item.frame]?item.frame:'ball',x,y-52,128);
      v.text(item.name,x,y-170,28,'#fff3bf',cardW-20);
      if(own)button(x,y+112,cardW-22,62,active?tx('equipped'):tx('equip'),()=>{itemPurchase(progress,shopTab,i);persist()},active?'green':'blue',24);
      else{
        button(x,y+90,cardW-22,55,'◉ '+item.cost,()=>{if(itemPurchase(progress,shopTab,i)){persist();audio.play('pickup')}else error=clock+2},'gold',26);
        const k=shopTab+':'+i, kind=shopTab;
        button(x,y+152,cardW-22,55,'▶ '+adText()+' '+(progress.watches[k]||0)+'/'+adsFor(item.cost),()=>reward(()=>{itemPurchase(progress,kind,i,true);persist()}),'blue',19);
      }
    }
    if(shopPage>0)button(W/2-150,H-55,128,60,'◀',()=>shopPage--,'blue',32);
    if(from+cols<arr.length)button(W/2+150,H-55,128,60,'▶',()=>shopPage++,'blue',32);
  }
  if(error>clock)v.text(tx('tryAgain'),W/2,H-26,24,'#ffe1b4',750);
}
function daily(){
  backBar(tx('daily'));
  const d=dailyState(progress),x=W/2,y=H/2;
  v.box(x,y,720,440,'#fff0ce','#19496a',32);
  v.text('🎁',x,y-140,85,'#ffcd62');v.text(tx('dailyDesc'),x,y-56,30,'#ffffff',650);
  button(x,y+30,540,78,d.free?tx('claimed'):'◉ 100 · '+tx('claim'),()=>{if(chest(progress)){persist();audio.play('pickup')}},d.free?'dark':'green',29);
  button(x,y+124,540,78,d.ads>=3?tx('claimed'):'▶ '+adText()+'  ·  ◉ 150 ('+d.ads+'/3)',()=>{if(d.ads<3)reward(()=>{chest(progress,true);persist()})},d.ads>=3?'dark':'gold',25);
  if(error>clock)v.text(tx('tryAgain'),x,y+194,24,'#ffe1b4',650);
}
function two() {
  backBar('👥 ' + t.twoP);
  v.text(t.choose, W / 2, 130, 30, '#ffe9c4');
  drawLook(selectedLook(), W / 2 - 300, 470, 1.5);
  v.text('Popeye', W / 2 - 300, 510, 34, 'white');
  v.text('P1', W / 2 - 300, 550, 24, '#8fe0ff');
  v.text('VS', W / 2, 360, 70, '#ffe14a');
  const R = RIVALS[pick2];
  drawLook(R.look, W / 2 + 300, 470, 1.5);
  v.text(R.name, W / 2 + 300, 510, 34, 'white');
  v.text('P2', W / 2 + 300, 550, 24, '#ff9f8f');
  button(W / 2 + 130, 330, 70, 90, '◀', () => {
    pick2 = (pick2 + RIVALS.length - 1) % RIVALS.length;
    save('p2', pick2);
  }, 'dark', 40);
  button(W / 2 + 470, 330, 70, 90, '▶', () => {
    pick2 = (pick2 + 1) % RIVALS.length;
    save('p2', pick2);
  }, 'dark', 40);
  button(W / 2, H - 90, 360, 84, t.play.toLocaleUpperCase(lang.code), () => startGame('2p', pick2), 'green', 44);
  v.text(t.hintTouch, W / 2, H - 28, 20, '#bfe9ff', W - 120);
}
function pausePanel() {
  modal(590, 510);
  v.text(t.pause, W / 2, H / 2 - 170, 52, '#ffdf61');
  button(W / 2, H / 2 - 70, 400, 80, t.resume, pause, 'green', 36);
  if (game.kind !== '2p')
    button(W / 2, H / 2 + 25, 400, 60, t.controls + ': ' + (ctrl === 'touch' ? t.touch : t.buttons), () => {
      ctrl = ctrl === 'touch' ? 'buttons' : 'touch';
      save('ctrl', ctrl);
    }, 'dark', 24);
  button(W/2,H/2+108,396,58,'🌐 '+lang.name,()=>openLanguage('pause'),'blue',24);
  button(W/2,H/2+183,396,58,t.menu,()=>change('menu'),'red',28);
}
function result() {
  const g = game,
    w = g.w;
  drawGame(g);
  v.box(W/2,H/2,W,H,'#0d2f4bc2','',0);
  const happy = g.kind === '2p' || g.won;
  let title = g.kind === '2p' ? t.wins.replace('{p}', g.names[w.winner]) : g.won ? t.youWin : t.youLose;
  if (g.champion) title = t.champion;
  v.text(title, W / 2, 90, 66 + Math.sin(clock * 4) * 2, happy ? '#ffe14a' : '#ffb38a');
  if (g.champion) v.text(tx('circuit')+' '+Math.ceil((g.ri+1)/RIVALS.length)+' ✔', W/2,150,32,'#fff3c4');
  // kazanan sevinir
  if(!window.Club?.enabled){if (w.winner === 0) drawLook(g.looks[0],W*.18,H*.78,1.7,'win');
  else drawLook(g.looks[1], W * 0.18, H * 0.78, 1.6, 'win');}
  v.box(W / 2, H * 0.4, 460, 150, '#123d5cf0', '#ffdb8a', 30);
  v.text(g.names[0] + '   ' + w.score[0] + ' — ' + w.score[1] + '   ' + g.names[1], W / 2, H * 0.36, 34, 'white', 430);
  if (g.kind !== '2p') v.text(t.winsLabel+' '+wins+(g.award?'   ◉ +'+(g.award*(g.doubled?2:1)):''),W/2,H*.43,24,'#ffe9a6');
  if (g.kind === 'tour') v.text(t.round.replace('{n}', g.ri + 1), W / 2, H * 0.47, 22, '#ffe9c4');
  if(g.won&&g.award){
    const x=W*.82,y=H*.48;
    v.box(x,y,300,190,'#123d5cf5','#ffda89',30);
    v.text(g.doubled?tx('claimed'):tx('double'),x,y-60,29,'#ffe7a5',290);
    v.text('◉ '+g.award,x,y-10,35,'#fff8da');
    if(!g.doubled)button(x,y+57,260,58,'▶ '+adText(),()=>reward(()=>{if(game===g&&mode==='result'&&!g.doubled){g.doubled=true;gain(progress,g.award);persist()}}),'gold',23);
  }
  let y = H * 0.62;
  const again = () => leave(() => startGame(g.kind, g.ri, g.kind === '1p' ? g.level : undefined, g.levelKey));
  if (!happy && !g.secondUsed && g.kind !== '2p') {
    button(W / 2, y, 440, 70, '▶ '+adText()+' · '+t.second, secondChance, 'gold', 28);
    y += 88;
  }
  if (g.kind === 'tour' && g.won && g.ri < Number.MAX_SAFE_INTEGER-2) {
    button(W / 2, y, 420, 76, t.next, () => leave(() => startGame('tour', g.ri + 1)), 'green', 34);
    y += 90;
    button(W / 2, y, 320, 58, t.rematch, again, 'blue', 26);
    y -= 10;
  } else button(W / 2, y, 420, 76, t.rematch, again, 'green', 34);
  button(W / 2, y + 82, 300, 56, t.menu, () => leave(() => change('menu')), 'blue', 26);
  if (error > clock) v.text(t.error, W / 2, H * 0.55, 28, '#ff9684');
}
// ---------- döngü ----------
function tick(ms) {
  const dt = Math.min(0.05, ms / 1000);
  v.dt = dt;
  clock += dt;
  lowTime = Math.max(0, lowTime + (ms > 1000 / C.lowFPS ? dt : -dt * 0.4));
  if (lowTime > 2 && !v.low) v.low = true; // otomatik grafik düşürme
  if (v.shake > 0) v.shake = Math.max(0, v.shake - dt);
  if (mode === 'play' && !ads.busy) {
    simulate(game, dt);
    if (game.w.phase === 'over') endGame();
  }
  v.effects(dt);
  buttons.length = 0;
  v.c.direction = rtl ? 'rtl' : 'ltr';
  document.documentElement.lang = lang.code;
  if(mode==='menu')menu();
  else if(mode==='language'){
    if(langBack==='pause'&&game)drawGame(game);else menu();
    buttons.length=0;languages();
  } else if (mode === 'quick') quick();
  else if (mode === 'tour') tour();
  else if(mode==='shop')shop();
  else if(mode==='daily')daily();
  else if (mode === 'two') two();
  else if (mode === 'result') result();
  else {
    drawGame(game);
    hud(game);
    if (mode === 'pause') {
      buttons.length = 0;
      pausePanel();
    }
  }
  v.effects(0);
}
class Beach extends Phaser.Scene {
  preload() {
    this.load.image('atlas', 'assets/atlas.webp');
    this.load.json('frames', 'assets/atlas.json');
    this.load.image('coast', 'assets/coast.webp');
    this.load.on('progress', (p) => {
      const el = document.getElementById('color');
      if (el) el.style.clipPath = 'inset(0 ' + (100 - p * 100) + '% 0 0)';
    });
  }
  create() {
    canvas = this.game.canvas;
    v = new View(canvas.getContext('2d'), this.textures.get('atlas').getSourceImage(), this.cache.json.get('frames'), this.textures.get('coast').getSourceImage(), W, H);
    // sahneleri önceden hazırla (ilk maçta takılma olmasın)
    THEMES.forEach((_, i) => v.background(i));
    this.game.events.on('postrender', () => tick(this.game.loop.delta));
    bind();
    if(window.Club?.enabled){window.Club.bind({sound:m=>{audio.mode=m;save('sound',m);audio.sync();},unlock:()=>audio.init(),pause:()=>{if(mode==='play')pause()},resume:()=>{if(mode==='pause')pause()},status:()=>({sound:audio.mode,state:mode,three:!!v.club3d,outfit:v.club3d?.player?.outfit})});select(window.Club.settings.language==='tr'?'tr':'en');loadRig().then(()=>{v.club3d=new Volley3D(W,H);startGame('tour',beaten);window.Club.ready()}).catch(e=>window.Club.error(e));}
    ads.init(audio);
    setTimeout(() => document.getElementById('load')?.remove(), 250);
  }
}
Promise.all([document.fonts.load('24px Lilita', 'POPEYE VOLLEY Ğ'), document.fonts.ready]).then(
  () =>
    new Phaser.Game({
      type: Phaser.CANVAS,
      width: W,
      height: H,
      scene: Beach,
      audio: { noAudio: true },
      input: { keyboard: false, mouse: false, touch: false },
      fps: { target: C.fps },
      banner: false,
      transparent: true,
    }),
);
