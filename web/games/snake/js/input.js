// Girdi: dört yön düğmesi (dokunmatik), kaydırma / dokunma (main.js -> tap), klavye.
// Yönler: 0 sağ, 1 aşağı, 2 sol, 3 yukarı.
import { platform } from './platform.js';

const KEYS = {
  ArrowRight: 0, KeyD: 0, Numpad6: 0,
  ArrowDown: 1, KeyS: 1, Numpad2: 1,
  ArrowLeft: 2, KeyA: 2, Numpad4: 2,
  ArrowUp: 3, KeyW: 3, Numpad8: 3,
};

export async function fullscreen() {
  if (platform.isNativeApp()) return;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      screen.orientation?.unlock?.();
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const root = document.documentElement;
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      await screen.orientation?.lock?.('landscape');
    }
  } catch {}
}

export class Input {
  /** buttons: [sağ, aşağı, sol, yukarı] DOM düğmeleri */
  constructor(buttons, back, unlock) {
    this.buttons = buttons;
    this.queue = [];
    buttons.forEach((el, dir) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        unlock();
        el.classList.add('pressed');
        this.tap(dir);
      });
      const up = () => el.classList.remove('pressed');
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, up);
    });
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.code;
      if (k in KEYS || k === 'Space') e.preventDefault();
      if (e.repeat) return;
      unlock();
      if (k === 'KeyO') fullscreen();
      if (k === 'Escape' || k === 'KeyP') back();
      if (k in KEYS) {
        this.tap(KEYS[k]);
        this.buttons[KEYS[k]].classList.add('pressed');
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code in KEYS) this.buttons[KEYS[e.code]].classList.remove('pressed');
    });
  }
  /** Yön isteği sıraya girer (en çok 3) */
  tap(dir) {
    if (this.queue.length < 3) this.queue.push(dir);
  }
  /** Sıradaki yön, yoksa -1 */
  take() {
    return this.queue.length ? this.queue.shift() : -1;
  }
  reset() {
    this.queue.length = 0;
    for (const el of this.buttons) el.classList.remove('pressed');
  }
}
