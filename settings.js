// Settings page: the region's settings, read only (from the GitHub repository variables,
// written into site-config.js by scripts/build.py), and theme colors (per device).
const $ = id => document.getElementById(id);

// ---- Theme colors
function drawSwatches(){
  const c = paletteChoice(), active = activePalette(c);
  for (const [group, el] of [["Everyday", $("swEveryday")], ["Holiday", $("swHoliday")]]){
    el.innerHTML = PALETTES.filter(p => p.group === group).map(p =>
      `<button type="button" class="sw sw-${p.k}" role="radio" data-k="${p.k}" aria-checked="${p.k === c.palette}">
        <span class="ramp4" aria-hidden="true" title="Heatmap shades and the ideal-range ring"><i></i><i></i><i></i><i></i><b></b></span>
        <span class="mini" aria-hidden="true" title="Chart bar colors">${[5,8,6,9,4,7,10,6].map(h => `<i style="height:${h*10}%"></i>`).join("")}</span>
        <span class="nm">${escHTML(p.label)}</span>${p.emoji ? `<span class="em" aria-hidden="true">${p.emoji}</span>` : ""}${p.when ? `<span class="wh">${escHTML(p.when)}</span>` : ""}
      </button>`).join("");
  }
  $("autoHoliday").checked = c.auto;
  const cur = PALETTES.find(p => p.k === active);
  $("palMsg").textContent = c.auto && active !== c.palette ? `${cur.emoji || ""} ${cur.label} colors are on for the holiday; ${PALETTES.find(p => p.k === c.palette).label} comes back afterwards.` : "";
}
function savePalette(c){
  try { localStorage.setItem("hm-palette", JSON.stringify(c)) } catch(e) {}
  applyPalette(); drawSwatches();
}
// Picking a swatch always shows it straight away. If a holiday was taking over (Automatic holiday
// colors on, during a holiday), the pick wins: automatic colors switch off and the note says so.
document.addEventListener("click", e => {
  const b = e.target.closest(".sw[data-k]"); if (!b) return;
  const c = paletteChoice(), overridden = c.auto && activePalette({...c, palette: b.dataset.k}) !== b.dataset.k;
  savePalette({palette: b.dataset.k, auto: overridden ? false : c.auto});
  if (overridden) $("palMsg").textContent = `Automatic holiday colors are now off, so ${PALETTES.find(p => p.k === b.dataset.k).label} shows. Tick it again to go back to switching automatically.`;
});
$("themeColors").addEventListener("keydown", e => {
  const b = e.target.closest(".sw[data-k]"); if (!b || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
  const all = [...document.querySelectorAll(".sw[data-k]")], i = all.indexOf(b), n = all[(i + (/Right|Down/.test(e.key) ? 1 : all.length - 1)) % all.length];
  n.click(); document.querySelector(`.sw[data-k="${n.dataset.k}"]`).focus(); e.preventDefault();
});
$("autoHoliday").addEventListener("change", () => savePalette({...paletteChoice(), auto: $("autoHoliday").checked}));
drawSwatches();

// ---- Region settings (read only), labelled with the repository variable each comes from
function regionSettings(){
  const c = CONFIG, e = escHTML, none = `<span class="muted">not set</span>`;
  const link = u => u ? `<a href="${e(u)}" target="_blank" rel="noopener">${e(u)}</a>` : none;
  const map = obj => `<div class="map">${Object.entries(obj).map(([k,v]) => `<span>${e(k)}</span><span>${v ? e(v) : none}</span>`).join("")}</div>`;
  const tabs = ["master", "sites", "roster"].concat(c.challenges.some(challengeHasEvents) ? ["tower"] : [], c.previous ? ["previous"] : []);
  const cols = tabs.map(t => {
    const fields = {...c.cols[t]}; if (t === "sites" && !c.challenge) delete fields.challenge;
    if (t === "master" && !c.downrange){ delete fields.drLocation; delete fields.drVerified }   // only with DOWNRANGE
    if (t === "tower" && !c.challenges.some(x => x.events3)) delete fields.events3;   // only with a 3rd F goal
    if (!SHOW_QSOURCE) for (const f of QSOURCE_COLS[t] || []) delete fields[f];   // FiA: no Q-Source
    return `<div><b>${e(c.tabs[t] || t)}</b> <span class="muted">(${t})</span>${map(fields)}</div>`;
  }).join("");
  const ch = c.challenge
    ? `<div class="grp">${c.challenges.map(x => `<div><b>${e(x.name)}</b> <span class="muted">(${{on: "running now", before: "not started", over: "ended"}[challengePhase(x)]})</span>${
        map({start: x.start, end: x.end, ...Object.fromEntries(CHALLENGE_GOALS.filter(k => x[k]).map(k => [k, String(x[k])])),
          ...(challengeHasEvents(x) ? {tab: x.tab} : {}), ...(x.siteVisits || x.siteQs ? {sites: x.sites.join(", ") || `${c.cols.sites.challenge || "Challenge"} = Y on ${c.tabs.sites}`} : {})})}</div>`).join("")}</div>`
    : `<span class="muted">Not set, so the challenge sections are hidden.</span>`;
  const rows = [
    ["ORG", e(c.org) || none],
    ["REGION", e(c.region) || none],
    ["WEBSITE", link(c.website)],
    ["LOGO_URL", c.logoSource ? (/^https?:\/\//.test(c.logoSource) ? link(c.logoSource) : e(c.logoSource)) : none],
    ["LIGHT_THEME_LOGO", c.logoLightSource ? (/^https?:\/\//.test(c.logoLightSource) ? link(c.logoLightSource) : e(c.logoLightSource)) : `<span class="muted">Not set, so ${c.logoSource ? "LOGO_URL" : "the logo"} shows in light mode too.</span>`],
    ["APP_NAME", e(c.app) || none],
    ["SHEET", link(c.sheet)],
    ["TABS", map(Object.fromEntries(tabs.map(t => [t, c.tabs[t]])))],
    ["COLUMNS", `<div class="grp">${cols}</div>`],
    ["CHALLENGE", ch],
    ["DOWNRANGE", c.downrange ? map(c.downrange) : `<span class="muted">Not set, so there's no Downrange page.</span>`],
    ["PREVIOUS_REGION", c.previous ? link(c.previous) : `<span class="muted">Not set, so ${e(c.org || "F3")}versaries use the Roster's Date Named and FNG posts here.</span>`]
  ];
  $("ro").innerHTML = rows.map(([k,v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  $("brandPrev").textContent = BRAND || "Not set up yet";
  $("appPrev").textContent = c.app ? `App name: ${c.app}` : "";
  $("logoPrev").onerror = () => { $("logoPrev").onerror = null; $("logoPrev").src = fallbackLogo() };
  $("logoPrev").src = themeLogo() || fallbackLogo();
}
regionSettings();
