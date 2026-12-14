# Pixel-aligned Food Match production sprites

These are 6 new, *deterministic* left/right PNGs derived from each user-supplied WHOLE asset, plus the three whole PNGs. They recompose into their exact original whole illustrations with no pixel mismatch. Use instead of the separately generated `-left-master` and `-right-master` variants if those do not visually join.

Each left/right PNG uses a 1254 × 1254 transparent canvas (as original) and a straight vertical cut at x = 627. Draw as two distinct draggable pieces. When paired, each must be placed at the SAME canvas origin so their halves form the whole object. For user clarity, the join can be marked with a subtle seam in CSS, but do not distort the underlying artwork.

Assets:
- beetle_left.png / beetle_right.png / beetle_whole.png
- acorn_left.png / acorn_right.png / acorn_whole.png
- berries_left.png / berries_right.png / berries_whole.png
