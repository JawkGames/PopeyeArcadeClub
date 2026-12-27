# Popeye Rally — Harbor Rally
Original 3D off-road rally championship with 30 race stages in six different regions. Drive a vintage buggy using throttle, braking, traction-sensitive steering and momentum. Race three AI opponents, overtake, drift, avoid terrain hazards, collect service tokens and finish among the top two. Shared sailor model in an original detailed vehicle, stars, local saves, wardrobe and spinach boost.

## Run
`npm ci` and `npm run build`; serve web/. `npx cap sync` updates included Android/iOS projects. Separate native AdMob app IDs and 3 ad units per platform. Browser rewards are simulated; physical device FPS/live ad delivery unverified. No store submission.

## QA
`npm test`: 30 natural full races, steering/throttle/braking, damage/protection, reward continuation. `npm run check`: actual mobile-browser touch throttle, keys, boost, race finish, all environments, pause/reward.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
