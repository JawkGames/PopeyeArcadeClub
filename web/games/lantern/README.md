# Popeye Lantern — Harbor of Shadows
Original 3D maze adventure with 30 unique coastal labyrinths across six worlds. Collect compass relics while managing your lantern charge. Bright light reveals the stone paths but attracts mechanical sentries; darkness recharges the lamp and helps evade detection. Spinach freezes the patrols temporarily. Retrieve all relics, find the exit, unlock outfits, earn stars and finish the full campaign. Original routes and shared 1929 sailor interpretation.

## Run
`npm ci` and `npm run build`, then serve web/. `npx cap sync` updates included Android/iOS projects. Separate native AdMob apps and three ad formats per platform. Web rewards are simulated; no live device/ad FPS testing or store submission is claimed.

## QA
`npm test` covers all 30 complete mazes with active sentries and checks light charge, collision, freeze, continuation and wall blocking. `npm run check` checks real touch, keyboard, completion and rewards in browser. Store includes seven real gameplay captures, icon and feature graphic.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.

## Arcade Club v0.7.4 değişikliği
Bu kopya `web/games/lantern/main.js` içinde doğrudan düzenlendi (özgün PopeyeLantern deposu değişmedi): zemin z-fighting düzeltmesi, 2-3 noktalı devriye, yalnız önünü gören muhafız, sınırlı kovalama, Boşluk (ıspanak) yalnız arkadan etkisizleştirir. Ayrıntı kök README v0.7.4.
