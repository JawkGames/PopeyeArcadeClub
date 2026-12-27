# Popeye Mole

E. C. Segar, Thimble Theatre (1929). Only the US public-domain early comic-strip sailor is used. Original logo, pirates, ship deck and levels. Trademark rights and copyright outside the US may vary. No endorsement implied.
An independent tribute to classic whack-a-mole arcade games; no code, artwork, levels, sound or names from any other game are used.

Phaser 4.2.1 (MIT, lib/LICENSE.md). Lilita One from Google Fonts (assets/OFL.txt).
Platform modules and translation system adapted from JawkGames/popeyeice.

## Artwork
assets/src (hero, items) were generated with OpenAI image generation for JawkGames/popeyecube and reused here. The ship deck, barrels, cooking-pot helmet, captain hat, POW burst, explosion, cover and icon art are drawn in code (js/art.js).

## Audio (assets/audio, .ogg + .mp3)
Effects from Wyzowl SFX Kit (https://github.com/wyzowl/sfx-kit), CC0 1.0. Pop, punch, whiff, metal clang, explosion, fuse hiss, seagull, laugh and combo sounds are synthesized in code (js/audio.js).

|File|Source|Use|
|---|---|---|
| push | impacts/impact-light-firm| punch impact, bomb thrown away |
| register | money/money-register| spinach can |
| angry | notifications/notification-failure-thud| captain arrives |
| applause | celebration/celebration-applause-small| level done |
| pickup | notifications/notification-success-sparkle| coin, spinach can |
| die | notifications/notification-failure-fall| lose a life |
| clear | notifications/notification-success-fanfare| level done |
| victory | celebration/celebration-fireworks| captain defeated, every 5th level |
| gameover | notifications/notification-failure-low| game over |
| life | notifications/notification-success-flourish| extra life |
| click | interface/click-button-medium| buttons |

Music: Harbor Run (harbor) — original instrumental made for Popeye Tank, CC0 1.0.
