// Bilgisayar rakip. Seviye değerleri: rt tepki aralığı (sn), err konum hatası (px), spd hız çarpanı,
// jump zıplama isteği (0..1), smart top fileye gitsin diye vuruş noktası seçme (0..1).
import { G, predict } from './physics.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export const LEVELS = {
  easy: { rt: 0.3, err: 50, spd: 0.78, jump: 0.2, smart: 0.45, miss: 0.2 },
  medium: { rt: 0.18, err: 28, spd: 0.9, jump: 0.5, smart: 0.72, miss: 0.09 },
  hard: { rt: 0.11, err: 16, spd: 1, jump: 0.85, smart: 0.92, miss: 0.035 },
};
export function mix(a, b, k) {
  const o = {};
  for (const key in a) o[key] = a[key] + (b[key] - a[key]) * k;
  return o;
}

export class AI {
  constructor(idx, level, rnd = Math.random) {
    this.i = idx;
    this.L = level;
    this.rnd = rnd;
    this.next = 0;
    this.tx = null;
    this.noise = 0;
    this.wantJump = false;
  }
  think(w, dt) {
    const p = w.players[this.i],
      s = p.side,
      b = w.ball,
      L = this.L,
      R = G.BALL_R;
    this.next -= dt;
    if (this.next <= 0) {
      this.next = L.rt * (0.7 + this.rnd() * 0.6);
      this.noise = (this.rnd() * 2 - 1) * L.err;
      // ara sıra topu yanlış okur (bir vuruş boyunca)
      if (this.missRally !== w.ball.touches + w.rally * 4) {
        this.missRally = w.ball.touches + w.rally * 4;
        this.blunder = this.rnd() < L.miss ? (this.rnd() < 0.5 ? -1 : 1) * (70 + this.rnd() * 60) : 0;
      }
      this.noise += this.blunder || 0;
      this.plan(w, p);
    }
    let move = 0,
      jump = false;
    if (this.tx != null) {
      const d = this.tx - p.x;
      move = Math.abs(d) < 6 ? 0 : clamp(d / 40, -1, 1);
    }
    // zıplama: top yaklaşıyor ve kafanın üstünde, uygun yükseklikte
    if (p.ground && (w.phase === 'rally' || w.phase === 'serve') && b.touchSide === s) {
      const dx = (b.x - p.x) * -s, // fileye doğru pozitif
        above = b.y - (p.y + G.P_HEAD);
      const near = Math.abs(b.x - p.x) < 60;
      if (near && b.vy < 0 && above > 70 && above < 230 && this.wantJump) jump = true;
      // fileye yakın, yüksek top: smaç
      if (this.spike && Math.abs(b.x - p.x) < 90 && Math.abs(p.x) < 300 && b.y > G.NET_H + 40 && b.vy < 200 && above > 90 && above < 250) jump = true;
    }
    return { move, jump, speed: L.spd };
  }
  plan(w, p) {
    const s = p.side,
      b = w.ball,
      L = this.L,
      home = s * G.WALL * 0.45;
    this.wantJump = this.rnd() < L.jump * 0.5;
    if (this.nextSpikeRoll !== w.rally) {
      this.nextSpikeRoll = w.rally;
      this.spike = this.rnd() < L.jump;
    }
    if (w.phase === 'point' || w.phase === 'over') {
      this.tx = home;
      return;
    }
    if (w.phase === 'serve') {
      // servis: topun altına, fileye göndermek için dışarıdan vur
      if (w.server === s) this.tx = b.x + s * (14 + this.rnd() * 12);
      else this.tx = home;
      return;
    }
    const hitH = G.P_HEAD + G.P_R * 0.7 + (this.wantJump ? 90 : 0);
    const pr = predict(b, hitH);
    const coming = b.touchSide === s || (pr && Math.sign(pr.x) === s);
    if (!pr || !coming || Math.sign(pr.x) !== s) {
      // top karşı tarafta: savunma yerine geç (topun yatay konumunu biraz izle)
      const guard = clamp(b.x * 0.2 + home, Math.min(home, s * 140), Math.max(home, s * 140));
      this.tx = s * G.WALL * 0.5 * 0.6 + guard * 0.4;
      return;
    }
    // vuruş noktası: topu fileye göndermek için topun dış tarafında dur
    let off = 10 + L.smart * 22;
    if (b.touches >= 2) off += 10 * L.smart; // son dokunuş: mutlaka karşıya
    // fileye çok yakın top: altına girme, file önünde kal
    const x = pr.x + s * off * (this.rnd() < L.smart ? 1 : 0.3) + this.noise * (b.touches >= 2 ? 0.5 : 1);
    this.tx = x;
  }
}
