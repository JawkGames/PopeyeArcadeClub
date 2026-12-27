/**
 * Shared Arcade Club ornament library — geometric scenery only.
 * User-authorized model reuse: JawkGames/InteractiveGame.
 * doga.js blob 9861cd34903faaa5a72ec9c2cf826bd37459f0b4 (nature geometry)
 * cevre.js blob ea4ab5d7a31f7573212f67b7a0d9ed9bfa2d05f9 (branches, tree assemblies, shrubs, flowers, rock groups)
 * nesne.js blob 6784e083e4e18b5ef27d6d15afc01745eed49cef (seeded stone and wood geometry, crates, barrels).
 * Arcade Club adaptations: colorful material palette, coarse reusable geometry,
 * instanced batching, explicit or safe perimeter placement. No gameplay copied.
 */
// Interactive Game — ORTAK DOĞA PARÇALARI (v6.0): yaprak yaprak taç, iğne dallı çam, palmiye yaprağı, çimen tutamı, çiçek, mantar, kabarık bulut.
// Hepsi köşe renkli saf geometridir (saydam doku yok): birlestir ile tek ağa girer, mobilde ucuzdur, rüzgârda yuzey.js sallar.
function dogaKur(THREE, { ince = true } = {}) {
  const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const rast = t => () => (t = (Math.imul(t, 1664525) + 1013904223) >>> 0) / 4294967296;
  function yap() {      // küçük ağ yazıcı: köşe (konum, normal, ton) + üçgen
    const P = [], N = [], C = [], I = [];
    return { P, I, k(p, n, t) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); if (t.length) C.push(...t); else C.push(t, t, t); return P.length / 3 - 1; },
      u(a, b, c, cift) { I.push(a, b, c); if (cift) I.push(a, c, b); },
      bit(yuz) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.userData.ton = true; g.userData.yuz = yuz; return g; } };
  }
  const cekirdek = (a, r, ton, bol = 1, dalga = 0.12) => {      // yaprakların arkasını dolduran koyu, eğri büğrü gövde
    const g = new THREE.IcosahedronGeometry(1, bol), p = g.attributes.position, h = new Map();
    for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), id = v.toArray().map(q => Math.round(q * 1e3)).join();
      if (!h.has(id)) { const n = v.clone().normalize(), k = r * (1 + dalga * Math.sin(5 * v.x + 3 * v.z) * Math.cos(6 * v.y - 2 * v.z)); h.set(id, a.k(n.clone().multiplyScalar(k), n, ton * (0.75 + 0.35 * n.y))); }
      a.I.push(h.get(id)); }
  };
  // Yaprak: tabandan uca orta damardan katlanmış dörtgen. n: tacın dışa bakan normali (yumuşak gölge için karışır)
  function yaprak(a, kok, yon, dis, boy, en, ton) {
    const yan = yon.clone().cross(dis).normalize(), uc = kok.clone().addScaledVector(yon, boy).addScaledVector(dis, -boy * 0.12), or = kok.clone().addScaledVector(yon, boy * 0.45);
    const n = dis.clone().addScaledVector(yon, 0.15).normalize(), koy = ton.map(t => t * 0.72);
    const A = a.k(kok, n, koy), B = a.k(or.clone().addScaledVector(yan, en).addScaledVector(dis, en * 0.35), n.clone().addScaledVector(yan, -0.35).normalize(), ton),
      D = a.k(or.clone().addScaledVector(yan, -en).addScaledVector(dis, en * 0.35), n.clone().addScaledVector(yan, 0.35).normalize(), ton), U = a.k(uc, n, ton.map(t => t * 1.12));
    const dogru = (x, y, z) => { const q = i => V().fromArray(a.P, i * 3), s = q(y).sub(q(x)).cross(q(z).sub(q(x))); if (s.dot(dis) < 0) a.u(x, z, y); else a.u(x, y, z); };
    dogru(A, B, U); dogru(A, U, D);
  }
  // Taç: 1 birim yarıçaplı yaprak kümesi. Aynı imza: eski tacGeo'nun yerine geçer
  function tac(adet, boy, tohum, yuz = "yaprak") {
    const a = yap(), r = rast(tohum); cekirdek(a, 0.83, 0.5);
    for (let i = 0; i < adet; i++) {
      const y = 1 - 2 * (i + 0.5) / adet, q = Math.sqrt(1 - y * y), f = i * 2.39996 + r() * 0.5, d = V(Math.cos(f) * q, y, Math.sin(f) * q);
      const t = V(r() - 0.5, r() - 0.62, r() - 0.5).cross(d).normalize().applyAxisAngle(d, r() * 6.28), yon = t.multiplyScalar(0.86).addScaledVector(d, 0.35 + r() * 0.3).normalize();
      const v = (0.66 + 0.36 * Math.max(0, y + 0.25)) * (0.84 + r() * 0.34), sicak = r() * 0.16;
      yaprak(a, d.clone().multiplyScalar(0.74 + r() * 0.14), yon, d, boy * (0.8 + r() * 0.5), boy * 0.3, [v * (1 + sicak), v, v * (0.92 - sicak)]);
    }
    return a.bit(yuz);
  }
  const tacGeo = tac(ince ? 124 : 80, ince ? 0.45 : 0.54, 71), tacKaba = tac(ince ? 52 : 40, ince ? 0.64 : 0.72, 19), tacMini = (() => { const a = yap(), r = rast(3); for (let i = 0; i < 20; i++) { const y = 1 - 1.5 * (i + 0.5) / 20, q = Math.sqrt(Math.max(0, 1 - y * y)), f = i * 2.4, d = V(Math.cos(f) * q, y, Math.sin(f) * q); yaprak(a, d.clone().multiplyScalar(0.35), V(d.z, 0.3, -d.x).normalize().addScaledVector(d, 0.6).normalize(), d, 0.95, 0.34, [0.8 + r() * 0.35, 0.8 + r() * 0.35, 0.8 + r() * 0.3]); } return a.bit("yaprak"); })();      // tacMini: pencere çiçekliği

  // Çam katı: yarıçap 1, boy 1 (merkez y=0): aşağı sarkan iğneli dallar + koyu iç koni
  function camKat(dal, tohum, kar = false) {
    const a = yap(), r = rast(tohum), n0 = V(0, 1, 0);
    { const n = 12, tepe = a.k(V(0, 0.46, 0), n0, 0.42), alt = []; for (let i = 0; i <= n; i++) { const f = i / n * PI * 2, d = V(Math.sin(f), 0.5, Math.cos(f)).normalize(); alt.push(a.k(V(Math.sin(f) * 0.62, -0.34, Math.cos(f) * 0.62), d, 0.34)); }
      const m = a.k(V(0, -0.3, 0), V(0, -1, 0), 0.22); for (let i = 0; i < n; i++) { a.u(tepe, alt[i], alt[i + 1]); a.u(m, alt[i + 1], alt[i]); } }
    for (let j = 0; j < dal; j++) {
      const f = j * 2.39996 + r() * 0.3, ust = (j % 3) / 3, boy = (1 - ust * 0.42) * (0.88 + r() * 0.2), cs = Math.cos(f), sn = Math.sin(f), y0 = -0.12 + ust * 0.42;
      const nok = t => V(cs * boy * t, y0 + 0.1 * t - 0.42 * t * t, sn * boy * t), yan = V(-sn, 0, cs), v = (0.72 + ust * 0.3) * (0.86 + r() * 0.28);
      const say = kar ? 4 : 6;
      for (let i = 0; i < say; i++) {      // her boğumda iki yana iğne demeti
        const t = 0.22 + i / say * 0.78, k = nok(t), u = nok(Math.min(1.12, t + 0.24)), g = (kar ? 0.2 : 0.23) * (1 - t * 0.62) * (0.9 + r() * 0.25);
        for (const s of [-1, 1]) {
          const n = V(cs * 0.35, 1, sn * 0.35).addScaledVector(yan, s * 0.4).normalize(), A = a.k(k, n, v * 0.7), B = a.k(u.clone().addScaledVector(yan, s * g).add(V(0, -g * 0.35, 0)), n, v * 1.12), D = a.k(nok(Math.min(1.06, t + 0.15)), n, v);
          if (s > 0) a.u(A, B, D); else a.u(A, D, B);
        }
      }
    }
    return a.bit(kar ? "kar" : "yaprak");
  }
  const camKatGeo = camKat(ince ? 24 : 15, 33), camKarGeo = camKat(15, 55, true), camKaba = camKat(11, 21);

  // Palmiye yaprağı: +x yönünde uzar (boy 1), iki yanda sarkan ince yaprakçıklar
  const palmiyeYaprakGeo = (() => {
    const a = yap(), nok = t => V(t, 0.34 * t - 0.72 * t * t, 0), n = ince ? 17 : 10, r = rast(5);
    for (let i = 0; i < n; i++) { const t = 0.08 + i / n * 0.9, k = nok(t), g = 0.3 * Math.sin(Math.min(1, t * 1.25 + 0.12) * PI * 0.82) + 0.03, v = 0.72 + r() * 0.36;
      for (const s of [-1, 1]) { const N = V(0, 1, s * 0.35).normalize(), A = a.k(k, N, v * 0.8), B = a.k(V(k.x + 0.075, k.y + 0.012, k.z), N, v), D = a.k(V(k.x + g * 0.55 + 0.05, k.y - g * 0.42, s * g), N, v * 1.15); a.u(A, B, D, true); } }
    for (let i = 0; i < 8; i++) { const A = nok(i / 8), B = nok((i + 1) / 8), w = 0.014 * (1 - i / 9), N = V(0, 1, 0); const q = [V(A.x, A.y + 0.008, -w), V(A.x, A.y + 0.008, w), V(B.x, B.y + 0.008, -w), V(B.x, B.y + 0.008, w)].map(p => a.k(p, N, [1.25, 1.1, 0.8])); a.u(q[0], q[1], q[3], true); a.u(q[0], q[3], q[2], true); }
    return a.bit("yaprak");
  })();

  // Çimen tutamı: birim boy; her tel iki boğumlu, uca doğru açılır
  function cimen(tel, tohum) {
    const a = yap(), r = rast(tohum);
    for (let i = 0; i < tel; i++) {
      const f = r() * 6.28, d = 0.3 * Math.sqrt(r()), x = Math.cos(f) * d, z = Math.sin(f) * d, b = 0.55 + r() * 0.45, e = 0.03 + r() * 0.022, g = r() * 6.28, ex = Math.cos(g), ez = Math.sin(g), eg = 0.12 + r() * 0.34, N = V(ex * 0.25, 1, ez * 0.25).normalize(), v = 0.82 + r() * 0.36, s = r() * 0.22;
      const T = k => [v * k * (1 + s), v * k, v * k * (0.9 - s)], A = a.k(V(x - ez * e, 0, z + ex * e), N, T(0.5)), B = a.k(V(x + ez * e, 0, z - ex * e), N, T(0.5)),
        C = a.k(V(x + ex * eg * 0.35 - ez * e * 0.7, b * 0.58, z + ez * eg * 0.35 + ex * e * 0.7), N, T(0.9)), D = a.k(V(x + ex * eg * 0.35 + ez * e * 0.7, b * 0.58, z + ez * eg * 0.35 - ex * e * 0.7), N, T(0.9)), U = a.k(V(x + ex * eg, b, z + ez * eg), N, T(1.25));
      a.u(A, B, D, true); a.u(A, D, C, true); a.u(C, D, U, true);
    }
    return a.bit("cimen");
  }
  const cimenGeo = cimen(ince ? 11 : 7, 91);

  // Çiçek tacı (birim yarıçap, +y'ye bakar): yaprakları kepçe biçimli
  function cicekTac(adet, kat = 1) {
    const a = yap();
    for (let k = 0; k < kat; k++) for (let i = 0; i < adet; i++) {
      const f = (i + k * 0.5) / adet * PI * 2, cs = Math.cos(f), sn = Math.sin(f), R = 1 - k * 0.3, e = 2.5 / adet * R, yk = 0.1 + k * 0.16, q = (t, s, y) => V(cs * t * R - sn * s, y + yk, sn * t * R + cs * s), N = V(cs * -0.2, 1, sn * -0.2).normalize();
      const A = a.k(q(0.12, 0, 0), N, 0.72), B = a.k(q(0.62, e, 0.1), N, 0.97), C = a.k(q(0.62, -e, 0.1), N, 0.97), D = a.k(q(0.62, 0, 0.03), N, 0.88), U = a.k(q(1, e * 0.45, 0.06), N, 1.08), W = a.k(q(1, -e * 0.45, 0.06), N, 1.08);
      a.u(A, B, U, true); a.u(A, U, W, true); a.u(A, W, C, true);
    }
    return a.bit("boya");
  }
  // Çiçek sapı + iki yaprak (birim boy) ve düşük bölüntülü göbek
  const sapGeo = (() => { const a = yap(), N = V(0.2, 1, 0.2).normalize(), S = (b, u, w, t) => { const y = V(-(u.z - b.z), 0, u.x - b.x); if (y.length() < 1e-4) y.set(1, 0, 0); y.normalize().multiplyScalar(w); const A = a.k(b.clone().add(y), N, t * 0.8), B = a.k(b.clone().sub(y), N, t * 0.8), C = a.k(u, N, t * 1.1); a.u(A, B, C, true); };
    S(V(-0.02, 0, 0), V(0, 1, 0), 0.03, 0.9); S(V(0, 0, -0.02), V(0, 1, 0.001), 0.03, 0.9); for (const [x, z, h] of [[0.34, 0.12, 0.55], [-0.3, 0.2, 0.46], [0.06, -0.34, 0.5]]) S(V(0, 0, 0), V(x, h, z), 0.055, 1); return a.bit("cimen"); })();
  const gobekGeo = new THREE.SphereGeometry(1, 8, 4, 0, PI * 2, 0, PI / 2); gobekGeo.userData.sabit = true;
  const papatyaGeo = cicekTac(9), laleGeo = (() => { const g = new THREE.SphereGeometry(1, 12, 6, 0, PI * 2, 0, PI * 0.72); g.rotateX(PI); const p = g.attributes.position, a = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = Math.atan2(z, x), k = 1 + 0.1 * Math.cos(f * 6) * Math.max(0, y + 0.4), u = y > 0.5 ? 0.35 * Math.abs(Math.cos(f * 3)) : 0; p.setXYZ(i, x * k, y * 1.35 + u, z * k); const v = 0.78 + 0.26 * (y + 1) / 1.7; a.push(v, v, v); }
    g.computeVertexNormals(); g.setAttribute("color", new THREE.Float32BufferAttribute(a, 3)); g.userData.ton = true; g.userData.yuz = "boya"; return g; })();

  // Bulut: karnabahar gibi üst üste binmiş yüzlerce yumru; altı düz ve gölgeli. Yarı en ≈ 1, tek yumuşak ağ
  function bulut(tohum, bol = 9) {
    const g0 = new THREE.IcosahedronGeometry(1, ince ? bol : Math.max(3, bol >> 1)), p0 = g0.attributes.position, h = new Map(), a = yap(), r = rast(tohum), Y = [];
    for (let i = 0; i < 26; i++) { const f = r() * 6.28, y = r() * 0.95, q = Math.sqrt(1 - y * y); Y.push([Math.cos(f) * q, y, Math.sin(f) * q, 0.3 + r() * 0.42, 0.16 + r() * 0.2]); }
    for (let i = 0; i < 70; i++) { const f = r() * 6.28, y = -0.3 + r() * 1.25, q = Math.sqrt(Math.max(0, 1 - y * y)); Y.push([Math.cos(f) * q, y, Math.sin(f) * q, 0.12 + r() * 0.14, 0.05 + r() * 0.05]); }
    for (let i = 0; i < p0.count; i++) {
      const v = V().fromBufferAttribute(p0, i).normalize(), id = v.toArray().map(q => Math.round(q * 2e3)).join();
      if (!h.has(id)) { let k = 0.72; for (const [x, y, z, R, g] of Y) { const d = Math.hypot(v.x - x, v.y - y, v.z - z) / R; if (d < 1) k = Math.max(k, 0.72 + g * Math.sqrt(1 - d * d) + (R > 0.27 ? 0 : (k - 0.72) * 0.85)); }
        const q = v.clone().multiplyScalar(k); if (q.y < -0.28) q.y = -0.28 + (q.y + 0.28) * 0.25; h.set(id, a.k(q, v, 1)); }
      a.I.push(h.get(id));
    }
    const g = a.bit("bulut"); g.computeVertexNormals();
    const n = g.attributes.normal, p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < n.count; i++) { const v = 0.8 + 0.2 * Math.min(1, Math.max(0, n.getY(i) * 0.75 + 0.5 + p.getY(i) * 0.35)); c.setXYZ(i, v * 0.98, v * 0.995, v * 1.01); }
    return g;
  }
  const bulutGeo = bulut(17), bulutKucuk = bulut(43, 5);
  return { sapGeo, gobekGeo, tacMini, camKaba, tacGeo, tacKaba, camKatGeo, camKarGeo, palmiyeYaprakGeo, cimenGeo, papatyaGeo, laleGeo, bulutGeo, bulutKucuk, yap, rast };
}

