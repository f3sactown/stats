// Shared by every page: version number, page tabs, branding from config.js,
// footer with the Light / Dark / System switch, and hover / tap tooltips.
const APP_VERSION = "1.65.0";
const APP_BUILD = 116;

const escHTML = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pageTitle = s => `${s} · ${BRAND}`;

// ⓘ button whose tooltip explains a card or chart (lines separated by \n)
function infoTip(text, what){
  return `<button type="button" class="info" data-tip="${escHTML(text)}" aria-label="${escHTML((what ? what + ": " : "") + text.replace(/\n/g, ". "))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/></svg></button>`;
}
// "Workout data (Master Data): Post Date, AO Name" from config field keys
function colsUsed(tab, fields){ return `${CONFIG.tabs[tab]} tab · ${fields.filter(f => SHOW_QSOURCE || !isQsourceCol(tab, f)).map(f => CONFIG.cols[tab][f]).filter(Boolean).join(", ")}` }   // FiA: Q-Source columns aren't listed

// ---- Setup explanation: shown instead of the stats until the required repository variables are set
const SETUP_HELP = {
  SHEET: ["The Google Sheet link (or its ID), shared as Anyone with the link → Viewer", "https://docs.google.com/spreadsheets/d/…/edit"],
  ORG: ["F3 or FiA", "F3"],
  REGION: ["The region name, without F3 or FiA", "SacTown"],
  LOGO_URL: ["The region logo (dark mode, app icons and link previews): a full https:// link, or an image file in the repository. LIGHT_THEME_LOGO alone is enough too", "https://example.com/logo.png"],
  LIGHT_THEME_LOGO: ["Optional: the logo for light mode, like LOGO_URL. With only one of the two set, it's used everywhere", "https://example.com/logo-light.png"],
  WEBSITE: ["Where the logo links to", "https://example.com/"],
  APP_NAME: ["The name under the home-screen icon", "Stats"],
  TABS: ["The sheet's tab names, as JSON", '{"master": "Master Data", "sites": "Sites", "roster": "Roster"}'],
  COLUMNS: ["The column headers on each tab, as JSON (every field below)", '{"master": {"date": "Post Date", …}, "sites": {…}, "roster": {…}}'],
  PREVIOUS_REGION: ["Optional: the Google Sheet link of the region PAX came from. A PAX's first post there is their F3versary and Joined date. Needs TABS and COLUMNS \"previous\".", "https://docs.google.com/spreadsheets/d/…/edit"],
  DOWNRANGE: ["Optional: turns on the Downrange page, as JSON: the sheet's web app link (scripts/downrange.gs), where PAX email the photo, the AO name written, and optionally the first date entries are taken (start)", '{"url": "https://script.google.com/macros/s/…/exec", "email": "contact@example.com", "ao": "Downrange", "start": "2027-01-01"}'],
  CHALLENGE: ["Optional: a challenge's name, dates (year, or start and end) and goals, as JSON, or a list of them: [{…}, {…}]. Leave it out to hide the challenge.", '{"name": "Tower Challenge", "year": 2026, "posts": 150, "siteVisits": 3, "qs": 15, "qsourceQs": 1, "qsource": 20, "events": 1}']
};
function showSetup(){
  const wrap = document.querySelector(".wrap"); if (!wrap || document.getElementById("setup")) return;
  for (const el of wrap.children) if (!el.matches("nav.tabs, header, footer")) el.hidden = true;
  wrap.querySelectorAll("header .lede").forEach(el => el.hidden = true);
  const fields = Object.entries(FIELD_INFO).filter(([t]) => (t !== "tower" || CONFIG.challenge) && (t !== "previous" || CONFIG.previous))
    .map(([t, v]) => `<li><code>${t}</code>: ${Object.keys(v.fields).filter(f => !(t === "sites" && f === "challenge" && !CONFIG.challenge) && !(t === "master" && /^dr/.test(f) && !CONFIG.downrange) && !(!usesQsource(CONFIG) && isQsourceCol(t, f))).map(f => `<code>${f}</code>`).join(", ")}</li>`).join("");
  const sec = document.createElement("section");
  sec.className = "panel setup"; sec.id = "setup";
  sec.innerHTML = `<h2>This site isn't set up yet</h2>
    <p class="sub">Everything about the region (sheet, name, logo, tabs and columns) comes from the GitHub repository's variables, and there are no defaults. Fix these, then publish again:</p>
    <table class="t setup-t"><thead><tr><th class="l">Variable</th><th class="l">Problem</th><th class="l">What it is</th></tr></thead><tbody>${SETUP.map(p => `<tr><td class="l"><code>${escHTML(p.name)}</code></td><td class="l">${escHTML(p.why)}</td><td class="l">${escHTML((SETUP_HELP[p.name] || [""])[0])}${SETUP_HELP[p.name] ? `<br><small>e.g. <code>${escHTML(SETUP_HELP[p.name][1])}</code></small>` : ""}</td></tr>`).join("")}</tbody></table>
    <ol class="setup-steps">
      <li>In the repository on GitHub: <b>Settings › Secrets and variables › Actions › Variables › New repository variable</b>, once for each variable above.</li>
      <li><b>Settings › Pages › Source: GitHub Actions.</b></li>
      <li><b>Actions › Deploy to GitHub Pages › Run workflow.</b> This page shows the stats once everything is set.</li>
    </ol>
    <details><summary>Fields for COLUMNS</summary><ul class="setup-fields">${fields}</ul></details>
    <p class="sub">Required: SHEET, ORG, REGION, LOGO_URL, WEBSITE, APP_NAME, TABS and COLUMNS. CHALLENGE, PREVIOUS_REGION and DOWNRANGE are optional; without CHALLENGE the challenge sections are hidden. The README's "Run it for your region" section has the details.</p>`;
  const head = wrap.querySelector("header");
  head ? head.after(sec) : wrap.prepend(sec);
}

