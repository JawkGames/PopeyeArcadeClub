# Popeye Volley

## Görsel ve kod

- Popeye kafası ve pozları (flex.png, poses.png), ıspanak kutusu (spinach.png), kıyı kasabası (coast.png): JawkGames/popeyefish, popeyegolf ve popeyebowl projelerinin kaynak görselleri. Gövdeler, rakipler, file, saha, top ve efektler kodla çizilir (`js/view.js`, `tools/assets.py`).
- Reklam, platform, dil listesi ve Android hazırlık araçları JawkGames/popeyebowl'dan uyarlandı.
- Phaser 4, Phaser Studio, MIT. Bkz. lib/LICENSE.md.
- Lilita One, Juan Montoreano, SIL Open Font License 1.1. Bkz. lib/Lilita-OFL.txt.

## Sesler

Hepsi Ogg Vorbis. Kaynak: [Wyzowl SFX Kit](https://github.com/wyzowl/sfx-kit), CC0 1.0 (ticari kullanım serbest), popeyebowl üzerinden. Hakem düdüğü kodla üretilir (`js/audio.js` whistle). Müzik: JawkGames'in mevcut döngüsü (`tide.ogg`).

| Dosya | Olay | Kaynak |
| --- | --- | --- |
| click.ogg | Düğme | interface/click-button-medium |
| hit.ogg | Topa vuruş | impacts/impact-medium-firm |
| spike.ogg | Smaç, süper vuruş | impacts/impact-heavy-firm |
| net.ogg | Fileye / çite değme | foley/foley-wood-touch |
| thud.ogg | Top kuma düştü, iniş | impacts/impact-deep-soft |
| whoosh.ogg | Zıplama, süper vuruş | whooshes/whoosh-fast-hard |
| pickup.ogg | Ispanak yendi | notifications/notification-success-sparkle |
| point.ogg | Sayı aldın | notifications/notification-success-flourish |
| lose.ogg | Sayı verdin | notifications/notification-failure-wobble |
| win.ogg | Maç kazandın | notifications/notification-success-fanfare |
| miss.ogg | Maç kaybettin | notifications/notification-failure-thud |
| popper.ogg | Kutlama konfetisi | celebration/celebration-popper |
| applause.ogg | Maç sonu | celebration/celebration-applause-small (kısaltıldı) |
| tick.ogg | Yedek | writing-and-drawing/writing-pencil-tick |
| tide.ogg | Müzik | JawkGames döngüsü |

- v0.02: Beş özgün rakip başı ve dört voleybol topu, ImageGen ile tek şeffaf sayfada üretildi. Kaynak `assets/src/volley-rivals-balls.png`, `tools/volley_art.py` atlas dilimleri.
