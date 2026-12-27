// Popeye Snake — tüm ayarlar tek yerde.
import { deviceLanguage } from './lang/index.js';
export const DEFAULT_SETTINGS = { lang: deviceLanguage(), musicOff: false, muted: false };

// AdMob kimlikleri (tek merkez). appId Android manifestine scripts/hazirla.js ile yazılır.
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~4018703143',
  interstitialId: 'ca-app-pub-7983529419004158/3196576068',
  rewardedId: 'ca-app-pub-7983529419004158/2001401127',
  rewardedInterstitialId: 'ca-app-pub-7983529419004158/6351709670',
  isTestMode: false,
  interstitialCooldown: 100, // sn: iki geçiş reklamı arası en az
  afterRewardQuiet: 60, // sn: ödüllü reklamdan sonra geçiş reklamı yok
};

export const C = {
  surum: '0.02',
  cols: 22, // tahta: sütun
  rows: 14, // tahta: satır
  cell: 40, // hücre (px)
  top: 108, // tahtanın üst kenarı (y)
  lives: 3,
  startLen: 4, // başlangıç: Popeye + 3 fıçı
  startCell: [4, 7], // Popeye'nin başladığı hücre (x, y), sağa gider
  intro: 1.4,
  deathPause: 1.5,
  power: 5, // süper ıspanak gücü (sn)
  superEvery: 5, // her 5. ıspanak süper
  coinEvery: 5, // her 5 ıspanakta bir altın çapa
  coinTime: 7,
  buoyTime: 8,
  extraLifeEvery: 10000,
  scores: { spinach: 50, superSpinach: 100, coin: 250, gull: 300, pirate: 500, crate: 20, ball: 100, segment: 20, clearStep: 200 },
};

// Tahta düzenleri: [x, y, en, boy] sandık dikdörtgenleri (22 x 14 tahta).
// Başlangıç şeridi (y = 7, x = 1..10) her düzende boş kalır.
export const LAYOUTS = [
  [],
  [[5, 3, 3, 1], [14, 3, 3, 1], [5, 10, 3, 1], [14, 10, 3, 1]],
  [[10, 2, 2, 4], [10, 9, 2, 3], [3, 2, 1, 3], [18, 9, 1, 3]],
  [[3, 3, 1, 3], [3, 10, 4, 1], [18, 3, 1, 3], [15, 10, 4, 1], [10, 4, 2, 1], [10, 10, 2, 1]],
  [[6, 2, 10, 1], [6, 11, 10, 1], [16, 5, 1, 4]],
  [[2, 2, 2, 2], [18, 2, 2, 2], [2, 10, 2, 2], [18, 10, 2, 2], [10, 5, 2, 1], [10, 9, 2, 1], [13, 6, 1, 2]],
  [[4, 2, 1, 4], [8, 9, 1, 4], [12, 2, 1, 4], [16, 9, 1, 4], [19, 4, 1, 3]],
  [[5, 4, 5, 1], [13, 4, 5, 1], [5, 10, 5, 1], [13, 10, 5, 1], [11, 6, 1, 3], [16, 6, 1, 1]],
];

export function stageSpec(stage) {
  const i = stage - 1;
  const hard = Math.min(1, i / 14); // 0..1 zorluk
  return {
    layout: LAYOUTS[i % LAYOUTS.length],
    goal: 8 + Math.min(10, i * 2), // yenecek ıspanak
    step: 0.15 - hard * 0.06, // bir hücre ilerleme süresi (sn)
    balls: stage >= 2, // gülleler
    ballEvery: 7.5 - hard * 3.5, // sn
    ballSpeed: 5 + hard * 4, // hücre/sn
    gulls: stage >= 3, // ıspanak hırsızı martı
    gullEvery: 16 - hard * 5,
    pirates: stage >= 4 ? (stage >= 9 ? 2 : 1) : 0, // kovalayan korsan
    pirateStep: 0.5 - hard * 0.16,
    buoy: stage % 3 === 0, // her 3. bölümde bir can simidi
  };
}
