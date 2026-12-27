# Popeye Rapids
Original 3D whitewater rafting and river rescue arcade by Jawk Games. Paddle or brake in a winding river, steer through buoy gates, rescue drifting cargo and avoid boulders and logs. Thirty courses in six river themes, six finales, stars, wardrobe, daily reward, saved progress and optional rewarded continues.
Controls: left/right arrows or A/D to steer, Space/up to paddle, down to brake, E for spinach; mobile touch controls. Separate Android and iOS AdMob apps and units, browser test rewards clearly simulated. No store publishing. Real device performance and live ad delivery unverified.
Development: npm ci, npm test, npm run build, npm run check (CHROME_PATH for Chromium), npx cap sync.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
