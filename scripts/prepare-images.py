"""Prepare progressive photographs for Firebase Hosting without editing source assets."""
import base64
import io
import json
import re
import sys
from pathlib import Path
from PIL import Image, ImageOps

root = Path(sys.argv[1])
output = root / 'assets' / 'display'
output.mkdir(exist_ok=True)
images = {}
for asset in sorted((root / 'assets').iterdir()):
    if asset.suffix.lower() not in {'.png', '.jpg', '.jpeg', '.webp'}:
        continue
    with Image.open(asset) as image:
        original = ImageOps.exif_transpose(image)
        preview = original.copy()
        preview.thumbnail((160, 160), Image.Resampling.LANCZOS)
        buffer = io.BytesIO()
        preview.save(buffer, 'WEBP', quality=53)
        tiny = 'data:image/webp;base64,' + base64.b64encode(buffer.getvalue()).decode()
        variants = []
        for width in (800, 1600):
            scaled = original.copy()
            scaled.thumbnail((width, width * 2), Image.Resampling.LANCZOS)
            dest = output / f'{asset.name}-{width}.webp'
            scaled.save(dest, 'WEBP', quality=85, method=4)
            if dest.stat().st_size >= asset.stat().st_size:
                dest.unlink()
                variants.append('assets/' + asset.name)
            else:
                variants.append(dest.relative_to(root).as_posix())
        images['assets/' + asset.name] = [tiny, *variants]

page = root / 'index.html'
html = page.read_text()
def initial_image(match):
    tag = match[0]
    src = re.search(r' src="([^"]+)"', tag)
    if src and src[1] in images:
        return tag.replace(src[0], ' src="' + images[src[1]][0] + '"').replace(' loading="lazy"', '')
    return tag

html = re.sub(r'<img\b[^>]*>', initial_image, html)
html = html.replace('</head>', '<script>window.ZariPhotos=' + json.dumps(images, separators=(',', ':')) + '</script></head>', 1)
page.write_text(html)
