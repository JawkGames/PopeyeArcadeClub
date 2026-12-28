# Popeye Bumper
Original 3D bumper boat derby by Jawk Games. Steer an amusement boat, build momentum, bump toy rival boats outside the buoy ring and stay in the arena. Thirty colorful matches across six harbor arenas, six champion finals, real elastic collision physics, rival steering, spinach boost and optional rewarded continues. Stars, wardrobe and local save.
Controls: WASD/arrows or touch buttons to steer; release to brake; Space for spinach. Separate Android/iOS AdMob apps and units; web reward simulation clearly identified. No store publication, physical device FPS and ad delivery not verified.
Development: npm ci, npm test, npm run build, npm run check (CHROME_PATH), npx cap sync.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.

## v1.1.0 — Tersane geliştirmeleri (yalnız koleksiyonda)
- `main.js` bu sürümden itibaren koleksiyonda doğrudan düzenlenir; `tools/visual-deltas` listesinden çıkarıldı (delta zaten uygulanmıştı).
- Bölüm ilk kez kazanılınca 3 (şampiyon bölümünde 4) rastgele geliştirme kartı: Motor, Vuruş gücü, Ağır gövde, Dümen, Ispanak gücü, Ispanak dolabı, Şok dalgası, Can simidi, Ek yakıt, Kombo ekibi, Yük anlaşması. Birini seç ya da ödüllü reklamla hepsini al. Kayıt: `up` (seviyeler), `ug` (ödül verilmiş bölümler; tekrar oynayınca yeniden verilmez).
- Denge: rakip seviyesi `T = bölüm + 0.5 × (toplam geliştirme − bölüm)`; ağırlık `1 + T×0.022`, kovalama `2.6 + T×0.07`, rakibin bize çarpınca ek itmesi `0.15 + T×0.03`. Fazla geliştirme alınırsa rakipler farkın yarısı kadar güçlenir.
- Yeni: 2. dünyadan kırmızı burunlu çarpıcılar (titreyip hücum eder), 3. dünyadan ağır römorkörler, şampiyon da hücum eder; suda ıspanak sandıkları; art arda ring dışı kombosu.
