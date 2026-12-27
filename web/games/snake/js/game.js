// Oyun mantığı + çizim (Phaser sahnesi).
// Tahta: C.cols x C.rows hücre. Yönler: 0 sağ, 1 aşağı, 2 sol, 3 yukarı.
// Yılan = Popeye (baş) + peşinden halatla çekilen fıçılar. Popeye ıspanak yedikçe dizi uzar.
import { C, stageSpec } from './config.js';
import { SHEETS, F, UNIT, background, fieldTexture, crateCanvas, glowCanvas, FRAME } from './art.js';

export const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const S = C.cell;
// Ekrandaki boylar (px)
const SIZE = { hero: 76, barrel: 38, spinach: 40, coin: 30, buoy: 42, ball: 30, pirate: 68, gull: 54 };
const key = (x, y) => x + ',' + y;
const inside = (x, y) => x >= 0 && y >= 0 && x < C.cols && y < C.rows;
const lerp = (a, b, t) => a + (b - a) * t;

export class GameScene extends Phaser.Scene {
  constructor(hooks) {
    super('game');
    this.hooks = hooks; // { input, audio, save, images, t, ui(state), ready(scene) }
    this.state = 'menu';
    this.score = 0;
    this.stage = 1;
    this.lives = C.lives;
    this.spec = null;
  }

  // ---------- kurulum ----------
  create() {
    const { images } = this.hooks;
    for (const k of Object.keys(SHEETS))
      if (images[k] && !this.textures.exists(k))
        this.textures.addSpriteSheet(k, images[k], { frameWidth: SHEETS[k].cell, frameHeight: SHEETS[k].cell });
    const tex = (name, cv) => this.textures.exists(name) || this.textures.addCanvas(name, cv);
    tex('bg', background(1800, 720));
    tex('field', fieldTexture());
    tex('crate', crateCanvas());
    tex('glowG', glowCanvas('rgba(140,255,110,0.85)'));
    tex('glowY', glowCanvas('rgba(255,225,110,0.8)'));
    this.bg = this.add.image(0, 0, 'bg').setDepth(-100);
    this.field = this.add.image(0, 0, 'field').setOrigin(0).setDepth(-50);
    this.rope = this.add.graphics().setDepth(-5);
    this.marks = this.add.graphics().setDepth(900); // gülle uyarı okları
    this.heroGlow = this.add.image(0, 0, 'glowG').setDepth(-6).setVisible(false).setBlendMode(Phaser.BlendModes.ADD);
    this.hero = this.sprite('hero', SIZE.hero);
    this.bodyPool = [];
    this.crates = new Map(); // "x,y" -> görüntü
    this.snake = [];
    this.balls = [];
    this.gulls = [];
    this.pirates = [];
    this.fx = [];
    this.food = null;
    this.coin = null;
    this.buoy = null;
    this.layout();
    this.scale.on('resize', () => this.layout());
    this.hooks.ready(this);
  }

  layout() {
    this.cx = this.scale.width / 2;
    this.ox = Math.round(this.cx - (C.cols * S) / 2);
    this.oy = C.top;
    this.bg.setPosition(this.cx, 360);
    this.field.setPosition(this.ox - FRAME, this.oy - FRAME);
    for (const [k, img] of this.crates) {
      const [x, y] = k.split(',').map(Number);
      const p = this.at(x, y);
      img.setPosition(p.x, p.y);
    }
  }

  /** Hücre merkezi (px) */
  at(x, y) {
    return { x: this.ox + x * S + S / 2, y: this.oy + y * S + S / 2 };
  }

  /** Sprite (kare 256'lık hücreden), boy = ekrandaki boy. round: ortadan, değilse ayaktan */
  sprite(kind, size, round = false) {
    const sheet = kind === 'hero' ? 'hero' : 'items';
    const img = this.add.image(0, 0, this.textures.exists(sheet) ? sheet : '__DEFAULT');
    img.setOrigin(0.5, round ? 0.5 : SHEETS[sheet].base / SHEETS[sheet].cell);
    img.setScale(size / UNIT);
    return img;
  }

  // ---------- oyun akışı ----------
  start() {
    this.score = 0;
    this.lives = C.lives;
    this.stage = 1;
    this.nextLife = C.extraLifeEvery;
    this.used = false; // reklamla devam hakkı kullanıldı mı
    this.beginStage();
  }
  next() {
    this.stage++;
    this.beginStage();
  }
  continueGame() {
    this.used = true;
    this.lives = 1;
    this.respawn();
    this.mode('intro');
    this.timer = 1;
  }

