// Shared data-driven music and SFX engine for Popeye Arcade Club.
// Sound modes: 0 = music + effects, 1 = effects only, 2 = silent.

const MUSIC_BASE = 'assets/audio/music/';
const SFX_BASE = 'assets/audio/sfx/';

const TRACKS = new Set([
  'home',
  'billiards', 'bowling', 'golf', 'darts', 'puck',
  'volley', 'ski', 'rally', 'rapids', 'kite',
  'pinball', 'mole', 'bumper', 'crane',
  'lantern', 'mirror', 'switch', 'pipeline',
  'snake', 'headball',
]);

// [clipId, volume, pitchJitter]
const COMMON_SFX = {
  click: ['ui_click', 0.72, 0.04],
  soft: ['ui_soft', 0.65, 0.04],
  back: ['ui_back', 0.72, 0.03],
  open: ['ui_open', 0.75, 0.03],
  coin: ['ui_coin', 0.85, 0.05],
  buy: ['ui_buy', 0.9, 0],
  daily: ['ui_daily', 0.95, 0],
  win: ['win', 0.95, 0],
  lost: ['lose', 0.9, 0],
  lose: ['lose', 0.9, 0],
  timeout: ['lose', 0.9, 0],
  power: ['powerup', 0.9, 0.03],
  powerup: ['powerup', 0.9, 0.03],
  combo: ['combo', 0.9, 0.04],
  tick: ['tick', 0.75, 0.03],
  applause: ['applause', 0.85, 0],
  popper: ['popper', 0.85, 0],
  alert: ['alert', 0.85, 0],
  error: ['error', 0.85, 0],
  chime: ['chime', 0.85, 0.03],
  ding: ['ding', 0.88, 0.03],
  whistle: ['whistle', 0.82, 0.03],
};

