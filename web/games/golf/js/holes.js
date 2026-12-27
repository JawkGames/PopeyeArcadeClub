// 36 el yapımı delik (4 parkur × 9). Veri tabanlı: fizik (physics.js compile) ve çizim (view.js) aynı tanımı okur.
// Koordinatlar: dünya genişliği 720 px; y aşağı doğru artar. Başlangıç (tee) altta, delik (cup) üstte.
// Bölge türleri: sand, ice, deck, water, slope{g}, belt{g}, bump{k,dip}, launch{dir,dist}
// Hareketliler: arm (dönen kol), gate (açılıp kapanan kapak), slide (kayan sandık), boat, bridge (inip kalkan köprü),
//   gull (martı), wave (su bölgesini büyütüp küçülten dalga; bölgede wave: hareketli sırası+1)

// ---- şekil yardımcıları ----
const nrm = (x, y) => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
// Yol çizgisinden belirli yarı genişlikte koridor çokgeni (gönye köşeli)
function lane(path, hw) {
  const A = [],
    B = [];
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const a = i > 0 ? nrm(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : null;
    const b = i < path.length - 1 ? nrm(path[i + 1][0] - p[0], path[i + 1][1] - p[1]) : null;
    let n;
    if (!a) n = [-b[1], b[0]];
    else if (!b) n = [-a[1], a[0]];
    else {
      const m = nrm(-a[1] - b[1], a[0] + b[0]);
      const k = 1 / Math.max(0.4, m[0] * -a[1] + m[1] * a[0]);
      n = [m[0] * k, m[1] * k];
    }
    A.push([Math.round(p[0] + n[0] * hw), Math.round(p[1] + n[1] * hw)]);
    B.push([Math.round(p[0] - n[0] * hw), Math.round(p[1] - n[1] * hw)]);
  }
  return A.concat(B.reverse());
}
const box = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
const r = (x, y, w, h) => ['r', x, y, w, h];
const c = (x, y, rad) => ['c', x, y, rad];
const p = (...pts) => ['p', pts];

// Parkurlar: tema (zemin, saat), ad anahtarı i18n'de
export const COURSES = [
  { key: 'c1', sky: 0, floor: 'grass', music: 1 },
  { key: 'c2', sky: 1, floor: 'planks', music: 1.08 },
  { key: 'c3', sky: 2, floor: 'grass', music: 0.94 },
  { key: 'c4', sky: 3, floor: 'planks', music: 0.88 },
];