  beginStage() {
    this.spec = stageSpec(this.stage);
    for (const img of this.crates.values()) img.destroy();
    this.crates.clear();
    for (const [x, y, w, h] of this.spec.layout)
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++) {
          const p = this.at(x + i, y + j);
          this.crates.set(key(x + i, y + j), this.add.image(p.x, p.y + 2, 'crate').setDepth(p.y - S / 2));
        }
    this.eaten = 0;
    this.buoyDone = false;
    this.clubRewarded=false;
    this.clearItems();
    this.respawn();
    this.placeFood();
    this.mode('intro');
    this.timer = C.intro;
  }

  mode(s) {
    this.state = s;
    this.hooks.ui(s);
  }

  /** Popeye ve fıçıları başlangıç şeridine dizer, tehlikeleri temizler */
  respawn() {
    const [sx, sy] = C.startCell;
    this.snake = [];
    for (let i = 0; i < C.startLen; i++) this.snake.push({ x: sx - i, y: sy, px: sx - i, py: sy });
    this.dir = 0;
    this.turns = [];
    this.grow = 0;
    this.stepT = 0;
    this.power = 0;
    this.pose = null;
    this.hooks.input.reset();
    for (const b of this.balls) this.dropBall(b);
    this.balls = [];
    for (const g of this.gulls) this.dropGull(g);
    this.gulls = [];
    for (const p of this.pirates) p.img.destroy();
    this.pirates = [];
    for (let i = 0; i < this.spec.pirates; i++) this.pirates.push(this.newPirate(3 + i * 2));
    this.ballT = 3;
    this.gullT = this.spec.gullEvery * 0.6;
  }

  clearItems() {
    for (const o of [this.food, this.coin, this.buoy]) if (o) this.dropItem(o);
    this.food = this.coin = this.buoy = null;
  }
  dropItem(o) {
    o.img.destroy();
    o.glow?.destroy();
  }

  // ---------- puan ----------
  addScore(n, x, y, color) {
    if (!n) return;
    this.score += n;
    if (this.score >= this.nextLife) {
      this.nextLife += C.extraLifeEvery;
      this.lives++;
      this.hooks.audio.play('life');
      this.popup(this.hooks.t('extraLife'), this.cx, this.oy + 60, '#9cff8a');
    }
    if (x !== undefined) this.popup('+' + n, x, y, color);
  }
  popup(text, x, y, color = '#ffe27a') {
    const tx = this.add
      .text(x, y, text, { fontFamily: 'Lilita, Arial', fontSize: '30px', color, stroke: '#102040', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(1000);
    this.tweens.add({ targets: tx, y: y - 50, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => tx.destroy() });
  }

  // ---------- hücre yardımcıları ----------
  snakeAt(x, y, skipTail = false) {
    const n = this.snake.length - (skipTail ? 1 : 0);
    for (let i = 0; i < n; i++) if (this.snake[i].x === x && this.snake[i].y === y) return i;
    return -1;
  }
  pirateAt(x, y) {
    return this.pirates.find((p) => !p.down && p.x === x && p.y === y);
  }
  itemAt(x, y) {
    return [this.food, this.coin, this.buoy].some((o) => o && o.x === x && o.y === y);
  }
  /** Boş hücre (Popeye'den uzak). Bulunamazsa null */
  freeCell(minDist = 4) {
    const h = this.snake[0];
    for (let tries = 0; tries < 400; tries++) {
      const x = Math.floor(Math.random() * C.cols),
        y = Math.floor(Math.random() * C.rows);
      const d = h ? Math.abs(x - h.x) + Math.abs(y - h.y) : 99;
      if (d < (tries < 300 ? minDist : 1)) continue;
      if (this.crates.has(key(x, y)) || this.snakeAt(x, y) >= 0 || this.itemAt(x, y) || this.pirateAt(x, y)) continue;
      return { x, y };
    }
    return null;
  }

  item(kind, cell, extra = {}) {
    const round = kind === 'coin' || kind === 'buoy';
    const img = this.sprite(kind, SIZE[kind], round).setFrame(F[kind]);
    const o = { kind, ...cell, img, t: 0, ...extra };
    o.base = img.scale;
    return o;
  }

  placeFood() {
    const c = this.freeCell(5);
    if (!c) return;
    const sup = (this.eaten + 1) % C.superEvery === 0;
    this.food = this.item('spinach', c, { super: sup });
    if (sup) this.food.glow = this.add.image(0, 0, 'glowG').setBlendMode(Phaser.BlendModes.ADD).setScale(0.9);
    this.food.img.setScale(0.01);
    this.tweens.add({ targets: this.food.img, scale: this.food.base, duration: 260, ease: 'Back.easeOut' });
  }

  // ---------- döngü ----------
  update(_, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    if (!this.spec) return;
    const live = this.state === 'intro' || this.state === 'play' || this.state === 'dying' || this.state === 'clearing';
    if (live) this.tick(dt);
    this.draw(dt);if(this.club3d)this.club3d.draw(dt);
  }

  tick(dt) {
    this.readInput();
    if (this.state === 'intro') {
      this.timer -= dt;
      if (this.timer <= 0) this.mode('play');
      return;
    }
    if (this.state === 'dying') {
      this.timer -= dt;
      if (this.timer <= 0) this.afterDeath();
      return;
    }
    if (this.state === 'clearing') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.hooks.save.setHiScore(this.score);
        this.mode('clear');
      }
      return;
    }
    // --- oynanış ---
    if (this.power > 0) this.power -= dt;
    if (this.pose && (this.pose.t -= dt) <= 0) this.pose = null;
    this.stepT += dt;
    const step = this.spec.step;
    while (this.stepT >= step && this.state === 'play') {
      this.stepT -= step;
      this.advance();
    }
    if (this.state !== 'play') return;
    this.itemTick(dt);
    this.ballTick(dt);
    this.gullTick(dt);
    this.pirateTick(dt);
  }

  /** Dokunma / tuş yönlerini sıraya alır (en çok 2 dönüş; geri dönüş yok sayılır) */
  readInput() {
    const inp = this.hooks.input;
    let d;
    while ((d = inp.take()) >= 0) {
      if (this.state !== 'play' && this.state !== 'intro') continue;
      const last = this.turns.length ? this.turns[this.turns.length - 1] : this.dir;
      if (d === last || (d + 2) % 4 === last) continue;
      if (this.turns.length < 2) this.turns.push(d);
    }
  }

  advance() {
    if (this.turns.length) this.dir = this.turns.shift();
    const head = this.snake[0];
    const [dx, dy] = DIRS[this.dir];
    const nx = head.x + dx,
      ny = head.y + dy;
    for (const s of this.snake) {
      s.px = s.x;
      s.py = s.y;
    }
    if (!inside(nx, ny)) return this.lose('edge');
    const ck = key(nx, ny);
    if (this.crates.has(ck)) {
      if (this.power <= 0) return this.lose('hit');
      this.smashCrate(nx, ny);
    }
    if (this.snakeAt(nx, ny, this.grow === 0) > 0) return this.lose('hit');
    const pirate = this.pirateAt(nx, ny);
    if (pirate) {
      if (this.power <= 0) return this.lose('hit');
      this.knockPirate(pirate);
    }
    const tail = this.snake[this.snake.length - 1];
    const old = { x: tail.x, y: tail.y };
    for (let i = this.snake.length - 1; i > 0; i--) {
      this.snake[i].x = this.snake[i - 1].x;
      this.snake[i].y = this.snake[i - 1].y;
    }
    head.x = nx;
    head.y = ny;
    if (this.grow > 0) {
      this.grow--;
      this.snake.push({ x: old.x, y: old.y, px: old.x, py: old.y });
    }
    this.hooks.audio.play('pump', 0.12, 0.9 + Math.random() * 0.2);
    this.pickups(nx, ny);
  }

  pickups(x, y) {
    const p = this.at(x, y);
    const gull = this.gulls.find((g) => g.state === 'sit' && g.cx === x && g.cy === y);
    if (gull) {
      this.addScore(C.scores.gull, p.x, p.y - 70, '#bfe8ff');
      this.hooks.audio.play('treat');
      gull.state = 'out';
      gull.caught = true;
      gull.t = 0;
    }
    const f = this.food;
    if (f && f.x === x && f.y === y) {
      this.food = null;
      this.dropItem(f);
      this.eaten++;
      this.grow++;
      if (f.super) {
        this.power = C.power;
        this.addScore(C.scores.superSpinach, p.x, p.y - 50, '#9cff8a');
        this.hooks.audio.play('pickup');
        this.pose = { f: F.hero.spinach, t: 0.45 };
        this.sparkle(p.x, p.y, 0x9cff6a, 16);
      } else {
        this.addScore(C.scores.spinach, p.x, p.y - 50);
        this.hooks.audio.play('gem', 0.8);
        this.pose = { f: F.hero.spinach, t: 0.25 };
        this.sparkle(p.x, p.y, 0x7ed957, 8);
      }
      if (this.eaten >= this.spec.goal) return this.stageClear();
      if (this.eaten % C.coinEvery === 0 && !this.coin) {
        const c = this.freeCell(4);
        if (c) this.coin = this.item('coin', c);
      }
      if (this.spec.buoy && !this.buoyDone && this.eaten >= Math.floor(this.spec.goal / 2)) {
        this.buoyDone = true;
        const c = this.freeCell(5);
        if (c) this.buoy = this.item('buoy', c);
      }
      this.placeFood();
    }
    if (this.coin && this.coin.x === x && this.coin.y === y) {
      window.Club?.wallet?.adjust(10,'Snake · picked gold');
      this.addScore(C.scores.coin, p.x, p.y - 50);
      this.hooks.audio.play('treat', 0.8);
      this.sparkle(p.x, p.y, 0xffd84a, 10);
      this.dropItem(this.coin);
      this.coin = null;
    }
    if (this.buoy && this.buoy.x === x && this.buoy.y === y) {
      this.lives++;
      this.hooks.audio.play('life');
      this.popup(this.hooks.t('extraLife'), p.x, p.y - 50, '#9cff8a');
      this.dropItem(this.buoy);
      this.buoy = null;
    }
  }

  itemTick(dt) {
    for (const k of ['coin', 'buoy']) {
      const o = this[k];
      if (!o) continue;
      o.t += dt;
      const life = k === 'coin' ? C.coinTime : C.buoyTime;
      if (o.t >= life) {
        this.dropItem(o);
        this[k] = null;
      }
    }
  }

  smashCrate(x, y) {
    const k = key(x, y);
    this.crates.get(k)?.destroy();
    this.crates.delete(k);
    const p = this.at(x, y);
    this.addScore(C.scores.crate, p.x, p.y - 40);
    this.hooks.audio.play('crash', 0.7);
    this.debris(p.x, p.y, 0xb9773c, 10);
  }

  // ---------- gülleler ----------
  ballTick(dt) {
    if (this.spec.balls) {
      this.ballT -= dt;
      if (this.ballT <= 0) {
        this.ballT = this.spec.ballEvery * (0.75 + Math.random() * 0.5);
        this.spawnBall();
      }
    }
    for (const b of this.balls) {
      if (b.warn > 0) {
        b.warn -= dt;
        continue;
      }
      b.x += b.dx * this.spec.ballSpeed * dt;
      b.y += b.dy * this.spec.ballSpeed * dt;
      b.spin += dt * 12 * (b.dx || b.dy);
      const cx = Math.round(b.x),
        cy = Math.round(b.y);
      if ((b.dx > 0 && b.x > C.cols + 0.5) || (b.dx < 0 && b.x < -1.5) || (b.dy > 0 && b.y > C.rows + 0.5) || (b.dy < 0 && b.y < -1.5)) {
        b.gone = true;
        continue;
      }
      if (inside(cx, cy) && this.crates.has(key(cx, cy))) {
        const p = this.at(cx, cy);
        this.debris(p.x, p.y, 0x333333, 8);
        this.hooks.audio.play('squash', 0.6);
        b.gone = true;
        continue;
      }
      const bp = this.ballPos(b);
      // pirate
      for (const pr of this.pirates) {
        if (pr.down) continue;
        const pp = this.lerpPos(pr, pr.t / this.spec.pirateStep);
        if (Math.hypot(pp.x - bp.x, pp.y - bp.y) < S * 0.6) {
          this.knockPirate(pr);
          b.gone = true;
        }
      }
      if (b.gone) continue;
      // Popeye ve fıçılar
      const a = this.stepT / this.spec.step;
      for (let i = 0; i < this.snake.length; i++) {
        const sp = this.lerpPos(this.snake[i], a);
        if (Math.hypot(sp.x - bp.x, sp.y - bp.y) > S * (i ? 0.55 : 0.62)) continue;
        b.gone = true;
        if (i === 0) {
          if (this.power > 0) {
            this.addScore(C.scores.ball, bp.x, bp.y - 40);
            this.hooks.audio.play('squash');
            this.debris(bp.x, bp.y, 0x333333, 10);
          } else this.lose('hit');
        } else this.cutAt(i);
        break;
      }
    }
    this.balls = this.balls.filter((b) => {
      if (b.gone) this.dropBall(b);
      return !b.gone;
    });
  }

  spawnBall() {
    const h = this.snake[0];
    const horiz = Math.random() < 0.5;
    const fromLow = Math.random() < 0.5;
    // Popeye'ye yakın bir satır / sütun seçilir (biraz rastgele)
    const pick = (v, max) => Math.max(0, Math.min(max - 1, v + Math.round((Math.random() - 0.5) * 6)));
    const b = { warn: 1.2, spin: 0 };
    if (horiz) {
      b.y = pick(h.y, C.rows);
      b.x = fromLow ? -1 : C.cols;
      b.dx = fromLow ? 1 : -1;
      b.dy = 0;
    } else {
      b.x = pick(h.x, C.cols);
      b.y = fromLow ? -1 : C.rows;
      b.dy = fromLow ? 1 : -1;
      b.dx = 0;
    }
    b.img = this.sprite('ball', SIZE.ball, true).setFrame(F.ball);
    this.balls.push(b);
    this.hooks.audio.play('wobble', 0.35, 1.4);
  }
  dropBall(b) {
    b.img.destroy();
  }
  ballPos(b) {
    return { x: this.ox + b.x * S + S / 2, y: this.oy + b.y * S + S / 2 };
  }

  /** i. fıçıdan itibaren halat kopar, fıçılar denize yuvarlanır */
  cutAt(i) {
    const a = this.stepT / this.spec.step;
    const lost = this.snake.splice(i);
    lost.forEach((s, k) => {
      const p = this.lerpPos(s, a);
      const img = this.sprite('barrel', SIZE.barrel, true).setFrame(F.barrel).setPosition(p.x, p.y).setDepth(p.y);
      this.tweens.add({ targets: img, alpha: 0, angle: 200 * (k % 2 ? 1 : -1), y: p.y + 30, scale: img.scale * 0.4, delay: k * 60, duration: 650, onComplete: () => img.destroy() });
    });
    this.grow = 0;
    this.hooks.audio.play('crash');
    this.cameras.main.shake(160, 0.006);
  }

  // ---------- martılar (ıspanak hırsızı) ----------
  gullTick(dt) {
    if (this.spec.gulls && this.food && !this.gulls.some((g) => g.state !== 'out')) {
      this.gullT -= dt;
      if (this.gullT <= 0) {
        this.gullT = this.spec.gullEvery * (0.8 + Math.random() * 0.4);
        const sx = this.ox + Math.random() * C.cols * S;
        const img = this.sprite('gull', SIZE.gull).setFrame(F.gull.fly);
        this.gulls.push({ state: 'in', x: sx, y: -60, t: 0, img });
        this.hooks.audio.play('warp', 0.4, 1.3);
      }
    }
    for (const g of this.gulls) {
      g.t += dt;
      if (g.state === 'in') {
        if (!this.food) {
          g.state = 'out';
          g.t = 0;
          continue;
        }
        const tp = this.at(this.food.x, this.food.y);
        const k = Math.min(1, dt * 2.2);
        g.x = lerp(g.x, tp.x, k);
        g.y = lerp(g.y, tp.y + 6, k);
        if (Math.hypot(g.x - tp.x, g.y - tp.y - 6) < 6) {
          g.state = 'sit';
          g.t = 0;
          g.cx = this.food.x;
          g.cy = this.food.y;
        }
      } else if (g.state === 'sit') {
        const f = this.food;
        if (!f || f.x !== g.cx || f.y !== g.cy) {
          g.state = 'out';
          g.t = 0;
        } else if (g.t > 2.4) {
          // ıspanağı kapıp uçar; yenisi başka yerde çıkar
          this.dropItem(f);
          this.food = null;
          g.carry = true;
          g.state = 'out';
          g.t = 0;
          this.hooks.audio.play('wobble', 0.6, 1.2);
          this.placeFood();
        }
      } else {
        g.y -= dt * 260;
        g.x += dt * (g.caught ? 200 : 90);
        if (g.y < -80) g.gone = true;
      }
    }
    this.gulls = this.gulls.filter((g) => {
      if (g.gone) this.dropGull(g);
      return !g.gone;
    });
  }

  dropGull(g) {
    g.img.destroy();
    g.carryImg?.destroy();
  }

  // ---------- korsanlar ----------
  newPirate(delay) {
    const img = this.sprite('pirate', SIZE.pirate).setFrame(F.pirate.front[0]).setVisible(false);
    return { x: 0, y: 0, px: 0, py: 0, t: 0, down: delay, stuck: 0, img, flip: false };
  }

  pirateTick(dt) {
    for (const p of this.pirates) {
      if (p.down > 0) {
        p.down -= dt;
        if (p.down <= 0) {
          // en uzak köşelerden birinde çıkar
          const h = this.snake[0];
          const corners = [[1, 1], [C.cols - 2, 1], [1, C.rows - 2], [C.cols - 2, C.rows - 2]]
            .map(([x, y]) => this.nearFree(x, y))
            .filter(Boolean)
            .sort((a, b) => Math.abs(b.x - h.x) + Math.abs(b.y - h.y) - (Math.abs(a.x - h.x) + Math.abs(a.y - h.y)));
          const c = corners[Math.floor(Math.random() * Math.min(2, corners.length))];
          if (!c) {
            p.down = 1;
            continue;
          }
          Object.assign(p, { x: c.x, y: c.y, px: c.x, py: c.y, t: 0, stuck: 0 });
          p.img.setVisible(true).setAlpha(0);
          this.tweens.add({ targets: p.img, alpha: 1, duration: 400 });
        }
        continue;
      }
      p.t += dt;
      if (p.t < this.spec.pirateStep * (this.power > 0 ? 1.6 : 1)) continue;
      p.t = 0;
      p.px = p.x;
      p.py = p.y;
      const n = this.pirateMove(p);
      if (!n) {
        if (++p.stuck >= 4) {
          // kıstırıldı: denize düşer
          const pp = this.at(p.x, p.y);
          this.addScore(C.scores.pirate, pp.x, pp.y - 70, '#ffb3a0');
          this.knockPirate(p, true);
        }
        continue;
      }
      p.stuck = 0;
      const h = this.snake[0];
      if (n.x === h.x && n.y === h.y) {
        if (this.power > 0) {
          this.knockPirate(p);
          continue;
        }
        p.x = n.x;
        p.y = n.y;
        return this.lose('hit');
      }
      if (n.x !== p.x) p.flip = n.x < p.x;
      p.x = n.x;
      p.y = n.y;
    }
  }

  /** Popeye'ye en kısa yol (BFS); fıçılar, sandıklar ve diğer korsanlar engel. Güçlü Popeye'den kaçar. */
  pirateMove(p) {
    const h = this.snake[0];
    const blocked = (x, y) =>
      !inside(x, y) ||
      this.crates.has(key(x, y)) ||
      this.snakeAt(x, y) > 0 ||
      this.pirates.some((o) => o !== p && !o.down && o.x === x && o.y === y);
    const opts = DIRS.map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).filter((c) => !blocked(c.x, c.y));
    if (!opts.length) return null;
    if (this.power > 0) {
      opts.sort((a, b) => Math.abs(b.x - h.x) + Math.abs(b.y - h.y) - (Math.abs(a.x - h.x) + Math.abs(a.y - h.y)));
      return opts[0];
    }
    // baştan geriye BFS: her hücrenin Popeye'ye uzaklığı
    const dist = new Map([[key(h.x, h.y), 0]]);
    const q = [[h.x, h.y]];
    while (q.length) {
      const [x, y] = q.shift();
      const d = dist.get(key(x, y));
      for (const [dx, dy] of DIRS) {
        const nx = x + dx,
          ny = y + dy,
          k = key(nx, ny);
        if (dist.has(k) || blocked(nx, ny)) continue;
        dist.set(k, d + 1);
        q.push([nx, ny]);
      }
    }
    let best = null,
      bd = Infinity;
    for (const o of opts) {
      const d = dist.get(key(o.x, o.y)) ?? 999 + Math.random() * 10;
      if (d < bd || (d === bd && Math.random() < 0.5)) {
        bd = d;
        best = o;
      }
    }
    return best;
  }

  nearFree(x, y) {
    for (let r = 0; r < 4; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const cx = x + dx,
            cy = y + dy;
          if (inside(cx, cy) && !this.crates.has(key(cx, cy)) && this.snakeAt(cx, cy) < 0 && !this.pirateAt(cx, cy)) return { x: cx, y: cy };
        }
    return null;
  }

  knockPirate(p, quiet = false) {
    const pos = this.lerpPos(p, 1);
    if (!quiet) this.addScore(C.scores.pirate, pos.x, pos.y - 70, '#ffb3a0');
    this.hooks.audio.play('wobble');
    const ghost = this.sprite('pirate', SIZE.pirate).setFrame(F.pirate.front[2]).setPosition(pos.x, pos.y).setDepth(pos.y);
    this.tweens.add({ targets: ghost, y: pos.y - 90, angle: 300, alpha: 0, duration: 800, ease: 'Cubic.easeOut', onComplete: () => ghost.destroy() });
    p.img.setVisible(false);
    p.down = 6;
  }

  // ---------- can kaybı / bölüm sonu ----------
  lose(why) {
    this.state = 'dying';
    this.timer = C.deathPause;
    this.pose = { f: why === 'edge' ? F.hero.fall : F.hero.dizzy, t: 99 };
    this.hooks.audio.play('die');
    this.cameras.main.shake(220, 0.01);
  }

  afterDeath() {
    this.lives--;
    if (this.lives <= 0) {
      this.hooks.save.setHiScore(this.score);
      this.mode('over');
      return;
    }
    this.respawn();
    this.state = 'intro';
    this.timer = 1;
  }

  stageClear() {
    this.clearBonus = this.snake.length * C.scores.segment + C.scores.clearStep * this.stage;
    if(!this.clubRewarded){
      const coins=Math.min(105,30+Math.min(this.snake.length,35)+Math.min(this.stage,20));
      if(window.Club?.wallet?.adjust(coins,'Snake · stage '+this.stage))this.clubRewarded=true;
    }
    this.addScore(this.clearBonus, this.cx, this.oy + 40);
    this.pose = { f: F.hero.win, t: 99 };
    for (const p of this.pirates) if (!p.down) this.knockPirate(p, true);
    for (const b of this.balls) b.gone = true;
    this.state = 'clearing';
    this.timer = 1.9;
    this.hooks.audio.play('clear');
  }

  // ---------- çizim ----------
  lerpPos(s, a) {
    const t = Math.max(0, Math.min(1, a));
    return this.at(lerp(s.px, s.x, t), lerp(s.py, s.y, t));
  }

  /** Popeye'nin ekrandaki yeri (sahneye dokunma yönü için) */
  headPos() {
    const h = this.snake[0];
    return h ? this.lerpPos(h, this.stepT / this.spec.step) : { x: this.cx, y: 360 };
  }

  draw(dt) {
    const now = this.time.now / 1000;
    const moving = this.state === 'play';
    const a = moving ? this.stepT / this.spec.step : 1;
    const pts = this.snake.map((s) => this.lerpPos(s, a));
    // halat
    const r = this.rope;
    r.clear();
    if (pts.length > 1) {
      for (const [w, c] of [[7, 0x3b2410], [3.5, 0xe8d6a6]]) {
        r.lineStyle(w, c, 1);
        r.beginPath();
        r.moveTo(pts[0].x, pts[0].y + 4);
        for (let i = 1; i < pts.length; i++) r.lineTo(pts[i].x, pts[i].y + 2);
        r.strokePath();
      }
    }
    // fıçılar
    while (this.bodyPool.length < pts.length - 1) this.bodyPool.push(this.sprite('barrel', SIZE.barrel, true).setFrame(F.barrel));
    this.bodyPool.forEach((img, i) => {
      const s = this.snake[i + 1];
      if (!s) return img.setVisible(false);
      const p = pts[i + 1];
      const q = pts[i];
      const vertical = Math.abs(q.y - p.y) > Math.abs(q.x - p.x);
      const wob = moving ? Math.sin(now * 14 + i * 0.9) * 0.06 : 0;
      img.setVisible(true).setPosition(p.x, p.y + 2).setDepth(p.y).setRotation((vertical ? Math.PI / 2 : 0) + wob);
      img.setTint(this.power > 0 && ((now * 6 + i) % 2 < 1) ? 0xc8ffb0 : 0xffffff);
    });
    // Popeye
    const hp = pts[0];
    if (hp) {
      let frame = this.dir === 3 ? F.hero.back[0] : F.hero.front[0];
      if (this.power > 0) frame = F.hero.win;
      if (this.pose) frame = this.pose.f;
      const bob = moving ? Math.abs(Math.sin(now * 16)) * 4 : 0;
      this.hero.setVisible(true).setFrame(frame).setPosition(hp.x, hp.y + S * 0.42 - bob).setDepth(hp.y + 1);
      this.hero.setFlipX(this.dir === 2);
      this.hero.setAngle(this.state === 'dying' ? Math.sin(now * 30) * 6 : 0);
      const pw = this.power > 0;
      this.heroGlow.setVisible(pw).setPosition(hp.x, hp.y).setScale(1.2 + Math.sin(now * 10) * 0.12);
      if (pw && this.power < 1.5) this.heroGlow.setAlpha(Math.sin(now * 25) > 0 ? 1 : 0.3);
      else this.heroGlow.setAlpha(1);
    } else this.hero.setVisible(false);
    // eşyalar
    for (const o of [this.food, this.coin, this.buoy]) {
      if (!o) continue;
      const p = this.at(o.x, o.y);
      const round = o.kind !== 'spinach';
      o.img.setPosition(p.x, round ? p.y : p.y + S * 0.42 + Math.sin(now * 4 + o.x) * 1.5).setDepth(p.y);
      if (o.kind === 'coin') o.img.setScale(o.base * Math.abs(Math.cos(now * 3)) + 0.01, o.base);
      if (o.kind === 'buoy') o.img.setAngle(Math.sin(now * 3) * 12);
      const life = o.kind === 'coin' ? C.coinTime : o.kind === 'buoy' ? C.buoyTime : 0;
      o.img.setAlpha(life && life - o.t < 2 && Math.sin(now * 25) < 0 ? 0.3 : 1);
      if (o.glow) o.glow.setPosition(p.x, p.y).setDepth(p.y - 1).setScale(0.8 + Math.sin(now * 6) * 0.15);
    }
    // gülleler + uyarı okları
    const m = this.marks;
    m.clear();
    for (const b of this.balls) {
      const bp = this.ballPos(b);
      b.img.setPosition(bp.x, bp.y).setDepth(bp.y).setRotation(b.spin).setVisible(b.warn <= 0);
      if (b.warn > 0 && Math.sin(now * 20) > -0.3) {
        // tahta kenarında yanıp sönen ok
        const ex = Math.max(this.ox + 12, Math.min(this.ox + C.cols * S - 12, bp.x + b.dx * S));
        const ey = Math.max(this.oy + 12, Math.min(this.oy + C.rows * S - 12, bp.y + b.dy * S));
        m.fillStyle(0xff3b2f, 0.9);
        m.lineStyle(3, 0x2a0a06, 1);
        const ax = b.dx,
          ay = b.dy,
          px = -ay,
          py = ax;
        m.beginPath();
        m.moveTo(ex + ax * 16, ey + ay * 16);
        m.lineTo(ex - ax * 10 + px * 14, ey - ay * 10 + py * 14);
        m.lineTo(ex - ax * 10 - px * 14, ey - ay * 10 - py * 14);
        m.closePath();
        m.fillPath();
        m.strokePath();
      }
    }
    // martılar
    for (const g of this.gulls) {
      const flying = g.state !== 'sit';
      g.img.setFrame(flying ? (Math.sin(now * 18) > 0 ? F.gull.fly : F.gull.sit) : F.gull.sit);
      g.img.setPosition(g.x, g.y + S * 0.4).setDepth(g.y + 2);
      g.img.setFlipX(g.state === 'out');
      if (g.carry && !g.carryImg) g.carryImg = this.sprite('spinach', SIZE.spinach * 0.7).setFrame(F.spinach);
      if (g.carryImg) g.carryImg.setPosition(g.x, g.y + S * 0.75).setDepth(g.y + 1);
    }
    // korsanlar
    for (const p of this.pirates) {
      if (p.down > 0) continue;
      const pp = this.lerpPos(p, p.t / this.spec.pirateStep);
      const up = p.y < p.py;
      const fr = up ? F.pirate.back[0] : F.pirate.front[Math.floor(now * 6) % 4];
      p.img.setFrame(fr).setPosition(pp.x, pp.y + S * 0.42).setDepth(pp.y + 1).setFlipX(p.flip);
      p.img.setTint(this.power > 0 ? 0x9fb8ff : 0xffffff);
    }
    // efektler
    this.fx = this.fx.filter((f) => {
      f.t += dt;
      f.img.x += f.vx * dt;
      f.img.y += f.vy * dt;
      f.vy += 500 * dt;
      f.img.setAlpha(Math.max(0, 1 - f.t / f.life));
      if (f.t >= f.life) f.img.destroy();
      return f.t < f.life;
    });
  }

  sparkle(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const img = this.add.circle(x, y, 4 + Math.random() * 3, color).setDepth(950);
      this.fx.push({ img, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 120, t: 0, life: 0.6 });
    }
  }
  debris(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const img = this.add.rectangle(x, y, 6 + Math.random() * 6, 4 + Math.random() * 4, color).setDepth(950).setAngle(Math.random() * 180);
      this.fx.push({ img, vx: (Math.random() - 0.5) * 320, vy: -120 - Math.random() * 200, t: 0, life: 0.7 });
    }
  }
}
