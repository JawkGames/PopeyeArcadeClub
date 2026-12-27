// Popeye Mole — tüm ayarlar tek yerde.
import { deviceLanguage } from './lang/index.js';
export const DEFAULT_SETTINGS = { lang: deviceLanguage(), musicOff: false, muted: false };

// AdMob kimlikleri (tek merkez). appId Android manifestine scripts/hazirla.js ile yazılır.
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~7823050932',
  interstitialId: 'ca-app-pub-7983529419004158/7607428519',
  rewardedId: 'ca-app-pub-7983529419004158/8244209994',
  rewardedInterstitialId: 'ca-app-pub-7983529419004158/4981265177',
  isTestMode: false,
  interstitialCooldown: 100, // sn: iki geçiş reklamı arası en az
  afterRewardQuiet: 60, // sn: ödüllü reklamdan sonra geçiş reklamı yok
};

// Ekran: yükseklik 720 sabit, en W 960..1720. Üstte HUD, altında gemi güvertesi ve fıçılar.
export const LAYOUT = { hud: 78 };

/**
 * Fıçı yerleşimi: her fıçının ağız merkezi (x, y), ölçeği s ve fıçı eni bw.
 * Arka satır küçük ve sık (perspektif), ön satır büyük.
 */
export function holes(W, rows, cols) {
  const ROWY = rows === 2 ? [436, 598] : [322, 458, 598];
  const SC = rows === 2 ? [0.92, 1] : [0.8, 0.9, 1];
  const bw0 = Math.min(168, ((W - 160) / cols) * 0.6);
  const gap = Math.min(330, (W - 150) / cols);
  const out = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const s = SC[r];
      out.push({ r, c, i: out.length, x: W / 2 + (c - (cols - 1) / 2) * gap * (0.8 + 0.2 * s), y: ROWY[r], s, bw: bw0 * s });
    }
  return out;
}

export const C = {
  surum: '0.03',
  lives: 3,
  maxLives: 9,
  lifeEvery: 60000, // her bu kadar puanda +1 can
  intro: 2.2, // bölüm başı yazısı
  sinkT: 0.16, // inme süresi
  hitHold: 0.32, // vurulan korsan bu kadar sersem kalır, sonra iner
  hurtT: 1.25, // can gidince ara (ekran temizlenir)
  clearPause: 1.9,
  eatT: 0.7, // ıspanağı yeme
  powerT: 7, // ıspanak gücü
  punchT: 0.17, // Popeye'nin yumruk pozu
  comboStep: 5, // her bu kadar art arda vuruşta çarpan +1
  comboMax: 5,
  captainUp: 1.05, // kaptan bir fıçıda bu kadar kalır
  captainHop: 0.3, // kaptan iki fıçı arası
  scores: { pirate: 100, tough: 250, gull: 300, coin: 500, spinach: 200, bombAway: 50, captainHit: 200, captain: 3000 },
  // bölüm sonu isabet bonusu (oran -> puan) ve hiç can kaybetmeme bonusu
  aimBonus: [
    [0.95, 3000],
    [0.85, 1500],
    [0.7, 600],
  ],
  safeBonus: 2000,
};

/** Bölüm bilgisi: fıçı sayısı, hedef, hızlar ve çıkan şeylerin oranları */
export function stageInfo(stage) {
  const s = stage;
  return {
    rows: s <= 2 ? 2 : 3,
    cols: s <= 6 ? 3 : 4,
    goal: Math.min(40, 10 + s * 2), // vurulacak korsan
    up: Math.max(0.62, 1.7 - s * 0.06), // korsanın dışarıda kalma süresi
    rise: Math.max(0.1, 0.19 - s * 0.004),
    gap: Math.max(0.3, 1.0 - s * 0.042), // iki çıkış arası (ortalama)
    maxUp: Math.min(6, 1 + Math.floor((s + 1) / 3)), // aynı anda en çok
    bomb: s >= 2 ? Math.min(0.22, 0.08 + s * 0.01) : 0,
    tough: s >= 3 ? Math.min(0.35, 0.12 + s * 0.015) : 0,
    gull: s >= 4 ? 0.1 : 0,
    coin: 0.04,
    spinach: s >= 2,
    captain: s % 5 === 0 ? 5 + Math.floor(s / 10) : 0, // kaptanın canı (0 = yok)
  };
}

// Bölüm temaları (sırayla döner): gök, deniz, güverte tahtası, ışık
export const THEMES = [
  { name: 'morning', sky: ['#5fb6ee', '#d9f1ff'], sea: ['#2f8fc4', '#13507e'], wood: '#b07a45', sun: '#fff6cf' },
  { name: 'sunset', sky: ['#4a3d8f', '#f59d6b'], sea: ['#5a5ea3', '#24305f'], wood: '#a86a3c', sun: '#ffd08a' },
  { name: 'noon', sky: ['#3ea6e8', '#bfe8ff'], sea: ['#1f86b8', '#0e4a75'], wood: '#bb844d', sun: '#fffbe0' },
  { name: 'night', sky: ['#0b1440', '#2b3f7a'], sea: ['#1c3466', '#0a1838'], wood: '#8a5c36', sun: '#eef3ff', night: 1 },
];