const cache = new WeakMap();
function buildLibrary(THREE) {
  const PI = Math.PI;
  const doga = dogaKur(THREE, {ince:false});
  const sphereCache = new Map(), cylinderCache = new Map();
  const kure = n => {if(!sphereCache.has(n))sphereCache.set(n,new THREE.SphereGeometry(1,n,Math.max(4,Math.ceil(n/2))));return sphereCache.get(n);};
  const sil = n => {if(!cylinderCache.has(n))cylinderCache.set(n,new THREE.CylinderGeometry(1,1,1,n));return cylinderCache.get(n);};
  const p = (geo,renk,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx) => ({geo,renk,x,y,z,rx,ry,rz,sx,sy,sz});
  const yz = (_surface,...parts) => parts;
  // Gürültü (hızlı, tohumsuz; konuma bağlı olduğu için her açılışta aynı)
  const gurultu = (x, y, z) => 0.5 + 0.25 * Math.sin(x * 12.9 + y * 7.3 + z * 4.1) * Math.cos(x * 5.7 - z * 9.1 + y * 3.3)
    + 0.25 * Math.sin(x * 31.7 - y * 23.1 + z * 17.9) * Math.cos(z * 27.3 + x * 11.1);
  // Geometriye pişmiş ton (birlestir renkle çarpar: userData.ton)
  function tonla(geo, f) {
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const P = geo.attributes.position, N = geo.attributes.normal, c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const k = f(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i));
      c[i * 3] = k[0]; c[i * 3 + 1] = k[1]; c[i * 3 + 2] = k[2];
    }
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    geo.userData.ton = true;
    return geo;
  }
  // Pürüzlü yüzey: merkezden dışa, katmanlı sinüs gürültüsüyle (kaya, yaprak, toprak)
  function puruzle(geo, katlar) {
    const konum = geo.attributes.position;
    for (let i = 0; i < konum.count; i++) {
      const x = konum.getX(i), y = konum.getY(i), z = konum.getZ(i);
      let r = 1;
      for (const [g, f] of katlar) r += g * Math.sin(f * x + 0.7 * f * z + 1.3) * Math.cos(1.1 * f * y - 0.6 * f * z);
      konum.setXYZ(i, x * r, y * r, z * r);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const gri = v => [v, v, v];

  // ---- Temel ortak geometriler (bir kez kurulur) ----
  // Köşeleri kaynaştır (icosahedron üçgen üçgen gelir: kaynaşmazsa her yüz ayrı gölgelenir, köşeli görünür)
  function kaynastir(g) {
    const p = g.attributes.position, h = new Map(), P = [], I = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), id = Math.round(x * 1e4) + "/" + Math.round(y * 1e4) + "/" + Math.round(z * 1e4); if (!h.has(id)) { h.set(id, P.length / 3); P.push(x, y, z); } I.push(h.get(id)); }
    const k = new THREE.BufferGeometry(); k.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); k.setIndex(I); return k;
  }
  // Kaya: rastgele düzlemlerle yontulmuş kütle (düz kırık yüzler, yuvarlanmış sırtlar) + ince pürüz; çukurlarda koyu, üstte açık
  const kayaYap = bol => {
    const g = kaynastir(new THREE.IcosahedronGeometry(1, bol)), P = g.attributes.position; let t = 77; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
    const D = Array.from({ length: 17 }, () => { const y = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q, 0.7 + r() * 0.24]; });
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let k = 1.06, k2 = 1.06;
      for (const [a, b, c, d] of D) { const n = a * x + b * y + c * z; if (n > 0.1) { const m = d / n; if (m < k) { k2 = k; k = m; } else if (m < k2) k2 = m; } }
      const kr = 1 - 0.035 * Math.max(0, 1 - (k2 - k) * 9), pz = 1 + 0.018 * Math.sin(9 * x + 5 * z) * Math.cos(11 * y - 4 * x) + 0.01 * Math.sin(23 * x - 17 * y + 19 * z);
      P.setXYZ(i, x * k * kr * pz, y * k * kr * pz, z * k * kr * pz);
    }
    g.computeVertexNormals(); g.userData.yuz = "tas";
    return tonla(g, (x, y, z, nx, ny) => { const v = (0.74 + 0.28 * gurultu(x * 0.8, y * 0.8, z * 0.8)) * (0.84 + 0.2 * Math.max(0, ny)); return [v * 1.01, v, v * 0.97]; });
  };
  const kayaGeo = kayaYap(3), kayaKaba = kayaYap(3);
  // Kesme taş (duvar, sütun, kemer): hafif pürüzlü kutu, kenarları kırık
  const tasBlokGeo = tonla(puruzle(new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), [[0.035, 5], [0.02, 13]]), (x, y, z) => gri(0.78 + 0.3 * gurultu(x * 3, y * 3, z * 3)));
  // Ağaç kabuğu silindiri: boyuna oluklar, düğüm lekeleri
  const kabukGeo = (() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 18, 8, true), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x);
      const r = 1 + 0.06 * Math.sin(a * 9 + y * 2) + 0.03 * Math.sin(a * 23 - y * 5);
      P.setXYZ(i, x * r, y, z * r);
    }
    g.computeVertexNormals();
    return tonla(g, (x, y, z) => { const a = Math.atan2(z, x), v = 0.72 + 0.22 * Math.max(0, Math.sin(a * 9 + y * 2)) + 0.12 * gurultu(x * 3, y * 4, z * 3); return [v, v * 0.97, v * 0.93]; });
  })();
  // Kesik kütük yüzü: yıllık halkalar (ton olarak)
  const kesitGeo = tonla(new THREE.CylinderGeometry(1, 1, 0.02, 24, 6), (x, y, z) => { const r = Math.hypot(x, z), v = 0.82 + 0.16 * Math.sin(r * 34) * (1 - r * 0.3) - (r > 0.9 ? 0.35 : 0); return [v, v * 0.93, v * 0.82]; });
  // Ahşap tahta: liflere boyuna ton
  const tahtaGeo = tonla(new THREE.BoxGeometry(1, 1, 1, 1, 1, 6), (x, y, z) => { const v = 0.78 + 0.16 * Math.sin(z * 9 + x * 31) * Math.sin(z * 3.3) + 0.08 * gurultu(x * 5, y * 5, z * 2); return [v, v * 0.96, v * 0.9]; });
  // Yosun / toprak tutamı
  const yosunGeo = tonla(puruzle(kaynastir(new THREE.IcosahedronGeometry(1, 3)), [[0.12, 6], [0.05, 15]]), (x, y, z) => gri(0.7 + 0.4 * gurultu(x * 4, y * 4, z * 4)));
  // Döndürülmüş koordinat yardımcısı
  const don = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  function sandikL(l, x, y, z, b = 1.2, ry = 0, renk = 0x8a6a48) {
    const ekle = (r, dx, dy, dz, w, h, d, rz = 0, rx = 0) => { const [ox, oz] = don(dx, dz, ry); l.push(p(tahtaGeo, r, x + ox, y + dy, z + oz, rx, ry, rz, w, h, d)); };
    const k = new THREE.Color(renk), koyu = k.clone().multiplyScalar(0.72).getHex(), acik = k.clone().multiplyScalar(1.08).getHex();
    ekle(koyu, 0, b / 2, 0, b * 0.96, b * 0.96, b * 0.96);      // iç gövde
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {      // ön/arka ve yan yatay tahtalar
        const yy = b * (0.13 + i * 0.245);
        ekle(i % 2 ? renk : acik, 0, yy, s * b * 0.49, b * 0.98, b * 0.21, b * 0.04);
        ekle(i % 2 ? acik : renk, s * b * 0.49, yy, 0, b * 0.04, b * 0.21, b * 0.98);
      }
      ekle(koyu, 0, b / 2, s * b * 0.515, b * 1.25, b * 0.12, b * 0.03, s * 0.78);      // çapraz destek
      ekle(koyu, s * b * 0.515, b / 2, 0, b * 0.03, b * 0.12, b * 1.25, 0, s * 0.78);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      ekle(koyu, sx * b * 0.47, b / 2, sz * b * 0.47, b * 0.1, b, b * 0.1);      // köşe dikmeleri
      ekle(0x5d6064, sx * b * 0.49, b * 0.97, sz * b * 0.49, b * 0.12, b * 0.05, b * 0.12);      // köşe sacı
    }
    for (let i = 0; i < 5; i++) ekle(i % 2 ? renk : acik, (i - 2) * b * 0.195, b * 0.99, 0, b * 0.18, b * 0.04, b * 0.98);      // kapak
  }
  // Çelik varil: kaburgalar, üst kapak ağzı, pas ve boya aşınması (ton)
  const varilGovdeGeo = tonla(new THREE.CylinderGeometry(1, 1, 1, 24, 10), (x, y, z) => { const a = Math.atan2(z, x), pas = Math.max(0, gurultu(x * 3, y * 4, z * 3) - 0.62) * 2.2; return [1 - 0.25 * pas, 1 - 0.42 * pas, 1 - 0.6 * pas].map(v => v * (0.85 + 0.15 * Math.cos(a * 2))); });
  function varilL(l, x, y, z, renk = 0x2f4f7a, s = 1, yatik = false, ry = 0) {
    const r = 0.3 * s, h = 0.88 * s;
    if (!yatik) {
      l.push(p(varilGovdeGeo, renk, x, y + h / 2, z, 0, ry, 0, r, h, r));
      for (const dy of [0.04, 0.33, 0.66, 0.97]) l.push(p(sil(24), new THREE.Color(renk).multiplyScalar(0.8).getHex(), x, y + h * dy, z, 0, 0, 0, r * 1.035, 0.035 * s, r * 1.035));
      l.push(p(sil(20), 0x3c3e40, x, y + h + 0.005, z, 0, 0, 0, r * 0.94, 0.01, r * 0.94), p(sil(10), 0x55585b, x + r * 0.5, y + h + 0.02, z, 0, 0, 0, r * 0.13, 0.03, r * 0.13));
    } else {
      const [cx, cz] = [x, z];
      l.push(p(varilGovdeGeo, renk, cx, y + r, cz, 0, ry, PI / 2, r, h, r));
      for (const dy of [-0.46, -0.17, 0.17, 0.46]) { const [ox, oz] = don(h * dy, 0, ry); l.push(p(sil(24), new THREE.Color(renk).multiplyScalar(0.8).getHex(), cx + ox, y + r, cz + oz, 0, ry, PI / 2, r * 1.035, 0.035 * s, r * 1.035)); }
    }
  }
  // Ahşap fıçı: şişkin gövde, ayrı tahta (çıta) tonları, demir çemberler, kapak tahtaları
  const ficiGeo = (() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 28, 8), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 1 + 0.14 * Math.cos(y * PI); P.setXYZ(i, P.getX(i) * k, y, P.getZ(i) * k); }
    g.computeVertexNormals();
    return tonla(g, (x, y, z) => { const a = Math.atan2(z, x), cita = Math.floor((a + PI) / (PI * 2) * 18); const v = 0.8 + 0.2 * ((cita * 0.618) % 1) + 0.06 * gurultu(x * 3, y * 9, z * 3) - (Math.abs(Math.sin(a * 9)) < 0.06 ? 0.25 : 0); return [v, v * 0.94, v * 0.86]; });
  })();
  function ficiL(l, x, y, z, boy = 0.9, renk = 0x7a5332, yatik = false, ry = 0) {
    const r = boy * 0.36, demir = 0x34363a;
    if (!yatik) {
      l.push(p(ficiGeo, renk, x, y + boy / 2, z, 0, ry, 0, r, boy, r));
      for (const [dy, k] of [[0.08, 1.04], [0.3, 1.12], [0.7, 1.12], [0.92, 1.04]]) l.push(p(sil(28), demir, x, y + boy * dy, z, 0, 0, 0, r * k * 1.01, boy * 0.035, r * k * 1.01));
      for (let i = 0; i < 4; i++) l.push(p(tahtaGeo, new THREE.Color(renk).multiplyScalar(0.85).getHex(), x + (i - 1.5) * r * 0.46, y + boy * 0.985, z, 0, ry, 0, r * 0.44, 0.02, r * 1.75 * Math.sqrt(1 - ((i - 1.5) * 0.46) ** 2)));
    } else {
      l.push(p(ficiGeo, renk, x, y + r * 1.14, z, 0, ry, PI / 2, r, boy, r));
      for (const dy of [-0.42, -0.2, 0.2, 0.42]) { const [ox, oz] = don(boy * dy, 0, ry); l.push(p(sil(28), demir, x + ox, y + r * 1.14, z + oz, 0, ry, PI / 2, r * (Math.abs(dy) > 0.3 ? 1.06 : 1.13), boy * 0.035, r * (Math.abs(dy) > 0.3 ? 1.06 : 1.13))); }
    }
    return boy;
  }
  const mid = new THREE.Vector3(), yon = new THREE.Vector3(), dikey = new THREE.Vector3(0, 1, 0);
  const donus = new THREE.Euler(), yerelDonus = new THREE.Euler(0, 0, 0, "YXZ"), q = new THREE.Quaternion();
  const dalGeo = tonla(new THREE.CylinderGeometry(0.5, 1, 1, 12, 3), (x, y, z) => { const a = Math.atan2(z, x), v = 0.8 + 0.2 * Math.sin(a * 5 + y * 3) * Math.sin(a * 3 - y * 5); return [v, v * 0.98, v * 0.95]; }); dalGeo.userData.yuz = "ahsap";
  function dal(l, renk, ax, ay, az, bx, by, bz, r) {
    yon.set(bx - ax, by - ay, bz - az);
    const boy = yon.length();
    donus.setFromQuaternion(q.setFromUnitVectors(dikey, yon.normalize()));
    mid.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    l.push(p(dalGeo, renk, mid.x, mid.y, mid.z, donus.x, donus.y, donus.z, r, boy, r));
  }
  // v6.0: bütün oyunların ağacı, çalısı, çiçeği, kayası ve bulutu buradan. Yaprak / iğne / tel geometrileri doga.js'te, kaya nesne.js'te.
  let kaba = true;      // uzak / kayan şeritler kurulurken: hafif taç, dal ve kaya
  const kabaIle = f => (...a) => { const e = kaba; kaba = true; try { return f(...a); } finally { kaba = e; } };
  const { tacMini, camKaba, tacGeo, tacKaba, camKatGeo, camKarGeo, palmiyeYaprakGeo, cimenGeo, papatyaGeo, laleGeo, bulutGeo, bulutKucuk } = doga;
  const tasGeo = kayaGeo;
  const _ton = new THREE.Color(), tonK = (r, k) => _ton.set(r).multiplyScalar(k).getHex();
  // Taç renkleri (alttan üste): taze yeşil, zümrüt, limon yeşili; "cicek" pembe baharlık, "guz" sonbahar
  const TAC = {
    taze: [0x298a32, 0x42ac38, 0x58bf3d, 0x7bd747, 0xa5e963], zumrut: [0x14945d, 0x20ae64, 0x32bf66, 0x50d682, 0x83e69c], limon: [0x5ca623, 0x79bd29, 0x98d33e, 0xb2e34f, 0xd1f072],
    cicek: [0xd86a92, 0xe683a6, 0xf09ab8, 0xf7b3ca, 0xfdd0de], guz: [0xb8481c, 0xcf6420, 0xe08327, 0xeda132, 0xf5c04a]
  };
  const TAC_SIRA = ["taze", "zumrut", "taze", "limon"];

  // 1) YAPRAKLI AĞAÇ: köklü eğik gövde, çatallanan dallar, dal uçlarında yaprak kümeleri + tepe
  function yaprakAgacParca(l, x = 0, z = 0, s = 1, meyve = false, tur = null) {
    const h = Math.abs(Math.round(x * 3 + z * 5)), faz = x * 0.22 + z * 0.13, govde = [0x7a5c42, 0x6c523d, 0x86684c][h % 3], T = TAC[tur || TAC_SIRA[h % 4]];
    const eg = 0.1 * Math.sin(faz * 3), tx = x + eg * s, tz = z + 0.08 * Math.cos(faz * 5) * s;
    dal(l, govde, x, -0.05, z, x + eg * 0.5 * s, 1.35 * s, z, 0.27 * s); dal(l, govde, x + eg * 0.5 * s, 1.28 * s, z, tx, 2.7 * s, tz, 0.15 * s);
    for (let i = 0; i < 5; i++) {
      const a = faz + i * 2.39996, dx = Math.cos(a) * s, dz = Math.sin(a) * s, y = (2.1 + i * 0.23) * s;
      dal(l, tonK(govde, 0.9), x + dx * 0.5, -0.03, z + dz * 0.5, x, 0.46 * s, z, 0.13 * s);
      dal(l, govde, x + eg * 0.6 * s, y - 0.8 * s, z, x + dx * 0.98, y + 0.05 * s, z + dz * 0.98, 0.1 * s);
      for (let j = 0; j < 3; j++) {
        const b = a + j * 2.39996, k = 0.62 + j * 0.06;
        l.push(p(kaba ? tacKaba : tacGeo, T[Math.min(4, i + (j === 2 ? 1 : 0))], x + dx * 0.86 + Math.cos(b) * 0.36 * s, y + (0.05 + (j % 2) * 0.4) * s, z + dz * 0.86 + Math.sin(b) * 0.32 * s, 0.23, b, (j - 1) * 0.26, k * s, k * 0.9 * s, k * s));
      }
    }
    l.push(p(kaba ? tacKaba : tacGeo, T[4], tx, 3.28 * s, tz, 0, faz, 0, 0.8 * s, 0.72 * s, 0.78 * s), p(kaba ? tacKaba : tacGeo, T[2], tx, 2.62 * s, tz, 0, faz + 1, 0, 0.92 * s, 0.7 * s, 0.92 * s));
    if (meyve) for (let i = 0; i < 9; i++) {      // elma: saplı, iki tonlu
      const a = faz + i * 2.4, y = (2.0 + (i * 0.618 % 1) * 1.35) * s, r = (1.36 - Math.abs(y / s - 2.45) * 0.42) * s, ex = x + Math.cos(a) * r, ez = z + Math.sin(a) * r;
      l.push(...yz("parlak", p(kure(12), i % 3 ? 0xd8262c : 0xe8622f, ex, y, ez, 0, 0, 0, 0.1 * s, 0.094 * s, 0.1 * s)), p(sil(6), 0x5a3d22, ex, y + 0.11 * s, ez, 0.2, 0, 0.2, 0.008 * s, 0.07 * s, 0.008 * s));
    }
  }

  // 2) ÇAM: ince uzun gövde + yedi kat sarkık iğneli dal; karlı türde dalların üstünde kar yükü
  function camAgacParca(l, x = 0, z = 0, s = 1, karli = false) {
    const h = Math.abs(Math.round(x * 5 + z * 3)), R0 = [[0x1a864d, 0x49b95a], [0x25834b, 0x68c759], [0x177d5d, 0x48b77e]][h % 3], a = new THREE.Color(R0[0]), b = new THREE.Color(R0[1]);
    dal(l, 0x6b4a30, x, -0.05, z, x, 4.0 * s, z, 0.2 * s);
    for (let i = 0; i < 4; i++) { const f = i * 1.6 + h; dal(l, 0x5f4129, x + Math.cos(f) * 0.36 * s, -0.03, z + Math.sin(f) * 0.36 * s, x, 0.34 * s, z, 0.09 * s); }
    const kat = [[1.05, 1.42, 1.15], [1.6, 1.26, 1.08], [2.14, 1.08, 1.0], [2.66, 0.9, 0.94], [3.14, 0.71, 0.86], [3.58, 0.51, 0.76], [3.98, 0.31, 0.68]];
    kat.forEach(([y, r, b2, ], i) => {
      const rk = a.clone().lerp(b, i / 6).getHex();
      l.push(p(kaba ? camKaba : camKatGeo, rk, x, y * s, z, 0, i * 1.1 + h, 0, r * s, b2 * s, r * s));
      if (karli) l.push(p(camKarGeo, 0xf3f8fd, x, (y + 0.085) * s, z, 0, i * 1.1 + h, 0, r * 0.93 * s, b2 * 0.98 * s, r * 0.93 * s));
    });
  }

  // 3) PALMİYE: halkalı kıvrık gövde, hindistan cevizleri, iki kat sarkan yaprak
  function palmiyeParca(l, x = 0, z = 0, s = 1) {
    let px = 0, py = -0.05;
    for (let i = 0; i < 11; i++) {
      const t = (i + 1) / 11, nx = 0.56 * t * t, ny = 3.15 * t, r = (0.23 - 0.1 * t + (i ? 0 : 0.05)) * s;
      dal(l, i % 2 ? 0xa88560 : 0x94724f, x + px * s, py * s, z, x + nx * s, (ny + 0.05) * s, z, r * 1.12); px = nx; py = ny;
    }
    const tx = x + 0.56 * s, ty = 3.18 * s;
    for (let i = 0; i < 4; i++) { const a = i * 1.7; l.push(p(kure(12), i % 2 ? 0x6b4526 : 0x7f9a3a, tx + Math.cos(a) * 0.2 * s, ty - 0.12 * s, z + Math.sin(a) * 0.2 * s, 0, 0, 0, 0.13 * s, 0.15 * s, 0.13 * s)); }
    for (let i = 0; i < 15; i++) {
      const a = i * 2.39996, ust = i % 3, b = (1.95 - ust * 0.22 + (i % 2) * 0.12) * s;
      l.push(p(palmiyeYaprakGeo, [0x269b34, 0x54bd3b, 0x8cde53][ust], tx, ty + (0.05 + ust * 0.09) * s, z, 0, a, 0.02 + ust * 0.28, b, b, b * 1.15));
    }
  }

  // Önbellekli tekil ağaç BufferGeometry'leri (okcu, tank, oyunlar, oyunlar2 vb. InstancedMesh veya Mesh için)
  function cicekL(l, x, z, s = 1, renk = null, y0 = 0, tur = null) {      // saplı çiçek: papatya ya da lale, iki yaprak
    const h = Math.abs(Math.round(x * 37 + z * 53)), r = renk ?? [0xffffff, 0xffd23a, 0xff6f91, 0xb06cf0, 0xff8a3a, 0xf03b4b][h % 6], b = (0.3 + (h % 5) * 0.045) * s, lale = tur ? tur === "lale" : h % 3 === 0, e = 0.2 * Math.sin(h);
    const ux = x + e * b * 0.6, uz = z + 0.1 * s * Math.cos(h);
    l.push(p(doga.sapGeo, 0x4f9a35, x, y0, z, 0, h, e * -0.6, b * 0.9, b, b * 0.9));
    if (lale) l.push(p(laleGeo, r, ux, y0 + b + 0.05 * s, uz, 0, h, e * 0.4, 0.055 * s));
    else l.push(p(papatyaGeo, r, ux, y0 + b, uz, 0.35, h, e, 0.1 * s), p(doga.gobekGeo, r === 0xffd23a ? 0x7a4a1e : 0xffc72e, ux + 0.004 * s, y0 + b + 0.012 * s, uz + 0.006 * s, 0.35, 0, e, 0.032 * s, 0.024 * s, 0.032 * s));
  }
  function caliL(l, x, z, s = 1) {
    const h = Math.abs(Math.round(x * 3 + z * 5)), T = TAC[TAC_SIRA[(h + 1) % 4]];
    for (const [dx, dy, dz, r, k] of [[0, 0.36, 0, 0.5, 1], [-0.36, 0.27, 0.16, 0.38, 0], [0.35, 0.28, -0.14, 0.38, 1], [0.04, 0.55, 0.03, 0.34, 3], [0.1, 0.24, 0.32, 0.32, 2], [-0.12, 0.26, -0.32, 0.33, 0]])
      l.push(p(kaba ? tacKaba : tacGeo, T[k], x + dx * s, dy * s, z + dz * s, dx, dx * 9 + h, dz, r * 1.12 * s, r * 0.95 * s, r * 1.12 * s));
    // Keep the decorative blossoms even on the coarse leaf model.
    const cr = [0xff7fa8, 0xffd84a, 0xffffff, 0xff9440, 0xc48bff][h % 5];
    for (let i = 0; i < 8; i++) { const a = i * 2.4 + h, y = 0.3 + (i * 0.618 % 1) * 0.5, q = 0.62 - Math.abs(y - 0.35) * 0.55; l.push(p(papatyaGeo, cr, x + Math.cos(a) * q * s, y * s, z + Math.sin(a) * q * s, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9, 0.075 * s), p(doga.gobekGeo, 0xffc72e, x + Math.cos(a) * (q + 0.016) * s, (y + 0.016) * s, z + Math.sin(a) * (q + 0.016) * s, 0, 0, 0, 0.02 * s)); }
  }
  function kayaL(l, x, z, s = 1, y = 0, yosun = true) {
    const parcalar = [[0, 0.36, 0, 0.92, 0.66, 0.78, 0xa8c4ca], [0.62, 0.2, 0.32, 0.5, 0.4, 0.46, 0x87aab6], [-0.52, 0.17, -0.3, 0.42, 0.32, 0.38, 0xb9d5d8]];
    for (const [dx, dy, dz, sx, sy, sz, renk] of parcalar) l.push(p(kaba ? kayaKaba : tasGeo, renk, x + dx * s, y + dy * s, z + dz * s, dx * 0.5 + 0.1, z * 0.35 + x + dz * 4, dy * 0.4, sx * s, sy * s, sz * s));
    if (yosun) { l.push(p(yosunGeo, 0x74c03b, x - 0.1 * s, y + 0.9 * s, z, -0.08, 0.32, 0.12, 0.44 * s, 0.09 * s, 0.4 * s)); for (const [dx, dz] of [[0.95, 0.1], [-0.85, 0.3], [0.2, 0.8]]) l.push(p(cimenGeo, 0x62cb42, x + dx * s, y - 0.02, z + dz * s, 0, dx * 5, 0, 0.42 * s, 0.34 * s, 0.42 * s)); }
  }
  // Bake each source prefab once. Preserve baked vertex tones; transform normals correctly
  // for non-uniform source scales. No repeated vegetation meshes per frame.
  const proto = new Map();
  const col = new THREE.Color(), v = new THREE.Vector3(), normal = new THREE.Vector3();
  const matrix = new THREE.Matrix4(), nmat = new THREE.Matrix3(), obj = new THREE.Object3D();
  function bake(parts) {
    let size=0;
    for(const part of parts)size+=part.geo.index?.count??part.geo.attributes.position.count;
    const P=new Float32Array(size*3), N=new Float32Array(size*3), C=new Float32Array(size*3);
    let offset=0;
    for(const part of parts){
      const g=part.geo, {position,normal:n,color}=g.attributes;
      if(!n)g.computeVertexNormals();
      obj.position.set(part.x,part.y,part.z);obj.rotation.set(part.rx,part.ry,part.rz);obj.scale.set(part.sx,part.sy,part.sz);obj.updateMatrix();
      matrix.copy(obj.matrix);nmat.getNormalMatrix(matrix);
      col.setHex(part.renk);const count=g.index?.count??position.count;const norm=g.attributes.normal;
      for(let i=0;i<count;i++){
        const index=g.index?g.index.getX(i):i;
        v.fromBufferAttribute(position,index).applyMatrix4(matrix);normal.fromBufferAttribute(norm,index).applyMatrix3(nmat).normalize();
        P.set(v.toArray(),offset);N.set(normal.toArray(),offset);
        C[offset]=Math.min(1,col.r*(color?color.getX(index):1));C[offset+1]=Math.min(1,col.g*(color?color.getY(index):1));C[offset+2]=Math.min(1,col.b*(color?color.getZ(index):1));offset+=3;
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
    g.computeBoundingBox();g.computeBoundingSphere();
    g.userData.provenance='InteractiveGame/doga.js + cevre.js + nesne.js';
    return g;
  }
  function prototype(type) {
    if(proto.has(type))return proto.get(type);
    const l=[];
    switch(type){
      case 'tree':yaprakAgacParca(l,0,0,1,false,'taze');break;
      case 'emerald':yaprakAgacParca(l,0,0,1,false,'zumrut');break;
      case 'bloomtree':yaprakAgacParca(l,0,0,1,false,'cicek');break;
      case 'pine':camAgacParca(l,0,0,1,false);break;
      case 'snowpine':camAgacParca(l,0,0,1,true);break;
      case 'palm':palmiyeParca(l,0,0,1);break;
      case 'shrub':caliL(l,0,0,1);break;
      case 'rock':kayaL(l,0,0,1,0,true);break;
      case 'bareRock':kayaL(l,0,0,1,0,false);break;
      case 'flowers':for(const [x,z,s,k] of [[-.16,.12,1.3,0xffd23a],[.2,-.1,1.1,0xff6f91],[.3,.23,.95,0xffffff],[-.24,-.28,1.25,0xff9142],[0,0,1.4,0xb06cf0]])cicekL(l,x,z,s,k);break;
      case 'grass':l.push(p(cimenGeo,0x78d23b,0,0,0,0,0,0,.55,.6,.55));break;
      case 'crate':sandikL(l,0,0,0,1.15,0,0xd58a43);break;
      case 'barrel':ficiL(l,0,0,0,1.1,0xc27a37);break;
      case 'buoy':varilL(l,0,0,0,0xeb654a,1.25);break;
      case 'cloud':l.push(p(doga.bulutKucuk,0xffffff,0,0,0,0,0,0,2.3,.9,1.3));break;
      default: throw new RangeError('Unknown Arcade Club ornament: '+type);
    }
    const geo=bake(l);proto.set(type,geo);return geo;
  }
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:0,side:THREE.DoubleSide});
  return {prototype,material};
}
function library(T){let lib=cache.get(T);if(!lib){lib=buildLibrary(T);cache.set(T,lib);}return lib;}

