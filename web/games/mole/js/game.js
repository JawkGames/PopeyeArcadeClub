// Oyun mantığı + çizim (Phaser sahnesi).
// Gemi güvertesindeki fıçılardan korsanlar çıkar; oyuncu fıçıya dokununca Popeye oraya atılıp yumruğu indirir.
// Kaçan korsan bir can götürür; bombaya vurmak da bir can götürür. Art arda isabet kombo çarpanını büyütür.
// Sert korsanın tencere kaskı önce düşer (2 vuruş). Martı ve altın yalnız bonustur. Ispanak kutusu gücü açar:
// birkaç saniye yumruk komşu fıçılara da işler, puan iki katına çıkar, bombalar zararsız olur.
// Her 5. bölümde hedef korsanlardan sonra kaptan gelir: fıçıdan fıçıya atlar, birkaç vuruşta yenilir.
import { C, THEMES, holes, stageInfo } from './config.js';
import { SHEETS, F, UNIT, HEAD, barrelDims, barrelBack, barrelFront, potTex, hatTex, powTex, boomTex, puffTex, glowCanvas, sparkTex, starTex, chipTex, fuseTex, backTex } from './art.js';

const rand = (a, b) => a + Math.random() * (b - a);
const ease = (p) => 1 - (1 - p) * (1 - p);
// Çeşit başına çizim boyu (fıçı enine oran) ve dışarı çıkınca görünen pay
const LOOK = {
  pirate: { h: 1.25, show: 0.66 },
  tough: { h: 1.25, show: 0.66 },
  captain: { h: 1.4, show: 0.64 },
  gull: { h: 1.05, show: 0.74 },
  coin: { h: 0.56, show: 1.12 },
  spin: { h: 0.62, show: 1.08 },
  bomb: { h: 0.6, show: 1.04 },
};
const FOES = new Set(['pirate', 'tough', 'captain']);
// Kask / şapka için karede başın üstü (kare numarası -> [x, y])
const HEADS = { 4: [HEAD.x, HEAD.y], 5: [156, 70], 6: [141, 60] };
const Z = { fx: 500, text: 600 };
const depthOf = (row, add = 0) => 100 + row * 20 + add;

export class GameScene extends Phaser.Scene {
  constructor(hooks) {
    super('game');
    this.hooks = hooks; // { input, audio, save, images, t, ui(state), ready(scene) }
    this.state = 'menu';
    this.score = 0;
    this.stage = 1;
    this.lives = C.lives;
    this.left = 0;
    this.level = null;
  }

  // ---------- kurulum ----------
  create() {
    const { images } = this.hooks;
    for (const k of Object.keys(SHEETS))
      if (images[k] && !this.textures.exists(k))
        this.textures.addSpriteSheet(k, images[k], { frameWidth: SHEETS[k].cell, frameHeight: SHEETS[k].cell });
    this.tex('puff', puffTex);
    this.tex('spark', sparkTex);
    this.tex('star', starTex);
    this.tex('pot', () => potTex(128));
    this.tex('hat', () => hatTex(160));
    this.tex('pow', () => powTex(180));
    this.tex('boom', () => boomTex(220));
    this.tex('fuse', () => fuseTex(64));
    this.tex('glowG', () => glowCanvas('rgba(140,255,110,0.85)', 160));
    this.tex('glowO', () => glowCanvas('rgba(255,190,90,0.9)', 96));
    this.back = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(0);
    this.H = [];
    this.fx = [];
    this.heroGlow = this.add.image(0, 0, 'glowG').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.hero = this.sprite('hero').setVisible(false);
    this.p = { x: 0, y: 0, tx: 0, ty: 0, hole: -1, side: -1, mode: 'stand', t: 0, anim: 0 };
    this.loadLevel(1);
    this.layout();
    this.scale.on('resize', () => this.layout());
    this.hooks.ready(this);
  }
  tex(name, make) {
    if (!this.textures.exists(name)) this.textures.addCanvas(name, make());
    return name;
  }
  sprite(sheet) {
    const im = this.add.image(0, 0, this.textures.exists(sheet) ? sheet : '__DEFAULT');
    im.setOrigin(0.5, SHEETS[sheet].base / SHEETS[sheet].cell);
    return im;
  }

