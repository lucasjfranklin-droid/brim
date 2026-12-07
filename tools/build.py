#!/usr/bin/env python3
"""Build the website. Needs only Python 3.

  python3 tools/build.py   ->  dist/site/      index.html, privacy.html, 404.html, manifest,
                                               robots.txt, sitemap.xml, _headers
                               dist/artifact/  the copy published on Claude

Settings come from config.json at the project root. The icons and og.png in dist/site
are made by tools/make_assets.py and only need remaking when the artwork changes.
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
SITE = ROOT / "dist" / "site"
LEMON = "#FFD43B"


def load_config():
    p = ROOT / "config.json"
    return json.loads(p.read_text()) if p.exists() else {}


def js_safe(s):
    return re.sub(r"</(script)", r"<\\/\1", s, flags=re.I)


def page(head, title):
    html = (SRC / "index.html").read_text()
    decks = json.loads((ROOT / "data" / "decks.json").read_text())
    html = html.replace("<!--DECKS-->", js_safe(json.dumps(decks, separators=(",", ":"), ensure_ascii=False)))
    html = html.replace("<!--ENGINE-->", js_safe((SRC / "engine.js").read_text()))
    html = html.replace("<!--APP-->", js_safe((SRC / "app.js").read_text()))
    html = html.replace("<title>Brim</title>", f"<title>{title}</title>", 1)
    return html.replace("<!--HEAD-->", head)


def site_head(cfg, url):
    y, m, d = (int(x) for x in cfg.get("launchDate", "2026-12-05").split("-"))
    conf = {"epoch": [y, m - 1, d], "plusUrl": cfg.get("plusUrl", ""), "site": True,
            "plusText": cfg.get("plusText", ""), "shareUrl": cfg.get("shareUrl", "")}
    # Paths are relative, so the site works at a domain's root or in a folder (user.github.io/brim/).
    og = (url + "/og.png") if url else "og.png"
    lines = [
        '<link rel="icon" href="favicon.svg" type="image/svg+xml">',
        '<link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png">',
        '<link rel="apple-touch-icon" href="apple-touch-icon.png">',
        '<link rel="manifest" href="manifest.webmanifest">',
        f'<link rel="canonical" href="{url}/">' if url else "",
        '<meta property="og:type" content="website">',
        f'<meta property="og:url" content="{url}/">' if url else "",
        '<meta property="og:title" content="Brim: a daily game of real numbers">',
        '<meta property="og:description" content="Pour hidden facts into a glass. Get as close to the brim as you dare without spilling. Three new glasses every day.">',
        f'<meta property="og:image" content="{og}">',
        '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
        f"<script>window.BRIM_CONFIG={json.dumps(conf)};</script>",
        posthog_snippet(cfg),
    ]
    return "\n".join(l for l in lines if l)


# PostHog's loader, from posthog.com/docs/web-analytics/installation/html-snippet
POSTHOG_LOADER = r'''!function(t,e){var o,n,p,r;e.__SV||(window.posthog && window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);'''


def posthog_snippet(cfg):
    """Cookieless PostHog: nothing stored on the player's device, so no cookie banner is needed.
    Needs cookieless tracking switched on in the PostHog project (Settings > Project > Web analytics)."""
    key, host = cfg.get("posthogKey", "").strip(), cfg.get("posthogHost", "").strip()
    if not key or not host:
        print("Warning: posthogKey variable required by PostHog is missing or un-configured, this causes events to be "
              "silently missed. This error stops appearing once posthogKey is configured")
        return ""
    opts = {"api_host": host, "defaults": "2026-08-30", "cookieless_mode": "always", "person_profiles": "never"}
    return f"<script>{POSTHOG_LOADER}\nposthog.init({json.dumps(key)}, {json.dumps(opts)});</script>"


PAGE = '''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title><link rel="icon" href="{home}favicon.svg" type="image/svg+xml"><meta name="robots" content="{robots}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400..800&family=Shrikhand&display=swap" rel="stylesheet">
<style>:root{{color-scheme:light}}body{{margin:0;background:#FFD43B;color:#21104A;font:17px/1.6 "Figtree",system-ui,sans-serif}}
main{{max-width:680px;margin:0 auto;padding:40px 22px 72px}}a{{color:inherit}}.logo{{font:400 34px/1 "Shrikhand",Georgia,serif;text-decoration:none}}
h1{{font-size:clamp(32px,7vw,46px);line-height:1.08;letter-spacing:-.02em;margin:34px 0 14px}}h2{{font-size:20px;margin:30px 0 6px}}p,li{{max-width:62ch}}
.btn{{display:inline-block;margin-top:18px;padding:14px 24px;border-radius:99px;background:#21104A;color:#FFD43B;font-weight:800;text-decoration:none}}</style></head>
<body><main><a class="logo" href="{home}">Brim</a>{body}</main></body></html>'''


def privacy(cfg):
    contact = cfg.get("contactEmail", "")
    who = f'<p>Questions about this page or your data: <a href="mailto:{contact}">{contact}</a>.</p>' if contact else ""
    analytics = ("<li>Visits are counted with Cloudflare Web Analytics, which uses no cookies and doesn't track you across sites.</li>"
                 if cfg.get("analytics") else "")
    posthog = ("<li>Anonymous play statistics (pages viewed, glasses served, scores, results shared) go to PostHog. "
               "It runs in cookieless mode, so nothing is stored on your device, and it never identifies you or follows you to other sites.</li>"
               if cfg.get("posthogKey") else "")
    host = cfg.get("host", "").strip()
    hosted = (f"The site is hosted on {host}, which processes requests to serve the page and keeps standard server logs."
              if host else "The company that hosts the site processes requests to serve the page and keeps standard server logs.")
    body = f'''<h1>Privacy</h1>
<p>Brim has no accounts and asks for nothing about you. Here is everything it does with data.</p>
<h2>What stays on your device</h2>
<p>Your results, streak and settings (sound, vibration, pour by eye) are saved in your browser's local storage so they're there tomorrow. They never leave your device. Clearing your browser data deletes them.</p>
<h2>What other services see</h2>
<ul><li>The fonts load from Google Fonts, so Google receives your IP address and browser details when the page loads.</li>
<li>{hosted}</li>
{posthog}
{analytics}</ul>
<h2>What Brim doesn't do</h2>
<p>No cookies, no advertising trackers, no selling of personal data. If that ever changes, for example if ads are added, this page will say so first.</p>
{who}<p>Last updated {cfg.get("privacyDate", "5 December 2026")}.</p>'''
    return PAGE.format(title="Privacy · Brim", robots="index,follow", body=body, home="./")


def notfound(url):
    # A 404 can be served at any depth, so its links are absolute.
    home = (url + "/") if url else "/"
    body = f'''<h1>Spilled.</h1><p>That page isn't on the menu. Today's three glasses are waiting at the bar.</p>
<a class="btn" href="{home}">Pour today's glasses</a>'''
    return PAGE.format(title="Not found · Brim", robots="noindex", body=body, home=home)


HEADERS = """/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Frame-Options: SAMEORIGIN

