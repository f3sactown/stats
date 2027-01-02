#!/usr/bin/env python3
"""Build the site for GitHub Pages from repository variables.

Copies the site into _site/ and writes the region's settings into site-config.js.
There are no defaults: everything comes from these variables.

  Required
  SHEET      Google Sheet link or ID (shared as "Anyone with the link")
  ORG        F3 or FiA
  REGION     region name without F3 / FiA, e.g. SacTown
  LOGO_URL   logo image: a full https:// link or an image file in this repo (e.g. logos/my-logo.png).
             Shown in dark mode, and used for the app icons and link previews.
             (Either LOGO_URL or LIGHT_THEME_LOGO is enough: with only one, it's used everywhere.)
  WEBSITE    where the logo links to
  APP_NAME   name under the home-screen icon, e.g. Stats
  TABS       JSON: every tab name, e.g. {"master": "Master Data", "sites": "Sites", "roster": "Roster"}
             (plus "tower" when CHALLENGE is set)
  COLUMNS    JSON: every column header by tab, e.g. {"master": {"date": "Post Date", ...}, ...}

  Optional
  LIGHT_THEME_LOGO  the logo to show in light mode, like LOGO_URL. Without it, LOGO_URL shows in both.
  CHALLENGE  JSON: a challenge's name, dates and goals, e.g. {"name": "Tower Challenge", "year": 2026,
             "posts": 150, "siteVisits": 3, "qs": 15, "qsourceQs": 1, "qsource": 20, "events": 1},
             or a list of them: [{...}, {...}]. Dates are "year" or "start" and "end" (2027-01-01). Only the
             goals you set count; also "siteQs" (Qs at a site that complete it instead of visits) and
             "events3" (3rd F events). "tab" names another tab for its events and "sites" lists its sites.
             Without it, the challenge sections are hidden.
  PREVIOUS_REGION  Google Sheet link or ID of the region PAX came from (shared as "Anyone with the link").
             A PAX's first post there is their F3versary and their Joined date. Needs TABS "previous" and
             COLUMNS "previous" (date, pax).
  DOWNRANGE  JSON: turns on the Downrange page, e.g. {"url": "https://script.google.com/macros/s/…/exec",
             "email": "contact@example.com", "ao": "Downrange", "start": "2027-01-01"}: the sheet's web app (scripts/downrange.gs) that
             writes entries, where PAX send the group photo, the AO name written and (optional) the first
             date entries are taken; before it, the page says when it starts. Needs COLUMNS master
             drLocation and drVerified.

A missing or wrong variable never stops the build: the site is published anyway and every
page explains what to fix (config.js decides what's required, the same check the pages run).
TABS and COLUMNS can only name the fields the site already reads (see CLAUDE.md).

  python3 scripts/build.py            # reads the variables from the environment
"""
import html, io, json, os, re, shutil, subprocess, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
SKIP = {".git", ".github", "scripts", "_site", "CLAUDE.md", "CHANGELOG.md", "README.md", "BUILD", "VERSION", "CNAME", "m.png", "__pycache__"}
PROBLEMS = []          # [{name, why}] passed to the pages, which show them with what to set
FIA = False            # FiA regions have no Q-Source Matrix page (config.js hides it)
LOGO = {}              # the trimmed logo and whether it needs a white backing (for the link-preview card)
FONTS = ROOT / "scripts" / "fonts"   # Barlow Condensed (SIL Open Font License, see OFL.txt), the site's heading font


def problem(name, why):
    PROBLEMS.append({"name": name, "why": why})


def env(name):
    return (os.environ.get(name) or "").strip()


def env_json(name, listed=False):
    raw = env(name)
    if not raw:
        return None
    try:
        v = json.loads(raw)
    except json.JSONDecodeError as e:
        return problem(name, f"isn't valid JSON ({e.msg} at character {e.pos})")
    if listed and isinstance(v, dict):
        v = [v]                     # one on its own is a list of one
    if listed and not (isinstance(v, list) and all(isinstance(x, dict) for x in v)):
        return problem(name, "must be a JSON object, like {...}, or a list of them, like [{...}, {...}]")
    if not listed and not isinstance(v, dict):
        return problem(name, "must be a JSON object, like {...}")
    return v


def run_config_js(cfg):
    """Run config.js (the pages' own check) with these settings: its field list and what's missing."""
    js = (f"const DEFAULT_CONFIG = {json.dumps(cfg)};\n" + (ROOT / "config.js").read_text() +
          "\nprocess.stdout.write(JSON.stringify({fields: FIELD_INFO, challenge: CHALLENGE_KEYS, goals: CHALLENGE_GOALS, downrange: DOWNRANGE_KEYS, setup: SETUP}))")
    try:
        return json.loads(subprocess.run(["node", "-e", js], check=True, capture_output=True, text=True).stdout)
    except (OSError, subprocess.CalledProcessError, json.JSONDecodeError) as e:
        print(f"::error::couldn't run config.js with node: {e}")
        sys.exit(1)


