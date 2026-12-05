#!/usr/bin/env python3
"""Draw the site's images: favicon, app icons and the social preview (og.png).

  python3 tools/make_assets.py   ->  dist/site/*.png, favicon.svg
Only needed when the artwork changes. Needs Playwright and the two font files in fonts/.
Everything else in dist/site comes from tools/build.py.
"""
import base64, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "dist" / "site"
F = ROOT / "fonts"
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
FONTS = ("@font-face{font-family:'Figtree';font-weight:300 900;src:url(data:font/ttf;base64,%s)}"
         "@font-face{font-family:'Shrikhand';src:url(data:font/ttf;base64,%s)}") % (b64(F / "Figtree[wght].ttf"), b64(F / "Shrikhand-Regular.ttf"))

LEMON, INK, GRAPE, DEEP, TOP = "#FFD43B", "#21104A", "#5B2EF0", "#3410B8", "#A891FF"

# The glass, drawn in the same 240 x 322 geometry as the game.
def glass_svg(level, spill=False, edge=INK, stroke=10):
    y = 286 - 276 * min(level, 1)
    hw = 94 + (66 - 94) * (y - 10) / 276
    over = ""
    if spill:
        over = (f'<path d="M18.5 10 A101.5 14 0 0 1 221.5 10 A101.5 7.5 0 0 1 18.5 10Z" fill="{TOP}"/>'
                f'<path d="M17 12 L41 300" stroke="{GRAPE}" stroke-width="9" stroke-linecap="round"/>'
                f'<path d="M223 12 L200 270" stroke="{GRAPE}" stroke-width="9" stroke-linecap="round"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -18 268 352">
  <defs><clipPath id="c"><path d="M26 10 A94 6.6 0 0 1 214 10 L186 286 Q120 298 54 286Z"/></clipPath>
  <linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="{GRAPE}"/><stop offset="1" stop-color="{DEEP}"/></linearGradient></defs>
  <path d="M20 10 L45 312 Q120 326 195 312 L220 10Z" fill="#fff" fill-opacity=".3"/>
  <g clip-path="url(#c)"><rect x="0" y="{y:.1f}" width="240" height="320" fill="url(#g)"/>
  <ellipse cx="120" cy="{y:.1f}" rx="{hw:.1f}" ry="{hw*0.07:.1f}" fill="{TOP}"/></g>{over}
  <path d="M46 290 Q120 304 194 290 L195 312 Q120 326 45 312Z" fill="#fff" fill-opacity=".5"/>
  <path d="M38 42 L55 250" stroke="#fff" stroke-opacity=".85" stroke-width="{stroke*1.3:.1f}" stroke-linecap="round"/>
  <path d="M20 10 L45 312 Q120 326 195 312 L220 10" fill="none" stroke="{edge}" stroke-width="{stroke}" stroke-linejoin="round" stroke-linecap="round"/>
  <ellipse cx="120" cy="10" rx="100" ry="7" fill="none" stroke="{edge}" stroke-width="{stroke}"/>
</svg>'''

def icon_svg(pad=0.16, radius=0.22):
    # A lemon tile with a grape glass, nearly full.
    s = 512
    inner = glass_svg(0.82, stroke=16)
    inner_b64 = base64.b64encode(inner.encode()).decode()
    w = s * (1 - 2 * pad)
    h = w * 352 / 268
    if h > s * (1 - 2 * pad):
        h = s * (1 - 2 * pad); w = h * 268 / 352
    x, y = (s - w) / 2, (s - h) / 2 + s * 0.01
    r = s * radius
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}"><rect width="{s}" height="{s}" rx="{r:.0f}" fill="{LEMON}"/>
<image href="data:image/svg+xml;base64,{inner_b64}" x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}"/></svg>'''

FAVICON = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="15" fill="{LEMON}"/>
<path d="M17.5 14 L22.6 52 Q32 54.6 41.4 52 L46.5 14Z" fill="#fff" fill-opacity=".35"/>
<path d="M18.9 24 L45.1 24 L41.6 51.2 Q32 53.6 22.4 51.2Z" fill="{GRAPE}"/>
<path d="M17.5 13 L22.6 52 Q32 54.8 41.4 52 L46.5 13" fill="none" stroke="{INK}" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/>
</svg>'''

OG = f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{FONTS}
*{{box-sizing:border-box}}body{{margin:0;width:1200px;height:630px;background:{LEMON};font-family:Figtree;color:{INK};position:relative;overflow:hidden}}
.logo{{position:absolute;left:84px;top:70px;font:400 150px/1 Shrikhand}}
.tag{{position:absolute;left:90px;top:262px;font:800 50px/1.08 Figtree;letter-spacing:-1.4px;width:560px}}
.sub{{position:absolute;left:90px;top:398px;font:500 27px/1.4 Figtree;color:#5A4A8F;width:520px}}
.counter{{position:absolute;left:0;right:0;bottom:0;height:96px;background:{INK};border-top:22px solid #3B2580}}
.g{{position:absolute;bottom:58px}}
</style></head><body>
<div class="logo">Brim</div>
<div class="tag">Pour real numbers. Stop before it spills.</div>
<div class="sub">Three glasses a day. The same for everyone.</div>
<img class="g" src="data:image/svg+xml;base64,{base64.b64encode(glass_svg(0.62).encode()).decode()}" style="left:660px;width:205px">
<img class="g" src="data:image/svg+xml;base64,{base64.b64encode(glass_svg(1.0, True).encode()).decode()}" style="left:900px;width:235px">
<div class="counter"></div>
<div style="position:absolute;left:860px;width:300px;bottom:66px;height:22px;border-radius:50%;background:{GRAPE}"></div>
<img class="g" src="data:image/svg+xml;base64,{base64.b64encode(glass_svg(1.0, True).encode()).decode()}" style="left:900px;width:235px">
</body></html>'''

def main():
    SITE.mkdir(parents=True, exist_ok=True)
    (SITE / "favicon.svg").write_text(FAVICON)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 512, "height": 512})
        def render(svg, size, name, bg="transparent"):
            pg.set_viewport_size({"width": size, "height": size})
            pg.set_content(f'<html><body style="margin:0;background:{bg}"><img src="data:image/svg+xml;base64,{base64.b64encode(svg.encode()).decode()}" style="width:{size}px;height:{size}px;display:block"></body></html>')
            pg.wait_for_timeout(150)
            pg.screenshot(path=str(SITE / name), omit_background=(bg == "transparent"))
        render(FAVICON, 32, "favicon-32.png")
        render(icon_svg(pad=0.14, radius=0), 180, "apple-touch-icon.png", bg=LEMON)
        render(icon_svg(pad=0.14, radius=0.22), 192, "icon-192.png")
        render(icon_svg(pad=0.14, radius=0.22), 512, "icon-512.png")
        render(icon_svg(pad=0.24, radius=0), 512, "icon-maskable-512.png", bg=LEMON)
        og = b.new_page(viewport={"width": 1200, "height": 630})
        og.set_content(OG); og.wait_for_timeout(400)
        og.screenshot(path=str(SITE / "og.png"))
        b.close()
    for f in sorted(SITE.iterdir()):
        print(f"{f.name:28s} {f.stat().st_size:>8d}")

if __name__ == "__main__":
    main()