/
  Cache-Control: public, max-age=0, must-revalidate

/index.html
  Cache-Control: public, max-age=0, must-revalidate

/*.png
  Cache-Control: public, max-age=604800

/favicon.svg
  Cache-Control: public, max-age=604800
"""


def main():
    cfg = load_config()
    url = cfg.get("siteUrl", "").strip().rstrip("/")
    if url and not url.startswith("http"):
        url = "https://" + url
    out = ROOT / "dist" / "artifact" / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    # The preview copy counts days from the same launch date as the site, so both show the same Brim number.
    y, m, d = (int(x) for x in cfg.get("launchDate", "2026-12-05").split("-"))
    out.write_text(page(f"<script>window.BRIM_CONFIG={json.dumps({'epoch': [y, m - 1, d]})};</script>", "Brim: daily number game"))
    SITE.mkdir(parents=True, exist_ok=True)
    (SITE / "index.html").write_text(page(site_head(cfg, url), "Brim: a daily game of real numbers"))
    (SITE / "privacy.html").write_text(privacy(cfg))
    (SITE / "404.html").write_text(notfound(url))
    (SITE / "_headers").write_text(HEADERS)
    manifest = {"name": "Brim", "short_name": "Brim", "description": "A daily game of real numbers. Pour to the brim without spilling.",
                "start_url": "./", "scope": "./", "display": "standalone", "background_color": LEMON, "theme_color": LEMON,
                "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                          {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
                          {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
    (SITE / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2))
    (SITE / "robots.txt").write_text("User-agent: *\nAllow: /\n" + (f"Sitemap: {url}/sitemap.xml\n" if url else ""))
    sitemap = SITE / "sitemap.xml"
    if url:
        sitemap.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                           f"<url><loc>{url}/</loc><changefreq>daily</changefreq></url>\n<url><loc>{url}/privacy.html</loc></url>\n</urlset>\n")
    elif sitemap.exists():
        sitemap.unlink()
    missing = [n for n in ("favicon.svg", "favicon-32.png", "apple-touch-icon.png", "icon-192.png", "icon-512.png",
                           "icon-maskable-512.png", "og.png") if not (SITE / n).exists()]
    print(f"Built dist/site for {url or '(no siteUrl set yet)'}, Brim No. 1 = {cfg.get('launchDate', '2026-12-05')}")
    if missing:
        print("Missing images (run tools/make_assets.py):", ", ".join(missing))


if __name__ == "__main__":
    main()