def config():
    schema = run_config_js({})
    cfg = {"org": "", "region": env("REGION"), "website": env("WEBSITE"), "logo": "", "sheet": env("SHEET"), "app": env("APP_NAME"), "previous": env("PREVIOUS_REGION"),
           "tabs": {}, "cols": {}}
    if env("ORG"):
        cfg["org"] = {"f3": "F3", "fia": "FiA"}.get(env("ORG").lower(), env("ORG"))
    tabs = env_json("TABS") or {}
    for k, v in tabs.items():
        if k not in schema["fields"]:
            problem("TABS", f'has an unknown tab "{k}" (use {", ".join(schema["fields"])})')
        elif isinstance(v, str):
            cfg["tabs"][k] = v
    for tab, fields in (env_json("COLUMNS") or {}).items():
        if tab not in schema["fields"] or not isinstance(fields, dict):
            problem("COLUMNS", f'has an unknown tab "{tab}" (use {", ".join(schema["fields"])}, each with {{"field": "Header"}})')
            continue
        cfg["cols"][tab] = {}
        for f, header in fields.items():
            if f not in schema["fields"][tab]["fields"]:
                problem("COLUMNS", f'"{tab}" has no field "{f}" (use {", ".join(schema["fields"][tab]["fields"])})')
            elif isinstance(header, str):
                cfg["cols"][tab][f] = header
    for ch in env_json("CHALLENGE", listed=True) or []:
        c = {}
        for k, v in ch.items():
            if k not in schema["challenge"]:
                problem("CHALLENGE", f'has an unknown key "{k}" (use {", ".join(schema["challenge"])})')
            elif k == "sites":
                if isinstance(v, list) and all(isinstance(x, str) for x in v):
                    c[k] = v
                else:
                    problem("CHALLENGE", '"sites" must be a list of AO names, like ["The Rock", "The River"]')
            elif k not in schema["goals"] and k != "year":   # name, start, end, tab
                if isinstance(v, str):
                    c[k] = v
                else:
                    problem("CHALLENGE", f'"{k}" must be text in quotes')
            elif isinstance(v, bool) or not isinstance(v, (int, float)) or v < 0:
                problem("CHALLENGE", f'"{k}" must be a number 0 or more')
            else:
                c[k] = int(v)
        cfg.setdefault("challenges", []).append(c)
    dr = env_json("DOWNRANGE")
    if dr is not None:
        cfg["downrange"] = {}
        for k, v in dr.items():
            if k not in schema["downrange"]:
                problem("DOWNRANGE", f'has an unknown key "{k}" (use {", ".join(schema["downrange"])})')
            elif isinstance(v, str):
                cfg["downrange"][k] = v
    return cfg


def copy_site():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for p in ROOT.iterdir():
        if p.name in SKIP or p.name.startswith("."):
            continue
        (shutil.copytree if p.is_dir() else shutil.copy2)(p, OUT / p.name)
    (OUT / ".nojekyll").write_text("")


# ---- Icons from the logo ------------------------------------------------------
def fetch_logo(src, var="LOGO_URL"):
    if re.match(r"https?://", src):
        req = urllib.request.Request(src, headers={"User-Agent": "stats-site-build"})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:
            return problem(var, f"couldn't be downloaded ({e})")
    p = (ROOT / src).resolve()
    if ROOT not in p.parents or not p.is_file():
        return problem(var, f"no file {src} in the repository (use a full https:// link or a path like logos/my-logo.png)")
    return p.read_bytes()


