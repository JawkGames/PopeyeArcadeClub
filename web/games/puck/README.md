# Popeye Puck
A complete portrait 3D air-hockey arcade tournament. 30 progressively more demanding matches across six rink themes, with six champion matches, AI mallet opponents, native touch drag, keyboard and directional controls, real puck momentum and bank shots, spinach power, local progress and wardrobe. Original rink design and an original sailor presentation based on the 1929 public-domain character.

## Run
`npm ci`, `npm run build`, then host `web/` with a static HTTP server. Android/iOS Capacitor sources are included; run `npx cap sync` after rebuilding. Separate native AdMob application and ad unit IDs are configured for both platforms. Web rewards are simulated; production ad delivery and physical device FPS have not been verified. No binary or store submission is included.

## Verification
`npm test` runs campaign, rules and physics checks. `npm run check` runs browser interaction checks. Artwork and seven actual gameplay images appear in store/.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
