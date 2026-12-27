# Popeye Mirror — Design
Original 3D reflection puzzle: rotate diagonal mirrors, guide color-coded beams into matching crystals, and use undo or an optional spinach hint. Actual orthogonal ray traversal, locked mirrors, walls, decoys and cycle detection.

The classic 30 puzzle layouts/solutions remain unchanged (SHA-256 regression fixture excludes the deliberately updated display palette). Every new board is built by routing three independent color beams in disjoint horizontal bands, then adding decoys and walls only off the proven paths. The actual ray tracer verifies the solved and scrambled configurations; a safe construction is available as a deterministic fallback. Later puzzles add more turns, mirrors and blockers, with capped phone-friendly 11×15 boards.

Progression is on-demand and bounded per puzzle, not a fixed campaign. Same seed and index yields the same puzzle. The selector is paginated and no total cap is shown. All generated boards can be solved through normal moves with zero hints and zero advertising.

UI, outfit preview, save migration and rewards use the user-owned Road/Marble design approach. Ad IDs are unchanged; rewarded actions are explicit, cancelable, and grant only earned rewards. Coin purchases are independent of ads.
