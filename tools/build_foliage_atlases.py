"""
Build foliage card atlases from CC0 Poly Haven scans (offline, deterministic).

Sources (CC0, polyhaven.com):
  island_tree_02  leaves_diff / leaves_alpha  -> broadleaf branch spray
  grass_medium_02 Diffuse / Alpha             -> grass clump
  shrub_03        Diffuse / Alpha             -> shrub spray

Each scan atlas holds individual leaves/blades. We cut them out (connected
components of the alpha map) and stamp them into card textures: twigs + leaves
for trees, rooted blades for grass. Output: RGBA PNG/WebP with straight alpha,
transparent texels filled with the average foliage colour (no dark fringes).

usage: python build_atlases.py <dl_dir> <out_dir>
"""
import math
import random
import sys
from collections import deque

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

DL, OUT = sys.argv[1], sys.argv[2]


def sprites(diff_path, alpha_path, min_px=900, work=512):
    """Cut out individual leaves/blades as RGBA sprites (full resolution)."""
    diff = Image.open(diff_path).convert("RGB")
    alpha = Image.open(alpha_path).convert("L").resize(diff.size)
    W, H = diff.size
    small = alpha.resize((work, work))
    px = small.load()
    seen = bytearray(work * work)
    boxes = []
    for y in range(work):
        for x in range(work):
            if seen[y * work + x] or px[x, y] < 128:
                continue
            q = deque([(x, y)])
            seen[y * work + x] = 1
            x0 = x1 = x
            y0 = y1 = y
            n = 0
            while q:
                cx, cy = q.popleft()
                n += 1
                x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < work and 0 <= ny < work and not seen[ny * work + nx] and px[nx, ny] >= 128:
                        seen[ny * work + nx] = 1
                        q.append((nx, ny))
            if n * (W / work) ** 2 >= min_px:
                boxes.append((x0, y0, x1 + 1, y1 + 1))
    out = []
    s = W / work
    for (x0, y0, x1, y1) in boxes:
        b = (int(x0 * s) - 2, int(y0 * s) - 2, int(x1 * s) + 2, int(y1 * s) + 2)
        spr = diff.crop(b).convert("RGBA")
        spr.putalpha(alpha.crop(b))
        # Reject non-foliage shards (opaque black islands in the scan atlas).
        from PIL import ImageStat
        mean = ImageStat.Stat(spr.convert("RGB"), mask=spr.getchannel("A").point(lambda v: 255 if v > 128 else 0)).mean
        if sum(mean) / 3 < 45:
            continue
        # Drop near-black texels (stems/shards baked black in the scan).
        lum = spr.convert("L").point(lambda v: 0 if v < 38 else 255)
        a = Image.composite(spr.getchannel("A"), Image.new("L", spr.size, 0), lum)
        spr.putalpha(a)
        out.append(spr)
    return out


def is_dry(spr):
    from PIL import ImageStat
    r, g, b = ImageStat.Stat(spr.convert("RGB"), mask=spr.getchannel("A")).mean
    return r > g * 0.93


