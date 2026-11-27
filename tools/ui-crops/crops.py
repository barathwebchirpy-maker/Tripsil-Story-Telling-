"""Sanitized UI crops from the supplied Tripsil screenshots.
usage: python -I crops.py <src_dir> <out_dir> [preview.jpg]
Each crop: source id/file, box (x0,y0,x1,y1 in 738x1600 source px), redaction boxes (relative to the crop).
"""
import json, os, sys
from PIL import Image, ImageFilter, ImageDraw

src, out = sys.argv[1], sys.argv[2]
P = "WhatsApp Image 2026-11-27 at "
SRC = {"S01": "6.14.25 PM (1).jpeg", "S02": "6.14.25 PM (2).jpeg", "S03": "6.14.25 PM.jpeg", "S04": "6.14.26 PM (1).jpeg",
       "S05": "6.14.26 PM (2).jpeg", "S06": "6.14.26 PM.jpeg", "S07": "6.14.27 PM (1).jpeg", "S08": "6.14.27 PM.jpeg",
       "S09": "6.14.28 PM (1).jpeg", "S10": "6.14.28 PM (2).jpeg", "S11": "6.14.28 PM.jpeg"}

CROPS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "crops.json"), encoding="utf-8"))

os.makedirs(out, exist_ok=True)
manifest = []
prev = []
for c in CROPS:
    im = Image.open(os.path.join(src, P + SRC[c["src"]])).convert("RGB")
    x0, y0, x1, y1 = c["box"]
    crop = im.crop((x0, y0, x1, y1))
    for r in c.get("redact", []):
        bx = tuple(r)
        region = crop.crop(bx).filter(ImageFilter.GaussianBlur(9))
        crop.paste(region, bx[:2])
    path = os.path.join(out, c["id"] + ".webp")
    crop.save(path, "WEBP", quality=90, method=6)
    manifest.append({**c, "file": P + SRC[c["src"]], "output": "/tripsil-ui/" + c["id"] + ".webp", "size": crop.size, "bytes": os.path.getsize(path)})
    prev.append((c["id"], crop))
json.dump(manifest, open(os.path.join(out, "manifest.json"), "w", encoding="utf-8"), indent=1)
print("\n".join(f'{m["id"]:22s} {m["src"]} box={m["box"]} -> {m["size"]} {m["bytes"]}B redactions={len(m.get("redact", []))}' for m in manifest))

if len(sys.argv) > 3:
    H = 520
    tiles = []
    for cid, cr in prev:
        s = H / cr.height
        t = cr.resize((max(1, int(cr.width * s)), H))
        d = ImageDraw.Draw(t); d.rectangle((0, 0, 210, 22), fill=(255, 0, 0)); d.text((4, 4), cid, fill="white")
        tiles.append(t)
    W = sum(t.width + 8 for t in tiles)
    rows, row, x = [], [], 0
    for t in tiles:
        if x + t.width > 2200 and row:
            rows.append(row); row, x = [], 0
        row.append(t); x += t.width + 8
    rows.append(row)
    S = Image.new("RGB", (2200, len(rows) * (H + 8)), "white")
    for ri, r in enumerate(rows):
        x = 0
        for t in r:
            S.paste(t, (x, ri * (H + 8))); x += t.width + 8
    S.save(sys.argv[3], quality=85)