// ---- Launch animation: plays when the app is opened from its home-screen icon (installed app or
// shortcut; the head script decides) and again when it comes back after 10+ minutes away. Not when
// moving between pages inside the app. Add ?splash to any page to preview it.
// The logo for the current theme: LIGHT_THEME_LOGO in light mode when set, otherwise LOGO_URL (or whichever one is set)
function isLightTheme(){
  const t = document.documentElement.dataset.theme;
  return t ? t === "light" : !matchMedia("(prefers-color-scheme: dark)").matches;
}
function themeLogo(){ return (isLightTheme() && CONFIG.logoLight) || CONFIG.logo }
// The logo springs in on black, a ring in the theme's accent colour draws around it, the name rises,
// then it zooms into the app. Any region's logo fits: see fitSplashLogo.
// A stand-in logo (the org's initials in a ring) for when the configured logo can't be loaded
function fallbackLogo(){
  const t = escHTML(CONFIG.org || "F3"), fs = t.length > 2 ? 64 : 84;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="#1d2330" stroke="#ffffff" stroke-width="8"/><text x="100" y="100" dy=".35em" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="#ffffff">${t}</text></svg>`);
}
// Fit any logo inside the ring:
// - round badges (see-through corners, about square) fill the ring, as SacTown's does;
// - anything rectangular is sized so its corners stay inside the ring, with softened corners;
// - a logo that would vanish on black (dark artwork on a see-through background) gets a white disc behind it.
// Looking inside the image needs it to be from this site, a data: link or a host that allows it (CORS);
// otherwise only the shape is used.
function fitSplashLogo(img, stage){
  const w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) return;
  const apply = look => {
    const a = w / h, square = a > .85 && a < 1.18, plate = !!(look && look.clear && look.dark);
    stage.classList.toggle("sp-plated", plate);
    let pw, ph;
    if (look && look.clear && square && !plate){ pw = ph = 86 }                 // round badge: fill the ring
    else { const D = plate ? 74 : 90, k = Math.sqrt(1 + a*a); pw = D * a / k; ph = D / k }   // corners on a circle of D%
    img.style.width = pw + "%"; img.style.height = ph + "%";
    img.classList.toggle("sp-tile", !(look && look.clear));                    // solid rectangle: round its corners a little
  };
  apply(null);
  const probe = new Image(); probe.crossOrigin = "anonymous";
  probe.onload = () => {
    try {
      const n = 48, c = document.createElement("canvas"); c.width = c.height = n;
      const x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(probe, 0, 0, n, n);
      const d = x.getImageData(0, 0, n, n).data, A = (i, j) => d[(j*n + i)*4 + 3];
      const clear = [A(1,1), A(n-2,1), A(1,n-2), A(n-2,n-2)].every(v => v < 40);
      let solid = 0, light = 0;
      for (let k = 0; k < d.length; k += 4) if (d[k+3] > 128){ solid++; if ((.2126*d[k] + .7152*d[k+1] + .0722*d[k+2]) / 255 > .45) light++ }
      apply({clear, dark: solid > 0 && light / solid < .08});
    } catch(e) {}                                                               // another site's image without CORS
  };
  probe.src = img.src;
}
(function(){
  const root = document.documentElement, AWAY = 10 * 60 * 1000;
  const appMode = ["standalone", "fullscreen", "minimal-ui"].some(m => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone || /[?&]app\b/.test(location.search);
  function play(){
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = document.createElement("div");
    el.className = "splash" + (calm ? " calm" : ""); el.setAttribute("aria-hidden", "true");
    const accent = {FiA: "#00c4b4", F3: "#e3262d"}[CONFIG.org];   // ring, glow and "Stats": teal for FiA, red for F3 (others keep the theme color)
    if (accent) el.style.setProperty("--sp-accent", accent);
    el.innerHTML = `<div class="sp-stage"><div class="sp-glow"></div><svg class="sp-ring" viewBox="0 0 200 200"><circle cx="100" cy="100" r="96"/></svg><div class="sp-plate"></div><img class="sp-logo" alt="" src="${escHTML(CONFIG.logo) || fallbackLogo()}"></div><div class="sp-title">${escHTML(BRAND)}<span>Stats</span></div>`;
    const img = el.querySelector("img"), stage = el.querySelector(".sp-stage");
    img.onerror = () => { img.onerror = null; img.src = fallbackLogo() };
    img.onload = () => fitSplashLogo(img, stage);
    document.body.appendChild(el);
    root.classList.remove("splashing");
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), calm ? 300 : 650) }, calm ? 700 : 2200);
  }
  if (root.classList.contains("splashing")) play();
  if (/[?&]app\b/.test(location.search)){            // tidy the launch marker out of the address
    const u = new URL(location.href); u.searchParams.delete("app");
    history.replaceState(null, "", u.pathname + (u.searchParams.toString() ? "?" + u.searchParams : "") + u.hash);
  }
  if (!appMode) return;
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= AWAY && !document.querySelector(".splash")) play();
  });
})();

(function(){
  // ---- Page tabs
  const nav = document.getElementById("tabs");
  if (nav){
    const page = document.body.dataset.page;
    const TABS = [   // left to right
      ["insights", "gloom-report.html", "Gloom Report", '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
      ["vault", "pax-vault.html", "PAX Vault", '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5v1M12 14.5v1M8.5 12h1M14.5 12h1M3 9h-1M3 15h-1"/>'],
      ["challenge", "challenge.html", "Challenge", '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>'],
      ["downrange", "downrange.html", "Downrange", '<path d="M3 12h13"/><path d="M12 6l6 6-6 6"/><path d="M21 4v16"/>'],
      ["aoquery", "site-query.html", "Site Query", '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'],
      ["wrangler", "q-wrangler.html", "Q Wrangler", '<circle cx="9" cy="8" r="5"/><path d="M13.5 10.5 20 17M14 8h3l3 3M5 21c0-2.5 1.8-4 4-4s4 1.5 4 4"/>'],
      ["kotter", "kotter-corner.html", "Kotter Corner", '<path d="M21 16.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 2.5 5.2 2 2 0 0 1 4.5 3h3a1.5 1.5 0 0 1 1.5 1.3l.6 3-1.9 1.9a14 14 0 0 0 7.1 7.1l1.9-1.9 3 .6a1.5 1.5 0 0 1 1.3 1.5z"/><path d="M20 3l-5 5M15 4v4h4"/>'],
      ["heatmap", "heatmap.html", "Heatmap", '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'],
      ["qsource", "q-source.html", "Q-Source", '<path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/><path d="M18 8h2v12H8"/>'],
      ["versaries", "f3versaries.html", `${CONFIG.org || "F3"}versaries`, '<path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7"/><path d="M5 16c2 1.3 3.5 1.3 5 0s3.5-1.3 5 0 3 1.3 4 0"/><path d="M12 12V8M12 5.5v.01"/>'],
      ["settings", "settings.html", "Settings", '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>']
    ];
    nav.innerHTML = TABS.filter(([k]) => (k !== "qsource" || HAS_QSOURCE_PAGE) && (k !== "challenge" || HAS_CHALLENGE) && (k !== "downrange" || HAS_DOWNRANGE)).map(([k,href,label,icon]) => `<a href="${href}"${k===page ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>${label}</a>`).join("");
    const curTab = nav.querySelector('[aria-current="page"]');   // on narrow screens the tabs scroll sideways: show the current one
    if (curTab && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = curTab.offsetLeft - (nav.clientWidth - curTab.offsetWidth) / 2;
  }

  // ---- Branding: org + region name, logo, website
  document.querySelectorAll("[data-brand]").forEach(el => el.textContent = BRAND);
  document.querySelectorAll(".brand").forEach(a => {
    a.href = CONFIG.website || "#"; a.setAttribute("aria-label", `${BRAND} home`);
    const img = a.querySelector("img"); if (!img) return;
    img.alt = `${BRAND} logo`;
    img.onerror = () => { img.onerror = null; img.src = fallbackLogo() };   // never another region's logo
    img.src = themeLogo() || fallbackLogo();
  });
  // Light mode shows LIGHT_THEME_LOGO when it's set: follow the theme switch and the system setting
  const swapLogos = () => document.querySelectorAll(".brand img").forEach(img => { const u = themeLogo(); if (u && !img.src.endsWith(u)) img.src = u });
  new MutationObserver(swapLogos).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme"]});
  try { matchMedia("(prefers-color-scheme: light)").addEventListener("change", swapLogos) } catch(e) {}
  if (document.body.dataset.title) document.title = pageTitle(document.body.dataset.title);

  // ---- Share: a link to this page exactly as shown (range, comparison, PAX, AO… are all in the address)
  // Share button: top right of the header
  const SHARE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>`;
  const toast = text => {
    let t = document.querySelector(".pg-send-note"); if (!t){ t = document.createElement("div"); t.className = "pg-send-note"; t.setAttribute("role", "status"); document.body.appendChild(t) }
    t.textContent = text; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2200);
  };
  async function sharePage(){
    const url = location.href, title = document.title;
    const phone = matchMedia("(pointer: coarse)").matches;
    if (phone && navigator.share){ try { await navigator.share({title, url}); return } catch(e) { if (e && e.name === "AbortError") return } }
    try { await navigator.clipboard.writeText(url); toast("Link copied: it opens this page as shown") }
    catch(e) { prompt("Copy this link:", url) }
  }
  const head = document.querySelector(".wrap > header");
  if (head && !SETUP_NEEDED){
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "pg-send"; btn.setAttribute("aria-label", "Share a link to this page as shown");
    btn.innerHTML = `${SHARE_ICON}<span>Share</span>`;
    head.appendChild(btn);
    btn.addEventListener("click", sharePage);
  }

  // ---- FiA: the notes at the bottom of the pages don't mention Q-Source
  if (!SHOW_QSOURCE) document.querySelectorAll(".notes").forEach(n => {
    n.textContent = n.textContent.replace(", so Q-Source rows are left out,", ",").replace("Q-Source rows are left out, and ", "and ")
      .replace(" AOs marked Q-Source-only on the Sites tab are left out.", "").replace(", Q Source and AOs", " and AOs");
  });

  // ---- Not set up yet: explain which repository variables to set, instead of the stats
  if (SETUP_NEEDED) showSetup();

  // ---- Footer: theme switch + version
  const foot = document.getElementById("foot"); if (!foot) return;
  const ICON = {
    light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    system:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'};
  const opts = [["light","Light"],["dark","Dark"],["system","System"]];
  foot.innerHTML = `<div class="theme" id="theme" role="radiogroup" aria-label="Color theme">${opts.map(([k,l]) => `<button type="button" role="radio" data-theme="${k}" aria-checked="false">${ICON[k]}${l}</button>`).join("")}</div><p class="notes version">v${APP_VERSION} · build ${APP_BUILD}</p>`;
  const themeEl = document.getElementById("theme"), root = document.documentElement;
  function show(){ const cur = root.dataset.theme || "system"; themeEl.querySelectorAll("button").forEach(b => b.setAttribute("aria-checked", b.dataset.theme === cur)) }
  themeEl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const t = b.dataset.theme;
    if (t === "system") delete root.dataset.theme; else root.dataset.theme = t;
    try { t === "system" ? localStorage.removeItem("hm-theme") : localStorage.setItem("hm-theme", t) } catch(e) {}
    show(); document.dispatchEvent(new CustomEvent("themechange")) });
  themeEl.addEventListener("keydown", e => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; const bs = [...themeEl.querySelectorAll("button")], i = bs.findIndex(b => b.getAttribute("aria-checked") === "true"), n = bs[(i + (e.key === "ArrowRight" ? 1 : 2)) % 3]; n.click(); n.focus(); e.preventDefault() });
  show();
})();

