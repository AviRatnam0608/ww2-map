"""Make the small story-panel copy of each photo: public/photos/small/*.webp, 720 px wide. Only new or changed photos are redone."""
import pathlib
from PIL import Image

PHOTOS = pathlib.Path(__file__).resolve().parent.parent / "public" / "photos"

if __name__ == "__main__":
    (PHOTOS / "small").mkdir(exist_ok=True)
    done = 0
    for f in sorted(PHOTOS.glob("*.jpg")):
        to = PHOTOS / "small" / f"{f.stem}.webp"
        if f.name.startswith("wall-") or (to.exists() and to.stat().st_mtime >= f.stat().st_mtime): continue  # wall markers only open full size
        im = Image.open(f).convert("RGB")
        im.thumbnail((720, 9999), Image.LANCZOS)
        im.save(to, "WEBP", quality=74, method=6)
        done += 1
    print(done, "small photos made")
