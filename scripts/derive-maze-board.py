"""Derive two production sprites from the supplied maze board, leaving the original untouched.

  artwork/derived/maze-board-clean.png : "Guide the Bug Maze Board.png" with its painted single
      path and nest disc removed. The board's grain runs horizontally, so each removed pixel is
      refilled by interpolating the nearest bare-wood pixels to its left and right in the same row.
      Frame, title, leaves and grain are untouched.
  artwork/derived/maze-nest.png        : the supplied nest disc cut out on a transparent ground,
      used to mark the maze destination.
  artwork/derived/maze-leaves-front.png: the supplied bottom-left leaves on a transparent full-size
      canvas, layered above the playable grooves so the foliage stays in front of the board.

Run: python3 scripts/derive-maze-board.py   (needs Pillow + numpy)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
src = Image.open(root / 'artwork' / 'Guide the Bug Maze Board.png').convert('RGBA')
out = root / 'artwork' / 'derived'
out.mkdir(exist_ok=True)

rgba = np.array(src).astype(np.int32)
r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
H, W = r.shape

# Wood surface inside the golden frame, below the title pill.
X0, X1, Y0, Y1 = 58, 1372, 312, 940  # stops short of the frame's inner edge
inner = np.zeros((H, W), bool)
inner[Y0:Y1, X0:X1] = True

green = (g > r) & (g > b + 20)
wood = inner & (r > 238) & (g > 185) & (g < 225) & (b > 105) & (b < 175) & ~green
# Painted groove: orange/brown floor and its dark shading.
# Keep detection and sampling off the board's light inner lip next to the frame.
body = np.zeros((H, W), bool)
body[Y0:Y1, 95:1345] = True
groove = inner & body & ~green & (r - b > 110) & (g < 170)

# Nest disc (cream plate, leaves and nest) at the end of the painted path.
NEST_C, NEST_R = (1196, 774), 136
ERASE_R = 166  # slightly larger than the disc, to take its rim and shadow
disc = Image.new('L', (W, H), 0)
ImageDraw.Draw(disc).ellipse([NEST_C[0] - ERASE_R, NEST_C[1] - ERASE_R, NEST_C[0] + ERASE_R, NEST_C[1] + ERASE_R], fill=255)
disc = np.array(disc) > 0

# Grow the groove to include its light carved rims and soft shadows.
grown = Image.fromarray((groove * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(25))
mask = (((np.array(grown) > 0) & ~green) | disc) & inner

# Sample only wood well clear of the erased area, so rims and shadows don't smear in.
safe = np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(15))) > 0

clean = rgba.copy()
for y in range(Y0, Y1):
    row = mask[y]
    if not row.any():
        continue
    good = np.where(wood[y] & body[y] & ~safe[y])[0]
    if len(good) < 2:
        continue
    xs = np.where(row)[0]
    for c in range(3):
        clean[y, xs, c] = np.interp(xs, good, rgba[y, good, c])
Image.fromarray(clean.astype(np.uint8)).save(out / 'maze-board-clean.png')

# Nest sprite: circular cut-out of the original disc.
box = (NEST_C[0] - NEST_R, NEST_C[1] - NEST_R, NEST_C[0] + NEST_R, NEST_C[1] + NEST_R)
nest = src.crop(box)
alpha = Image.new('L', nest.size, 0)
ImageDraw.Draw(alpha).ellipse([2, 2, nest.size[0] - 3, nest.size[1] - 3], fill=255)
nest.putalpha(alpha)
nest.save(out / 'maze-nest.png')
print('wrote', out / 'maze-board-clean.png', out / 'maze-nest.png')

# Front leaves: full-canvas layer holding only the bottom-left foliage, with a soft 1px edge.
LEAF_BOX = (40, 660, 470, 1000)
leaf = np.zeros((H, W), np.uint8)
x0, y0, x1, y1 = LEAF_BOX
leaf[y0:y1, x0:x1] = (green[y0:y1, x0:x1] * 255).astype(np.uint8)
leaf_a = Image.fromarray(leaf).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
front = src.copy()
front.putalpha(leaf_a)
front.save(out / 'maze-leaves-front.png')
print('wrote', out / 'maze-leaves-front.png')

