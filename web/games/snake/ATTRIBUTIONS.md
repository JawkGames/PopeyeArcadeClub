# Popeye Snake

E. C. Segar, Thimble Theatre (1929). Only the US public-domain early comic-strip sailor is used. Original logo, enemies and levels. Trademark rights and copyright outside the US may vary. No endorsement implied.
An independent tribute to classic snake arcade games; no code, artwork, sound or names from any other game are used.

Phaser 4.2.1 (MIT, lib/LICENSE.md). Lilita One from Google Fonts (assets/OFL.txt).
Platform modules and translation system adapted from JawkGames/popeyecube.

## Artwork
assets/src (hero, items) were generated with OpenAI image generation for JawkGames/popeyecube and reused here. Dock, crates, background and cover are drawn in code (js/art.js).

## Audio (assets/audio, .ogg + .mp3)
Effects from Wyzowl SFX Kit (https://github.com/wyzowl/sfx-kit), CC0 1.0, via JawkGames/popeyecube.

|File|Source|Use|
|---|---|---|
| pump | pops/pop-large-in | step tick (quiet) |
| gem | money/money-coin-drop | spinach |
| pickup | notifications/notification-success-sparkle | super spinach |
| treat | notifications/notification-success-ding-ding | seagull caught / gold anchor |
| warp | bounce-spin-zoom/move-zoom-in | seagull arrives |
| die | notifications/notification-failure-fall | lose a life |
| crash | impacts/impact-heavy-hard | crate smashed / line snapped |
| squash | impacts/impact-medium-firm | cannonball breaks |
| wobble | notifications/notification-failure-wobble | cannon fires / pirate knocked |
| clear | notifications/notification-success-fanfare | stage clear |
| gameover | notifications/notification-failure-low | game over |
| life | notifications/notification-success-flourish | extra life |
| click | interface/click-button-medium | buttons |
| victory | celebration/celebration-fireworks | (spare) |

Music: Harbor Run (harbor) — original instrumental made for Popeye Tank, CC0 1.0.