// Per-game semantic event -> [clipId, volume, pitchJitter]
const GAME_SFX = {
  billiards: {
    shot: ['cue_shot', 0.95, 0.06],
    throw: ['cue_shot', 0.9, 0.06],
    hit: ['ball_clack', 0.88, 0.09],
    wall: ['ball_wall', 0.72, 0.08],
    place: ['ui_soft', 0.68, 0.05],
    pot: ['pocket_pot', 0.96, 0.04],
    goal: ['pocket_pot', 0.96, 0.04],
    bull: ['ding', 0.92, 0.03],
    serve: ['chime', 0.82, 0],
    scratch: ['scratch_foul', 0.88, 0],
    miss: ['scratch_foul', 0.82, 0],
    concede: ['scratch_foul', 0.85, 0],
  },
  bowling: {
    throw: ['bowl_throw', 0.9, 0.05],
    pin: ['pin_hit', 0.88, 0.1],
    hit: ['pin_hit', 0.86, 0.1],
    wall: ['ball_wall', 0.7, 0.06],
    strike: ['strike_crash', 1.0, 0.03],
    spare: ['combo', 0.95, 0.03],
    goal: ['strike_crash', 1.0, 0.03],
    bull: ['ding', 0.92, 0.03],
    serve: ['chime', 0.82, 0],
    gutter: ['gutter_miss', 0.9, 0],
    miss: ['gutter_miss', 0.85, 0],
    concede: ['gutter_miss', 0.85, 0],
  },
  darts: {
    throw: ['dart_throw', 0.85, 0.08],
    hit: ['dart_hit', 0.94, 0.08],
    wall: ['ball_wall', 0.7, 0.06],
    bull: ['dart_bull', 1.0, 0.03],
    goal: ['dart_bull', 0.98, 0.03],
    serve: ['chime', 0.82, 0],
    miss: ['error', 0.85, 0],
    concede: ['error', 0.85, 0],
  },
  puck: {
    hit: ['puck_hit', 0.9, 0.09],
    wall: ['puck_wall', 0.72, 0.09],
    goal: ['goal_horn', 0.92, 0.02],
    serve: ['whistle', 0.72, 0.03],
    concede: ['error', 0.88, 0],
  },
  ski: {
    gate: ['ski_gate', 0.86, 0.08],
    cargo: ['chime', 0.88, 0.05],
    clear: ['combo', 0.94, 0],
    hit: ['ski_crash', 0.95, 0.06],
    bank: ['ski_crash', 0.84, 0.06],
  },
  rally: {
    pass: ['rally_pass', 0.84, 0.08],
    gate: ['rally_pass', 0.84, 0.08],
    drift: ['rally_drift', 0.88, 0.06],
    cargo: ['ui_coin', 0.88, 0.06],
    clear: ['combo', 0.94, 0],
    hit: ['rally_bump', 0.94, 0.06],
    bump: ['rally_bump', 0.88, 0.06],
    bank: ['rally_bump', 0.8, 0.06],
  },
  rapids: {
    gate: ['rapids_gate', 0.86, 0.08],
    cargo: ['ui_coin', 0.88, 0.05],
    clear: ['combo', 0.94, 0],
    hit: ['rock_hit', 0.94, 0.06],
    bank: ['water_splash', 0.82, 0.08],
  },
  kite: {
    ring: ['wind_ring', 0.88, 0.07],
    gate: ['wind_ring', 0.86, 0.07],
    cargo: ['chime', 0.88, 0.05],
    clear: ['combo', 0.94, 0],
    cloud: ['cloud_zap', 0.9, 0.05],
    tension: ['error', 0.75, 0.06],
    hit: ['cloud_zap', 0.9, 0.05],
    bank: ['cloud_zap', 0.84, 0.05],
  },
  pinball: {
    flip: ['flipper', 0.86, 0.06],
    launch: ['pin_launch', 0.92, 0.04],
    sling: ['pin_sling', 0.84, 0.08],
    wall: ['puck_wall', 0.62, 0.08],
    hit: ['puck_hit', 0.76, 0.08],
    bumper: ['pin_bumper', 0.9, 0.08],
    target: ['ding', 0.88, 0.06],
    goal: ['pin_bumper', 0.94, 0.05],
    serve: ['pin_launch', 0.85, 0.05],
    drain: ['pin_drain', 0.92, 0],
    concede: ['pin_drain', 0.88, 0],
  },
  bumper: {
    bump: ['boat_bump', 0.9, 0.08],
    ringout: ['ringout', 0.98, 0.04],
    save: ['chime', 0.88, 0],
    out: ['water_splash', 0.94, 0.05],
    crate: ['ui_coin', 0.88, 0.06],
    wave: ['wave_hit', 0.9, 0.05],
    buoy: ['buoy_bell', 0.84, 0.06],
    combo: ['combo', 0.92, 0.05],
    ram: ['boat_ram', 0.94, 0.06],
    up: ['powerup', 0.92, 0],
  },
  crane: {
    grab: ['crane_grab', 0.9, 0.05],
    release: ['crane_release', 0.8, 0.05],
    thud: ['crate_thud', 0.9, 0.06],
    deliver: ['crane_deliver', 0.94, 0.04],
    safe: ['chime', 0.88, 0],
    zone: ['combo', 0.94, 0],
    wrong: ['error', 0.88, 0],
    blocked: ['error', 0.84, 0],
    tip: ['alert', 0.84, 0],
    drop: ['crate_crash', 0.94, 0.05],
    crash: ['crate_crash', 0.94, 0.05],
    broke: ['crate_crash', 0.94, 0.05],
  },
  lantern: {
    push: ['stone_push', 0.84, 0.08],
    undo: ['ui_back', 0.72, 0.05],
    slot: ['relic_get', 0.94, 0.04],
    relic: ['relic_get', 0.94, 0.04],
    pull: ['ui_open', 0.82, 0.05],
    extra: ['chime', 0.88, 0],
    exit: ['combo', 0.94, 0],
    spot: ['guard_spot', 0.92, 0],
    crush: ['crate_crash', 0.92, 0],
    hit: ['crate_crash', 0.9, 0],
    airless: ['lose', 0.88, 0],
  },
  mirror: {
    turn: ['mirror_turn', 0.84, 0.08],
    undo: ['ui_back', 0.72, 0.05],
    flow: ['beam_lock', 0.94, 0.04],
    winlight: ['beam_lock', 0.98, 0.03],
    extra: ['chime', 0.88, 0],
    crush: ['error', 0.85, 0],
    hit: ['error', 0.85, 0],
    airless: ['lose', 0.88, 0],
  },
  switch: {
    push: ['switch_flip', 0.86, 0.07],
    undo: ['ui_back', 0.72, 0.05],
    slot: ['circuit_slot', 0.94, 0.04],
    relic: ['circuit_slot', 0.94, 0.04],
    pull: ['ui_open', 0.82, 0.05],
    extra: ['chime', 0.88, 0],
    exit: ['combo', 0.94, 0],
    crush: ['error', 0.85, 0],
    hit: ['error', 0.85, 0],
    airless: ['lose', 0.88, 0],
  },
  pipeline: {
    click: ['ui_soft', 0.68, 0.05],
    shield: ['pipe_shield', 0.86, 0.05],
    turn: ['pipe_turn', 0.84, 0.08],
    undo: ['ui_back', 0.72, 0.05],
    flow: ['water_flow', 0.94, 0.05],
    extra: ['chime', 0.88, 0],
    crush: ['error', 0.85, 0],
    hit: ['error', 0.85, 0],
    airless: ['lose', 0.88, 0],
  },
  headball: {
    hit: ['ball_kick', 0.94, 0.08],
    spike: ['power_kick', 1.0, 0.06],
    applause: ['applause', 0.88, 0],
    point: ['goal_horn', 0.82, 0.02],
    click: ['ui_click', 0.75, 0],
    lose: ['lose', 0.9, 0],
    win: ['win', 0.98, 0],
    tick: ['tick', 0.75, 0],
    pickup: ['powerup', 0.94, 0],
    whistle: ['whistle', 0.84, 0.03],
  },
  volley: {
    whistle: ['whistle', 0.82, 0.03],
  },
  mole: {
    pop: ['barrel_pop', 0.84, 0.1],
    bonk: ['punch_bonk', 0.95, 0.08],
    whiff: ['dart_throw', 0.74, 0.08],
    clang: ['pot_clang', 0.94, 0.07],
    boom: ['bomb_boom', 0.98, 0.04],
    hiss: ['cloud_zap', 0.62, 0.1],
    squawk: ['seagull', 0.84, 0.08],
    laugh: ['scratch_foul', 0.8, 0.08],
    combo: ['combo', 0.9, 0.06],
  },
};

