# Popeye Ski • Alpine Cup
An original 3D downhill arcade championship with 30 original slalom courses, six slopes and six final cups. Carve on ski edges, tuck for speed, snowplow for sharp turns, cross gates, collect medals and jump on snow ramps. Shared sailor model and outfit system, local progression, stars, hearts and optional rewarded continuation.

## Run
`npm ci` and `npm run build`, then serve web/. Use `npx cap sync` to synchronize included Android and iOS projects. Separate native application and ad unit IDs are configured on both platforms. Web rewarded actions use simulated rewards, not live ads. No device FPS/ad-delivery or store submission is claimed.

## QA
`npm test` runs all 30 full courses and carve/brake, impact/protection, continuation and ramp jump checks. `npm run check` validates real mobile-browser interaction. Store artwork and seven actual gameplay shots are under store/.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
