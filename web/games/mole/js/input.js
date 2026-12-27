// Girdi: ekrana dokunma (çok parmak), fare tıklaması, klavye (test).
// Dokunuşlar oyun koordinatına (W x 720) çevrilip kuyruğa yazılır; sahne hangi fıçıya denk geldiğini bulur.
import { platform } from './platform.js';

// Klavye: fıçı ızgarası (üst satır Q W E R, orta A S D F, alt Z X C V)
const GRID = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'];
// Sayı tuşları: 7 8 9 üst, 4 5 6 orta, 1 2 3 alt (3 sütunlu bölümler için)
const NUM = { Numpad7: 0, Numpad8: 1, Numpad9: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, Numpad1: 6, Numpad2: 7, Numpad3: 8 };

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
  /** area: oyun ekranı öğesi (#screen), size(): {W} oyun eni */
  constructor(area, size, back, unlock) {
    this.queue = [];
    window.addEventListener(
      'pointerdown',
      (e) => {
        unlock();
        if (e.target.closest('button, #shade, #home, #tools')) return;
        const b = area.getBoundingClientRect();
        if (!b.width) return;
        const x = ((e.clientX - b.left) / b.width) * size().W,
          y = ((e.clientY - b.top) / b.height) * 720;
        if (x < 0 || y < 0 || y > 720) return;
        e.preventDefault();
        this.push({ x, y });
      },
      { passive: false },
    );
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.code;
      if (e.repeat) return;
      unlock();
      if (k === 'KeyO') fullscreen();
      if (k === 'Escape' || k === 'KeyP') back();
      const i = GRID.indexOf(k);
      if (i >= 0) {
        e.preventDefault();
        this.push({ key: i, grid4: true });
      } else if (k in NUM) {
        e.preventDefault();
        this.push({ key: NUM[k] });
      }
    });
  }
  push(t) {
    if (this.queue.length < 6) this.queue.push(t);
  }
  take() {
    return this.queue.length ? this.queue.shift() : null;
  }
  reset() {
    this.queue.length = 0;
  }
}