def light_logo(data):
    """icons/logo-light.png: the light-mode logo for the page header (trimmed, up to 192 px, see-through kept)."""
    from PIL import Image
    try:
        logo = Image.open(io.BytesIO(data)).convert("RGBA")
    except Exception as e:
        return problem("LIGHT_THEME_LOGO", f"isn't an image that can be read ({e})")
    bbox = logo.getchannel("A").getbbox()
    if bbox:
        logo = logo.crop(bbox)
    canvas = Image.new("RGBA", (192, 192), (0, 0, 0, 0))
    logo.thumbnail((192, 192), Image.LANCZOS)
    canvas.alpha_composite(logo, ((192 - logo.width) // 2, (192 - logo.height) // 2))
    (OUT / "icons").mkdir(exist_ok=True)
    canvas.save(OUT / "icons" / "logo-light.png")
    return "icons/logo-light.png"


def make_icons(data, var="LOGO_URL"):
    from PIL import Image
    try:
        logo = Image.open(io.BytesIO(data)).convert("RGBA")
    except Exception as e:
        return problem(var, f"isn't an image that can be read ({e})")
    # Same rule as the launch animation (site.js): dark artwork on a see-through background gets a white backing
    small = logo.resize((48, 48))
    raw = small.tobytes()
    px = [tuple(raw[i:i + 4]) for i in range(0, len(raw), 4)]
    clear = all(small.getpixel(xy)[3] < 40 for xy in [(1, 1), (46, 1), (1, 46), (46, 46)])
    solid = [p for p in px if p[3] > 128]
    light = sum(1 for r, g, b, a in solid if (.2126 * r + .7152 * g + .0722 * b) / 255 > .45)
    if not clear:                                     # solid background: carry its colour to the icon's edges
        cs = [small.getpixel(xy) for xy in [(1, 1), (46, 1), (1, 46), (46, 46)]]
        bg = tuple(round(sum(c[i] for c in cs) / 4) for i in range(3)) + (255,)
    else:
        bg = (255, 255, 255, 255) if solid and light / len(solid) < .08 else (0, 0, 0, 255)
    bbox = logo.getchannel("A").getbbox()            # then trim see-through margins
    if bbox:
        logo = logo.crop(bbox)
    LOGO.update(img=logo, clear=clear, plate=clear and bg[0] == 255, bg=bg)

    def fit(size, share, background):
        canvas = Image.new("RGBA", (size, size), background)
        box = round(size * share)
        im = logo.copy()
        im.thumbnail((box, box), Image.LANCZOS)
        canvas.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
        return canvas

    icons = OUT / "icons"
    icons.mkdir(exist_ok=True)
    fit(192, 1, (0, 0, 0, 0)).save(icons / "icon-192.png")                 # page header: logo as is
    fit(512, 1, (0, 0, 0, 0)).save(icons / "icon-512.png")
    fit(32, 1, (0, 0, 0, 0)).save(icons / "favicon-32.png")
    fit(48, 1, (0, 0, 0, 0)).save(OUT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    for n in (192, 512):                                                    # home screen: solid, full-bleed
        fit(n, 1 if not clear else .94 if bg[0] == 0 else .86, bg).convert("RGB").save(icons / f"app-{n}.png")
        fit(n, .8, bg).convert("RGB").save(icons / f"app-maskable-{n}.png")    # maskable: inside the central 80%
    fit(180, .9, bg).convert("RGB").save(icons / "apple-touch-icon.png")
    return "icons/icon-192.png"


# ---- Link previews ---------------------------------------------------------------
# What messaging apps and social sites show for a link: a title, a line of description
# and a large card image. They read these tags from the page file (they don't run the
# page's code or see the part of the address after #), so every page names its region.
PAGES = {   # file -> (page name, description); the old addresses redirect, so they preview as their new page
  "gloom-report.html": ("Gloom Report", "Region totals, trends, workout sizes, leaderboards and FNGs for {b}."),
  "pax-vault.html":    ("PAX Vault", "Every {b} PAX's record: posts, Qs, streaks, milestones and where they rank."),
  "challenge.html":    ("Challenge", "{b} challenges: the goals, the time left, each PAX's progress, the standings and prior results."),
  "downrange.html":    ("Downrange", "Log a {b} post, Q or Q-Source from another region for credit."),
  "site-query.html":   ("Site Query", "Everything about one {b} AO: attendance, Qs, FNGs and regulars."),
  "q-wrangler.html":   ("Q Wrangler", "Who should Q next at {b}: future VQs, PAX due for a Q, veteran Qs to help, and AOs leaning on one Q."),
  "kotter-corner.html":("Kotter Corner", "Who's gone quiet at {b}, who's starting to slip, who came back, and who to call first."),
  "heatmap.html":      ("Attendance Heatmap", "Every {b} workout by AO and week, with the PAX count."),
  "q-source.html":     ("Q-Source Matrix", "{b} Q-Source studies: attendance, Qs and who's ready to lead."),
  "f3versaries.html":  ("F3versaries", "{b} anniversaries: who's celebrating a year (or more) since their first post as an FNG."),
  "settings.html":     ("Settings", "The {b} stats site's settings."),
}
PAGES.update({"insights.html": PAGES["gloom-report.html"], "vault.html": PAGES["pax-vault.html"],
              "aoquery.html": PAGES["site-query.html"], "qsource.html": PAGES["q-source.html"]})


def share_card(brand, app):
    """icons/share-card.png: 1200x630, the region's logo and name on the site's dark background."""
    from PIL import Image, ImageDraw, ImageFont
    W, H = 1200, 630
    card = Image.new("RGBA", (W, H))
    top, bottom = (22, 32, 52), (8, 12, 22)
    d = ImageDraw.Draw(card)
    for y in range(H):
        f = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(top[i] + (bottom[i] - top[i]) * f) for i in range(3)) + (255,))
    gold = (224, 162, 39, 255)
    d.rectangle((0, H - 14, W, H), fill=gold)
    # logo on the left, in a ring like the launch animation
    cx, cy, R = 300, 300, 215
    d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=gold, width=7)
    if LOGO.get("plate"):
        d.ellipse((cx - R + 22, cy - R + 22, cx + R - 22, cy + R - 22), fill=(255, 255, 255, 255))
    logo = LOGO["img"].copy()
    box = 2 * (R - 30) if LOGO.get("clear") and 0.85 < logo.width / logo.height < 1.18 and not LOGO.get("plate") else round(2 * (R - 40) / 1.41)
    logo.thumbnail((box, box), Image.LANCZOS)
    card.alpha_composite(logo, (cx - logo.width // 2, cy - logo.height // 2))
    # name, app name and what's inside, on the right
    def font(name, size):
        try:
            return ImageFont.truetype(str(FONTS / name), size)
        except OSError:
            return ImageFont.load_default(size)
    x, maxw = 575, W - 575 - 60
    size = 112
    while size > 48 and d.textlength(brand, font=font("BarlowCondensed-Bold.ttf", size)) > maxw:
        size -= 4
    fb = font("BarlowCondensed-Bold.ttf", size)
    fa, ft = font("BarlowCondensed-SemiBold.ttf", 46), font("BarlowCondensed-SemiBold.ttf", 34)
    d.text((x, 200), brand, font=fb, fill=(255, 255, 255, 255), anchor="ls")
    d.text((x, 270), " ".join(app.upper()), font=fa, fill=gold, anchor="ls")
    d.text((x, 360), "Workouts · PAX · Leaderboards", font=ft, fill=(170, 181, 200, 255), anchor="ls")
    d.text((x, 408), "Q-Source · Heatmap" if not FIA else "Site Query · Heatmap", font=ft, fill=(170, 181, 200, 255), anchor="ls")
    card.convert("RGB").save(OUT / "icons" / "share-card.png", optimize=True)


def preview_tags(page, brand, app, site_url, ver):
    name, desc = PAGES.get(page, (None, None))
    if name == "F3versaries":
        name = f"{brand.split()[0]}versaries"          # FiAversaries for FiA regions
    e = lambda v: html.escape(v, quote=True)
    title = f"{name} · {brand}" if name else f"{brand} {app}"
    desc = desc.format(b=brand) if desc else f"Workout stats for {brand}: the Gloom Report, PAX Vault, Site Query, Heatmap{'' if FIA else ' and Q-Source'}.".replace("Site Query, Heatmap.", "Site Query and Heatmap.")
    tags = [f'<meta name="description" content="{e(desc)}">',
            '<meta property="og:type" content="website">',
            f'<meta property="og:site_name" content="{e(brand + " " + app)}">',
            f'<meta property="og:title" content="{e(title)}">',
            f'<meta property="og:description" content="{e(desc)}">',
            '<meta name="twitter:card" content="summary_large_image">',
            f'<meta name="twitter:title" content="{e(title)}">',
            f'<meta name="twitter:description" content="{e(desc)}">']
    if site_url:
        tags.append(f'<meta property="og:url" content="{e(site_url + ("" if page == "index.html" else page))}">')
    if (OUT / "icons" / "share-card.png").exists():
        img = f'{site_url}icons/share-card.png?v={ver}'   # absolute when the Pages address is known (most apps need it)
        tags += [f'<meta property="og:image" content="{e(img)}">', '<meta property="og:image:width" content="1200">',
                 '<meta property="og:image:height" content="630">', f'<meta property="og:image:alt" content="{e(brand + " " + app)}">',
                 f'<meta name="twitter:image" content="{e(img)}">']
    return title, "\n".join(tags)


def logo_version():
    """A short fingerprint of the icons, added to their links (?v=...) so browsers and caches
    such as Cloudflare fetch the new images as soon as the logo changes."""
    import hashlib
    h = hashlib.sha1()
    for f in sorted((OUT / "icons").glob("*.png")) + [OUT / "favicon.ico"]:
        if f.exists():
            h.update(f.read_bytes())
    return h.hexdigest()[:10]


# ---- Write it all out -----------------------------------------------------------
def main():
    cfg = config()
    copy_site()
    # LOGO_URL: dark mode, app icons and link previews; LIGHT_THEME_LOGO: light mode. With only one, it's used for both.
    main_var = "LOGO_URL" if env("LOGO_URL") else "LIGHT_THEME_LOGO"
    if env(main_var):
        data = fetch_logo(env(main_var), main_var)
        cfg["logo"] = (make_icons(data, main_var) if data else None) or ""
    cfg["logoLight"] = ""
    if env("LOGO_URL") and env("LIGHT_THEME_LOGO") and env("LIGHT_THEME_LOGO") != env("LOGO_URL"):
        data = fetch_logo(env("LIGHT_THEME_LOGO"), "LIGHT_THEME_LOGO")
        cfg["logoLight"] = (light_logo(data) if data else None) or ""
    cfg["logoSource"] = env("LOGO_URL")               # as set, shown on the Settings page
    cfg["logoLightSource"] = env("LIGHT_THEME_LOGO")
    global FIA
    FIA = cfg["org"] == "FiA"
    brand = f'{cfg["org"]} {cfg["region"]}'.strip()
    if LOGO and brand and cfg["app"]:
        share_card(brand, cfg["app"])
    ver = logo_version()
    if cfg["logo"]:
        cfg["logo"] += f"?v={ver}"
    if cfg["logoLight"]:
        cfg["logoLight"] += f"?v={ver}"
    cfg["problems"] = PROBLEMS
    setup = run_config_js(cfg)["setup"]                # the same check the pages run
    site_url = env("SITE_URL")                         # the site's address (the workflow reads it from GitHub Pages)
    if site_url and not site_url.endswith("/"):
        site_url += "/"
    site_url = re.sub(r"^http://", "https://", site_url)   # Pages reports http:// when HTTPS isn't enforced; previews need https

    (OUT / "site-config.js").write_text(
        "// Generated by scripts/build.py from the repository's variables (Settings > Secrets and variables > Actions).\n"
        "// Change those, not this file. The Settings page can still override the region details on one device.\n"
        f"const DEFAULT_CONFIG = {json.dumps(cfg, indent=2, ensure_ascii=False)};\n")

    # Region name, link and app name in the pages (site.js also sets these when the page loads)
    for page in OUT.glob("*.html"):
        s = page.read_text()
        if brand:
            s = (s.replace("<span data-brand></span>", f"<span data-brand>{brand}</span>")
                  .replace('aria-label="Home"', f'aria-label="{brand} home"').replace('alt="Region logo"', f'alt="{brand} logo"'))
        if cfg["website"]:
            s = s.replace('<a class="brand" href="#"', f'<a class="brand" href="{cfg["website"]}"')
        if cfg["app"]:
            s = re.sub(r'(<meta name="(?:apple-mobile-web-app-title|application-name)" content=")[^"]*"', rf'\g<1>{cfg["app"]}"', s)
            s = s.replace("<title>Stats</title>", f"<title>{brand} {cfg['app']}</title>" if brand else f"<title>{cfg['app']}</title>")
        # icon links carry the icons' fingerprint, so a new logo shows up straight away
        s = re.sub(r'((?:href|src)="/?(?:icons/[\w-]+\.png|favicon\.ico))"', rf'\1?v={ver}"', s)
        # link previews: the page and region name in the title, plus the preview tags
        if brand and cfg["app"] and not setup:
            title, tags = preview_tags(page.name, brand, cfg["app"], site_url, ver)
            s = re.sub(r"<title>[^<]*</title>", lambda m: f"<title>{html.escape(title)}</title>\n{tags}", s, count=1)
        page.write_text(s)
    m = json.loads((OUT / "manifest.webmanifest").read_text())
    for ic in m.get("icons", []):
        ic["src"] = ic["src"].split("?")[0] + f"?v={ver}"
    if cfg["app"]:
        m["name"] = m["short_name"] = cfg["app"]
    if brand:
        m["description"] = f"{brand} workout attendance, PAX records and Q stats."
    (OUT / "manifest.webmanifest").write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n")

    if setup:
        for p in setup:
            print(f"::warning::{p['name']} {p['why']}")
        print(f"Built _site, but the site isn't set up yet ({len(setup)} to fix); every page explains what to set.")
    else:
        print(f"Built _site for {brand} ({cfg['app']}){'' if cfg.get('challenges') else ', no challenge'}; sheet {cfg['sheet']}; logo {cfg['logo']}")


if __name__ == "__main__":
    main()
