#!/usr/bin/env python3
"""index.src.html -> index.html (map inlined). With an argument, also one self-contained file for a phone: build.py out.html"""
import base64, io, pathlib, re, sys
here = pathlib.Path(__file__).parent; web = here / "../../../../web/public"
src = (here / "index.src.html").read_text()
svg = (web / "media/europe-countries.svg").read_text()
page = src.replace("<!--MAP-->", svg); (here / "index.html").write_text(page)
if len(sys.argv) > 1:
    from PIL import Image
    def data(m):
        f = web / m[1]
        if f.suffix == ".jpg":
            im = Image.open(f).convert("RGB"); im.thumbnail((1500, 1500)); b = io.BytesIO(); im.save(b, "JPEG", quality=74, optimize=True); raw, kind = b.getvalue(), "image/jpeg"
        else: raw, kind = f.read_bytes(), "font/woff2"
        return f"data:{kind};base64,{base64.b64encode(raw).decode()}"
    pathlib.Path(sys.argv[1]).write_text(re.sub(r"\.\./\.\./\.\./\.\./web/public/([\w./-]+\.(?:jpg|woff2))", data, page))