/** Borrowed ornament's cached geometry (vertex colors included); use with vertexColors:true.
 * Types: tree, emerald, bloomtree, pine, snowpine, palm, shrub, rock, bareRock, flowers,
 * grass, crate, barrel, buoy, cloud. Caller should not mutate/dispose this shared geometry. */
export function harborDecorGeometry(T,type){return library(T).prototype(type);}
export function harborDecorMaterial(T){return library(T).material;}

/**
 * Place shared InteractiveGame ornaments outside a gameplay rectangle (world y up).
 * Pass explicit positions [{type,x,y,z,scale,rotation}] to opt into hand-authored locations.
 * Otherwise the x/z bounds are the *inner* play area; plants and props never overlap it.
 * theme: harbor/tropical, park, snow, stone, indoor; sides: ['back','left','right'] by default.
 * density is main ornament count (max 32). scale is world-size multiplier
 * (normal tree height ≈4×scale, palm ≈3.6×scale, shrub ≈1×scale).
 * y may also be (x,z)=>groundHeight for varied terrain.
 * Returns one removable, reusable Group. Shared geometries/material survive scene disposal.
 */
export function decorateHarbor(T,parent,{bounds=[-5,5,-5,5],y=0,scale=1,theme='harbor',
      density=8,seed=1,sides=['back','left','right'],margin=1.8,positions=null,shadows=false}={}) {
  const lib=library(T),group=new T.Group();group.name='club-shared-interactivegame-decor';
  const patterns={
    harbor:['palm','rock','shrub','tree','crate','barrel','palm','flowers'],
    tropical:['palm','shrub','palm','rock','flowers','palm'],
    park:['tree','shrub','emerald','flowers','bloomtree','rock'],
    snow:['snowpine','bareRock','pine','snowpine','bareRock'],
    stone:['bareRock','rock','crate','barrel','shrub'],
    indoor:['crate','barrel','crate','barrel'],
  };
  const list=[];
  let r=(Number(seed)>>>0)||1;
  const rand=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296;};
  const [xmin,xmax,zmin,zmax]=bounds;
  const PAD=margin*scale, pattern=patterns[theme]||patterns.harbor;
  const ground=(x,z)=>typeof y==='function'?y(x,z):y;
  if(positions){
    for(const q of positions)list.push({...q,y:q.y??ground(q.x,q.z),scale:q.scale??scale,rotation:q.rotation??rand()*PI2});
  }else{
    const safeSides=sides.filter(side=>['back','front','left','right'].includes(side));
    if(!safeSides.length||!Number.isFinite(scale)||scale<=0){parent?.add(group);return group;}
    const count=Math.max(0,Math.min(32,Math.round(density)));
    for(let i=0;i<count;i++){
      const side=safeSides[i%safeSides.length],k=Math.floor(i/safeSides.length),num=Math.ceil(count/safeSides.length);
      const t=Math.min(.96,Math.max(.04,(k+.5+(rand()-.5)*.35)/Math.max(1,num)));
      const type=pattern[(i+Math.floor(rand()*pattern.length))%pattern.length];
      const s=scale*(.75+rand()*.33),along=(rand()-.5)*scale,rotation=rand()*PI2;
      // Exact rotated footprint instead of a guessed foliage radius: the wide
      // curving palm can extend farther than a nominal unit canopy.
      const pose=new T.Matrix4().makeRotationY(rotation).scale(new T.Vector3(s,s,s));
      const footprint=lib.prototype(type).boundingBox.clone().applyMatrix4(pose);
      let x,z;
      if(side==='back'||side==='front'){x=xmin+(xmax-xmin)*t+along;z=side==='back'?zmin-PAD-footprint.max.z:zmax+PAD-footprint.min.z;}
      else{x=side==='left'?xmin-PAD-footprint.max.x:xmax+PAD-footprint.min.x;z=zmin+(zmax-zmin)*t+along;}
      list.push({type,x,z,y:ground(x,z),scale:s,rotation});
    }
  }
  const groups=new Map();
  for(const q of list){if(!groups.has(q.type))groups.set(q.type,[]);groups.get(q.type).push(q);}
  const obj=new T.Object3D();
  for(const [type,items] of groups){
    const mesh=new T.InstancedMesh(lib.prototype(type),lib.material,items.length);
    mesh.name='club-decor-'+type;mesh.castShadow=shadows;mesh.receiveShadow=false;
    mesh.userData.clubDecor=true;
    for(let i=0;i<items.length;i++){const q=items[i];obj.position.set(q.x,q.y,q.z);obj.rotation.set(0,q.rotation,0);if(Array.isArray(q.scale))obj.scale.set(...q.scale);else obj.scale.setScalar(q.scale);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);}
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.computeBoundingBox();group.add(mesh);
  }
  group.userData.clubDecorCount=list.length;
  parent?.add(group);return group;
}
const PI2=Math.PI*2;