  // ---------- bölüm / yerleşim ----------
  get theme() {
    return THEMES[(this.stage - 1) % THEMES.length];
  }
  get level() {
    return this.info;
  }
  set level(_) {}
  /** Bölüm durumunu baştan kurar */
  loadLevel(stage) {
    this.stage = stage;
    this.info = stageInfo(stage);
    for (const f of this.fx) f.img.destroy();
    this.fx = [];
    for (const h of this.H || []) this.clearTarget(h);
    this.knocked = 0;
    this.hits = 0;
    this.taps = 0;
    this.goodTaps = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.spinUsed = false;
    this.power = 0;
    this.eat = 0;
    this.spawnT = 0.7;
    this.lastHole = -1;
    this.finishing = false;
    this.captain = this.info.captain ? { hp: this.info.captain, max: this.info.captain, on: false, wait: 0, done: false } : null;
    this.lostLife = false;
    this.playT = 0;
    this.shakeT = 0;
    this.updateLeft();
  }
  /** Ekran boyu ya da bölüm değişince fıçıları ve arka planı yeniden kurar */
  layout() {
    const W = (this.W = this.scale.width);
    const th = this.theme;
    const key = 'back_' + th.name + '_' + W;
    this.tex(key, () => backTex(W, th));
    this.back.setTexture(key);
    const old = this.H || [];
    const hs = holes(W, this.info.rows, this.info.cols);
    for (const h of old) for (const k of ['bk', 'fr', 'img', 'ex', 'fu', 'sp']) h[k]?.destroy();
    this.H = hs.map((h) => {
      const { ry, pad } = barrelDims(h.bw);
      const bw = Math.round(h.bw);
      const bk = this.tex('bb_' + th.name + bw, () => barrelBack(bw, th));
      const fr = this.tex('bf_' + th.name + bw, () => barrelFront(bw, th));
      const o = Object.assign(h, { ry, pad, t: old[h.i] ? old[h.i].t : null });
      const bkT = this.textures.get(bk).getSourceImage(),
        frT = this.textures.get(fr).getSourceImage();
      o.bk = this.add.image(h.x, h.y, bk).setOrigin(0.5, (pad + ry) / bkT.height).setDepth(depthOf(h.r));
      o.fr = this.add.image(h.x, h.y, fr).setOrigin(0.5, (pad + ry) / frT.height).setDepth(depthOf(h.r, 6));
      o.img = this.sprite('items').setVisible(false).setDepth(depthOf(h.r, 2));
      o.ex = this.add.image(0, 0, 'pot').setVisible(false).setDepth(depthOf(h.r, 3));
      o.fu = this.add.image(0, 0, 'fuse').setOrigin(0.5, 1).setVisible(false).setDepth(depthOf(h.r, 3));
      o.sp = this.add.image(0, 0, 'spark').setVisible(false).setDepth(depthOf(h.r, 4)).setBlendMode(Phaser.BlendModes.ADD);
      return o;
    });
    // Popeye: önceki fıçının yanında, yoksa ön orta fıçının yanında
    const start = this.H[this.p.hole] || this.H[this.H.length - Math.ceil(this.info.cols / 2)];
    this.placeHero(start, this.p.side || -1, true);
  }
  updateLeft() {
    const c = this.captain;
    this.left = Math.max(0, this.info.goal - this.knocked) + (c && !c.done ? c.hp : 0);
  }
  get mult() {
    return Math.min(C.comboMax, 1 + Math.floor(this.combo / C.comboStep));
  }

