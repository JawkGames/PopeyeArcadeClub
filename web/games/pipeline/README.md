# Popeye Pipeline
Original 3D harbor water-network rotation puzzle by Jawk Games. Rotate individual pipe modules to connect the pump, drain and all branches without leaks. Real graph-compatible ports and visible wet pipes, leak markers, undo, spinach repair and extra time, thirty preserved original networks followed by unlimited deterministic new networks in six rotating worlds. Shared sailor pump operator, touchscreen and keyboard.
Controls: tap any pipe, arrows/WASD selection, Space or Turn to rotate, Z/Undo, E/Spinach repair. Optional rewarded extra time and progress. Web ads simulated; Android/iOS distinct AdMob registrations integrated. Real device FPS/live ads not verified, no store upload.
Development: npm ci, npm test, npm run build, npm run check (CHROME_PATH), npx cap sync.


## v1.1.0 — Jawk Games: Marble / Road / Brick style

- Live 3D Popeye on a cheerful nautical display dock, bright original material palettes, Lilita One (Sign; SIL OFL, see `web/assets/font/OFL.txt`), glossy blue/green/gold controls, cream panels, playable board reserved between HUD and large thumb controls. No new raster art, music or external runtime dependency; existing head/model, cover, and sailor animations retained.
- Menu: visible three-state sound and language buttons, safe portrait layout, device language on first launch, 16 actually localized menus, instructions, skill names and world names (EN/TR/ES/FR/DE/PT/RU/ID/VI/JA/ZH/KO/HI/AR/BN/UR; Arabic and Urdu RTL; costume proper names unchanged). Existing grayscale-to-color loader and browser-only O/fullscreen remain. Background/ad audio is stopped.
- Unlimited stages: the first 30 original board geometries, puzzle values, seeds and timers remain exactly the same. Progress no longer caps at 30; selector pages show at most 20 stages, no fixed total. Six themes cycle and guardian stages recur every five levels. New layouts vary deterministically with gradually bounded difficulty; saves from v1.0.x keep skin, stars, scores, coins, hearts and language.
- Pipeline: connected reciprocal-port graph constructed from a spanning tree plus branches, solved layout validated, source/sink locked, scrambled board verified not already solved. Required clockwise rotations tracked exactly and timer allows at least twice the required turns plus a buffer. More branches and larger networks appear gradually, capped at 9×10. Base powers and time suffice; no ads required. Floor tiles/studs instance-rendered to reduce mobile GPU draw calls.
- Wardrobe: 10 costumes (old 4 preserved, 6 additional Road/Marble-inspired palettes), 8 shirt colors, live preview, coins or earned ad progress; two premium costumes are ad-only cosmetics. Purchases never subtract coins twice; saved ad progress persists. Six useful skills improve hearts, starting spinach, time, movement speed, repair time and one timer-expiry shield.
- Reward system inspired by Popeye 1929: optional one-per-stage pause rewards (+1 spinach from earned rewarded video and contextual heart/time rescue from earned rewarded interstitial), rewarded continuation, once-per-clear doubled cargo, daily chest with one free 50-coin claim and up to four optional earned openings (coins or wardrobe/skill progression). Existing app and ad IDs unchanged, no fake IDs or monetization gates on winning. UMP consent required for native loading, first two stages free of interstitials, 110s interstitial gap and 60s reward quiet period, no reward until SDK reward event and dismissal. Cancellation/failure gives nothing; retry backoff and safe timeout return control. Browser reward overlays explicitly say TEST, never real ads. No new banner unit was fabricated.
- Before AAB: verify all 16 languages on physical devices, native production ads, performance, store metadata and rights. No AAB/APK/Store submission in this change. User playtesting and physical-device ads/FPS remain pending.

## Code verification

`npm test`: campaign/regression, no-ad endless witnesses, deterministic level properties, economy/save/reward limits, and languages. `npm run build`: rebuilds committed browser bundle. `npm run check:ui`: automated portrait geometry, entrypoint menu and web-test reward sanity (no real ads); `npm run check` remains existing gameplay smoke. `node tools/standalone.mjs`: local offline HTML embeds font and models.

## v1.1.1 — Arcade Club: clearer end pipes and drain
- Bug report: water reached the last (drain) pipe but the stage did not end and that pipe would not turn. Cause: the pump and drain pipes are fixed (locked in their correct direction); the drain pipe is often a T whose third arm leaked into an unconnected neighbour, and the stage needs every pipe blue with no leaks. The drain connector stayed orange, so it looked like the water stopped there.
- Fixed pump/drain pipes now carry a gold ring with bolts; tapping one shows "this end pipe is fixed, close its leak from the neighbour". The drain connector turns blue when water reaches the drain, and a toast says to close the red leaks and fill every pipe (with connected/total count). Leak drops are larger. How-to tip 2 explains the rule (EN/TR; other languages keep the old tip).
- Rules, levels, saves unchanged. Node check: stages 0–1999 all solvable from the stored solution, end pipes locked in the solved direction, no stage starts solved; stages are endless.

## v1.2.0 — Pipe Mania rule: reach the drain
- The stage now ends as soon as water flows from the pump into the drain. Unconnected pipes, branches and dead ends no longer block the win; open ends just spray water (blue, not red).
- HUD shows how close the water is to the drain (%), plus moves. Spinach fixes the next wrong pipe on a pump→drain route. Stars use the shortest rotation count to the drain (`pathMin`).
- No stage starts already solved. Stages 0–29 are unchanged; from stage 30 the generator lengthens the cheapest pump→drain route gradually (average ~14 rotations at 30–60, ~16 at 60–120, ~19 from 200 on). Stages remain endless.
- How-to tip 2 rewritten in all 16 languages. Node check: stages 0–1199 winnable, none starts won.

## v1.2.1 — crash fix
- v1.2.0 named its new route helpers `Vx`/`Wx`, which the minified bundle already uses for three.js constants (`Vx=0`, `Wx=1007`); the later `var` assignment replaced the functions, so starting a stage threw "Vx is not a function". Helpers renamed to `pfYol`/`pfRota`.

## v1.2.2 — win pause
- When water reaches the drain the stage is saved at once, but the result screen waits 2 seconds so the full water path and the blue drain stay visible first.
