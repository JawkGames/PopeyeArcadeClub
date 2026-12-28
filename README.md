# Popeye Arcade Club · Jawk Games
Twenty games in a single standalone collection. The 3D edition is used for billiards, bowling, and pinball; the other selected releases are retained. There is no iframe pointing to another repository: each game is a local copy vendored under `web/games/<id>/`. Source repositories are not modified. `sources.json` pins the originals, with Head Ball built inside the collection. The importer copies runtime only and injects a small collection bridge for separate saves and fullscreen/navigation integration.
 
- Launch: `python3 -m http.server 8000 -d web`, then open localhost:8000. Intro, original new loading illustration with real progress, game selection categories and separate saves. Existing game audio is retained; the collection adds no new music. Exiting removes the frame, so its audio/game loop cannot continue behind the menu. The launcher has Turkish and English labels; each game keeps its existing language system.
- Desktop and mobile browser entry: `web/index.html`. In portrait, landscape games offer a rotation hint. On Android/iOS the collection can be packaged via Capacitor; no binary or store submission generated. Real native ads are not claimed: each web runtime keeps its original web test behavior. Before native packaging provide collection-specific AdMob app IDs and one shared native ad bridge (do not reuse the 20 separate app identities).
- Before AAB: translate and verify all launcher and game text in the required 16 languages (en-US,tr-TR,es-ES,fr-FR,de-DE,pt-BR,ru-RU,id,vi,ja-JP,zh-CN,ko-KR,hi-IN,ar,bn-BD,ur), app-specific consent/privacy, native ads, screen orientation, store artwork and device performance. No AAB is made without explicit user request.
- Run `python3 -m pip install playwright` and `python3 -m playwright install chromium`; `python3 tools/test_collection.py` exercises all 20 actual embedded game entries. Browser tests != physical gameplay, live ads or store readiness.
- Intro and loading visuals and game icons are new ImageGen illustrations; game assets remain those of their respective Jawk projects. The 1929 public-domain character is the creative reference, not later licensed character designs.

## v0.2.0 — consistent menu icons
The ten sports cards use individually centered transparent 3D Popeye sport illustrations matching the ten arcade and puzzle cards. The old layered icon/thumbnail presentation is no longer used. All original embedded game sources remain unchanged.

## v0.3.0 — one collection experience
All 20 entries now start directly into their original game logic with a shared sound switch and consistent collection UI. Four original 2D games now have genuine Three.js world renderers driven by their existing simulation; Head Ball uses a new three-dimensional football arena. The 15 existing 3D games retain their original models, levels and mechanics. All ports live in this collection only.
Three-stage sound: music + effects → effects only → silent. The shared saved preference is applied to the actual sound managers and not a cosmetic mute icon.

## v0.4 — Ortak Android reklamları

20 oyun için tek AdMob SDK, tek Android uygulama kimliği ve dört reklam birimi: `src/ads/units.json`. Eski oyunların reklam kimlikleri koleksiyonda kullanılmaz. Ödüller SDK earned + kapanış ile verilir; bir reklam açıkken ikinci reklam açılmaz. Geçiş beklemesi oyunlar arasında ortaktır. Banner katalogda gösterilir, alanı ayrılır. Web'de gerçek reklam yok; yalnız `?testads=1` ile açıkça etiketlenen simülasyon. iOS kimlikleri ayrı yetkilendirme bekler, Android kimlikleri iOS'ta kullanılmaz.

Android kaynak hazırlığı (APK/AAB üretmez): `npm ci && npm run prepare:android`. Manifest ortak uygulama kimliğini dosyadan otomatik alır. `npm run test:ads` SDK mock testlerini, `npm test` 20 oyun tarayıcı doğrulamasını çalıştırır. Cihazda gerçek reklam doğrulaması ayrıca yapılmalıdır.

Kaynak depolar özel olduğundan normal CI, koleksiyondaki sürümleri doğrular; yeniden ithalat yalnız yetkili yerel kaynak kopyalarıyla yapılır. Doku koleksiyondan çıkarılmıştır, özgün deposu korunmuştur. Kafa Topu, Voleybol'un spor mekaniğinden geliştirilen ayrı 3B futbol karşılaşmasıdır.

## v0.6 — Bütünleşik liman koleksiyonu

20 oyunun gerçek 3D dünyası ayrı palet ve aydınlatmayla daha canlı hale getirildi. Aynı Popeye kafası ve skinned gövde/giysi yuvaları kullanılır; seçim bütün oyunlara uygulanır. InteractiveGame'in mevcut ağaç, çalı, kaya, çiçek, fıçı, sandık geometrilerinden seçilen dekorlar ortak `src/club3d/club-decor.js` modülüne taşındı, oyun alanı dışında konumlandırılır.

