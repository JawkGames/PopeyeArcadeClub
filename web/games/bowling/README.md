# Popeye Bowling — Harbor Bowling Cup
Original 3D bowling arcade with 30 challenges, each containing three frames and up to two rolls per frame. Aim and apply hook, charge/release power, roll the ball, knock down pins with real ball and secondary pin collisions. Gutter, strikes and spares; spinach boosts impact. Six custom nautical bowling alleys, local campaign progress, stars and outfits.

## Run
`npm ci`, `npm run build`; serve web/. `npx cap sync` updates included Android/iOS source projects. Separate native AdMob application and three unit IDs per platform. Browser ad rewards are simulated; live device ads, FPS and store submission unverified.

## QA
`npm test`: all 30 full three-frame rounds plus pin impact and secondary collision checks. `npm run check`: actual touch aim/roll, keyboard hook, spinach, full natural three-frame win, seven stages, pause/reward.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
