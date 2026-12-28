# Popeye Billiards — Harbor Billiards
Original 3D pocket-billiards arcade with 30 precision racks across six table themes. Aim the cue with drag or direction controls and charge/release shot power. Genuine equal-mass ball collisions, cushion rebounds, six pockets and cue scratches. Pocket every colored ball before exhausting shots; optional one-shot cue-ball placement and spinach enlarged pockets. Full campaign, stars, outfits, local progress.

## Run
`npm ci`, `npm run build`, serve web/. `npx cap sync` updates included Android/iOS projects. Separate native AdMob app and three ad unit IDs per platform. Web rewards simulated; physical-device FPS and live advertising or store submission unverified.

## QA
`npm test` completes all 30 natural physics racks and tests collision, pocket/scratch and continuation. `npm run check` tests real touch aim and charged stroke, keyboard aim, spinach, full natural rack, seven themes and pause/reward.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
- v1.1.0 (koleksiyon): ıstaka yok, Popeye beyaz topa ayağıyla vurur. Toplar dururken Popeye topa yürür, topun etrafında vuruş yönünün tersine (arkasına) döner; nişan alırken sağ ayağı geride kalkık bekler, güç tutuldukça daha çok geri çekilir. Bırakınca 0,1 sn'lik tekme (`kickT`) bitince top ayağından çıkar; Popeye yerinde kalıp topu izler. Popeye ölçeği 1.25, masa dışında bant yüksekliğine çıkar (`kickHero`).
- Tekme mantığı artık ortak `web/club3d/kick.js` (mini golf da kullanır).
