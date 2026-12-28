// Sesler (Web Audio). Ses düğmesi 3 dokunuş: 0 hepsi açık → 1 müzik kapalı → 2 hepsi kapalı → 0.
// Hakem düdüğü kodla üretilir (dosya yok).
import { read, save } from './save.js';
const CLIPS = ['click', 'hit', 'spike', 'net', 'thud', 'whoosh', 'pickup', 'popper', 'applause', 'point', 'lose', 'win', 'tick', 'miss'];
export const audio = {
  mode: [0,1,2].includes(+read('sound',0))?+read('sound',0):0,
  blockers:new Set(),
  block(reason,on){if(on)this.blockers.add(reason);else this.blockers.delete(reason);this.sync();},
  sync(){if(!this.ctx)return;const silent=this.blockers.size>0;this.music.gain.value=silent||this.mode?0:.18;this.fx.gain.value=silent||this.mode===2?0:1;},
  clips: {},
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended'&&!this.blockers.size) this.ctx.resume();
      return;
    }
    const c = (this.ctx = new AudioContext());
    this.fx = c.createGain();
    this.fx.connect(c.destination);
    const load = (id) =>
      fetch('assets/sounds/' + id + '.ogg')
        .then((r) => r.arrayBuffer())
        .then((b) => c.decodeAudioData(b));
    for (const id of CLIPS)
      load(id)
        .then((b) => (this.clips[id] = b))
        .catch(() => {});
    this.music = c.createGain();
    this.music.connect(c.destination);
    this.sync();
    if (!window.Club?.enabled) {
      load('tide')
        .then((buffer) => {
          const loop = (this.loop = c.createBufferSource());
          loop.buffer = buffer;
          loop.loop = true;
          loop.playbackRate.value = 1.08;
          loop.connect(this.music);
          loop.start();
        })
        .catch(() => {});
    }
  },
  cycle() {
    this.mode = (this.mode + 1) % 3;
    save('sound', this.mode);
    this.sync();
  },
  play(k, vol = 1, rate = 1) {
    if (this.blockers.size || this.mode === 2 || !this.ctx || !this.clips[k]) return;
    const a = this.ctx.createBufferSource();
    a.buffer = this.clips[k];
    a.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    a.connect(g);
    g.connect(this.fx);
    a.start();
  },
  // hakem düdüğü: iki tonlu, titreşimli kısa sinyal
  whistle(len = 0.32, vol = 0.22) {
    if (this.blockers.size || this.mode === 2) return;
    if (window.Club?.enabled && window.Club.sfx?.('whistle', Math.min(1, vol * 3.8))) return;
    if (!this.ctx) return;
    const c = this.ctx,
      t = c.currentTime,
      g = c.createGain(),
      bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2900;
    bp.Q.value = 3;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.setValueAtTime(vol, t + len - 0.05);
    g.gain.linearRampToValueAtTime(0, t + len);
    const lfo = c.createOscillator(),
      lg = c.createGain();
    lfo.frequency.value = 38;
    lg.gain.value = 120;
    lfo.connect(lg);
    for (const f of [2750, 3020]) {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      lg.connect(o.frequency);
      o.connect(bp);
      o.start(t);
      o.stop(t + len);
    }
    lfo.start(t);
    lfo.stop(t + len);
    bp.connect(g);
    g.connect(this.fx);
  },
};
