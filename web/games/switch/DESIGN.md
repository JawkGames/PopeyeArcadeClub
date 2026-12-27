# Popeye Switch — Design
Original 3D circuit maze: flip switches on their tiles, open interlinked gates, collect every golden key and reach the exit. A finite-state BFS checks the actual position, circuit mask and collected keys.

The classic 30 puzzle layouts/solutions remain unchanged (SHA-256 regression fixture excludes the deliberately updated display palette). Every new board carves a seeded perfect maze, places switches directly before colored gates on the proven farthest route, then searches the actual circuit/key state space with BFS. If off-route key placement would make a board unsolvable, keys are deterministically placed along the valid route and BFS verifies again. Later boards increase circuit gates, key count and maze size, capped at 15×19 for phone readability.

Progression is on-demand and bounded per puzzle, not a fixed campaign. Same seed and index yields the same puzzle. The selector is paginated and no total cap is shown. All generated boards can be solved through normal moves with zero hints and zero advertising.

UI, outfit preview, save migration and rewards use the user-owned Road/Marble design approach. Ad IDs are unchanged; rewarded actions are explicit, cancelable, and grant only earned rewards. Coin purchases are independent of ads.
