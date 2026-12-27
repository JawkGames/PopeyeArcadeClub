# Popeye Darts — Carnival Cup
Original 3D safe toy suction-cup dart sport: 30 rounds across six carnival venues. Drag to aim, hold then release in the meter's golden zone, score on moving board rings, manage limited throws and use spinach to steady aim and double score. Complete the tournament, collect stars and unlock outfits. Original game visuals and rules.

## Run
`npm ci` and `npm run build`; serve web/. `npx cap sync` updates the included Android and iOS projects. Separate native AdMob application IDs and three ad units per platform. Browser rewards are simulated, not live ads. Physical device FPS/ad delivery and store submission are unverified.

## QA
`npm test` covers all 30 complete rounds with moving targets, ring scoring, timed charge/release, and reward continuation. `npm run check` validates actual touch aim, throw, keyboard and full natural win. Store includes 7 actual game captures, icon and feature graphic.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
