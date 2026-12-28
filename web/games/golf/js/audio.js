// Sesler (Web Audio). Ses düğmesi 3 dokunuş: 0 hepsi açık → 1 müzik kapalı → 2 hepsi kapalı → 0.
import { read, save } from './save.js';
const CLIPS = [
  'click',
  'putt',
  'drive',
  'wood',
  'stone',
  'sand',
  'pop',
  'cup',
  'bumper',
  'tunnel',
  'pickup',
  'anchor',
  'birdie',
  'popper',
  'applause',
  'bogey',
  'tick',
  'launch',
  'clear',
];
export const audio = {
  mode: +read('sound', 0),
  clips: {},
  rate: 1,
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const c = (this.ctx = new AudioContext());
    this.fx = c.createGain();
    this.fx.connect(c.destination);
    for (const id of CLIPS)
      fetch('assets/sounds/' + id + '.ogg')
        .then((r) => r.arrayBuffer())
        .then((b) => c.decodeAudioData(b))
        .then((b) => (this.clips[id] = b))
        .catch(() => {});
    this.music = c.createGain();
    this.music.connect(c.destination);
    this.music.gain.value = this.mode ? 0 : 0.22;
    if (!window.Club?.enabled) {
      fetch('assets/sounds/tide.ogg')
        .then((r) => r.arrayBuffer())
        .then((b) => c.decodeAudioData(b))
        .then((buffer) => {
          const loop = (this.loop = c.createBufferSource());
          loop.buffer = buffer;
          loop.loop = true;
          loop.playbackRate.value = this.rate;
          loop.connect(this.music);
          loop.start();
        })
        .catch(() => {});
    }
  },
  // her parkurun kendi müzik hızı / tonu
  course(rate) {
    this.rate = rate;
    if (window.Club?.enabled) window.Club.musicRate?.(rate);
    if (this.loop) this.loop.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.4);
  },
  cycle() {
    this.mode = (this.mode + 1) % 3;
    save('sound', this.mode);
    if (this.music) this.music.gain.value = this.mode ? 0 : 0.22;
  },
  play(k, vol = 1, rate = 1) {
    if (this.mode === 2 || !this.ctx || !this.clips[k]) return;
    const a = this.ctx.createBufferSource();
    a.buffer = this.clips[k];
    a.playbackRate.value = rate;
    if (vol !== 1) {
      const g = this.ctx.createGain();
      g.gain.value = vol;
      a.connect(g);
      g.connect(this.fx);
    } else a.connect(this.fx);
    a.start();
  },
};