// ---- Tooltips: any element with data-tip. Hover on desktop, tap on phones, focus for keyboards.
(function(){
  const tip = document.createElement("div"); tip.id = "tip"; tip.setAttribute("role", "tooltip"); document.body.appendChild(tip);
  let pinned = null;
  function place(x, y){
    const r = tip.getBoundingClientRect();
    let left = x + 12, top = y - r.height - 10;
    if (left + r.width > innerWidth - 8) left = Math.max(8, x - r.width - 12);
    if (top < 8) top = y + 18;
    tip.style.left = Math.max(8, Math.min(left, innerWidth - r.width - 8)) + "px"; tip.style.top = top + "px";
  }
  function show(el, x, y){
    document.querySelectorAll(".bar.on").forEach(b => b !== el && b.classList.remove("on"));
    el.classList.add("on"); tip.textContent = el.dataset.tip; tip.classList.add("on"); place(x, y);
  }
  function hide(){ tip.classList.remove("on"); pinned = null; document.querySelectorAll(".bar.on").forEach(b => b.classList.remove("on")) }
  const target = e => e.target.closest && e.target.closest("[data-tip]");
  document.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const el = target(e); if (el) show(el, e.clientX, e.clientY); else if (!pinned) hide() });
  document.addEventListener("pointerdown", e => { const el = target(e); if (el){ pinned = el; show(el, e.clientX, e.clientY) } else hide() });
  document.addEventListener("focusin", e => { const el = target(e); if (el && el.matches(".info")){ const r = el.getBoundingClientRect(); pinned = el; show(el, r.right, r.top) } });
  document.addEventListener("focusout", e => { if (target(e) === pinned) hide() });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hide() });
  addEventListener("scroll", hide, {passive:true});
})();