def finish(img, path):
    """Fill transparent texels with the mean opaque colour (avoids mip fringes), save."""
    px = img.load()
    W, H = img.size
    r = g = b = n = 0
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            p = px[x, y]
            if p[3] > 200:
                r += p[0]; g += p[1]; b += p[2]; n += 1
    avg = (r // max(n, 1), g // max(n, 1), b // max(n, 1))
    bg = Image.new("RGBA", img.size, avg + (0,))
    bg.alpha_composite(img)
    # Keep the composite's alpha but the averaged colour under transparent texels.
    rgb = Image.composite(img.convert("RGB"), Image.new("RGB", img.size, avg), img.getchannel("A"))
    rgb.putalpha(img.getchannel("A"))
    rgb.save(path, optimize=True)
    print(path, img.size)


def vary(spr, rnd, bright=(0.82, 1.08), sat=(0.85, 1.05)):
    rgb = spr.convert("RGB")
    rgb = ImageEnhance.Brightness(rgb).enhance(rnd.uniform(*bright))
    rgb = ImageEnhance.Color(rgb).enhance(rnd.uniform(*sat))
    rgb = rgb.convert("RGBA")
    rgb.putalpha(spr.getchannel("A"))
    return rgb


def stamp(canvas, spr, cx, cy, angle_deg, scale):
    w, h = spr.size
    s = spr.resize((max(2, int(w * scale)), max(2, int(h * scale))), Image.LANCZOS).rotate(angle_deg, Image.BICUBIC, expand=True)
    canvas.alpha_composite(s, (int(cx - s.size[0] / 2), int(cy - s.size[1] / 2)))


# ---------- Broadleaf branch spray (tree crowns) ----------
def leaf_spray(seed=7, size=1024):
    rnd = random.Random(seed)
    leaves = sprites(f"{DL}/island_tree_02/island_tree_02_leaves_diff_1k.jpg", f"{DL}/island_tree_02/island_tree_02_leaves_alpha_1k.png", min_px=2500)
    leaves = [l for l in leaves if l.size[1] > 120]
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    twigs = []
    # Main twig from the bottom centre, forking upward/outward (card v=0 is the branch base).
    def grow(x, y, ang, length, width, depth):
        if depth > 3 or length < 40:
            return
        steps = 10
        pts = [(x, y)]
        for i in range(steps):
            ang += rnd.uniform(-0.12, 0.12)
            x += math.cos(ang) * length / steps
            y -= math.sin(ang) * length / steps
            pts.append((x, y))
        d.line(pts, fill=(78, 66, 52, 255), width=max(1, int(width)))
        twigs.append(pts)
        for k in range(2 if depth < 2 else 1):
            t = rnd.uniform(0.35, 0.8)
            px, py = pts[int(t * steps)]
            grow(px, py, ang + rnd.choice([-1, 1]) * rnd.uniform(0.45, 0.9), length * rnd.uniform(0.5, 0.7), width * 0.6, depth + 1)
    grow(size * 0.5, size * 0.98, math.pi / 2 + rnd.uniform(-0.1, 0.1), size * 0.55, 7, 0)
    grow(size * 0.5, size * 0.85, math.pi / 2 + 0.7, size * 0.38, 4, 1)
    grow(size * 0.5, size * 0.8, math.pi / 2 - 0.7, size * 0.38, 4, 1)
    # Leaves along twigs, back to front: inner leaves darker (self-shadowing).
    placements = []
    for pts in twigs:
        for i in range(2, len(pts)):
            x0, y0 = pts[i - 1]
            x1, y1 = pts[i]
            base = math.degrees(math.atan2(-(y1 - y0), x1 - x0)) - 90
            for k in range(3):
                t = rnd.random()
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                side = -1 if k % 2 else 1
                placements.append((x, y, base + side * rnd.uniform(20, 75), rnd.uniform(0.26, 0.38)))
    rnd.shuffle(placements)
    for x, y, a, s in placements:
        spr = vary(rnd.choice(leaves), rnd)
        dist = math.hypot(x - size / 2, y - size * 0.45) / (size * 0.5)
        shade = 0.68 + 0.38 * min(dist, 1)
        spr = Image.merge("RGBA", (*[c.point(lambda v, k=shade: min(255, int(v * k))) for c in spr.split()[:3]], spr.getchannel("A")))
        stamp(img, spr, x, y, a, s)
    finish(img, f"{OUT}/leaf_spray.png")


# ---------- Grass clump (rooted blades, v=0 at the roots) ----------
def grass_clump(seed=3, w=1024, h=512):
    rnd = random.Random(seed)
    blades = sprites(f"{DL}/grass_medium_02/grass_medium_02_Diffuse_1k.jpg", f"{DL}/grass_medium_02/grass_medium_02_Alpha_1k.png", min_px=1200)
    # Orient each blade upright (scans are mostly vertical already); the long axis becomes height.
    upright = [b if b.size[1] >= b.size[0] else b.rotate(90, expand=True) for b in blades]
    green = [b for b in upright if not is_dry(b)] or upright
    dry = [b for b in upright if is_dry(b)] or upright
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for i in range(190):
        b = vary(rnd.choice(dry if rnd.random() < 0.12 else green), rnd, bright=(0.72, 1.05), sat=(0.85, 1.1))
        if rnd.random() < 0.5:
            b = b.transpose(Image.FLIP_LEFT_RIGHT)
        target = rnd.uniform(0.45, 1.0) * h
        s = target / b.size[1]
        bb = b.resize((max(2, int(b.size[0] * s * rnd.uniform(0.55, 0.9))), int(target)), Image.LANCZOS)
        bb = bb.rotate(rnd.uniform(-14, 14), Image.BICUBIC, expand=True)
        x = rnd.gauss(w / 2, w * 0.2)
        img.alpha_composite(bb, (int(x - bb.size[0] / 2), h - bb.size[1]))
    # Darken the base (dense, self-shadowed roots).
    grad = Image.linear_gradient("L").resize((w, h))  # 0 top -> 255 bottom
    dark = grad.point(lambda v: int(255 - max(0, v - 150) * 1.1))
    rgb = Image.composite(img.convert("RGB"), Image.new("RGB", (w, h)), dark)
    rgb.putalpha(img.getchannel("A"))
    finish(rgb, f"{OUT}/grass_clump.png")


# ---------- Shrub spray ----------
def shrub_spray(seed=5, size=512):
    rnd = random.Random(seed)
    leaves = sprites(f"{DL}/shrub_03/shrub_03_Diffuse_1k.jpg", f"{DL}/shrub_03/shrub_03_Alpha_1k.png", min_px=6000)
    leaves = [l for l in leaves if 0.6 < l.size[0] / max(1, l.size[1]) < 1.6]
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    for i in range(230):
        a = rnd.uniform(0, math.tau)
        r = math.sqrt(rnd.random()) * size * 0.42
        x, y = size / 2 + math.cos(a) * r, size / 2 + math.sin(a) * r
        spr = vary(rnd.choice(leaves), rnd, bright=(0.6, 0.95))
        shade = 0.62 + 0.4 * (r / (size * 0.42))
        spr = Image.merge("RGBA", (*[c.point(lambda v, k=shade: min(255, int(v * k))) for c in spr.split()[:3]], spr.getchannel("A")))
        stamp(img, spr, x, y, rnd.uniform(0, 360), rnd.uniform(0.18, 0.3))
    finish(img, f"{OUT}/shrub_spray.png")


leaf_spray()
grass_clump()
shrub_spray()
