#!/usr/bin/env python3
"""Play a full day of Brim in headless Chromium and screenshot each moment.
usage: shoot.py <label> <width> <height> <light|dark> [mobile]"""
import base64, os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "shots"; OUT.mkdir(exist_ok=True)
F = ROOT / "fonts"
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
CSS = ("@font-face{font-family:'Figtree';font-weight:300 900;src:url(data:font/ttf;base64,%s) format('truetype')}"
       "@font-face{font-family:'Shrikhand';font-weight:400;src:url(data:font/ttf;base64,%s) format('truetype')}") % (
       b64(F / "Figtree[wght].ttf"), b64(F / "Shrikhand-Regular.ttf"))

label, W, H, scheme = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
mobile = len(sys.argv) > 5
URL = (ROOT / "dist" / "artifact" / "index.html").as_uri()
errors = []

PLAN_JS = """() => { const E = window.BrimEngine, D = JSON.parse(document.querySelector('#decks').textContent).decks;
  const day = +document.querySelector('#dayno').textContent.replace(/\\D/g, '');
  return E.dayPlan(D, day).map(g => { const d = D.find(x => x.id === g.deck);
    return { best: g.best, vals: g.cards.map(i => d.items[i][1]), target: g.target }; }); }"""

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, color_scheme=scheme,
                        is_mobile=mobile, has_touch=mobile)
    page = ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    if os.environ.get("BRIM_DATE"):  # pretend it's another day, e.g. BRIM_DATE=2026-12-15
        y, mo, d = map(int, os.environ["BRIM_DATE"].split("-"))
        page.add_init_script("(() => { const T = new Date(%d, %d, %d, 12).getTime(), D0 = Date, t0 = performance.now();"
                             " class D extends D0 { constructor(...a) { if (a.length) super(...a); else super(T + performance.now() - t0); }"
                             " static now() { return T + performance.now() - t0; } } window.Date = D; })();" % (y, mo - 1, d))
    page.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=CSS))
    page.route("https://fonts.gstatic.com/**", lambda r: r.abort())
    page.goto(URL)
    page.wait_for_timeout(900)
    n = [0]
    def shot(name, full=False):
        n[0] += 1
        page.screenshot(path=str(OUT / f"{label}-{n[0]:02d}-{name}.png"), full_page=full)
    shot("howto")
    page.click("#howGo"); page.wait_for_timeout(700)
    shot("glass1")
    plan = page.evaluate(PLAN_JS)
    card = lambda j: page.click(f'#shelf [data-j="{j}"]')
    g = plan[0]
    order = sorted(g["best"], key=lambda j: -g["vals"][j])
    card(order[0]); page.wait_for_timeout(260); shot("pouring")
    page.wait_for_timeout(900)
    for j in order[1:]:
        card(j); page.wait_for_timeout(1000)
    shot("glass1-full")
    page.click("#act"); page.wait_for_timeout(1300)
    shot("glass1-cheers")  # the best mix gets a toast; wait for it to finish
    page.wait_for_selector(".cheers", state="detached", timeout=6000)
    shot("glass1-served")
    page.click("#act"); page.wait_for_timeout(1400)
    shot("glass2")
    g = plan[1]
    small = sorted(range(12), key=lambda j: g["vals"][j])
    tot = 0
    for j in sorted(range(12), key=lambda j: -g["vals"][j]):
        if tot + g["vals"][j] <= g["target"] * 0.9 and j not in g["best"]:
            card(j); tot += g["vals"][j]; page.wait_for_timeout(950)
    page.click("#act"); page.wait_for_timeout(1300)
    shot("glass2-served", True)
    page.click("#act"); page.wait_for_timeout(1400)
    g = plan[2]
    big = max(range(12), key=lambda j: g["vals"][j])
    mid = sorted(range(12), key=lambda j: g["vals"][j])[6]
    card(mid); page.wait_for_timeout(900)
    tot = g["vals"][mid]
    for j in sorted(range(12), key=lambda j: -g["vals"][j]):  # keep pouring the biggest until it spills
        if j == mid: continue
        card(j); tot += g["vals"][j]
        if tot > g["target"]: break
        page.wait_for_timeout(900)
    page.wait_for_timeout(700); shot("spilling")
    page.wait_for_timeout(1500); shot("spilled")
    page.click("#act"); page.wait_for_timeout(1300)
    shot("tab"); shot("tab-full", True)
    page.click("#bStats"); page.wait_for_timeout(500); shot("stats")
    page.keyboard.press("Escape")
    page.click("#bSet"); page.wait_for_timeout(400); shot("settings")
    page.keyboard.press("Escape")
    page.click("#bImg"); page.wait_for_timeout(1500); shot("share-image")
    src = page.eval_on_selector("#imgwrap img", "i => i.src") if page.query_selector("#imgwrap img") else ""
    if src.startswith("data:image/png;base64,"):
        (OUT / f"{label}-share.png").write_bytes(base64.b64decode(src.split(",", 1)[1]))
    page.keyboard.press("Escape")
    page.click("#bPractice"); page.wait_for_timeout(1200); shot("practice")
    page.reload(); page.wait_for_timeout(1000); shot("reload")
    b.close()
print("errors:", errors if errors else "none")