// ---- Download a picture of a section: a ⤓ button at the top right of every
// panel, the summary cards and the heatmap grid saves a PNG of what's on screen
// (scrolling tables shown in full), with a caption naming the page and range.
(function(){
  if (document.body.dataset.page === "settings") return;
  const SEL = ".panel, .kpis, .heat-sec";
  const LIB = "https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js";
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  let lib = null;
  const loadLib = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement("script"); s.src = LIB; s.onload = () => ok(window.htmlToImage); s.onerror = () => { lib = null; no(new Error("Couldn't load the image tool")) }; document.head.appendChild(s) }));
  // The site's Google fonts, embedded as data so the picture uses them (Latin characters only, to keep it light)
  let fontCSS = null;
  const toData = url => fetch(url).then(r => r.blob()).then(b => new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b) }));
  function fonts(){
    if (fontCSS) return fontCSS;
    const link = document.querySelector('link[href*="fonts.googleapis.com/css"]');
    return fontCSS = (link ? fetch(link.href).then(r => r.text()) : Promise.resolve("")).then(async css => {
      const blocks = css.split(/(?=\/\* [\w-]+ \*\/)/).filter(b => /^\/\* latin \*\//.test(b));
      return (await Promise.all(blocks.map(async b => { const m = /url\(([^)]+)\)/.exec(b); return m ? b.replace(m[1], await toData(m[1].replace(/["']/g, ""))) : b }))).join("\n");
    }).catch(() => "");
  }
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const titleOf = el => { const h = el.querySelector("h2"); return h ? h.textContent.trim() : el.classList.contains("kpis") ? "Summary" : el.classList.contains("heat-sec") ? "Heatmap" : "Section" };
  function add(){
    document.querySelectorAll(SEL).forEach(el => {
      if (el.querySelector(":scope > .snap") || el.closest(".snapping")) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "snap"; b.innerHTML = ICON;
      b.setAttribute("aria-label", `Download a picture of ${titleOf(el)}`); b.title = "Download a picture of this section";
      el.classList.add("has-snap"); el.appendChild(b);
    });
  }
  async function snap(el, btn){
    btn.disabled = true; btn.classList.add("busy");
    const cap = document.createElement("div"); cap.className = "snap-cap";
    const txt = s => (document.querySelector(s) || {}).textContent || "";
    const subjEl = [document.getElementById("paxName"), document.getElementById("aoName")].find(e => e && e.firstChild && !e.closest("[hidden]"));
    const subject = subjEl ? subjEl.firstChild.textContent : "", label = txt(".pick-label").trim(), span = txt(".pick-btn .range").trim();
    const [dates, vs] = span.split(" · ").map(x => x.trim());        // "Oct 1 – Oct 31, 2026" · "vs the month before"
    cap.textContent = [BRAND, document.body.dataset.title, subject.trim(), label && (dates ? `${label} (${dates})` : label), vs].filter(Boolean).join(" · ");
    const old = el.getAttribute("style") || "", freed = [];
    try {
      const [h2i, fontEmbedCSS] = await Promise.all([loadLib(), fonts()]);
      el.classList.add("snapping"); el.appendChild(cap);
      // any box with a height limit (e.g. a long table or list that scrolls) shows in full, so the footer lands at the bottom
      for (const n of el.querySelectorAll("*")){ const cs = getComputedStyle(n);
        if (cs.maxHeight !== "none" && n.scrollHeight > n.clientHeight + 1){ freed.push([n, n.getAttribute("style")]); n.style.maxHeight = "none"; n.style.overflow = "visible" } }
      // let scrolling tables and lists show in full
      const inner = [...el.querySelectorAll(".tbl-wrap, .cal-wrap, .list, .grid-wrap")];
      const wide = Math.max(el.scrollWidth, ...inner.map(i => i.scrollWidth + el.clientWidth - i.clientWidth));
      el.style.width = wide + "px"; el.style.maxWidth = "none";
      const bg = getComputedStyle(el).backgroundColor, page = getComputedStyle(document.body).backgroundColor;
      const opts = {pixelRatio: 2, fontEmbedCSS, backgroundColor: bg && bg !== "rgba(0, 0, 0, 0)" ? bg : page, width: el.scrollWidth, height: el.scrollHeight,
        filter: n => !(n.classList && (n.classList.contains("snap") || n.classList.contains("info")))};
      let url;
      try { url = await h2i.toPng(el, opts) } catch(e) { url = await h2i.toPng(el, {...opts, skipFonts: true}) }
      const a = document.createElement("a"), d = new Date();
      a.href = url; a.download = `${slug(document.body.dataset.title || "stats")}-${slug(titleOf(el))}-${d.toISOString().slice(0,10)}.png`;
      document.body.appendChild(a); a.click(); a.remove();
    } catch(e) {
      alert("Sorry, the picture couldn't be made: " + e.message);
    } finally {
      for (const [n, st] of freed) st == null ? n.removeAttribute("style") : n.setAttribute("style", st);
      cap.remove(); el.classList.remove("snapping"); el.setAttribute("style", old); if (!old) el.removeAttribute("style");
      btn.disabled = false; btn.classList.remove("busy");
    }
  }
  document.addEventListener("click", e => { const b = e.target.closest("button.snap"); if (b) snap(b.parentElement, b) });
  add();
  new MutationObserver(add).observe(document.body, {childList: true, subtree: true});
})();

// ---- Installable app: service worker, app icon/name from the region settings, and an "Install app" button
(function(){
  // No service worker (like the Rocket app): while one was installing on a first visit, Android
  // Chrome hadn't finished reading the manifest and offered a plain shortcut-style install with a
  // white-plated icon. Remove any helper and saved copies left from earlier versions.
  if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
  if (window.caches) caches.keys().then(ks => ks.filter(k => /^stats-build-/.test(k)).forEach(k => caches.delete(k))).catch(() => {});

  // Make sure the app links are in the page, even if a phone shows an older cached copy of it
  // (GitHub Pages ignores ?v=, so the newest script can run on an old page that lacks them).
  for (const [rel, href, extra] of [["manifest", "/manifest.webmanifest"], ["apple-touch-icon", "/icons/apple-touch-icon.png", {sizes: "180x180", type: "image/png"}]]){
    if (document.querySelector(`link[rel="${rel}"]`)) continue;
    const l = document.createElement("link"); l.rel = rel; l.href = href; Object.assign(l, extra || {}); document.head.appendChild(l);
  }
  // The app's name and icons always come from the real manifest.webmanifest file (site-wide).
  // Don't swap it for a browser-made one: Android Chrome ignores that and installs a plain
  // shortcut-style app with a white-plated icon. To change the app icon for everyone, replace
  // icons/app-*.png and icons/apple-touch-icon.png (solid squares, logo on its own background).

  // "Install app" button in the footer, always shown outside the installed app. When Chrome/Edge has
  // its install prompt ready, tapping opens it; otherwise a short how-to for this device.
  const foot = document.getElementById("foot");
  if (!foot || matchMedia("(display-mode: standalone)").matches) return;
  let ask = null;
  const b = document.createElement("button");
  b.type = "button"; b.className = "install";
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v7M9 11l3 3 3-3"/></svg>Install app';
  foot.insertBefore(b, foot.querySelector(".version"));
  let askedAt = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; askedAt = Math.round(performance.now()) });
  addEventListener("appinstalled", () => { b.hidden = true; ask = null });
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua), samsung = /SamsungBrowser/.test(ua), firefox = /Firefox|FxiOS/.test(ua), edge = /Edg\//.test(ua);
  function steps(){
    if (ios) return /CriOS|FxiOS|EdgiOS/.test(ua)
      ? ["Tap the <b>Share</b> button (the square with an arrow).", "Choose <b>Add to Home Screen</b>, then <b>Add</b>.", "If you don't see it, open this page in <b>Safari</b> and do the same."]
      : ["Tap the <b>Share</b> button (the square with an arrow) at the bottom of Safari.", "Scroll down and choose <b>Add to Home Screen</b>.", "Tap <b>Add</b>. The app opens from your home screen."];
    if (samsung) return ["Tap the <b>menu</b> (☰) at the bottom right.", "Choose <b>Add page to</b> → <b>Home screen</b>."];
    if (android && firefox) return ["Tap the <b>⋮ menu</b>.", "Choose <b>Add app to Home screen</b> (or <b>Install</b>)."];
    if (android) return ["Tap Chrome's <b>⋮ menu</b> (top right).", "Choose <b>Install and create shortcut</b> (on some phones <b>Install app</b> or <b>Add to Home screen</b>), then pick <b>Install</b>, not <b>Create shortcut</b>. A shortcut gets a small icon and opens in Chrome.", "<b>Stats</b> appears in your app drawer and on your home screen. If Chrome says it's <b>already installed</b>, open it from the app drawer."];
    if (edge) return ["Click the <b>App available</b> icon in the address bar, or open the <b>… menu</b> → <b>Apps</b> → <b>Install this site as an app</b>."];
    return ["Click the <b>install</b> icon at the right end of the address bar, or open Chrome's <b>⋮ menu</b> → <b>Cast, save and share</b> → <b>Install page as app</b>.", "Safari on a Mac: <b>File</b> → <b>Add to Dock</b>."];
  }
  let dlg = null;
  function howTo(){
    if (!dlg){
      dlg = document.createElement("dialog"); dlg.className = "install-help"; dlg.setAttribute("aria-labelledby", "installTitle");
      document.body.appendChild(dlg);
      dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close() });
    }
    dlg.innerHTML = `<div class="ih-in"><h2 id="installTitle">Install ${escHTML(CONFIG.app || "the app")}</h2><ol>${steps().map(s => `<li>${s}</li>`).join("")}</ol><p class="ih-note">It opens full-screen like an app, with the region logo as its icon.</p><details class="ih-diag" open><summary>What Chrome sees (send a screenshot if installing goes wrong)</summary><ul id="ihDiag"><li>Checking…</li></ul></details><div class="ih-act"><button type="button" class="install" data-close>Got it</button></div></div>`;
    diagnose();
    dlg.showModal();
  }
  // Install diagnostics: what this browser reports, to compare with a working app
  async function diagnose(){
    const out = [], row = (ok, label, detail) => out.push(`<li class="${ok === true ? "ok" : ok === false ? "no" : ""}">${label}${detail ? ` <span>${escHTML(detail)}</span>` : ""}</li>`);
    const v = (/Chrome\/([\d.]+)/.exec(navigator.userAgent) || [])[1];
    row(null, "Browser", (v ? "Chrome " + v : navigator.userAgent.slice(0, 60)) + (/Android/.test(navigator.userAgent) ? " · Android" : ""));
    row(!!ask, "Chrome says it can install", ask ? `yes (after ${askedAt} ms)` : "not yet");
    const link = document.querySelector('link[rel="manifest"]');
    row(!!link, "Manifest link on the page", link ? link.getAttribute("href") : "missing");
    let man = null;
    try { const r = await fetch(link.href, {cache: "no-store"}); man = await r.json(); row(r.ok, "Manifest loads", `${r.status} ${r.headers.get("content-type") || ""}`) } catch(e) { row(false, "Manifest loads", e.message) }
    if (man){
      row(!!(man.name && man.start_url && man.display), "Manifest fields", `name "${man.name}", start ${man.start_url}, id ${man.id}, ${man.display}`);
      for (const ic of man.icons || []){
        const ok = await new Promise(res => { const im = new Image(); im.onload = () => res(`${im.naturalWidth}x${im.naturalHeight}`); im.onerror = () => res(false); im.src = new URL(ic.src, link.href).href });
        row(!!ok, `Icon ${ic.purpose}`, `${ic.src} ${ok || "failed"}`);
      }
    }
    row(null, "Display mode", ["standalone", "minimal-ui", "fullscreen", "browser"].find(m => matchMedia(`(display-mode: ${m})`).matches) || "?");
    row(null, "Service workers", "serviceWorker" in navigator ? String((await navigator.serviceWorker.getRegistrations().catch(() => [])).length) : "n/a");
    const pageBuild = (document.querySelector('meta[name="stats-build"]') || {}).content;
    row(pageBuild == APP_BUILD, "Page build", `${location.pathname} · page ${pageBuild || "old (no build marker)"} · script ${APP_BUILD}`);
    row(window.__manifestInPage === true, "Manifest link in the page as delivered", window.__manifestInPage === true ? "yes" : "no: added by the script");
    const el = document.getElementById("ihDiag"); if (el) el.innerHTML = out.join("");
  }
  b.addEventListener("click", async () => {
    if (ask){ ask.prompt(); const r = await ask.userChoice.catch(() => null); ask = null; if (r && r.outcome === "accepted") b.hidden = true; return }
    howTo();
  });
})();

// ---- Card details: tap a number card for a bigger chart, a plain description and the breakdown behind it ----
// FiA regions are women: swap "man/men/guys" in descriptions and other plain text
function forOrg(s){
  if (typeof CONFIG === "undefined" || !CONFIG || CONFIG.org !== "FiA") return s;
  const swap = {man:"woman", men:"women", guy:"woman", guys:"women", Man:"Woman", Men:"Women", Guy:"Woman", Guys:"Women"};
  return String(s).replace(/\b(man|men|guys?|Man|Men|Guys?)\b/g, w => swap[w]);
}
const kdCard = (k, label, value) => ` data-k="${escHTML(k)}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${escHTML(label)}: ${escHTML(value)}. Show details"`;
const kdPct = (x, y) => y ? Math.round(x / y * 100) + "%" : "–";
const kdSec = (title, sub, body) => `<section class="kd-sec"><h3>${title}</h3>${sub ? `<p class="sub">${forOrg(sub)}</p>` : ""}${body}</section>`;
// a scrolling table: cols = [[label, value fn, "l" for left-aligned]]
function kdTable(cols, rows, empty = "Nothing in this range."){
  if (!rows.length) return `<p class="empty">${empty}</p>`;
  return `<div class="kd-tbl"><table class="t"><thead><tr>${cols.map(([l,,a]) => `<th${a ? ` class="${a}"` : ""}>${l}</th>`).join("")}</tr></thead><tbody>${
    rows.map(r => `<tr>${cols.map(([, f, a]) => `<td${a ? ` class="${a}"` : ""}>${f(r)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
let KD = null;
function kdDialog(){
  if (KD) return KD;
  KD = document.createElement("dialog");
  KD.className = "kd"; KD.setAttribute("aria-labelledby", "kdTitle");
  KD.innerHTML = `<div class="kd-in"><div class="kd-head"><div><h2 id="kdTitle"></h2><p class="kd-range" id="kdRange"></p></div><button type="button" class="kd-x" aria-label="Close">✕</button></div>
  <p class="kd-desc" id="kdDesc"></p>
  <div class="kd-num"><b id="kdVal"></b><small id="kdChange"></small></div>
  <div class="kd-chart"><div class="cols" id="kdCols"></div><div class="xlab" id="kdX"></div></div>
  <div class="kd-secs" id="kdSecs"></div></div>`;
  document.body.appendChild(KD);
  KD.querySelector(".kd-x").addEventListener("click", () => KD.close());
  KD.addEventListener("click", e => { if (e.target === KD) KD.close() });   // tap outside the panel
  KD.addEventListener("click", e => { if (e.target.closest("button[data-pax], button[data-ao]")) KD.close() });   // a name that opens something on the page
  return KD;
}
// o = {title, range, desc, value, change (html), bars: {rows:[{label, full, v}], f, name} or null, secs (html)}
function kdOpen(o){
  const d = kdDialog(), q = id => d.querySelector("#" + id);
  q("kdTitle").textContent = o.title;
  q("kdRange").textContent = o.range || "";
  q("kdDesc").textContent = forOrg(o.desc || ""); q("kdDesc").hidden = !o.desc;
  q("kdVal").textContent = o.value;
  q("kdChange").innerHTML = o.change || "";
  const bars = o.bars && o.bars.rows.length > 1 ? o.bars : null;
  d.querySelector(".kd-chart").hidden = !bars;
  if (bars){
    const f = bars.f || (v => v.toLocaleString("en-US")), vals = bars.rows.map(r => r.v);
    const top = Math.max(1e-9, ...vals.map(v => v || 0)), s = Math.pow(10, Math.floor(Math.log10(top)));
    const max = top <= 4 && Number.isInteger(top) ? 4 : [1,2,2.5,5,10].map(m => m * s).find(m => m >= top);
    const gl = max >= 10 || Number.isInteger(max / 2) ? Math.round : v => +v.toFixed(1);
    q("kdCols").innerHTML = [max, max/2].map(v => `<div class="gl" style="bottom:${v/max*100}%"><span>${gl(v).toLocaleString("en-US")}</span></div>`).join("")
      + bars.rows.map(r => `<div class="bar" data-tip="${escHTML(r.full)}\n${escHTML(bars.name || o.title)}: ${r.v == null ? "–" : f(r.v)}"><i style="height:${(r.v || 0) / max * 100}%"></i></div>`).join("");
    const every = Math.ceil(bars.rows.length / (innerWidth < 600 ? 4 : 8));
    q("kdX").innerHTML = bars.rows.map((r, i) => `<span>${i % every === 0 ? escHTML(r.label) : ""}</span>`).join("");
  }
  q("kdSecs").innerHTML = o.secs || "";
  d.showModal(); d.querySelector(".kd-x").focus();
}
// open(k) when a [data-k] card inside el is tapped, or Enter / Space on it (not the ⓘ, links or buttons inside)
function kdBind(el, open){
  el.addEventListener("click", e => { if (e.target.closest(".info, .snap, a, button")) return; const c = e.target.closest("[data-k]"); if (c && el.contains(c)) open(c.dataset.k) });
  el.addEventListener("keydown", e => { if (e.key !== "Enter" && e.key !== " ") return; const c = e.target.closest("[data-k]"); if (!c || e.target !== c) return; e.preventDefault(); open(c.dataset.k) });
}
// chart buckets for a..b (day numbers): weeks (Mon–Sun) up to ~7 months, months past that
function kdBuckets(a, b){
  const D = t => new Date(t * 864e5), sh = t => `${MON[D(t).getUTCMonth()].slice(0,3)} ${D(t).getUTCDate()}`, out = [];
  if (b - a > 210){
    for (let y = D(a).getUTCFullYear(), m = D(a).getUTCMonth(); y*12 + m <= D(b).getUTCFullYear()*12 + D(b).getUTCMonth(); m === 11 ? (y++, m = 0) : m++){
      const s = Math.max(a, Date.UTC(y, m, 1) / 864e5), e = Math.min(b, Date.UTC(y, m + 1, 0) / 864e5);
      out.push({a: s, b: e, label: `${MON[m].slice(0,3)} ${String(y).slice(2)}`, full: `${MON[m]} ${y}`});
    }
    return {unit: "month", rows: out};
  }
  for (let t = a - ((D(a).getUTCDay() + 6) % 7); t <= b; t += 7){ const s = Math.max(t, a), e = Math.min(t + 6, b);
    out.push({a: s, b: e, label: sh(s), full: `Week of ${sh(s)} – ${sh(e)}, ${D(e).getUTCFullYear()}`}) }
  return {unit: "week", rows: out};
}
// Downrange entries (data.js fromRows .downrange) for one PAX, newest first: date, status, where and what
function drWhat(r){ return [r.q ? "Q'd" : r.post ? "Posted" : "", r.qqsource ? "Q'd Q-Source" : r.qsource ? "Q-Source" : ""].filter(Boolean) }
function drTable(list, empty){
  const D = t => new Date(t * 864e5), f = r => { const t = Date.UTC(r.y, r.m - 1, r.d) / 864e5; return `${DOW[D(t).getUTCDay()]} ${MON[r.m - 1].slice(0,3)} ${r.d}, ${r.y}` };
  const rows = list.slice().sort((a, b) => b.y - a.y || b.m - a.m || b.d - a.d);
  if (!rows.length) return `<p class="empty">${empty || "No downrange entries yet."}</p>`;
  return `<ul class="dr-l">${rows.map(r => `<li${r.verified ? ' class="ok"' : ""}><div class="dr-top"><b>${f(r)}</b>${r.verified ? `<span class="dr-ok">✓ Verified</span>` : `<span class="dr-wait">${r.sent ? "Just sent · pending" : "Pending"}</span>`}</div>
    <div class="dr-loc">${escHTML(r.location || "–")}</div><div class="dr-what">${drWhat(r).map(w => `<span class="dr-tag">${w}</span>`).join("")}</div></li>`).join("")}</ul>`;
}
// "This month · Dec 1 – Dec 11, 2026", with both years when the range crosses one
function kdRange(r){
  const D = t => new Date(t * 864e5), f = (t, y) => `${MON[D(t).getUTCMonth()].slice(0,3)} ${D(t).getUTCDate()}${y ? ", " + D(t).getUTCFullYear() : ""}`;
  const span = `${f(r.a, D(r.a).getUTCFullYear() !== D(r.b).getUTCFullYear())} – ${f(r.b, true)}`;
  return r.label === "Custom" ? span : `${r.label} · ${span}`;
}
