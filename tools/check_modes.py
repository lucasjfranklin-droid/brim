#!/usr/bin/env python3
"""Pour-by-eye and reduced-motion checks: play glasses and report console errors."""
import base64, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
F = ROOT / "fonts"; OUT = ROOT / "shots"
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
CSS = ("@font-face{font-family:'Figtree';font-weight:300 900;src:url(data:font/ttf;base64,%s)}"
       "@font-face{font-family:'Shrikhand';src:url(data:font/ttf;base64,%s)}") % (b64(F / "Figtree[wght].ttf"), b64(F / "Shrikhand-Regular.ttf"))
URL = (ROOT / "dist" / "artifact" / "index.html").as_uri()
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for rm in ("no-preference", "reduce"):
        ctx = b.new_context(viewport={"width": 390, "height": 760}, device_scale_factor=2, reduced_motion=rm, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=CSS))
        page.route("https://fonts.gstatic.com/**", lambda r: r.abort())
        page.goto(URL); page.wait_for_timeout(700)
        page.click("#howGo"); page.wait_for_timeout(300)
        if rm == "no-preference":
            page.click("#bSet"); page.wait_for_timeout(200); page.click("#tEye"); page.keyboard.press("Escape")
            # eye mode starts with the next glass: serve glass 1 with one card, then move on
            page.click('#shelf [data-j="0"]'); page.wait_for_timeout(900)
            if not page.eval_on_selector("#act", "b => b.disabled"):
                page.click("#act"); page.wait_for_timeout(900)
            page.click("#act"); page.wait_for_timeout(1400)
            page.click('#shelf [data-j="3"]'); page.wait_for_timeout(1000)
            page.screenshot(path=str(OUT / "eye-pouring.png"))
            if not page.eval_on_selector("#act", "b => b.disabled"):
                page.click("#act"); page.wait_for_timeout(1200)
            page.screenshot(path=str(OUT / "eye-served.png"))
        else:
            for g in range(3):
                for j in range(12):
                    dis = page.eval_on_selector(f'#shelf [data-j="{j}"]', "b => b.disabled")
                    if dis: continue
                    page.click(f'#shelf [data-j="{j}"]'); page.wait_for_timeout(150)
                    if page.eval_on_selector("#game", "m => m.classList.contains('served')"): break
                page.wait_for_timeout(1200)
                if not page.eval_on_selector("#game", "m => m.classList.contains('served')"):
                    page.click("#act"); page.wait_for_timeout(300)
                page.click("#act"); page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / "rm-tab.png"))
            print("tab visible:", page.is_visible("#tab"), "| title:", page.text_content("#tabT"))
        ctx.close()
    b.close()
print("errors:", errors or "none")
