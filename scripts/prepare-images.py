"""Serve smaller lossless copies of PNG photographs where they save bandwidth."""
import json
import re
import sys
from pathlib import Path

from PIL import Image

root = Path(sys.argv[1])
output = root / 'assets' / 'display'
output.mkdir(exist_ok=True)
sources = {}
for asset in sorted((root / 'assets').glob('*.png')):
    target = output / (asset.name + '.webp')
    with Image.open(asset) as photo:
        photo.save(target, 'WEBP', lossless=True, exact=True, method=4)
    if target.stat().st_size >= asset.stat().st_size:
        target.unlink()
        continue
    sources[asset.relative_to(root).as_posix()] = target.relative_to(root).as_posix()

page = root / 'index.html'
html = re.sub(r'(<img\b[^>]*? src=")([^"]+)(")', lambda m: m[1] + sources.get(m[2], m[2]) + m[3], page.read_text())
html = html.replace('</head>', '<script>window.ZariPhotoSources=' + json.dumps(sources, separators=(',', ':')) + '</script></head>', 1)
page.write_text(html)
