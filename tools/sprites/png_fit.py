"""Saving a generated sheet so it passes the 2 MB asset rule without changing a pixel.

`save_fit(img, path)` writes a normal RGBA PNG; only if that comes out over `LIMIT` and the picture has 256 colours or
fewer (alpha included) does it rewrite it as an exact palette PNG - the same pixels, usually a third of the size (the
build makes palette PNGs of everything anyway; this only matters for `npm run check:assets`, which looks at sources).
Anything reading a sheet back should `.convert('RGBA')` (mobile_atlases.py does)."""
import os
from PIL import Image

LIMIT = 1_900_000                     # bytes: under the asset check's 2 MB


def save_fit(img, path, **kw):
    """Save `img` (RGBA) to `path`; as an exact palette PNG if the plain save is over LIMIT and it fits in 256 colours.
    Returns 'P' or 'RGBA' - the mode it was written in."""
    img = img.convert('RGBA'); img.save(path, **kw)
    if os.path.getsize(path) <= LIMIT: return 'RGBA'
    cols = img.getcolors(256)
    if not cols: return 'RGBA'                                # more than 256 colours: can't be exact
    pal = [c for _, c in cols]; index = {c: i for i, c in enumerate(pal)}
    p = Image.new('P', img.size); p.putdata([index[c] for c in img.getdata()])
    p.putpalette([v for c in pal for v in c], rawmode='RGBA')
    p.save(path, optimize=True)
    assert list(Image.open(path).convert('RGBA').getdata()) == list(img.getdata()), 'palette save changed pixels: ' + path
    return 'P'
