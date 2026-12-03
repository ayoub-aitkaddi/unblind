"""Render the Unblind app icon (512x512 PNG): the detector mark on deep-field navy.
Drawn at 4x and downsampled for smooth edges."""
import math, sys
from PIL import Image, ImageDraw

S, SS = 512, 4
W = S * SS
img = Image.new("RGB", (W, W), "#0e1530")
d = ImageDraw.Draw(img)
k = W / 34 * 0.62          # mark occupies ~62 % (safe zone for maskable icons)
o = (W - 34 * k) / 2

def P(x, y):
    return o + x * k, o + y * k

def ring(r, w, col):
    cx, cy = P(17, 17)
    d.ellipse([cx - r * k, cy - r * k, cx + r * k, cy + r * k], outline=col, width=int(w * k))

def bez(p0, p1, p2, p3, w, col):
    r = w * k / 2
    for i in range(3001):
        t = i / 3000
        x = (1-t)**3*p0[0] + 3*(1-t)**2*t*p1[0] + 3*(1-t)*t**2*p2[0] + t**3*p3[0]
        y = (1-t)**3*p0[1] + 3*(1-t)**2*t*p1[1] + 3*(1-t)*t**2*p2[1] + t**3*p3[1]
        X, Y = P(x, y)
        d.ellipse([X - r, Y - r, X + r, Y + r], fill=col)

def dot(x, y, r, col):
    X, Y = P(x, y)
    d.ellipse([X - r * k, Y - r * k, X + r * k, Y + r * k], fill=col)

ring(15.2, 1.6, "#f1f0ea")
ring(9.6, 1.0, "#7c8193")
bez((17, 17), (13, 19.5), (9.5, 22), (6.4, 27.2), 1.3, "#b5b6b6")
bez((17, 17), (14.5, 13), (11.8, 10.2), (7.6, 7.4), 1.3, "#b5b6b6")
bez((17, 17), (21, 15.2), (25, 12.2), (29, 6.8), 2.4, "#ff6b4f")
dot(29, 6.8, 2.3, "#ff6b4f")
dot(17, 17, 1.9, "#f1f0ea")
img.resize((S, S), Image.LANCZOS).save(sys.argv[1])
