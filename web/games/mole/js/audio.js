const SOUNDS = 'register push applause angry pickup die clear gameover click life victory harbor'.split(' ');
// Kodla üretilen kısa sesler (dosya gerekmez): fıçıdan çıkış, yumruk, boşa vuruş, kask, bomba, fitil, martı, gülüş, kombo
function noise(ctx, dur) {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = b;
  return s;
}
function env(ctx, out, vol, a, dur) {
  const g = ctx.createGain();
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  return g;
}
function filtered(ctx, out, dur, type, f0, f1, vol, a = 0.005) {
  const n = noise(ctx, dur),
    f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(f0, ctx.currentTime);
  f.frequency.exponentialRampToValueAtTime(f1, ctx.currentTime + dur);
  n.connect(f);
  f.connect(env(ctx, out, vol, a, dur));
  n.start();
}
function tone(ctx, out, type, f0, f1, vol, dur, delay = 0) {
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(ctx.currentTime);
  o.stop(t + dur + 0.05);
}
const SYNTH = {
  // fıçıdan çıkış: kısa "pop"
  pop(ctx, out, vol) {
    tone(ctx, out, 'sine', 260, 720, 0.35 * vol, 0.09);
    filtered(ctx, out, 0.05, 'bandpass', 1800, 900, 0.25 * vol, 0.002);
  },
  // yumruk: tok vuruş + kısa çınlama
  bonk(ctx, out, vol) {
    tone(ctx, out, 'sine', 210, 60, 0.9 * vol, 0.18);
    filtered(ctx, out, 0.09, 'lowpass', 2400, 300, 0.7 * vol, 0.002);
    tone(ctx, out, 'square', 880, 640, 0.07 * vol, 0.08, 0.01);
  },
  // boşa savrulan yumruk: hava hışırtısı
  whiff(ctx, out, vol) {
    filtered(ctx, out, 0.18, 'bandpass', 600, 2600, 0.45 * vol, 0.03);
  },
  // tencere kask: metal çınlama
  clang(ctx, out, vol) {
    tone(ctx, out, 'triangle', 1250, 1180, 0.32 * vol, 0.45);
    tone(ctx, out, 'sine', 2730, 2650, 0.16 * vol, 0.32);
    filtered(ctx, out, 0.05, 'highpass', 3000, 2000, 0.4 * vol, 0.002);
  },
  // bomba patlaması: gümbürtü + hışırtı
  boom(ctx, out, vol) {
    filtered(ctx, out, 0.9, 'lowpass', 1600, 60, 1.3 * vol, 0.004);
    tone(ctx, out, 'sine', 120, 30, 1.0 * vol, 0.7);
    filtered(ctx, out, 0.35, 'highpass', 2500, 900, 0.35 * vol, 0.004);
  },
  // fitil cızırtısı
  hiss(ctx, out, vol) {
    filtered(ctx, out, 0.35, 'highpass', 5200, 4200, 0.28 * vol, 0.02);
    tone(ctx, out, 'sine', 260, 720, 0.25 * vol, 0.09);
  },
  // martı çığlığı
  squawk(ctx, out, vol) {
    tone(ctx, out, 'sawtooth', 1300, 700, 0.09 * vol, 0.16);
    tone(ctx, out, 'sawtooth', 1500, 820, 0.08 * vol, 0.14, 0.17);
  },
  // kaçan korsanın gülüşü: "ha-ha-ha"
  laugh(ctx, out, vol) {
    for (let i = 0; i < 3; i++) tone(ctx, out, 'square', 330 - i * 30, 250 - i * 30, 0.09 * vol, 0.09, i * 0.12);
  },
  // kombo arttı: yukarı çıkan üçlü
  combo(ctx, out, vol) {
    for (let i = 0; i < 3; i++) tone(ctx, out, 'triangle', 660 * Math.pow(1.26, i), 680 * Math.pow(1.26, i), 0.2 * vol, 0.12, i * 0.07);
  },
};
const format = new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'mp3';
export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.raw = new Map();
    this.buffers = new Map();
    this.track = null;
    this.hidden = false;
  }

  /** Efekt dosyalarını indirir; her dosyada onProgress(0..1) çağrılır */
  async preload(onProgress) {
    let done = 0;
    await Promise.all(
      SOUNDS.map(async (name) => {
        try {
          const res = await fetch(`./assets/audio/${name}.${format}`);
          if (res.ok) this.raw.set(name, await res.arrayBuffer());
        } catch (_) {
          /* ses inemezse oyun sessiz devam eder */
        }
        done++;
        if (onProgress) onProgress(done / SOUNDS.length);
      }),
    );
    if (this.ctx) this._decode();
  }

  _decode() {
    for (const [name, ab] of this.raw) {
      if (this.buffers.has(name)) continue;
      this.buffers.set(name, null);
      try {
        this.ctx.decodeAudioData(
          ab.slice(0),
          (buf) => {
            this.buffers.set(name, buf);
            if (name === 'harbor') this.music(buf);
          },
          () => {},
        );
      } catch (_) {
        /* yok say */
      }
    }
  }

  /** İlk dokunuşta ses motorunu açar */
  unlock() {
    if (this.hidden) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
      this._decode();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.sfxGain.gain.value = this.settings.muted ? 0 : 0.9;
    this.musicGain.gain.value = this.settings.muted || this.settings.musicOff ? 0 : 0.29;
  }

  /** 0 = hepsi açık, 1 = müzik kapalı, 2 = hepsi kapalı */
  get soundState() {
    return this.settings.muted ? 2 : this.settings.musicOff ? 1 : 0;
  }

  cycleSound() {
    const s = (this.soundState + 1) % 3;
    this.settings.musicOff = s >= 1;
    this.settings.muted = s === 2;
    this.applyVolumes();
    return s;
  }

  setBackground(hidden) {
    this.hidden = hidden;
    if (!this.ctx) return;
    try {
      if (hidden) this.ctx.suspend();
      else this.ctx.resume();
    } catch (_) {
      /* yok say */
    }
  }

  play(name, vol = 1, rate = 1) {
    if (this.settings.muted || this.hidden) return;
    if (SYNTH[name]) {
      if (window.Club?.enabled && window.Club.sfx?.(name, vol, rate)) return;
      if (!this.ctx) return;
      return SYNTH[name](this.ctx, this.sfxGain, vol);
    }
    if (!this.ctx) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  music(buf) {
    if (window.Club?.enabled || this.track) return;
    const s = (this.track = this.ctx.createBufferSource());
    s.buffer = buf;
    s.loop = true;
    s.connect(this.musicGain);
    s.start();
  }
}