Ortak altın hesabı `web/economy.js`: başarıyla kazanılmış altın tüm oyunlardan aynı havuza aktarılır; gerçek banka parası harcanmaz. Dört kostüm, sekiz renk ve 32 kombinasyon; altınla veya doğrulanmış ödüllü reklamla açılır. Günlük bir ücretsiz ve en çok dört isteğe bağlı reklamlı hazine. Tarayıcıda gerçek reklam yok; `?testads=1` açık, iptal edilebilir test simülasyonu. Her oyun ortak tanıtım, üç ses kademesi, ana menü ve gerçek simülasyon duraklatma kontrolüne sahiptir. Yeni 12 ikon gerçek alfa bitmap.

15 önceden 3D oyunun çalışır durumdaki koleksiyon bundle'ları, özel depo kaynaklarını yayımlamadan SHA256 doğrulamalı bsdiff deltalarıyla yenilenir. CI `tools/apply_visual_deltas.py` ile mevcut koleksiyon kopyalarını doğrular ve günceller; özgün kaynak depolar değişmez. 5 diğer oyunun 3D sahne kaynakları bu koleksiyonda geliştirilir.

## v0.7 — Direkt açılış, ev onayı

Katalogda oyuna dokununca ara ekran (OYNA kartı) gösterilmez, oyun direkt yüklenir. Oyundaki üst ev düğmesi (ve duraklatma panelindeki Oyunlar) oyunu duraklatıp ortak evet/hayır sorusu açar: Evet `assets/ui/home.webp`, Hayır `assets/ui/close.webp`; Hayır ya da Esc oyunu kaldığı yerden sürdürür. Yükleme sırasındaki İptal ve tarayıcı geri tuşu sormadan çıkar. Tik (onay) simgesi koleksiyonda yok.