  // ---------- akış ----------
  start(stage = 1) {
    this.score = 0;
    this.lives = C.lives;
    this.nextLife = C.lifeEvery;
    this.used = false;
    this.beginStage(stage);
  }
  next() {
    this.beginStage(this.stage + 1);
  }
  continueGame() {
    this.used = true;
    this.lives = 1;
    this.spawnT = 1;
    this.p.mode = 'stand';
    this.mode('play');
  }
  beginStage(stage) {
    this.livesAtStart = this.lives;
    this.loadLevel(stage);
    this.layout();
    this.result = null;
    this.clubRewarded=false;
    this.p.mode = 'stand';
    this.mode(window.Club?.enabled ? 'play' : 'intro');
    this.timer = window.Club?.enabled ? 0 : C.intro;
    this.hooks.input.reset();
  }
  restartLevel() {
    if (this.state === 'menu') return;
    this.lives--;
    if (this.lives <= 0) {
      this.lives = 0;
      this.mode('over');
      return;
    }
    const keep = this.lives;
    this.beginStage(this.stage);
    this.livesAtStart = keep;
  }
  mode(s) {
    this.state = s;
    this.hooks.ui(s);
  }
  addScore(n, x, y, color) {
    if (!n) return;
    this.score += n;
    this.hooks.save.setHiScore(this.score);
    if (x !== undefined) this.popup('+' + n, x, y, color);
    while (this.score >= this.nextLife) {
      this.nextLife += C.lifeEvery;
      if (this.lives < C.maxLives) {
        this.lives++;
        this.hooks.audio.play('life', 0.8);
        this.popup(this.hooks.t('extraLife'), this.p.x, this.p.y - 160, '#9dff7a', 34);
      }
    }
  }
  /** Yükselen yazı */
  popup(text, px, py, color = '#ffe27a', size = 30) {
    const img = this.add
      .text(px, py, text, { fontFamily: 'Lilita, Arial', fontSize: size + 'px', color, stroke: '#2a0d07', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(Z.text);
    this.fx.push({ img, vy: -60, life: 1.1, t: 0, text: true });
  }
  puff(px, py, n = 3, scale = 0.8) {
    for (let i = 0; i < n; i++) {
      const img = this.add.image(px + rand(-14, 14), py + rand(-8, 8), 'puff').setDepth(Z.fx).setScale(scale * rand(0.6, 1.1)).setAlpha(0.85);
      this.fx.push({ img, vx: rand(-50, 50), vy: rand(-60, -10), life: 0.5, t: 0, grow: 1.2 });
    }
  }
  sparks(px, py, n = 5, depth = Z.fx) {
    for (let i = 0; i < n; i++) {
      const img = this.add.image(px, py, 'spark').setDepth(depth).setScale(rand(0.4, 0.9)).setBlendMode(Phaser.BlendModes.ADD);
      const a = rand(0, Math.PI * 2),
        v = rand(120, 260);
      this.fx.push({ img, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, t: 0, spin: rand(-6, 6) });
    }
  }
  stars(px, py, s = 1) {
    for (let i = 0; i < 4; i++) {
      const img = this.add.image(px, py, 'star').setDepth(Z.fx).setScale(s * rand(0.7, 1.1));
      const a = (i / 4) * Math.PI * 2 + rand(-0.3, 0.3);
      this.fx.push({ img, vx: Math.cos(a) * 140, vy: Math.sin(a) * 90 - 60, g: 260, life: 0.6, t: 0, spin: rand(-5, 5) });
    }
  }
  pow(px, py, big = false) {
    const img = this.add.image(px, py, 'pow').setDepth(Z.fx + 1).setScale(big ? 0.95 : 0.62).setRotation(rand(-0.3, 0.3));
    this.fx.push({ img, life: 0.32, t: 0, grow: 1.4 });
  }
  chips(px, py, n = 5) {
    const key = this.tex('chip_' + this.theme.name, () => chipTex(this.theme));
    for (let i = 0; i < n; i++) {
      const img = this.add.image(px + rand(-20, 20), py, key).setDepth(Z.fx);
      this.fx.push({ img, vx: rand(-160, 160), vy: rand(-320, -150), g: 900, life: 0.7, t: 0, spin: rand(-10, 10) });
    }
  }
  /** Bir sprite karesini uçuşan efekte çevirir (fıçıdan fırlayan şey) */
  fling(frame, px, py, h, o = {}) {
    const img = this.sprite('items').setFrame(frame).setPosition(px, py).setScale(h / UNIT).setDepth(o.depth || Z.fx - 5);
    if (o.flip) img.setFlipX(true);
    this.fx.push({ img, vx: o.vx || 0, vy: o.vy || 0, g: o.g ?? 1200, life: o.life || 0.9, t: 0, spin: o.spin || 0, solid: o.solid, to: o.to });
    return img;
  }
  flingTex(key, px, py, w, o = {}) {
    const img = this.add.image(px, py, key).setDepth(o.depth || Z.fx - 5);
    img.setScale(w / img.width);
    this.fx.push({ img, vx: o.vx || 0, vy: o.vy || 0, g: o.g ?? 1200, life: o.life || 0.9, t: 0, spin: o.spin || 0, solid: true });
    return img;
  }

  // ---------- hedefler ----------
  /** Fıçıdan çıkan şey: kind, faz (rise / up / hit / sink), yükseklik p (0..1) */
  spawn(h, kind) {
    const info = this.info;
    const t = { kind, phase: 'rise', p: 0, timer: kind === 'captain' ? C.captainUp : info.up * (kind === 'gull' ? 0.62 : kind === 'bomb' ? 1.15 : kind === 'coin' || kind === 'spin' ? 1.1 : 1), hp: kind === 'tough' ? 2 : 1, esc: false, wob: 0, flip: Math.random() < 0.5 };
    if (kind === 'captain') t.flip = h.c >= this.info.cols / 2;
    h.t = t;
    this.lastHole = h.i;
    this.hooks.audio.play(kind === 'bomb' ? 'hiss' : kind === 'gull' ? 'squawk' : 'pop', 0.55);
  }
  clearTarget(h) {
    h.t = null;
    if (h.img) {
      h.img.setVisible(false);
      h.ex.setVisible(false);
      h.fu.setVisible(false);
      h.sp.setVisible(false);
    }
  }
  pickKind() {
    const info = this.info,
      on = this.H.filter((h) => h.t);
    const foesOut = on.filter((h) => FOES.has(h.t.kind) && h.t.kind !== 'captain').length;
    const need = info.goal - this.knocked - foesOut;
    const bombs = on.filter((h) => h.t.kind === 'bomb').length;
    const r = Math.random();
    if (info.spinach && !this.spinUsed && this.knocked >= info.goal / 3 && Math.random() < 0.3) return (this.spinUsed = true), 'spin';
    if (r < info.bomb && bombs < (this.stage >= 8 ? 2 : 1)) return 'bomb';
    if (r < info.bomb + info.gull) return 'gull';
    if (r < info.bomb + info.gull + info.coin) return 'coin';
    if (need <= 0) return this.captain && !this.captain.done && Math.random() < info.bomb * 1.5 ? 'bomb' : null;
    return Math.random() < info.tough ? 'tough' : 'pirate';
  }
  spawnTick(dt) {
    const cap = this.captain;
    const capPhase = cap && !cap.done && this.knocked >= this.info.goal;
    if (capPhase && !cap.on) {
      cap.wait -= dt;
      if (cap.wait <= 0) {
        const free = this.H.filter((h) => !h.t && h.i !== cap.last);
        if (free.length) {
          const h = free[Math.floor(Math.random() * free.length)];
          if (!cap.seen) {
            cap.seen = true;
            this.popup(this.hooks.t('captain'), this.W / 2, 160, '#ff8a6a', 44);
            this.hooks.audio.play('angry', 0.8);
          }
          this.spawn(h, 'captain');
          cap.on = true;
          cap.last = h.i;
        }
      }
    }
    if (this.finishing) return;
    this.spawnT -= dt;
    if (this.spawnT > 0) return;
    const on = this.H.filter((h) => h.t && h.t.phase !== 'sink' && h.t.kind !== 'captain').length;
    const max = capPhase ? 1 : this.info.maxUp;
    if (on >= max) {
      this.spawnT = 0.05;
      return;
    }
    const kind = this.pickKind();
    this.spawnT = this.info.gap * rand(0.65, 1.35) * (capPhase ? 1.6 : 1);
    if (!kind) return;
    const free = this.H.filter((h) => !h.t && h.i !== this.lastHole);
    if (!free.length) return;
    this.spawn(free[Math.floor(Math.random() * free.length)], kind);
  }
  targetTick(h, dt) {
    const t = h.t;
    if (!t) return;
    const info = this.info;
    t.wob = Math.max(0, t.wob - dt);
    if (t.phase === 'rise') {
      t.p = Math.min(1, t.p + dt / info.rise);
      if (t.p >= 1) t.phase = 'up';
    } else if (t.phase === 'up') {
      t.timer -= dt;
      if (t.timer <= 0) {
        if (t.kind === 'gull') {
          // martı uçar gider (ceza yok)
          const L = LOOK.gull;
          this.fling(F.gull.fly, h.x, this.feetY(h, t), h.bw * L.h, { vx: t.flip ? -260 : 260, vy: -420, g: -200, life: 1.1, flip: t.flip, depth: depthOf(h.r, 5) });
          this.clearTarget(h);
          return;
        }
        t.phase = 'sink';
        t.esc = FOES.has(t.kind) && t.kind !== 'captain' && this.state === 'play';
        if (t.esc) this.hooks.audio.play('laugh', 0.7);
      }
    } else if (t.phase === 'hit') {
      t.timer -= dt;
      if (t.timer <= 0) t.phase = 'sink';
    } else if (t.phase === 'sink') {
      t.p = Math.max(0, t.p - dt / C.sinkT);
      if (t.p <= 0) {
        const esc = t.esc;
        if (t.kind === 'captain' && this.captain) {
          this.captain.on = false;
          this.captain.wait = C.captainHop;
        }
        this.clearTarget(h);
        if (esc && this.state === 'play') {
          this.popup('−1', h.x, h.y - h.bw * 0.6, '#ff6a5a', 40);
          this.hurt('esc');
        }
      }
    }
  }
  /** Fıçıdaki şeyin ayak çizgisi (ekran y) */
  feetY(h, t) {
    const L = LOOK[t.kind];
    const ph = h.bw * L.h;
    return h.y + ph * (1 - L.show * ease(t.p));
  }
  hittable(t) {
    return t && (t.phase === 'rise' || t.phase === 'up' || (t.phase === 'sink' && t.p > 0.4 && !t.dead));
  }

  // ---------- dokunuş ----------
  holeAt(x, y) {
    let best = null,
      bd = 1e9;
    for (const h of this.H) {
      const top = h.y - h.bw * 1.05,
        bot = h.y + h.bw * 0.68;
      if (Math.abs(x - h.x) > h.bw * 0.72 || y < top || y > bot) continue;
      const live = this.hittable(h.t);
      const d = Math.abs(x - h.x) + Math.abs(y - (h.y - h.bw * 0.2)) - (live ? 1000 : 0);
      if (d < bd) (bd = d), (best = h);
    }
    return best;
  }
  tap(e) {
    let h;
    if (e.key !== undefined) {
      const cols = this.info.cols;
      if (e.grid4) {
        // 2 satırlı bölümde Q satırı boş: A satırı arka, Z satırı ön
        const r = Math.floor(e.key / 4) - (3 - this.info.rows),
          c = e.key % 4;
        h = c < cols ? this.H.find((o) => o.r === r && o.c === c) : null;
      } else {
        const r = Math.floor(e.key / 3),
          c = e.key % 3;
        h = this.H.find((o) => o.r === r && o.c === c);
      }
    } else h = this.holeAt(e.x, e.y);
    if (!h) return;
    this.taps++;
    this.punchAt(h);
    const list = [h];
    if (this.power > 0) for (const o of this.H) if (o !== h && Math.abs(o.r - h.r) + Math.abs(o.c - h.c) === 1 && this.hittable(o.t)) list.push(o);
    let any = false;
    for (const o of list) if (this.hittable(o.t)) any = this.hit(o, o === h) || any;
    if (any && !this.lastBoom) this.goodTaps++;
    this.lastBoom = false;
    if (!any) {
      // boşa vuruş: kombo sıfırlanır
      this.combo = 0;
      this.puff(h.x, h.y - 6, 2, 0.6);
      this.hooks.audio.play('whiff', 0.6);
    }
  }
  /** Popeye fıçının yanına atılır ve yumruk atar */
  punchAt(h) {
    let side = this.p.x < h.x ? -1 : 1;
    if (h.c === 0) side = -1;
    if (h.c === this.info.cols - 1) side = 1;
    this.placeHero(h, side, false);
    if (this.p.mode !== 'eat') {
      this.p.mode = 'punch';
      this.p.t = C.punchT;
    }
  }
  placeHero(h, side, snap) {
    if (!h) return;
    const p = this.p;
    p.hole = h.i;
    p.side = side;
    p.h = h.bw * 1.22;
    p.tx = h.x + side * h.bw * 0.68;
    p.ty = h.y + h.bw * 0.78;
    p.row = h.r;
    if (snap) (p.x = p.tx), (p.y = p.ty);
  }
  /** Vuruş: true = hedef vuruldu (bombaya vurmak da sayılır ama isabet değil) */
  hit(h, main) {
    const t = h.t,
      s = C.scores,
      au = this.hooks.audio;
    const k = this.mult * (this.power > 0 ? 2 : 1);
    const L = LOOK[t.kind];
    const headY = this.feetY(h, t) - h.bw * L.h * 0.78;
    if (t.kind === 'bomb') {
      if (this.power > 0) {
        // ıspanak gücüyle bomba denize fırlatılır
        this.fling(F.ball, h.x, this.feetY(h, t), h.bw * L.h, { vx: h.x < this.W / 2 ? -700 : 700, vy: -700, g: 900, spin: 12, life: 1 });
        this.clearTarget(h);
        this.addScore(s.bombAway, h.x, headY);
        au.play('push', 0.8);
        return true;
      }
      this.lastBoom = true;
      this.explode(h);
      return true;
    }
    this.hits++;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (this.combo > 0 && this.combo % C.comboStep === 0 && this.mult > 1) {
      this.popup(this.hooks.t('combo') + ' ×' + this.mult, this.W / 2, 140, '#7ff0ff', 40);
      au.play('combo', 0.7);
    }
    this.pow(h.x + rand(-10, 10), headY, !main || this.power > 0);
    if (t.kind === 'coin') {
      window.Club?.wallet?.adjust(10,'Mole · picked gold');
      this.addScore(s.coin * (this.power > 0 ? 2 : 1), h.x, headY, '#ffe27a');
      this.sparks(h.x, headY, 8);
      this.fling(F.coin, h.x, this.feetY(h, t), h.bw * L.h, { vy: -900, g: 600, spin: 6, life: 0.7 });
      this.clearTarget(h);
      au.play('pickup', 0.8);
      return true;
    }
    if (t.kind === 'spin') {
      this.addScore(s.spinach, h.x, headY, '#9dff7a');
      this.clearTarget(h);
      this.eat = C.eatT;
      this.power = C.eatT + C.powerT;
      this.p.mode = 'eat';
      this.popup(this.hooks.t('power'), this.W / 2, 190, '#9dff7a', 46);
      au.play('register', 0.8);
      au.play('pickup', 0.7);
      return true;
    }
    if (t.kind === 'gull') {
      this.addScore(s.gull * k, h.x, headY, '#bfe8ff');
      this.fling(F.gull.fly, h.x, this.feetY(h, t), h.bw * L.h, { vx: h.x < this.p.x ? -380 : 380, vy: -650, g: 900, spin: 9, life: 0.9, flip: t.flip });
      this.puff(h.x, headY, 4, 0.7);
      this.clearTarget(h);
      au.play('bonk', 0.8);
      au.play('squawk', 0.7);
      return true;
    }
    au.play('bonk', 0.9);
    au.play('push', 0.7);
    this.shakeT = Math.max(this.shakeT, 0.08);
    if (t.kind === 'tough' && t.hp > 1) {
      // kask uçar, korsan kalır
      t.hp--;
      t.wob = 0.25;
      t.timer = Math.max(t.timer, this.info.up * 0.6);
      if (t.phase === 'sink') t.phase = 'up';
      this.flingTex('pot', h.ex.x, h.ex.y, h.ex.displayWidth, { vx: rand(-260, 260), vy: -720, g: 1400, spin: rand(-14, 14), life: 1 });
      au.play('clang', 0.9);
      this.addScore(50 * k, h.x, headY - 20, '#d8e2ef');
      return true;
    }
    if (t.kind === 'captain') {
      const cap = this.captain;
      cap.hp--;
      this.stars(h.x, headY, 1);
      this.updateLeft();
      if (cap.hp <= 0) {
        cap.done = true;
        cap.on = false;
        this.flingTex('hat', h.ex.x, h.ex.y, h.ex.displayWidth, { vx: rand(-200, 200), vy: -800, g: 1300, spin: rand(-10, 10), life: 1.1 });
        this.addScore(s.captain * k, h.x, headY - 30, '#ff9d6a');
        this.pow(h.x, headY, true);
        t.phase = 'hit';
        t.dead = true;
        t.timer = C.hitHold * 2;
        au.play('victory', 0.5);
        this.finishing = true;
        this.calmAll();
      } else {
        this.addScore(s.captainHit * k, h.x, headY, '#ff9d6a');
        t.phase = 'hit';
        t.dead = true;
        t.timer = 0.12;
      }
      return true;
    }
    // korsan nakavt
    this.knocked++;
    this.updateLeft();
    this.addScore((t.kind === 'tough' ? s.tough : s.pirate) * k, h.x, headY);
    this.stars(h.x, headY, 0.9);
    t.phase = 'hit';
    t.dead = true;
    t.timer = C.hitHold;
    t.esc = false;
    if (this.knocked >= this.info.goal && !this.captain) {
      this.finishing = true;
      this.calmAll();
    } else if (this.knocked >= this.info.goal && this.captain) this.calmAll(true);
    return true;
  }
  /** Bölüm sonu (ya da kaptan geldi): dışarıdaki her şey cezasız iner */
  calmAll(keepCaptain = false) {
    for (const o of this.H) {
      const t = o.t;
      if (!t || t.dead || (keepCaptain && t.kind === 'captain')) continue;
      t.esc = false;
      if (t.phase !== 'sink') t.phase = 'sink';
      t.dead = true;
    }
  }
  explode(h) {
    const L = LOOK.bomb;
    const y = this.feetY(h, h.t) - h.bw * L.h * 0.45;
    const img = this.add.image(h.x, y, 'boom').setDepth(Z.fx + 2).setScale((h.bw * 1.6) / 220);
    this.fx.push({ img, life: 0.6, t: 0, grow: 1.6 });
    this.sparks(h.x, y, 10);
    this.chips(h.x, h.y, 8);
    this.puff(h.x, y, 6, 1.4);
    this.clearTarget(h);
    this.hooks.audio.play('boom', 1);
    this.shakeT = 0.4;
    this.hurt('bomb');
  }
  /** Can gider: ekran temizlenir, kısa ara */
  hurt(why) {
    if (this.state !== 'play') return;
    this.combo = 0;
    this.lostLife = true;
    this.p.mode = why === 'bomb' ? 'fall' : 'dizzy';
    this.p.anim = 0;
    this.hooks.audio.play('die', 0.8);
    this.calmAll(false);
    if (this.captain && this.captain.on) this.captain.on = false;
    this.mode('dying');
    this.timer = C.hurtT;
  }
  beginClear() {
    const aim = this.taps ? this.goodTaps / this.taps : 1;
    let b = 0;
    for (const [lim, v] of C.aimBonus)
      if (aim >= lim) {
        b = v;
        break;
      }
    if (!this.lostLife) b += C.safeBonus;
    this.clearBonus = b;
    this.result = { hits: this.hits, aim: Math.round(aim * 100), combo: this.bestCombo, safe: !this.lostLife };
    if(!this.clubRewarded){
      const coins=Math.min(105,35+Math.round(aim*20)+Math.min(this.bestCombo,20)+(this.lostLife?0:10));
      if(window.Club?.wallet?.adjust(coins,'Mole · stage '+this.stage))this.clubRewarded=true;
    }
    this.addScore(b);
    this.hooks.save.unlock(this.stage + 1);
    this.hooks.audio.play('clear');
    this.hooks.audio.play(this.stage % 5 === 0 ? 'victory' : 'applause', 0.6);
    this.p.mode = 'win';
    this.p.anim = 0;
    this.power = 0;
    this.mode('clearing');
    this.timer = C.clearPause;
  }

  // ---------- döngü ----------
  update(_, delta) {
    const dt = Math.min(0.05, delta / 1000);
    if (['play', 'intro', 'dying', 'clearing'].includes(this.state)) this.tick(dt);
    else this.fxTick(dt);
    if (this.info) {this.draw(dt);if(this.club3d)this.club3d.draw(dt);}
  }
  tick(dt) {
    this.fxTick(dt);
    const p = this.p;
    p.anim += dt;
    if (p.t > 0 && (p.t -= dt) <= 0 && p.mode === 'punch') p.mode = 'stand';
    if (this.state === 'intro') {
      this.timer -= dt;
      if (this.timer <= 0 || this.hooks.input.take()) this.mode('play');
      return;
    }
    if (this.state === 'dying') {
      this.timer -= dt;
      for (const h of this.H) this.targetTick(h, dt);
      if (this.timer <= 0) {
        this.lives--;
        if (this.lives <= 0) {
          this.lives = 0;
          this.mode('over');
        } else {
          p.mode = 'stand';
          this.spawnT = 0.6;
          if (this.captain) this.captain.wait = 0.6;
          this.mode('play');
        }
      }
      return;
    }
    if (this.state === 'clearing') {
      this.timer -= dt;
      if (this.timer <= 0) this.mode('clear');
      return;
    }
    // play
    this.playT += dt;
    if (this.eat > 0 && (this.eat -= dt) <= 0 && p.mode === 'eat') p.mode = 'stand';
    if (this.power > 0) this.power = Math.max(0, this.power - dt);
    let e;
    while ((e = this.hooks.input.take()) && this.state === 'play') this.tap(e);
    for (const h of this.H) this.targetTick(h, dt);
    if (this.state !== 'play') return;
    this.spawnTick(dt);
    if (this.finishing && this.H.every((h) => !h.t)) this.beginClear();
  }
  fxTick(dt) {
    for (const f of this.fx) {
      f.t += dt;
      const k = Math.min(1, f.t / f.life);
      f.vy = (f.vy || 0) + (f.g || 0) * dt;
      f.img.x += (f.vx || 0) * dt;
      f.img.y += f.vy * dt;
      if (f.spin) f.img.rotation += f.spin * dt;
      if (f.grow) f.img.setScale(f.img.scale * (1 + f.grow * dt));
      if (f.solid) f.img.setAlpha(k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
      else if (!f.text) f.img.setAlpha(1 - k);
      else if (k > 0.6) f.img.setAlpha(1 - (k - 0.6) / 0.4);
    }
    const dead = this.fx.filter((f) => f.t >= f.life);
    for (const f of dead) f.img.destroy();
    if (dead.length) this.fx = this.fx.filter((f) => f.t < f.life);
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
  }

  // ---------- çizim ----------
  /** Görüntüyü fıçı ağzının altından keser (yalnız ağzın üstü görünür) */
  cropAbove(img, cutY) {
    const sc = Math.abs(img.scaleY),
      fh = img.frame.height,
      fw = img.frame.width;
    const top = img.y - img.originY * fh * sc;
    const vis = Math.max(0, Math.min(fh, (cutY - top) / sc));
    if (vis < 1) img.setVisible(false);
    else img.setCrop(0, 0, fw, vis);
  }
  draw() {
    const now = this.time.now / 1000;
    const cam = this.cameras.main;
    if (this.shakeT > 0) cam.setScroll(rand(-1, 1) * 10 * this.shakeT * 4, rand(-1, 1) * 8 * this.shakeT * 4);
    else if (cam.scrollX || cam.scrollY) cam.setScroll(0, 0);
    const showT = this.state !== 'menu';
    for (const h of this.H) {
      const t = h.t;
      if (!t || !showT) {
        h.img.setVisible(false);
        h.ex.setVisible(false);
        h.fu.setVisible(false);
        h.sp.setVisible(false);
        continue;
      }
      const L = LOOK[t.kind];
      const ph = h.bw * L.h,
        sc = ph / UNIT;
      const fy = this.feetY(h, t);
      let frame = F.pirate.stand,
        rot = 0,
        flip = t.flip;
      if (t.kind === 'gull') frame = F.gull.sit;
      else if (t.kind === 'coin') frame = F.coin;
      else if (t.kind === 'spin') frame = F.spinach;
      else if (t.kind === 'bomb') frame = F.ball;
      else if (t.phase === 'hit') frame = F.pirate.jump;
      else if (t.esc) frame = F.pirate.walk;
      if (t.wob > 0) rot = Math.sin(t.wob * 60) * 0.12;
      if (t.phase === 'hit') rot = Math.sin(now * 40) * 0.06;
      if (t.kind === 'coin') rot = Math.sin(now * 5) * 0.15;
      if (t.kind === 'bomb') rot = Math.sin(now * 18) * 0.05;
      const cut = h.y + h.ry * 0.12;
      h.img.setVisible(true).setFrame(frame).setScale(sc).setFlipX(flip).setPosition(h.x, fy).setRotation(rot);
      // kaçan korsan kızarır
      if (t.esc) h.img.setTint(0xffa090);
      else if (t.kind === 'captain') h.img.setTint(0xffe2c8);
      else h.img.clearTint();
      this.cropAbove(h.img, cut);
      // kask / şapka
      const hd = HEADS[frame];
      const hasEx = hd && ((t.kind === 'tough' && t.hp > 1) || (t.kind === 'captain' && !this.captain?.done));
      if (hasEx) {
        const key = t.kind === 'tough' ? 'pot' : 'hat';
        const w = HEAD.w * sc * (key === 'pot' ? 1.5 : 2.1);
        const dx = (hd[0] - 128) * sc * (flip ? -1 : 1),
          dy = (hd[1] - 244) * sc;
        if (h.ex.texture.key !== key) h.ex.setTexture(key);
        h.ex
          .setVisible(true)
          .setOrigin(0.5, key === 'pot' ? 0.86 : 0.9)
          .setScale(w / h.ex.frame.width)
          .setFlipX(flip)
          .setPosition(h.x + dx, fy + dy + (key === 'pot' ? 10 : 24) * sc)
          .setRotation(rot + (flip ? -0.08 : 0.08));
        this.cropAbove(h.ex, cut);
      } else h.ex.setVisible(false);
      // bomba fitili + kıvılcım
      if (t.kind === 'bomb') {
        const ty = fy + (18 - 244) * sc;
        h.fu.setVisible(true).setScale(sc * 0.9).setPosition(h.x + 12 * sc, ty + 10 * sc);
        this.cropAbove(h.fu, cut);
        const tipX = h.x + 12 * sc + (0.62 - 0.5) * 64 * sc * 0.9,
          tipY = ty + 10 * sc - 64 * sc * 0.9 * 0.62;
        h.sp.setVisible(tipY < cut).setPosition(tipX, tipY).setScale(sc * rand(1.2, 2)).setRotation(now * 9);
      } else {
        h.fu.setVisible(false);
        h.sp.setVisible(false);
      }
    }
    // Popeye
    const p = this.p;
    const play = this.state !== 'menu';
    const k = Math.min(1, (1 / 60) * 32);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    let frame = F.hero.stand,
      flip = p.side > 0,
      rot = 0,
      fx = p.x,
      fy = p.y,
      hh = p.h || 150;
    if (p.mode === 'punch') {
      frame = F.hero.push;
      fx -= p.side * hh * 0.08;
    } else if (p.mode === 'eat') frame = F.hero.spinach;
    else if (p.mode === 'dizzy') {
      frame = F.hero.dizzy;
      rot = Math.sin(p.anim * 14) * 0.12;
    } else if (p.mode === 'fall') frame = F.hero.fall;
    else if (p.mode === 'win') {
      frame = F.hero.win;
      fy -= Math.abs(Math.sin(p.anim * 6)) * hh * 0.18;
    } else if (this.power > 0) frame = F.hero.flex;
    else fy += Math.sin(now * 3) * 1.5;
    this.hero.setFrame(frame).setFlipX(flip).setPosition(fx, fy).setScale(hh / UNIT).setRotation(rot).setDepth(depthOf(p.row || 0, 9)).setVisible(play);
    const glow = play && this.power > 0 && this.eat <= 0;
    this.heroGlow
      .setVisible(glow)
      .setPosition(fx, fy - hh * 0.5)
      .setScale((hh * 1.6) / 160)
      .setAlpha(0.55 + Math.sin(now * 10) * 0.2)
      .setDepth(depthOf(p.row || 0, 8));
  }
}
