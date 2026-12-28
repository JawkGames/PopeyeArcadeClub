// Rakip sporcu "Kaptan": kodla kurulan, eklemli 3D karakter. Tek karakter, kıyafet parametre:
//   new Athlete({kit:'football'})  -> forma, şort, tozluk, krampon, kaptan pazubendi
//   new Athlete({kit:'volley'})    -> atlet, tayt şort, dizlik, spor ayakkabı, saç bandı, bileklik
// Birim: oyun pikseli. Ayak tabanı y=0, kalça y=50, omuz ~88, kafa merkezi ~y=136 (kafa topu G.P_HEAD 133, voleybol 128).
// Yüz yerel +z'ye bakar; root.rotation.y ile yöne döner. update(dt, durum) her karede pozu karıştırır.
import * as T from 'three';
const PI = Math.PI, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k;

// Popeye'nin clay malzemesindeki gibi yumuşak mavi kenar ışığı (rim): karakter sahneden ayrışsın.
function mat(color, rough = 0.6, metal = 0, extra = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float nv = saturate(dot(normal, normalize(vViewPosition))); reflectedLight.indirectDiffuse += vec3(.75,.88,1.) * .5 * pow(1. - nv, 3.) * saturate(normal.y * .5 + .65); }`);
  };
  m.customProgramCacheKey = () => 'athlete-rim';
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Kıyafet tablosu: yeni kıyafet = yeni satır.
export const KITS = {
  football: { shirt: '#d7313b', panel: '#a51f2a', trim: '#fff6e6', num: '#fff6e6', shorts: '#fff6e6', shortsTrim: '#d7313b', sock: '#d7313b', sockBand: '#fff6e6', shoe: '#1d1f26', shoeStripe: '#ffcf3f', sole: '#f2f2ee', sleeves: true, number: 9 },
  volley: { shirt: '#e23a48', panel: '#ffffff', trim: '#ffffff', num: '#ffffff', shorts: '#1c2f57', shortsTrim: '#e23a48', sock: '#ffffff', sockBand: '#e23a48', shoe: '#f6f6f2', shoeStripe: '#e23a48', sole: '#3a3f4a', sleeves: false, number: 7 },
};
const LEG = { T: 19, S: 18.6 }; // uyluk, baldır boyu
const LOOK = { skin: '#e9a275', skinDark: '#cf8459', lip: '#9c3f36', hair: '#3a2217', eye: '#4f7a3c' };

const G = { sph: new T.SphereGeometry(1, 28, 20), cyl: new T.CylinderGeometry(1, 1, 1, 20), box: new T.BoxGeometry(1, 1, 1), cap: new T.CapsuleGeometry(1, 1, 6, 14) };
function mesh(p, g, m, x = 0, y = 0, z = 0) { const n = new T.Mesh(g, m); n.position.set(x, y, z); n.castShadow = true; n.receiveShadow = true; p.add(n); return n; }
function sph(p, x, y, z, r, m, sx = 1, sy = 1, sz = 1) { const n = mesh(p, G.sph, m, x, y, z); n.scale.set(r * sx, r * sy, r * sz); return n; }
function grp(p, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; }
// Yuvarlak uçlu, konik/kaslı uzuv: eklem orijinde, aşağı -len kadar uzanır.
function limbGeo(rTop, rBot, len, rMid = 0, midAt = 0.45) {
  const pts = [];
  for (let i = 0; i <= 6; i++) { const a = -PI / 2 + (i / 6) * (PI / 2); pts.push(new T.Vector2(Math.max(0.001, rBot * Math.cos(a)), -len + rBot * Math.sin(a))); }
  if (rMid) for (let i = 1; i < 6; i++) { const k = i / 6, y = -len + k * len, base = mix(rBot, rTop, k), bulge = Math.exp(-Math.pow((1 - k - midAt) / 0.22, 2)); pts.push(new T.Vector2(base + (rMid - Math.max(rTop, rBot)) * bulge, y)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (PI / 2); pts.push(new T.Vector2(Math.max(0.001, rTop * Math.cos(a)), rTop * Math.sin(a))); }
  return new T.LatheGeometry(pts, 18);
}
function tube(p, rTop, rBot, len, m, y = 0, rMid = 0, midAt) { const n = mesh(p, limbGeo(rTop, rBot, len, rMid, midAt), m, 0, y, 0); return n; }
function band(p, r, h, m, y, sz = 1) { const n = mesh(p, G.cyl, m, 0, y, 0); n.scale.set(r, h, r * sz); return n; }

export class Athlete {
  constructor({ kit = 'football', number } = {}) {
    const K = (this.kit = KITS[kit] || KITS.football); this.kind = kit;
    const M = (this.M = {
      skin: mat(LOOK.skin, 0.55), hair: mat(LOOK.hair, 0.78), white: mat('#fbfbf6', 0.25), dark: mat('#1a1414', 0.4), lip: mat(LOOK.lip, 0.5),
      iris: mat(LOOK.eye, 0.3), shine: new T.MeshBasicMaterial({ color: '#ffffff' }), shorts: mat(K.shorts, 0.62), shortsTrim: mat(K.shortsTrim, 0.6),
      shirtFlat: mat(K.shirt, 0.62), trim: mat(K.trim, 0.55), sock: mat(K.sock, 0.75), sockBand: mat(K.sockBand, 0.75), shoe: mat(K.shoe, 0.35),
      stripe: mat(K.shoeStripe, 0.4), sole: mat(K.sole, 0.55), pad: mat('#20232b', 0.7), gold: mat('#ffcf3f', 0.45),
    });
    M.head = mat(LOOK.skin, 0.55, 0, { map: this.faceTex() });
    M.shirt = mat('#ffffff', 0.62, 0, { map: this.shirtTex(number ?? K.number) });
    this.root = new T.Group(); this.yawG = grp(this.root); this.body = grp(this.yawG, 0, 50, 0);
    this.buildLegs(); this.buildTorso(); this.buildHead(); this.buildArms();
    this.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    // Eklem açıları (karıştırılan poz) ve zamanlayıcılar
    this.j = {}; this.t = 0; this.ph = 0; this.yaw = 0; this.blinkT = 2.2; this.lidK = 0; this.hop = 0;
  }
  faceTex() {
    return canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = LOOK.skin; g.fillRect(0, 0, w, h);
      // Yanak allığı (yüz u=.25'te), alında hafif ışık, enseye doğru koyulaşma
      for (const u of [0.175, 0.325]) { const r = g.createRadialGradient(u * w, h * 0.55, 1, u * w, h * 0.55, 20); r.addColorStop(0, 'rgba(226,96,84,.55)'); r.addColorStop(1, 'rgba(226,96,84,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
      const f = g.createRadialGradient(0.25 * w, h * 0.3, 2, 0.25 * w, h * 0.3, 40); f.addColorStop(0, 'rgba(255,224,190,.35)'); f.addColorStop(1, 'rgba(255,224,190,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h);
      const b = g.createLinearGradient(0, 0, w, 0); b.addColorStop(0.5, 'rgba(150,70,40,0)'); b.addColorStop(0.75, 'rgba(150,70,40,.18)'); b.addColorStop(1, 'rgba(150,70,40,0)'); g.fillStyle = b; g.fillRect(0, 0, w, h);
    });
  }
  shirtTex(num) {
    const K = this.kit;
    return canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = K.shirt; g.fillRect(0, 0, w, h);
      // Yan paneller (u=.25 ve .75 kol altları)
      g.fillStyle = K.panel; for (const u of [0.25, 0.75]) g.fillRect(u * w - 34, 0, 68, h * 0.86);
      if (this.kind === 'football') { g.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < w; x += 22) g.fillRect(x, 0, 8, h); }
      else { g.fillStyle = K.shirt; for (const u of [0.25, 0.75]) g.fillRect(u * w - 8, 0, 16, h * 0.86); }
      // Alt etek ve yaka kenarı
      g.fillStyle = K.trim; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 16, w, 16);
      // Arka büyük numara (u=.5), önde göğüste küçük numara ve çapa armalı rozet
      const numTxt = (x, y, s) => { g.font = `900 ${s}px Arial Black, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = s * 0.1; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(num, x, y); g.fillStyle = K.num; g.fillText(num, x, y); };
      numTxt(0.5 * w, h * 0.5, 120);
      for (const x of [0, w]) numTxt(x, h * 0.6, 58);
      const cx = 0.085 * w, cy = h * 0.73; g.fillStyle = '#ffcf3f'; g.beginPath(); g.moveTo(cx - 15, cy - 18); g.lineTo(cx + 15, cy - 18); g.lineTo(cx + 15, cy + 4); g.quadraticCurveTo(cx, cy + 20, cx - 15, cy + 4); g.closePath(); g.fill();
      g.strokeStyle = K.panel; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - 12); g.lineTo(cx, cy + 9); g.moveTo(cx - 7, cy - 6); g.lineTo(cx + 7, cy - 6); g.moveTo(cx - 9, cy + 1); g.quadraticCurveTo(cx, cy + 12, cx + 9, cy + 1); g.stroke();
    });
  }
  buildTorso() {
    const K = this.kit, M = this.M; this.spine = grp(this.body); // bel ekleminden gövde
    // Torso: V biçimli göğüs, düzleştirilmiş derinlik. Lathe UV: u=0 ön, .5 arka.
    const prof = [[0.1, -6], [26, -6], [27.5, 0], [26, 8], [28.5, 18], [32, 28], [33.5, 34], [31, 40], [24, 44], [15, 46.5], [13.5, 47]].map(([r, y]) => new T.Vector2(r, y));
    const torso = mesh(this.spine, new T.LatheGeometry(prof, 30), M.shirt); torso.scale.z = 0.72;
    mesh(this.spine, new T.TorusGeometry(14, 2.6, 8, 24), M.trim, 0, 46.5, 0).rotation.x = PI / 2; // yaka
    if (K.sleeves) { const v = mesh(this.spine, new T.ConeGeometry(6, 9, 3), M.trim, 0, 43, 10.5); v.rotation.x = PI; v.scale.z = 0.25; } // V yaka
    // Bel/şort: kalça kısmı
    const sprof = [[0.1, -20], [27, -20], [29.5, -12], [29.5, -2], [27.5, 4], [0.1, 4]].map(([r, y]) => new T.Vector2(r, y));
    const pel = mesh(this.body, new T.LatheGeometry(sprof, 26), M.shorts); pel.scale.z = 0.8;
    const wb = mesh(this.body, G.cyl, M.shortsTrim, 0, 2, 0); wb.scale.set(27.8, 3, 27.8 * 0.8);
    // Boyun
    const neck = mesh(this.spine, G.cyl, M.skin, 0, 50, 1); neck.scale.set(12.5, 12, 11.5);
  }
  buildHead() {
    const M = this.M, h = (this.head = grp(this.spine, 0, 86, 3)), L = LOOK;
    // Kafatası (yüz dokulu), güçlü çene, kulaklar
    sph(h, 0, 4, 0, 1, M.head, 40, 40, 37); // doku u=.25 öne bakar (SphereGeometry phi=PI/2 -> +z)
    sph(h, 0, -17, 7, 1, M.skin, 31, 20, 27);
    for (const k of [-1, 1]) {
      const ear = grp(h, k * 38.5, 0, -3); ear.rotation.y = k * 0.35;
      sph(ear, 0, 0, 0, 1, M.skin, 5.5, 10, 4); sph(ear, k * 0.8, 0.5, 2, 1, mat(L.skinDark, 0.6), 3.2, 6.5, 2.2);
    }
    // Sakal: çene hattını saran kısa kesim kabuk + favoriler + bıyık
    const beard = mesh(h, new T.SphereGeometry(1, 30, 16, PI / 2 - 1.55, 3.1, PI * 0.5, PI * 0.47), M.hair, 0, -5, 5); beard.scale.set(38, 35, 34);
    M.hair.side = T.DoubleSide;
    // Ağız (sakalın önünde), dişler, dudak, bıyık
    const mouth = (this.mouth = grp(h, 0, -16, 36.5));
    sph(mouth, 0, 0, 0, 1, M.lip, 10, 4.6, 3);
    sph(mouth, 0, -0.2, 0.8, 1, M.dark, 8.5, 3.4, 2.6);
    this.teeth = sph(mouth, 0, 1.2, 2.4, 1, M.white, 7.5, 1.7, 1.2);
    for (const k of [-1, 1]) { const ms = mesh(h, G.cap, M.hair, k * 6.5, -10.5, 39.5); ms.scale.set(3.4, 3.6, 3.2); ms.rotation.z = k * 1.25; ms.rotation.y = k * 0.25; }
    // Burun: köprü + yuvarlak uç + kanatlar
    const nb = mesh(h, G.cap, M.skin, 0, 3, 36.5); nb.scale.set(4.2, 3.6, 4); nb.rotation.x = -0.35;
    sph(h, 0, -3.5, 40, 7.2, M.skin, 1, 0.88, 0.95);
    for (const k of [-1, 1]) sph(h, k * 5.5, -5.5, 37.5, 3.8, M.skin);
    // Gözler: beyaz, iris, göz bebeği, parıltı, kırpılan üst kapak, kalın kaş
    this.lids = []; this.pupils = []; this.brows = [];
    for (const k of [-1, 1]) {
      const e = grp(h, k * 14, 7, 32); e.rotation.y = k * 0.28;
      sph(e, 0, 0, 0, 8.6, M.white, 1, 1.05, 0.62);
      const look = grp(e, 0, 0, 0); this.pupils.push(look);
      sph(look, 0, 0, 4.4, 4.9, M.iris, 1, 1, 0.42); sph(look, 0, 0, 5.1, 2.6, M.dark, 1, 1, 0.42); sph(look, 1.6, 1.8, 5.7, 1.05, M.shine);
      const lid = mesh(e, new T.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI / 2), M.skin); lid.scale.set(9.4, 9.4, 6.3); this.lids.push(lid);
      const lash = mesh(lid, new T.TorusGeometry(1, 0.06, 5, 20, PI), M.dark, 0, 0, 0); lash.rotation.x = PI / 2; // kapak kenarı çizgisi
      const brow = mesh(h, G.cap, M.hair, k * 14.5, 19, 33.5); brow.scale.set(3.4, 4.6, 3.2); brow.rotation.z = k * (PI / 2 - 0.28); brow.rotation.y = k * 0.3; this.brows.push(brow);
    }
    // Saç: kısa üst kesim + arka + öne kalkık perçem
    const top = mesh(h, new T.SphereGeometry(1, 30, 14, 0, PI * 2, 0, PI * 0.33), M.hair, 0, 5, -1); top.scale.set(42, 42, 39);
    const back = mesh(h, new T.SphereGeometry(1, 24, 14, PI * 0.95, PI * 1.1, PI * 0.3, PI * 0.38), M.hair, 0, 4, -1); back.scale.set(41.5, 41.5, 38.5);
    for (let i = 0; i < 7; i++) { const a = -0.75 + i * 0.25, s = 1 - Math.abs(a) * 0.4; const tuft = mesh(h, new T.ConeGeometry(7 * s, 17 * s, 8), M.hair, Math.sin(a) * 30, 36 + Math.cos(a) * 3, Math.cos(a) * 19); tuft.rotation.set(0.75, 0, -a * 0.9); }
    if (this.kind === 'volley') { const hb = mesh(h, G.cyl, M.trim, 0, 24, 0); hb.scale.set(36.6, 6, 33.8); hb.rotation.x = -0.1; }
  }
  buildLegs() {
    const K = this.kit, M = this.M; this.legs = [];
    for (const k of [-1, 1]) {
      const hip = grp(this.body, k * 12.5, -3, 0), knee = grp(hip, 0, -LEG.T, 0), ankle = grp(knee, 0, -LEG.S, 0);
      tube(hip, 11.5, 9, LEG.T, M.skin, 0, 12.2, 0.35);
      mesh(hip, limbGeo(14, 13, K.sleeves ? 11 : 7.5), M.shorts, 0, 2);
      band(hip, 13.2, 2.2, M.shortsTrim, K.sleeves ? -9.5 : -6);
      tube(knee, 9, 6.3, LEG.S, M.skin, 0, 9.6, 0.3);
      if (this.kind === 'football') {
        mesh(knee, limbGeo(9.8, 7.2, 14.5, 10.4, 0.35), M.sock, 0, -3);
        band(knee, 10.1, 2.2, M.sockBand, -4.6); band(knee, 9.8, 1.4, M.sockBand, -7.6);
        sph(knee, 0, -10.5, 5.8, 1, M.sock, 7.2, 8.5, 4.3); // tekmelik çıkıntısı
      } else {
        const pad = grp(knee, 0, 0, 0); sph(pad, 0, -1, 2.5, 1, M.pad, 11.4, 9.5, 10.5); band(pad, 11.2, 4, M.trim, -1);
        band(knee, 7.2, 4, M.sock, -16);
      }
      // Ayakkabı (ayak bileğinde): burun önde (+z)
      const foot = grp(ankle, 0, 0, 0);
      sph(foot, 0, -2.5, 5.5, 1, M.shoe, 8.2, 6.8, 14.5); sph(foot, 0, -2, -3.5, 7.4, M.shoe, 1, 0.95, 0.9);
      const sole = mesh(foot, G.cyl, M.sole, 0, -8.2, 4.5); sole.scale.set(8.4, 2.4, 15.5);
      const st = mesh(foot, G.box, M.stripe, k * 7.6, -3.5, 4); st.scale.set(1.4, 3.2, 12); st.rotation.x = -0.25;
      for (let i = 0; i < 3; i++) { const lc = mesh(foot, G.box, M.white, 0, 3.2 - i * 0.9, 6 + i * 3.4); lc.scale.set(7, 1, 1.3); lc.rotation.x = -0.3; }
      if (this.kind === 'football') for (const [x, z] of [[-4, 13], [4, 13], [-4, 4], [4, 4], [-3, -5], [3, -5]]) { const s = mesh(foot, G.cyl, M.white, x, -11, z); s.scale.set(1.6, 2.4, 1.6); }
      this.legs.push({ hip, knee, ankle: foot, k });
    }
  }
  buildArms() {
    const K = this.kit, M = this.M; this.arms = [];
    for (const k of [-1, 1]) {
      const sh = grp(this.spine, k * 30, 38, -1), el = grp(sh, 0, -21, 0), wr = grp(el, 0, -20, 0);
      sph(sh, 0, 0, 0, 11.3, K.sleeves ? M.shirtFlat : M.skin, 1, 1, 0.95); // omuz/deltoid
      tube(sh, 9.4, 7.8, 21, M.skin, 0, 10.4, 0.4);
      if (K.sleeves) { mesh(sh, limbGeo(12.3, 11, 11), M.shirtFlat, 0, 1); band(sh, 11.4, 2.6, M.trim, -10.5); }
      if (this.kind === 'football' && k === 1) { band(sh, 11.2, 4.4, M.gold, -6); const c = mesh(sh, new T.TorusGeometry(2.4, 0.8, 6, 12, PI * 1.4), M.dark, 0, -6, 11.2); c.rotation.z = PI * 0.3; }
      // Ön kol: Popeye'ye selam, kalın ama abartısız
      tube(el, 8, 6.6, 20, M.skin, 0, 10, 0.42);
      if (this.kind === 'volley') band(el, 7.4, 5, M.trim, -15.5);
      const hand = grp(wr, 0, 0, 0);
      sph(hand, 0, -6.5, 0.8, 1, M.skin, 7.4, 8.4, 7.8);
      for (let i = 0; i < 4; i++) sph(hand, 0, -11.8, 4.2 - i * 2.7, 2.6, M.skin, 1.05, 1, 1);
      const th = mesh(hand, G.cap, M.skin, -k * 5.5, -6, 4.6); th.scale.set(2.6, 4.2, 2.6); th.rotation.set(0.4, 0, -k * 0.5);
      this.arms.push({ sh, el, wr, k });
    }
  }
  // durum: {vx, vy, ground, face, kick 0..1 (vuruş ilerlemesi), hit 0..1, spike, cheer, sad}
  update(dt, s) {
    dt = clamp(dt ?? 0.016, 0, 0.05); this.t += dt; const t = this.t;
    const speed = clamp(Math.abs(s.vx || 0) / 420, 0, 1), air = !s.ground;
    if (!air && speed > 0.05) this.ph += dt * (7 + 7 * speed);
    const ty = (Math.sign(s.face) || 1) * 0.78; this.yaw += (ty - this.yaw) * clamp(dt * 9, 0, 1); this.yawG.rotation.y = this.yaw;
    const sw = Math.sin(this.ph), cw = Math.cos(this.ph), J = {};
    // Temel: hazır duruş (dizler hafif kırık), nefes
    const br = Math.sin(t * 2.4);
    Object.assign(J, { lean: 0.06, roll: 0, bob: -1.5 + br * 0.4, headX: -0.04, headZ: 0, hipL: -0.18, hipR: -0.12, knL: 0.36, knR: 0.28, ftL: -0.18, ftR: -0.16, shLx: -0.12 + br * 0.03, shRx: -0.08 + br * 0.03, shLz: 0.16, shRz: 0.16, elL: -0.7, elR: -0.65, spread: 0 });
    if (!air && speed > 0.05) {
      const a = 0.95 * speed;
      Object.assign(J, { lean: 0.1 + 0.2 * speed, bob: Math.abs(cw) * 4 * speed - 1, hipL: -sw * a - 0.12, hipR: sw * a - 0.12, knL: 0.25 + Math.max(0, -cw) * 1.5 * speed + Math.max(0, sw) * 0.5 * speed, knR: 0.25 + Math.max(0, cw) * 1.5 * speed + Math.max(0, -sw) * 0.5 * speed,
        ftL: -0.15 + sw * 0.25 * speed, ftR: -0.15 - sw * 0.25 * speed, shLx: sw * 0.85 * speed, shRx: -sw * 0.85 * speed, elL: -1.15, elR: -1.15, roll: sw * 0.05 * speed, headX: -0.08 });
    }
    if (air) {
      const up = (s.vy || 0) > 0;
      Object.assign(J, up ? { lean: -0.05, bob: 0, hipL: -0.85, hipR: -0.35, knL: 1.5, knR: 0.9, ftL: 0.25, ftR: 0.1, shLx: -2.1, shRx: -2.3, shLz: 0.35, shRz: 0.35, elL: -0.35, elR: -0.3, headX: -0.18 }
        : { lean: 0.05, bob: 0, hipL: -0.35, hipR: 0.05, knL: 0.6, knR: 0.25, ftL: 0.15, ftR: 0.1, shLx: -1.0, shRx: -1.2, shLz: 0.85, shRz: 0.85, elL: -0.5, elR: -0.45, headX: -0.1 });
    }
    if (s.kick > 0) { // sağ ayakla vole: geri çek, ileri savur
      const k = s.kick, back = k < 0.35 ? k / 0.35 : 0, fwd = k < 0.35 ? 0 : Math.sin(((k - 0.35) / 0.65) * PI * 0.5);
      J.hipR = 0.75 * back - 1.55 * fwd; J.knR = 1.35 * back + 0.15 * (1 - fwd) + 0.1; J.ftR = -0.5 * fwd; J.hipL = -0.2; J.knL = 0.45; J.lean = -0.18 * fwd + 0.1 * back;
      J.shLx = -0.9; J.shLz = 0.9; J.shRx = 0.5 * fwd; J.shRz = 0.6; J.elL = -0.4; J.elR = -0.5;
    }
    // Vuruş anı çok kısa (0.12 sn): pozu 0.38 sn tut ki görünsün
    if ((s.hit || 0) > 0 && !(this.hitPrev > 0)) { this.hitA = 1; this.spikeA = !!s.spike; }
    this.hitPrev = s.hit || 0; this.hitA = Math.max(0, (this.hitA || 0) - dt / 0.38);
    if (this.hitA > 0) {
      if (this.spikeA) { const k = this.hitA; J.shRx = mix(-1.2, -3.0, k); J.shRz = 0.25; J.elR = mix(-0.15, -1.1, k); J.shLx = -1.8; J.shLz = 0.4; J.elL = -0.5; J.lean = mix(0.25, -0.15, k); }
      else { J.shLx = J.shRx = -0.95; J.shLz = J.shRz = -0.28; J.elL = J.elR = -0.05; J.lean = 0.28; J.knL += 0.35; J.knR += 0.35; J.hipL -= 0.3; J.hipR -= 0.3; J.headX = -0.2; }
    }
    if (s.cheer) { this.hop += dt * 9; const hp = Math.abs(Math.sin(this.hop)); Object.assign(J, { lean: -0.12, bob: hp * 14, shLx: -2.9, shRx: -2.9, shLz: 0.5, shRz: 0.5, elL: -0.25 - hp * 0.3, elR: -0.25 - hp * 0.3, headX: -0.3, hipL: -0.3 * hp, hipR: -0.3 * hp, knL: 0.6 * hp, knR: 0.6 * hp }); }
    else if (s.sad) Object.assign(J, { lean: 0.22, headX: 0.42, shLx: 0.08, shRx: 0.08, shLz: 0.05, shRz: 0.05, elL: -0.2, elR: -0.2 });
    // Karıştır (yumuşak geçiş); koşu fazını doğrudan izlemek için yüksek oran
    const r = clamp(dt * (air || s.kick > 0 || this.hitA > 0 ? 22 : 16), 0, 1), P = this.j;
    for (const n in J) P[n] = P[n] === undefined ? J[n] : P[n] + (J[n] - P[n]) * r;
    // Yerdeyken dizler kırılınca ayak havada kalmasın: gövdeyi en alttaki ayağa göre indir
    const reach = Math.max(LEG.T * Math.cos(P.hipL) + LEG.S * Math.cos(P.hipL + P.knL), LEG.T * Math.cos(P.hipR) + LEG.S * Math.cos(P.hipR + P.knR));
    this.body.position.y = 50 + P.bob - (LEG.T + LEG.S - reach) * (air ? 0.4 : 1); this.body.rotation.z = P.roll;
    this.spine.rotation.x = P.lean; this.head.rotation.x = P.headX + Math.sin(t * 1.3) * 0.02; this.head.rotation.y = Math.sin(t * 0.7) * 0.05;
    const [rLeg, lLeg] = this.legs; // k=-1 sağ bacak (-x, vuruş bacağı), k=+1 sol bacak
    lLeg.hip.rotation.set(P.hipL, 0, 0.04); lLeg.knee.rotation.x = P.knL; lLeg.ankle.rotation.x = P.ftL;
    rLeg.hip.rotation.set(P.hipR, 0, -0.04); rLeg.knee.rotation.x = P.knR; rLeg.ankle.rotation.x = P.ftR;
    const [aR, aL] = this.arms; // k=-1 sağ kol, k=+1 sol kol
    aL.sh.rotation.set(P.shLx, 0, P.shLz); aR.sh.rotation.set(P.shRx, 0, -P.shRz);
    aL.el.rotation.x = P.elL; aR.el.rotation.x = P.elR;
    // Göz kırpma, bakış, kaş
    this.blinkT -= dt; if (this.blinkT < 0) { this.lidK = 1; this.blinkT = 2 + Math.random() * 3; }
    this.lidK = Math.max(0, this.lidK - dt * 7);
    const closed = s.cheer ? -0.15 : s.sad ? 0.3 : -0.45, lid = mix(closed, 1.45, Math.sin(this.lidK * PI));
    for (const l of this.lids) l.rotation.x = lid;
    for (const b of this.brows) b.position.y = 19 + (s.cheer ? 2.5 : s.sad ? -1.5 : 0);
    this.teeth.visible = !s.sad; this.mouth.scale.set(s.cheer ? 1.15 : s.sad ? 0.75 : 1, s.cheer ? 1.8 : s.sad ? 0.7 : 1, 1);
  }
}