## v0.7.1 — Şapka oturuşu
Ortak `models.bin` (15 3D oyunun `assets/` kopyası + `club3d` bunu billiards'tan okur) içinde `hat_sailor` düğümü kafa grubunda 0.1 birim yukarı alındı (`p:[0,0.1,0]`): denizci şapkası kafanın arka üstüne basıktı, kel kafa şapkayı delip görünüyordu. Diğer şapkalar (kaptan, lodos, kask) kafayı tam örtüyor, değişmedi.

## v0.7.2 — Boru Bulmacası v1.1.1
Sabit pompa/gider boruları altın halkalı; sabit boruya dokununca açıklama çıkar, su gidere ulaşınca gider borusu maviye döner ve "sızıntıları kapat, bütün borular mavi olsun" uyarısı gösterilir. Kurallar ve bölümler aynı (sonsuz). `pipeline` visual-delta satırı kaldırıldı (main.js doğrudan güncel).

## v0.7.3 — Rakip karakter: Kaptan

Kafa Topu ve Voleybol'daki rakip tek ortak karakterdir: `src/club3d/athlete.js` (`new Athlete({kit})`). Eklemli 3D gövde (kalça, diz, ayak bileği, omuz, dirsek, bilek), sakallı yüz, kırpılan göz kapakları, koşu / zıplama / vole / smaç / manşet / sevinç / üzüntü pozları. Kıyafet `KITS` tablosundan gelir: `football` (forma, numara, şort, tozluk, krampon, kaptan pazubendi), `volley` (atlet, şort, dizlik, spor ayakkabı, saç bandı, bileklik). Yeni kıyafet = `KITS`'e yeni satır.

## v0.7.4 — Fenerli Labirent oynanış düzeltmesi
- Zemin titremesi giderildi: alt kaidenin üst yüzü karolarla aynı yükseklikteydi (iki yüzey üst üste, z-fighting); kaide aşağı alındı, güneş gölgesine `normalBias` eklendi.
- Muhafızlar 2-3 noktalı sabit devriye yolunda gidip gelir (1-2. dünya 2 nokta, sonrası 3), uç noktada kısa durur. Yol başlangıca en az 6 kare uzakta kurulur; ilk 2,5 sn kimseyi görmezler.
- Muhafız yalnız önünü görür (fener açıkken 4-6, kapalıyken 2 kare; arkası kör). Görünce durup döner (tepki süresi), sonra dünya ile artan sınırlı adım (4-8) kovalar; kaybedince son gördüğü yere gider, sonra yoluna döner ve kısa süre kimseyi görmez.
- Boşluk / ıspanak artık tüm muhafızları dondurmaz: yalnız arkası dönük ve en çok 2 kare yakındaki muhafızı birkaç saniye (8 sn, dünya ile 4,5 sn'ye iner) etkisizleştirir. Uygun muhafız yoksa ıspanak harcanmaz, düğme pasif kalır. Muhafızın önünde bakış yönünü gösteren soluk ışık dilimi var.
- `lantern` visual-delta satırı kaldırıldı (main.js doğrudan güncel).

## v0.7.3 — Rafting: oturan kürekçi
Rafting'de Popeye artık botta ayakta değil, arka oturakta oturup iki küreği iki eliyle sırayla (sağ-sol) çeker. Kürekler bot kenarındaki pirinç ıskarmozlardan geçer, sapı Popeye'nin elinde durur (her karede el konumundan hesaplanır). Hızlanınca çekiş hızlanır, frende geri çeker, dönülen yönün tersindeki kürek daha geniş çeker, çarpınca geriye sarsılır. Ortak `models.bin` değişmedi; poz yalnız `web/games/rapids/main.js` içindeki "row" durumudur. Bu yüzden `rapids` visual-delta satırı kaldırıldı.

## v0.7.3 — Boru Bulmacası v1.2.0
Bölüm su gidere ulaşınca biter (bütün boruları doldurma şartı kalktı). 30. bölümden sonra pompa-gider yolu kademeli uzar. Koleksiyonda 20 oyunun hepsi kendi giriş menüsü olmadan direkt açılır (`window.Club` + `Club.ready()`); oyun klasörlerindeki kendi menüleri yalnız tek başına açılan sayfada görünür.

## v0.7.5 — Yılan: Popeye gittiği yöne bakar
Yılan oyununda baştaki Popeye dört yönün hepsinde tam gittiği yöne bakarak yürür (`src/club3d/world.js` `Snake3D.faceTo`). Model ileri ekseni +z; karakterin koşu pozundaki iç dönüşü (`hero.yaw`) kökte düşülür, dönüşlerde kısa yoldan yumuşak döner. Ortak `models.bin` değişmedi. `web/club3d` `npm run build:3d` ile yeniden üretildi.

## v0.8 — Ortak müzik ve oyun içi ses sistemi
- Tek veri tabanlı merkezi ses motoru `web/club-audio.js` eklendi (`ClubAudioGateway` üzerinden tüm oyunlarla paylaşılır; 3 kademeli hoparlör düğmesi, duraklatma, arka plan ve reklam susturma ile tam uyumludur).
- Ana sayfa (`home.mp3`) ve 20 oyunun her biri için oyun türüne/atmosferine özel bestelenmiş, kusursuz döngülenen 21 çok enstrümanlı müzik (`web/assets/audio/music/*.mp3`) üretildi.
- 76 adet oyuna özel ses efekti (`web/assets/audio/sfx/*.mp3`) CC0 kaynaklardan (Wyzowl SFX Kit, Kenney Impact / Interface / Digital Audio) ve katmanlı akustik/foley mikslerinden derlendi; 15 3D oyunun eski bipleyen müzik ve efektleri, Köstebek'in sentetik efektleri ve Kafa Topu / Voleybol / Golf / Yılan müzikleri yeni sisteme bağlandı.
- Tüm 3D oyunların `main.js` dosyaları doğrudan güncel olduğundan `tools/visual-deltas/manifest.json` temizlendi.

## v0.7.2 — Ortak tekme (bilardo + mini golf)
`src/club3d/kick.js` (`kickStep` / `kickHero`, build: `web/club3d/kick.js`) top oyunlarında Popeye'nin ortak davranışıdır: top dururken topa yürür, vuruş yönünün arkasına döner, nişanda sağ ayak geride (güç arttıkça daha geri), vuruşta 0,1 sn tekme, sonra yerinde kalıp topu izler. Poz `hero.js` `case "kick"` (`wind`, `strike`). Mini golf (`Golf3D`) doğrudan, bilardo (klasik betik) `import("../../club3d/kick.js")` ile kullanır; bilardo kendi Hero kopyasında aynı pozu taşır. Oyun tarafında vuruş 0,1 sn gecikir (golf `g.phase='kick'`, bilardo `kickT`) ki top ayaktan çıksın. Yürüme hızı 2 kat (en çok 10,4×ölçek/sn). `k.ready` (topun arkasında, yön oturmuş) olmadan atış yapılmaz: oyun bırakılan atışı Popeye yerine geçene kadar bekletir (golf `g.kick.wait`, bilardo `kickT=-1`), gücü tutmaya da ancak hazırken başlanır (bilardo).

## v0.9 — Günün oyunu + reklamla açma
- `web/daily-game.js` (`DailyGames`, kayıt `arcadeclub:daily:v1`): her 24 saatlik dönemde bir oyun ücretsiz ("Günün oyunu"), diğer 19 oyun kilitli. Dönem oyuncunun uygulamayı ilk açtığı andan başlar (ilk açılış 14:20 ise her gün 14:20'de yenilenir). Yeni günün oyunu rastgele seçilir, bir önceki günün oyunu art arda gelmez.
- Kilitli karta dokununca kilit penceresi: ödüllü reklam (`rewarded` birimi, SDK "kazanıldı" + kapanış şart) izlenince oyun günün oyunu değişene kadar açık kalır ve hemen açılır. Tarayıcıda gerçek reklam yok: `?testads=1` ile test simülasyonu, yoksa hemen açılır (yalnız test için).
- Yeni dönemde katalog ilk açıldığında "Günün Oyunu" ışık turu: 20 oyun simgesi üzerinde ışık gezer, yavaşlayıp bir oyunda durur; OYNA o oyunu açar. Dokunmak turu hızlandırır. Katalogda günün oyunu altın ışıklı kart + "GÜNÜN OYUNU" etiketi, üstte yenilenmeye kalan süre çipi; reklamla açılanlarda kalan süre.
- Kilitli oyuna adres (`#id`) ile doğrudan girilemez, kilit penceresi açılır. `npm run test:daily` mantık testleri.

## v0.9.1 — Tüm oyunları aç (tek seferlik satın alma)
- `src/ads/purchase.js` (`iap`, `web/club-ads.js` paketinde; `@capgo/native-purchases`, InteractiveGame ile aynı akış): Google Play tüketilmeyen ürün **`tum_oyunlar`**, fiyat **1,99 USD** (Play Console'da kullanıcı oluşturur; fiyat mağazadan okunur, okunamazsa `$1.99` yazar). Satın alınınca 20 oyun kalıcı açık, banner ve geçiş reklamları kalkar (ödüllü reklamlar isteğe bağlı kalır), günün oyunu ışık turu gösterilmez. Kayıt `arcadeclub:all:v1`; açılışta sessiz kontrol, kilit penceresinde "Satın alımı geri yükle".
- Kilit penceresi: Reklam izle · Günün oyununu oyna · ⭐ Tüm oyunları aç — fiyat · geri yükle. Tarayıcıda satın alma yok ("yalnız Play Store sürümünde" yazar).
- `prepare:android` ProGuard dosyası varsa `ee.forgr.nativepurchases` keep kuralını ekler.

## v0.9.2 — Simge, 16 dil, Android derlemesi
- Uygulama simgesi `art/app-icon.png` (1024). `tools/android_icons.py web` web simgesini (`web/assets/icon.webp`) ve Play simgesini (`magaza/play-icon-512.png`) yazar; `android RES` tüm mipmap'leri, uyarlanabilir simgeyi (ön katman %70, arka katman bulanık) ve açılış görsellerini üretir (iş akışı `prepare:android` sonrası çalıştırır).
- 16 dil (en, tr, es, fr, de, pt, ru, id, vi, ja, zh, ko, hi, ar, bn, ur): menü `web/i18n.js` (`TEXT`, `GAME_NAMES`, `ITEM_NAMES`; eksik anahtar İngilizceden düşer; ar/ur sağdan sola), nasıl oynanır `web/how-to.js`. Kulübün dili oyunlara aynen geçer (önceden yalnız tr/en). Yalnız tr/en sözlüğü olan 12 3D oyuna ve 3 bulmacanın tema adlarına `tools/i18n/apply_games.py` (`games-phrases.json`, 388 ifade × 14 dil) diğer 14 dili ekler; tekrar çalıştırılabilir (`/*pf-i18n16*/`). Golf ve voleybola vi/zh/bn, kafa topuna 16 dil eklendi. "Popeye" adı her dilde aynı.
- Uygulamada: tam ekran düğmesi gizli (gerçek tam ekran MainActivity'de), geri tuşu `window.clubBack`, arka plana gidince oyun duraklar, ekran açık kalır.
- `.github/workflows/android.yml`: `mobil` dalına gönderim (ya da elle) → test reklam kimliği denetimi, imzalı AAB (R8 + kaynak küçültme) + test APK + mapping.txt Releases'te `son` sürümüne; ortak JawkGames adımıyla Play üretim kanalına taslak.
