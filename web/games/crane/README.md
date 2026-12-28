# Popeye Crane
Original 3D harbor gantry crane precision cargo arcade by Jawk Games. Move trolley, control the cable and real sway, lift cargo using the magnet, clear barriers, align and load matching numbered pads. Thirty original missions across six harbor themes, six heavy cargo finals, spinach stabilizer, lives, stars, outfit unlocks, optional rewarded continues and saved progress.
Controls: arrows/WASD or touch to move trolley and winch; Space/Magnet to grab or release; E/Spinach to stabilize. Web rewards explicitly simulated; distinct Android/iOS AdMob apps and units integrated. Physical device FPS and actual ads not verified. No store submission.
Development: npm ci, npm test, npm run build, npm run check (CHROME_PATH), npx cap sync.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.

## v1.1.0 — Renkli kargo, üst üste dizme, fizik (yalnız koleksiyonda)
- `main.js` bu sürümden itibaren koleksiyonda doğrudan düzenlenir; `tools/visual-deltas` listesinden çıkarıldı (delta zaten uygulanmıştı).
- Bırakma: kargo alana değiyorsa (merkez, alan yarı genişliği + 0.45 içinde) ve hook hızı < 3.4 ise mıknatıs bırakılınca kargo alanın ortasına düz iner. Hızlı sallanırken bırakılırsa ortadan kayık iner (en çok 0.62) ve devrilebilir. Yavaş oturma şartı yok.
- Renk: kargo rengi = alan rengi (5 renk, renk körlüğü için ● ■ ▲ ◆ ★ işaretleri). Alan yanındaki direk alttan üste istenen sırayı gösterir.
- Fizik: kargolar düşer, üst üste durur, desteğin kenarından taşan kargo devrilir (yere yan yatabilir), iskeleden düşen kargo denize düşer (can gider, kargo başa döner). Taşınan kargo yığına/duvara değince havaya kalkar; yalnız bariyere çarpınca can gider. Boş kanca kargonun üstünde durur.
- Yığından yalnız en üstteki kargo alınır; kargolar iskelede istenen yere geçici bırakılabilir. Yanlış renk/sıra alanda yanıp söner, çıkarılması gerekir.
- Bölümler (`CR_N`, `Gf`): 1-2 tek kargo, 3'ten kaynak yığınları, 4'ten alanda 2'li dizme, 6'dan kenarlı bölmeler, 8'den 3'lü dizme, 11'den karışık renk sıralı alanlar, 13'ten kırılgan ⚠ kargo (6.2 m/s üstü düşüşte kırılır), 16'dan yükseltilmiş alanlar, 17'den 4'lü kaynak yığınları. Boss bölümleri ağır kargo (yavaş vinç, daha çok salınım).
- Puan: doğru yerleşen her kargo 350 + kalan süre (bir kez), alan tamamlanınca +250 ve +1 ıspanak. Süre `90 + 34×kargo + 8×dünya (+30 karışık)`.
- v1.1.1: vinç kabini yukarı doğru büyütüldü (cam 2.05 yüksek, 1.36 geniş; tavan y 2.68), Popeye tamamen içine sığar.
