# Builds aligned map textures for the 3D ground plane.
# World frame = the entry plan's map frame in "display" coordinates (image scaled to 1692 px wide):
# x in [40,1645], y in [165,1910].  The exit plan is warped onto the same frame with an affine
# transform fitted to labels that appear on both maps.
import sys, json
import numpy as np
from PIL import Image
src_dir, out_dir = sys.argv[1], sys.argv[2]
entry = Image.open(src_dir + '/خطة دخول المركبات.jpg').convert('RGB')
exitp = Image.open(src_dir + '/خطة خروج المركبات.jpg').convert('RGB')
ke = entry.width / 1692.0          # entry display -> original
kx = exitp.width / 1680.0          # exit display -> original
X0, Y0, X1, Y1 = 40, 165, 1645, 1910
# control points: entry display -> exit display
pairs = [((1000, 980), (1000, 1008)), ((1440, 1255), (1443, 1297)), ((175, 660), (165, 668)),
         ((390, 432), (383, 428)), ((430, 1265), (421, 1307)), ((1077, 1560), (1077, 1622)),
         ((1325, 1297), (1327, 1340)), ((232, 1328), (222, 1374)), ((1190, 707), (1192, 717))]
A = np.array([[p[0][0], p[0][1], 1] for p in pairs], float)
bx = np.array([p[1][0] for p in pairs], float); by = np.array([p[1][1] for p in pairs], float)
cx, *_ = np.linalg.lstsq(A, bx, rcond=None); cy, *_ = np.linalg.lstsq(A, by, rcond=None)
res = np.hypot(A @ cx - bx, A @ cy - by)
print('affine residuals (px):', np.round(res, 1))
OUT_W = 2048; s = OUT_W / (X1 - X0); OUT_H = int(round((Y1 - Y0) * s))
# entry: crop & resize
e = entry.crop((int(X0 * ke), int(Y0 * ke), int(X1 * ke), int(Y1 * ke))).resize((OUT_W, OUT_H), Image.LANCZOS)
e.save(out_dir + '/map_entry.jpg', quality=85)
# exit: output pixel (u,v) -> entry display (X0+u/s, Y0+v/s) -> exit display (affine) -> exit original (*kx)
a, b, c = cx; d, e2, f = cy
coef = (kx * a / s, kx * b / s, kx * (a * X0 + b * Y0 + c), kx * d / s, kx * e2 / s, kx * (d * X0 + e2 * Y0 + f))
x = exitp.transform((OUT_W, OUT_H), Image.AFFINE, coef, resample=Image.BICUBIC, fillcolor=(255, 255, 255))
x.save(out_dir + '/map_exit.jpg', quality=85)
Image.blend(e, x, 0.5).resize((1024, OUT_H // 2)).save(sys.argv[3] + '/blend_check.jpg')
print(OUT_W, OUT_H)