export class ClubAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.mode = 0; // 0: music+fx, 1: fx only, 2: silent
    this.trackId = 'home';
    this.musicRate = 1;
    this.paused = false;
    this.hidden = typeof document !== 'undefined' && document.hidden;
    this.blockers = new Set();
    this.musicBuffers = new Map();
    this.musicPending = new Map();
    this.sfxBuffers = new Map();
    this.sfxPending = new Map();
    this.currentMusic = null; // { id, source, gain }
    this.playSeq = 0;
    this.lastPlayed = new Map();

    if (typeof window !== 'undefined') {
      const unlockNow = () => this.unlock();
      window.addEventListener('pointerdown', unlockNow, { passive: true });
      window.addEventListener('keydown', unlockNow, { passive: true });
      document.addEventListener('visibilitychange', () => {
        this.hidden = document.hidden;
        this._syncState();
      });
      window.addEventListener('pagehide', () => {
        this.hidden = true;
        this._syncState();
      });
      window.addEventListener('pageshow', () => {
        this.hidden = document.hidden;
        this._syncState();
      });
    }
  }

  _ensureCtx() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      const ctx = new AC();
      const master = ctx.createGain();
      const musicGain = ctx.createGain();
      const sfxGain = ctx.createGain();
      musicGain.connect(master);
      sfxGain.connect(master);
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      this.musicGain = musicGain;
      this.sfxGain = sfxGain;
      this._applyGains(true);
      return ctx;
    } catch {
      return null;
    }
  }

  unlock() {
    if (this.hidden || this.blockers.size > 0) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        this._syncState();
        this._ensureMusicPlaying();
      }).catch(() => {});
    } else {
      this._syncState();
      this._ensureMusicPlaying();
    }
    // Preload core UI sounds on first unlock
    this._preloadClips(['ui_click', 'ui_soft', 'ui_back', 'ui_open', 'ui_coin', 'ui_buy', 'ui_daily']);
  }

  setMode(mode) {
    this.mode = [0, 1, 2].includes(mode) ? mode : 0;
    this._syncState();
    if (this.mode === 0) this._ensureMusicPlaying();
  }

  setPaused(on) {
    this.paused = !!on;
    this._syncState();
  }

  setBlocked(reason, on) {
    if (on) this.blockers.add(reason);
    else this.blockers.delete(reason);
    this._syncState();
  }

  setMusicRate(rate) {
    const r = Math.max(0.75, Math.min(1.35, Number(rate) || 1));
    this.musicRate = r;
    if (this.currentMusic?.source && this.ctx) {
      try {
        this.currentMusic.source.playbackRate.setTargetAtTime(r, this.ctx.currentTime, 0.25);
      } catch {}
    }
  }

  setTrack(id) {
    const next = TRACKS.has(id) ? id : 'home';
    this.musicRate = 1;
    if (next !== 'home') this.preloadGame(next);
    if (this.trackId === next && this.currentMusic?.id === next) {
      this._syncState();
      return;
    }
    this.trackId = next;
    if (this.ctx) this._startTrack(next);
  }

  preloadGame(gameId) {
    const table = GAME_SFX[gameId];
    const clips = new Set(['win', 'lose', 'powerup', 'combo', 'ui_click']);
    if (table) {
      for (const spec of Object.values(table)) clips.add(spec[0]);
    }
    this._preloadClips([...clips]);
    if (this.ctx && TRACKS.has(gameId)) this._loadMusic(gameId);
  }

  _preloadClips(list) {
    if (!this.ctx) return;
    for (const id of list) this._loadSfx(id);
  }

  _isMutedAll() {
    return this.hidden || this.blockers.size > 0 || this.mode === 2;
  }

  _isMusicAllowed() {
    return !this._isMutedAll() && this.mode === 0 && !this.paused;
  }

  _applyGains(immediate = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const silent = this._isMutedAll();
    const targetMaster = silent ? 0 : 1;
    const targetMusic = this._isMusicAllowed() ? 0.34 : 0;
    const targetSfx = silent ? 0 : 0.94;
    for (const [node, val] of [[this.master, targetMaster], [this.musicGain, targetMusic], [this.sfxGain, targetSfx]]) {
      node.gain.cancelScheduledValues(t);
      if (immediate) node.gain.setValueAtTime(val, t);
      else {
        node.gain.setValueAtTime(node.gain.value, t);
        node.gain.linearRampToValueAtTime(val, t + 0.14);
      }
    }
  }

  _syncState() {
    if (!this.ctx) return;
    this._applyGains(false);
    if (this.hidden || this.blockers.size > 0) {
      if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    } else if (this.mode !== 2) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (this._isMusicAllowed()) this._ensureMusicPlaying();
    }
  }

  _ensureMusicPlaying() {
    if (!this.ctx || !this._isMusicAllowed()) return;
    if (this.currentMusic?.id === this.trackId) return;
    this._startTrack(this.trackId);
  }

  async _loadMusic(id) {
    if (this.musicBuffers.has(id)) return this.musicBuffers.get(id);
    if (this.musicPending.has(id)) return this.musicPending.get(id);
    const ctx = this._ensureCtx();
    if (!ctx) return null;
    const p = fetch(MUSIC_BASE + id + '.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (buf) this.musicBuffers.set(id, buf);
        this.musicPending.delete(id);
        return buf;
      })
      .catch(() => {
        this.musicPending.delete(id);
        return null;
      });
    this.musicPending.set(id, p);
    return p;
  }

  async _loadSfx(clipId) {
    if (this.sfxBuffers.has(clipId)) return this.sfxBuffers.get(clipId);
    if (this.sfxPending.has(clipId)) return this.sfxPending.get(clipId);
    const ctx = this._ensureCtx();
    if (!ctx) return null;
    const p = fetch(SFX_BASE + clipId + '.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (buf) this.sfxBuffers.set(clipId, buf);
        this.sfxPending.delete(clipId);
        return buf;
      })
      .catch(() => {
        this.sfxPending.delete(clipId);
        return null;
      });
    this.sfxPending.set(clipId, p);
    return p;
  }

  async _startTrack(id) {
    const seq = ++this.playSeq;
    const buf = await this._loadMusic(id);
    if (!buf || seq !== this.playSeq || this.trackId !== id || !this.ctx) return;

    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Fade out previous music source smoothly
    if (this.currentMusic) {
      const prev = this.currentMusic;
      this.currentMusic = null;
      try {
        prev.gain.gain.cancelScheduledValues(t);
        prev.gain.gain.setValueAtTime(prev.gain.gain.value, t);
        prev.gain.gain.linearRampToValueAtTime(0, t + 0.22);
        prev.source.stop(t + 0.25);
      } catch {}
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = this.musicRate;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(1, t + 0.24);

    src.connect(g);
    g.connect(this.musicGain);
    src.start(t);

    this.currentMusic = { id, source: src, gain: g };
    this._applyGains(false);
  }

  _playBuffer(buf, vol = 1, jitter = 0, rate = 1) {
    if (!this.ctx || this._isMutedAll() || !buf) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const pitch = jitter > 0 ? rate * (1 + (Math.random() * 2 - 1) * jitter) : rate;
    src.playbackRate.value = Math.max(0.5, Math.min(2.0, pitch));
    const g = this.ctx.createGain();
    g.gain.value = Math.max(0, Math.min(1.5, vol));
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
    return true;
  }

  ui(event, volScale = 1) {
    const spec = COMMON_SFX[event];
    if (!spec) return false;
    return this._trigger(spec, volScale, 1, 'ui:' + event);
  }

  gameSfx(gameId, event, volScale = 1, rate = 1) {
    const spec = GAME_SFX[gameId]?.[event] || COMMON_SFX[event];
    if (!spec) return false;
    return this._trigger(spec, volScale, rate, gameId + ':' + event);
  }

  _trigger(spec, volScale, rate, throttleKey) {
    if (this._isMutedAll()) return true; // Handled cleanly (muted)
    const now = performance.now();
    const prev = this.lastPlayed.get(throttleKey) || 0;
    if (now - prev < 28) return true; // Prevent rapid physics collision audio spam
    this.lastPlayed.set(throttleKey, now);

    const ctx = this._ensureCtx();
    if (!ctx) return false;
    const [clipId, baseVol, jitter] = spec;
    const buf = this.sfxBuffers.get(clipId);
    if (buf) {
      this._playBuffer(buf, baseVol * volScale, jitter, rate);
      return true;
    }
    this._loadSfx(clipId).then((loaded) => {
      if (loaded && !this._isMutedAll()) {
        this._playBuffer(loaded, baseVol * volScale, jitter, rate);
      }
    });
    return true;
  }
}

export const clubAudio = new ClubAudio();
