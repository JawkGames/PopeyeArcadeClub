# Popeye Kite — Wind Festival
Original 3D kite flying arcade: 30 complete wind contests in six coastal environments. Real angular inertia and tether constraint, reel in/out, gusts, drifting hoops and cloud hazards. Kite string renders from the shared sailor model's hand to a detailed fabric kite. Spinach steadies and protects the kite. Stars, outfits and local full campaign progress.

## Run
`npm ci` and `npm run build`; serve web/. `npx cap sync` updates included Android/iOS source projects, separate native AdMob apps and three units per platform. Web rewards simulated; physical-device ads/FPS and store submission unverified.

## QA
`npm test` validates all 30 natural full kite courses, tether length, reel control, protection and continuation. `npm run check` validates actual touch reel, keyboard steering, boost, full hoop course, seven stages and pause/reward.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
