# Popeye Pinball — Harbor Cup
Original 3D pinball tournament with 30 nautical tables across six colorful regions. Real rolling ball, gravity and momentum, spring plunger, independently articulated flippers, bumpers, side targets, slingshots and ball drain. Spinach doubles target scoring and saves one drain. Score the required hits to qualify, unlock outfits, earn stars and finish the campaign.

## Run
`npm ci` and `npm run build`; host web/. `npx cap sync` synchronizes included Android/iOS projects. Separate native AdMob app and ad unit IDs per platform. Web rewards are simulated. Physical-device ad delivery and FPS are unverified; no store submission.

## QA
`npm test` tests all 30 natural games as well as plunger and bumper momentum, flipper strike, ball drain, spinach and continuation. `npm run check` validates real touch, keyboard and natural win in browser. Store includes seven actual gameplay screenshots, icon and feature image.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
