# Popeye Crane
Original 3D harbor gantry crane precision cargo arcade by Jawk Games. Move trolley, control the cable and real sway, lift cargo using the magnet, clear barriers, align and load matching numbered pads. Thirty original missions across six harbor themes, six heavy cargo finals, spinach stabilizer, lives, stars, outfit unlocks, optional rewarded continues and saved progress.
Controls: arrows/WASD or touch to move trolley and winch; Space/Magnet to grab or release; E/Spinach to stabilize. Web rewards explicitly simulated; distinct Android/iOS AdMob apps and units integrated. Physical device FPS and actual ads not verified. No store submission.
Development: npm ci, npm test, npm run build, npm run check (CHROME_PATH), npx cap sync.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
