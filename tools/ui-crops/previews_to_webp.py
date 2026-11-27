"""Convert captured preview-<widget>.png tiles (capture-previews.mjs) to public/tripsil-ui/previews/<widget>.webp.
usage: python -I tools/ui-crops/previews_to_webp.py <captureDir>"""
import sys, pathlib
from PIL import Image

src = pathlib.Path(sys.argv[1])
out = pathlib.Path(__file__).resolve().parents[2] / "public" / "tripsil-ui" / "previews"
out.mkdir(parents=True, exist_ok=True)
for p in sorted(src.glob("preview-*.png")):
    w = p.stem.removeprefix("preview-")
    im = Image.open(p).convert("RGBA").resize((600, 880), Image.LANCZOS)
    im.save(out / f"{w}.webp", quality=88, method=6)
    print(w, (out / f"{w}.webp").stat().st_size)