export const HOLES = [
  // ================= 1. PARKUR: Güneşli İskele (sabah) =================
  {
    // 1: düz yol (öğretici)
    par: 2,
    h: 1080,
    fair: lane(
      [
        [360, 990],
        [360, 150],
      ],
      125,
    ),
    tee: [360, 900],
    cup: [360, 290],
    anchor: [262, 190],
    posts: [[455, 560, 16, 'bollard']],
  },
  {
    // 2: kum tanıtımı
    par: 2,
    h: 1100,
    fair: lane(
      [
        [360, 1010],
        [360, 140],
      ],
      150,
    ),
    tee: [360, 930],
    cup: [400, 250],
    zones: [
      { t: 'sand', s: p([230, 560], [330, 520], [420, 545], [440, 640], [330, 690], [240, 650]) },
      { t: 'sand', s: c(500, 330, 44) },
    ],
    anchor: [240, 380],
  },
  {
    // 3: eğim tanıtımı, köşe
    par: 3,
    h: 1200,
    fair: lane(
      [
        [250, 1110],
        [250, 600],
        [470, 380],
        [470, 130],
      ],
      115,
    ),
    tee: [250, 1030],
    cup: [470, 230],
    zones: [
      { t: 'slope', s: r(150, 560, 210, 150), g: [170, 0] },
      { t: 'sand', s: c(560, 470, 38) },
    ],
    posts: [[330, 820, 18, 'barrel']],
    anchor: [150, 700],
  },
  {
    // 4: fıçılar arasında slalom
    par: 3,
    h: 1300,
    fair: lane(
      [
        [360, 1210],
        [360, 130],
      ],
      190,
    ),
    tee: [360, 1130],
    cup: [360, 240],
    posts: [
      [300, 920, 26, 'barrel'],
      [430, 820, 26, 'barrel'],
      [260, 680, 26, 'barrel'],
      [400, 560, 26, 'barrel'],
      [330, 430, 26, 'barrel'],
      [460, 330, 24, 'barrel'],
    ],
    blocks: [[185, 760, 70, 50, 'crate']],
    anchor: [520, 610],
  },
  {
    // 5: can simidi tamponları, L köşe
    par: 3,
    h: 1150,
    fair: [
      [120, 1060],
      [380, 1060],
      [380, 480],
      [620, 480],
      [620, 130],
      [120, 130],
    ],
    tee: [250, 980],
    cup: [530, 230],
    bumpers: [
      [250, 230, 30],
      [180, 420, 26],
    ],
    walls: [{ p: box(230, 560, 60, 60), closed: true, m: 'stone' }],
    zones: [{ t: 'sand', s: r(420, 400, 160, 60) }],
    anchor: [160, 170],
  },
  {
    // 6: dönen fener kolu
    par: 3,
    h: 1250,
    fair: lane(
      [
        [360, 1160],
        [360, 130],
      ],
      170,
    ),
    walls: [
      {
        p: [
          [190, 640],
          [300, 640],
        ],
      },
      {
        p: [
          [420, 640],
          [530, 640],
        ],
      },
    ],
    movers: [{ t: 'arm', x: 360, y: 640, len: 95, w: 16, speed: 1.3, arms: 2, kind: 'mill' }],
    tee: [360, 1080],
    cup: [360, 260],
    zones: [{ t: 'sand', s: c(250, 400, 40) }],
    anchor: [500, 300],
  },
  {
    // 7: boru (tünel) kısayolu
    par: 3,
    h: 1300,
    fair: [
      [100, 1210],
      [620, 1210],
      [620, 130],
      [100, 130],
    ],
    walls: [
      {
        p: [
          [360, 1210],
          [360, 470],
        ],
        m: 'stone',
      },
      {
        p: [
          [360, 330],
          [360, 130],
        ],
        m: 'stone',
      },
    ],
    tunnels: [{ a: [180, 560], b: [540, 1060], dir: [0, -1] }],
    tee: [230, 1120],
    cup: [500, 760],
    zones: [{ t: 'sand', s: r(380, 160, 230, 90) }],
    posts: [[500, 560, 20, 'barrel']],
    anchor: [150, 180],
  },
  {
    // 8: gölet ve ıspanak
    par: 3,
    h: 1300,
    fair: lane(
      [
        [360, 1210],
        [360, 120],
      ],
      220,
    ),
    tee: [360, 1130],
    cup: [360, 230],
    zones: [{ t: 'water', s: p([220, 520], [360, 460], [500, 520], [520, 680], [360, 760], [200, 690]) }],
    spinach: [180, 900],
    posts: [[560, 840, 22, 'bollard']],
    anchor: [360, 610],
  },
  {
    // 9: S kıvrım finali
    par: 4,
    h: 1600,
    fair: lane(
      [
        [200, 1510],
        [200, 1050],
        [520, 820],
        [520, 520],
        [220, 330],
        [220, 120],
      ],
      115,
    ),
    tee: [200, 1430],
    cup: [220, 210],
    zones: [
      { t: 'sand', s: c(430, 1000, 42) },
      { t: 'slope', s: r(420, 420, 210, 160), g: [-150, -40] },
    ],
    movers: [{ t: 'arm', x: 520, y: 690, len: 90, w: 14, speed: -1.1, arms: 1, kind: 'crane' }],
    bumpers: [[300, 1220, 24]],
    anchor: [600, 560],
  },

  // ================= 2. PARKUR: Balık Pazarı (öğle) =================
  {
    // 10: kayan sandık
    par: 2,
    h: 1150,
    fair: lane(
      [
        [360, 1060],
        [360, 140],
      ],
      150,
    ),
    movers: [{ t: 'slide', x1: 260, y1: 600, x2: 460, y2: 600, w: 90, h: 60, period: 3.2 }],
    tee: [360, 980],
    cup: [360, 260],
    anchor: [240, 200],
  },
  {
    // 11: zıt yönlü taşıma bantları
    par: 3,
    h: 1300,
    fair: lane(
      [
        [360, 1210],
        [360, 130],
      ],
      180,
    ),
    zones: [
      { t: 'belt', s: r(180, 820, 360, 90), g: [260, 0] },
      { t: 'belt', s: r(180, 560, 360, 90), g: [-260, 0] },
      { t: 'belt', s: r(180, 330, 360, 70), g: [200, 0] },
    ],
    tee: [360, 1130],
    cup: [300, 220],
    posts: [[470, 700, 20, 'barrel']],
    anchor: [520, 460],
  },
  {
    // 12: ıslak güverte, taş duvarlarda sekme
    par: 3,
    h: 1350,
    fair: [
      [140, 1260],
      [600, 1260],
      [600, 760],
      [380, 760],
      [380, 520],
      [600, 520],
      [600, 130],
      [140, 130],
    ],
    edge: 'stone',
    zones: [{ t: 'ice', s: r(140, 130, 460, 1130) }],
    walls: [{ p: box(250, 380, 60, 60), closed: true, m: 'stone' }],
    tee: [480, 1170],
    cup: [500, 260],
    anchor: [180, 1210],
  },
  {
    // 13: iskele kapağı (açılıp kapanır)
    par: 3,
    h: 1300,
    fair: lane(
      [
        [360, 1210],
        [360, 130],
      ],
      160,
    ),
    walls: [
      {
        p: [
          [200, 620],
          [300, 620],
        ],
      },
      {
        p: [
          [420, 620],
          [520, 620],
        ],
      },
    ],
    movers: [{ t: 'gate', x: 300, y: 620, len: 120, w: 12, a0: 0, a1: -1.45, period: 3.6 }],
    tee: [360, 1130],
    cup: [380, 260],
    zones: [{ t: 'sand', s: c(260, 420, 42) }],
    anchor: [480, 380],
  },
  {
    // 14: tek yönlü kapılar
    par: 3,
    h: 1300,
    fair: [
      [120, 1210],
      [600, 1210],
      [600, 130],
      [120, 130],
    ],
    walls: [
      {
        p: [
          [120, 760],
          [330, 760],
        ],
      },
      {
        p: [
          [460, 760],
          [600, 760],
        ],
      },
      {
        p: [
          [260, 460],
          [600, 460],
        ],
      },
    ],
    oneway: [
      { a: [330, 760], b: [460, 760], dir: [0, -1] },
      { a: [120, 460], b: [260, 460], dir: [0, -1] },
    ],
    tee: [400, 1130],
    cup: [470, 260],
    posts: [[250, 960, 22, 'barrel']],
    zones: [{ t: 'belt', s: r(260, 540, 330, 120), g: [-150, 0] }],
    anchor: [560, 560],
  },
  {
    // 15: martılar
    par: 3,
    h: 1350,
    fair: lane(
      [
        [360, 1260],
        [360, 130],
      ],
      200,
    ),
    movers: [
      { t: 'gull', x1: 280, y1: 880, x2: 440, y2: 820, period: 5 },
      { t: 'gull', x1: 420, y1: 560, x2: 290, y2: 520, period: 6, phase: 0.3 },
      { t: 'gull', x1: 330, y1: 330, x2: 400, y2: 280, period: 4.4, phase: 0.6 },
    ],
    zones: [{ t: 'sand', s: c(520, 640, 46) }],
    tee: [360, 1180],
    cup: [360, 220],
    anchor: [190, 300],
  },
  {
    // 16: vinç kolu (iki kollu)
    par: 3,
    h: 1350,
    fair: [
      [140, 1260],
      [580, 1260],
      [580, 130],
      [140, 130],
    ],
    movers: [{ t: 'arm', x: 360, y: 700, len: 160, w: 18, speed: 0.9, arms: 2, kind: 'crane' }],
    walls: [{ p: box(330, 670, 60, 60), closed: true, m: 'stone' }],
    zones: [{ t: 'ice', s: r(140, 900, 440, 140) }],
    tee: [360, 1180],
    cup: [360, 240],
    bumpers: [[200, 400, 24]],
    anchor: [540, 170],
  },
  {
    // 17: pazar tezgâhları labirenti
    par: 4,
    h: 1500,
    fair: [
      [100, 1410],
      [620, 1410],
      [620, 120],
      [100, 120],
    ],
    blocks: [
      [100, 1120, 340, 50, 'crate'],
      [280, 860, 340, 50, 'crate'],
      [100, 600, 340, 50, 'crate'],
      [280, 360, 340, 50, 'crate'],
    ],
    tee: [200, 1330],
    cup: [200, 220],
    movers: [{ t: 'slide', x1: 530, y1: 1000, x2: 530, y2: 740, w: 70, h: 50, period: 4 }],
    zones: [{ t: 'belt', s: r(110, 680, 160, 160), g: [0, -180] }],
    spinach: [560, 1300],
    anchor: [560, 480],
  },
  {
    // 18: pazar finali
    par: 4,
    h: 1650,
    fair: lane(
      [
        [360, 1560],
        [360, 1150],
        [180, 920],
        [180, 600],
        [480, 400],
        [480, 130],
      ],
      130,
    ),
    tee: [360, 1480],
    cup: [480, 230],
    movers: [
      { t: 'slide', x1: 250, y1: 1060, x2: 470, y2: 1060, w: 80, h: 50, period: 2.8 },
      { t: 'gate', x: 260, y: 760, len: 120, w: 12, a0: Math.PI, a1: Math.PI + 1.4, period: 4 },
    ],
    walls: [
      {
        p: [
          [60, 760],
          [140, 760],
        ],
      },
    ],
    zones: [
      { t: 'belt', s: r(330, 380, 280, 80), g: [0, -150] },
      { t: 'ice', s: r(70, 800, 220, 120) },
    ],
    anchor: [90, 650],
  },

  // ================= 3. PARKUR: Fener Burnu (gün batımı) =================
  {
    // 19: kanal ve tekne
    par: 3,
    h: 1350,
    fair: lane(
      [
        [360, 1260],
        [360, 130],
      ],
      200,
    ),
    zones: [
      { t: 'water', s: r(160, 620, 120, 110) },
      { t: 'water', s: r(400, 620, 160, 110) },
    ],
    movers: [{ t: 'boat', x1: 220, y1: 675, x2: 490, y2: 675, w: 110, h: 46, period: 5 }],
    tee: [360, 1180],
    cup: [360, 250],
    anchor: [520, 380],
  },
  {
    // 20: inip kalkan köprü
    par: 3,
    h: 1350,
    fair: lane(
      [
        [360, 1260],
        [360, 130],
      ],
      190,
    ),
    zones: [{ t: 'water', s: r(170, 580, 380, 150) }],
    movers: [{ t: 'bridge', r: [300, 580, 120, 150], period: 5 }],
    tee: [360, 1180],
    cup: [360, 250],
    spinach: [520, 1000],
    anchor: [200, 260],
  },
  {
    // 21: dalgalar (kıyı)
    par: 3,
    h: 1300,
    fair: [
      [120, 1210],
      [600, 1210],
      [600, 130],
      [120, 130],
    ],
    zones: [
      { t: 'water', s: r(120, 520, 140, 340), wave: 1 },
      { t: 'sand', s: r(260, 520, 120, 340) },
    ],
    movers: [{ t: 'wave', amp: 120, period: 4, side: 'right' }],
    tee: [470, 1120],
    cup: [250, 230],
    posts: [[480, 620, 22, 'bollard']],
    anchor: [160, 180],
  },
  {
    // 22: mancınık rampası (suyun üstünden)
    par: 2,
    h: 1300,
    fair: lane(
      [
        [360, 1210],
        [360, 130],
      ],
      170,
    ),
    zones: [
      { t: 'water', s: r(190, 460, 340, 240) },
      { t: 'launch', s: r(300, 760, 120, 60), dir: [0, -1], dist: 380 },
    ],
    tee: [360, 1130],
    cup: [360, 270],
    anchor: [230, 860],
  },
  {
    // 23: çukur (huni) ve tümsekler
    par: 2,
    h: 1150,
    fair: lane(
      [
        [360, 1060],
        [360, 140],
      ],
      180,
    ),
    zones: [
      { t: 'bump', s: c(360, 300, 120), k: 260, dip: true },
      { t: 'bump', s: c(260, 640, 70), k: 420 },
      { t: 'bump', s: c(460, 720, 70), k: 420 },
    ],
    tee: [360, 980],
    cup: [360, 300],
    anchor: [520, 480],
  },
  {
    // 24: fener pervanesi ikilisi
    par: 3,
    h: 1400,
    fair: lane(
      [
        [360, 1310],
        [360, 130],
      ],
      180,
    ),
    movers: [
      { t: 'arm', x: 260, y: 800, len: 100, w: 14, speed: 1.4, arms: 3, kind: 'mill' },
      { t: 'arm', x: 460, y: 520, len: 100, w: 14, speed: -1.2, arms: 3, kind: 'mill' },
    ],
    zones: [{ t: 'sand', s: c(330, 380, 40) }],
    tee: [360, 1230],
    cup: [380, 250],
    anchor: [520, 900],
  },
  {
    // 25: ada yeşili
    par: 3,
    h: 1350,
    fair: lane(
      [
        [360, 1260],
        [360, 120],
      ],
      210,
    ),
    zones: [
      { t: 'water', s: p([150, 140], [570, 140], [570, 640], [150, 640]), except: [r(260, 240, 200, 200)] },
      { t: 'launch', s: r(160, 760, 100, 60), dir: [0.45, -1], dist: 430 },
    ],
    movers: [{ t: 'bridge', r: [400, 440, 60, 200], period: 6 }],
    tee: [360, 1180],
    cup: [360, 340],
    anchor: [520, 1000],
    island: [260, 240, 200, 200],
  },
  {
    // 26: boru ağı
    par: 3,
    h: 1400,
    fair: [
      [100, 1310],
      [620, 1310],
      [620, 130],
      [100, 130],
    ],
    walls: [
      {
        p: [
          [100, 960],
          [620, 960],
        ],
        m: 'stone',
      },
      {
        p: [
          [100, 560],
          [620, 560],
        ],
        m: 'stone',
      },
    ],
    tunnels: [
      { a: [150, 1010], b: [570, 880], dir: [0, -1] },
      { a: [560, 1010], b: [150, 880], dir: [0, -1] },
      { a: [360, 620], b: [360, 480], dir: [0, -1] },
    ],
    posts: [
      [300, 760, 22, 'barrel'],
      [450, 700, 22, 'barrel'],
    ],
    zones: [{ t: 'water', s: r(240, 230, 240, 60) }],
    tee: [360, 1230],
    cup: [360, 200],
    anchor: [560, 620],
  },
  {
    // 27: burun finali
    par: 4,
    h: 1700,
    fair: lane(
      [
        [220, 1610],
        [220, 1200],
        [500, 960],
        [500, 600],
        [260, 400],
        [260, 120],
      ],
      125,
    ),
    zones: [
      { t: 'water', s: r(290, 1060, 120, 120) },
      { t: 'launch', s: r(440, 700, 120, 50), dir: [-0.55, -1], dist: 300 },
      { t: 'sand', s: c(320, 250, 36) },
      { t: 'bump', s: c(560, 850, 60), k: 380 },
    ],
    movers: [{ t: 'gull', x1: 200, y1: 1400, x2: 280, y2: 1300, period: 5 }],
    tee: [220, 1530],
    cup: [260, 210],
    anchor: [600, 560],
  },

  // ================= 4. PARKUR: Fırtınalı Rıhtım (gece) =================
  {
    // 28: gece dar iskele
    par: 3,
    h: 1400,
    fair: lane(
      [
        [360, 1310],
        [360, 130],
      ],
      110,
    ),
    zones: [{ t: 'ice', s: r(250, 130, 220, 1180) }],
    posts: [
      [320, 900, 18, 'bollard'],
      [400, 640, 18, 'bollard'],
      [320, 420, 18, 'bollard'],
    ],
    tee: [360, 1230],
    cup: [360, 230],
    anchor: [270, 170],
  },
  {
    // 29: kapak + kanal
    par: 3,
    h: 1450,
    fair: lane(
      [
        [360, 1360],
        [360, 130],
      ],
      190,
    ),
    zones: [
      { t: 'water', s: r(170, 420, 160, 120) },
      { t: 'water', s: r(390, 420, 160, 120) },
    ],
    walls: [
      {
        p: [
          [170, 860],
          [290, 860],
        ],
      },
      {
        p: [
          [430, 860],
          [550, 860],
        ],
      },
    ],
    movers: [
      { t: 'gate', x: 290, y: 860, len: 140, w: 12, a0: 0, a1: -1.5, period: 3.2 },
      { t: 'arm', x: 360, y: 640, len: 80, w: 14, speed: 1.6, arms: 2, kind: 'mill' },
    ],
    tee: [360, 1280],
    cup: [360, 250],
    anchor: [520, 300],
  },
  {
    // 30: buzlu dönemeç ve tamponlar
    par: 3,
    h: 1300,
    fair: [
      [120, 1210],
      [400, 1210],
      [400, 600],
      [600, 600],
      [600, 130],
      [120, 130],
    ],
    zones: [{ t: 'ice', s: r(120, 130, 480, 1080) }],
    bumpers: [
      [200, 250, 26],
      [330, 420, 24],
      [520, 250, 26],
    ],
    walls: [{ p: box(230, 700, 50, 50), closed: true, m: 'stone' }],
    tee: [260, 1130],
    cup: [500, 480],
    anchor: [160, 170],
  },
  {
    // 31: hızlı tekneler
    par: 3,
    h: 1450,
    fair: lane(
      [
        [360, 1360],
        [360, 130],
      ],
      200,
    ),
    zones: [
      { t: 'water', s: r(160, 880, 400, 110) },
      { t: 'water', s: r(160, 520, 400, 110) },
    ],
    movers: [
      { t: 'boat', x1: 220, y1: 935, x2: 500, y2: 935, w: 120, h: 50, period: 4 },
      { t: 'boat', x1: 500, y1: 575, x2: 220, y2: 575, w: 120, h: 50, period: 3.4 },
      { t: 'bridge', r: [300, 880, 120, 110], period: 4.5 },
      { t: 'bridge', r: [300, 520, 120, 110], period: 4.5, phase: 0.5 },
    ],
    tee: [360, 1280],
    cup: [360, 260],
    spinach: [200, 1200],
    anchor: [520, 320],
  },
  {
    // 32: tek yön ve bant labirenti
    par: 4,
    h: 1500,
    fair: [
      [100, 1410],
      [620, 1410],
      [620, 120],
      [100, 120],
    ],
    walls: [
      {
        p: [
          [100, 1100],
          [480, 1100],
        ],
      },
      {
        p: [
          [240, 800],
          [620, 800],
        ],
      },
      {
        p: [
          [100, 500],
          [480, 500],
        ],
      },
    ],
    oneway: [
      { a: [480, 1100], b: [620, 1100], dir: [0, -1] },
      { a: [100, 800], b: [240, 800], dir: [0, -1] },
      { a: [480, 500], b: [620, 500], dir: [0, -1] },
    ],
    zones: [
      { t: 'belt', s: r(110, 900, 500, 80), g: [-200, 0] },
      { t: 'belt', s: r(110, 600, 500, 80), g: [200, 0] },
      { t: 'sand', s: c(220, 300, 46) },
    ],
    tee: [250, 1330],
    cup: [360, 220],
    anchor: [140, 1150],
  },
  {
    // 33: mancınık zinciri
    par: 3,
    h: 1550,
    fair: lane(
      [
        [360, 1460],
        [360, 120],
      ],
      190,
    ),
    zones: [
      { t: 'water', s: r(170, 940, 380, 200) },
      { t: 'water', s: r(170, 420, 380, 200) },
      { t: 'launch', s: r(300, 1190, 120, 50), dir: [0, -1], dist: 340 },
      { t: 'launch', s: r(300, 660, 120, 50), dir: [0, -1], dist: 340 },
    ],
    movers: [{ t: 'arm', x: 360, y: 820, len: 70, w: 12, speed: 1, arms: 2, kind: 'mill' }],
    tee: [360, 1380],
    cup: [360, 260],
    anchor: [520, 800],
  },
  {
    // 34: fırtına kıyısı
    par: 4,
    h: 1550,
    fair: lane(
      [
        [470, 1460],
        [470, 1000],
        [230, 760],
        [230, 460],
        [470, 300],
        [470, 120],
      ],
      130,
    ),
    zones: [
      { t: 'water', s: r(345, 860, 110, 260), wave: 1 },
      { t: 'water', s: r(310, 420, 90, 200), wave: 2 },
      { t: 'sand', s: c(170, 820, 40) },
    ],
    movers: [
      { t: 'wave', amp: 70, period: 3.6, side: 'left' },
      { t: 'wave', amp: 60, period: 4.2, side: 'left', phase: 0.5 },
      { t: 'gull', x1: 430, y1: 260, x2: 520, y2: 200, period: 4.5 },
    ],
    tee: [470, 1380],
    cup: [470, 210],
    anchor: [130, 560],
  },
  {
    // 35: dev vinç ve çukur
    par: 3,
    h: 1450,
    fair: [
      [120, 1360],
      [600, 1360],
      [600, 130],
      [120, 130],
    ],
    movers: [
      { t: 'arm', x: 360, y: 820, len: 200, w: 18, speed: 0.8, arms: 2, kind: 'crane' },
      { t: 'slide', x1: 200, y1: 420, x2: 520, y2: 420, w: 80, h: 50, period: 3 },
    ],
    walls: [{ p: box(330, 790, 60, 60), closed: true, m: 'stone' }],
    zones: [{ t: 'bump', s: c(360, 260, 110), k: 240, dip: true }],
    bumpers: [
      [170, 600, 24],
      [550, 600, 24],
    ],
    tee: [360, 1280],
    cup: [360, 260],
    anchor: [160, 1000],
  },
  {
    // 36: büyük final
    par: 5,
    h: 1900,
    fair: lane(
      [
        [200, 1810],
        [200, 1400],
        [520, 1180],
        [520, 820],
        [220, 600],
        [220, 360],
        [480, 220],
        [480, 110],
      ],
      120,
    ),
    zones: [
      { t: 'water', s: r(300, 1270, 120, 120) },
      { t: 'belt', s: r(410, 880, 220, 150), g: [0, -170] },
      { t: 'ice', s: r(110, 520, 220, 260) },
      { t: 'sand', s: c(380, 300, 36) },
    ],
    movers: [
      { t: 'arm', x: 520, y: 1100, len: 80, w: 14, speed: 1.4, arms: 2, kind: 'mill' },
      { t: 'gull', x1: 200, y1: 470, x2: 260, y2: 420, period: 4 },
    ],
    bumpers: [[300, 1650, 24]],
    spinach: [110, 1700],
    tee: [200, 1730],
    cup: [480, 200],
    anchor: [620, 1040],
  },
];
