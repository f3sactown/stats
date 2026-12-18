// Settings: reads site-config.js (written by scripts/build.py from the repository variables),
// checks what's required, and gives every page the same CONFIG.
// What each configurable column means (used by the Settings page and the ⓘ explanations).
const FIELD_INFO = {
  master: { label: "Workout data", fields: {
    date: "Date of the workout", ao: "AO (workout site) name", pax: "PAX name", fng: "Marks a PAX's first post (1)",
    post: "Marks a counted post (1)", q: "Marks the Q (1)", qsource: "Marks a Q-Source post (1), left out", qqsource: "Marks the Q-Source Q (1), left out",
    drLocation: "Where a downrange post was (with DOWNRANGE)", drVerified: "Downrange entry verified: Yes / True (with DOWNRANGE)" } },
  sites: { label: "Sites", fields: {
    ao: "AO name (matches workout data)", day: "Day of the week", city: "City", qsource: "AO also hosts Q-Source",
    qsourceOnly: "AO is Q-Source only (left out)", retired: "AO is retired", challenge: "AO is a Tower Challenge site (Y)" } },
  roster: { label: "Roster", fields: {
    name: "PAX name (matches workout data)", joined: "Date joined", region: "Home region", named: "Date named: their F3versary (optional)" } },
  tower: { label: "Tower Challenge", fields: {
    name: "PAX name (matches workout data)", events: "Number of qualifying 1st F events" } },
  previous: { label: "Previous region", fields: {
    date: "Date of the workout", pax: "PAX name (matches workout data)" } }
};

// ---- Site settings: no defaults. Everything comes from the repository variables
// (scripts/build.py writes them into site-config.js when the site is published).
// If a required one is missing or wrong, every page explains what to set instead of loading data.
const TAB_KEYS = Object.keys(FIELD_INFO);                                     // master, sites, roster, tower, previous
const DOWNRANGE_KEYS = ["url", "email", "ao", "start"];   // DOWNRANGE: the sheet's web app link, where photos go, the AO name written, and (optional) the first date entries are taken
const CHALLENGE_KEYS = ["name", "year", "posts", "siteVisits", "qs", "qsourceQs", "qsource", "events"];
// Q-Source fields: FiA regions don't use Q-Source, so these are optional there and never shown
const QSOURCE_COLS = {master: ["qsource", "qqsource"], sites: ["qsource", "qsourceOnly"]}, QSOURCE_GOALS = ["qsource", "qsourceQs"];
const isQsourceCol = (t, f) => (QSOURCE_COLS[t] || []).includes(f);
const usesQsource = cfg => cfg.org !== "FiA";
const str = v => typeof v === "string" ? v.trim() : "";
// The settings in a fixed shape (empty where not set), so the pages never trip over a missing field
function normalizeConfig(raw){
  raw = raw && typeof raw === "object" ? raw : {};
  const cfg = {org: str(raw.org), region: str(raw.region), website: str(raw.website), logo: str(raw.logo), logoSource: str(raw.logoSource), logoLight: str(raw.logoLight), logoLightSource: str(raw.logoLightSource), sheet: str(raw.sheet), app: str(raw.app), previous: str(raw.previous),
    downrange: raw.downrange && typeof raw.downrange === "object" ? Object.fromEntries(DOWNRANGE_KEYS.map(k => [k, str(raw.downrange[k])])) : null,
    tabs: {}, cols: {}, challenge: !!(raw.tower && typeof raw.tower === "object"), tower: {}, problems: Array.isArray(raw.problems) ? raw.problems : []};
  for (const t of TAB_KEYS){
    cfg.tabs[t] = str((raw.tabs || {})[t]); cfg.cols[t] = {};
    for (const f of Object.keys(FIELD_INFO[t].fields)) cfg.cols[t][f] = str(((raw.cols || {})[t] || {})[f]);
  }
  const tw = cfg.challenge ? raw.tower : {};
  // without CHALLENGE the goals are 0 (the challenge is hidden); with it, a missing goal is null and listed as a problem
  for (const k of CHALLENGE_KEYS) cfg.tower[k] = k === "name" ? str(tw[k]) : (Number.isFinite(Number(tw[k])) && tw[k] !== "" && tw[k] != null ? Math.round(Number(tw[k])) : cfg.challenge ? null : 0);
  if (!usesQsource(cfg)) for (const k of QSOURCE_GOALS) cfg.tower[k] = 0;   // FiA: no Q-Source goals
  return cfg;
}
// What's missing or wrong, as {name: variable, why}
function configProblems(cfg){
  const out = cfg.problems.map(p => ({name: p.name, why: p.why}));
  const need = (name, ok, why) => { if (!ok && !out.some(p => p.name === name)) out.push({name, why}) };
  need("SHEET", cfg.sheet, "missing");
  need("SHEET", !cfg.sheet || sheetIdOf(cfg.sheet), "isn't a Google Sheet link or ID");
  need("ORG", cfg.org, "missing");
  need("ORG", !cfg.org || cfg.org === "F3" || cfg.org === "FiA", "must be F3 or FiA");
  need("REGION", cfg.region, "missing");
  need("LOGO_URL", cfg.logo || cfg.problems.some(p => p.name === "LIGHT_THEME_LOGO"), "missing (set LOGO_URL, LIGHT_THEME_LOGO or both)");
  need("WEBSITE", cfg.website, "missing");
  need("APP_NAME", cfg.app, "missing");
  need("PREVIOUS_REGION", !cfg.previous || sheetIdOf(cfg.previous), "isn't a Google Sheet link or ID");
  const tabs = ["master", "sites", "roster"].concat(cfg.challenge ? ["tower"] : [], cfg.previous ? ["previous"] : []);
  const noTabs = tabs.filter(t => !cfg.tabs[t]);
  need("TABS", noTabs.length < tabs.length || !tabs.length, "missing");
  need("TABS", !noTabs.length, `needs ${noTabs.map(t => `"${t}"`).join(", ")}`);
  const noCols = [];
  if (cfg.downrange){
    const d = cfg.downrange, no = DOWNRANGE_KEYS.filter(k => k !== "start" && !d[k]);
    need("DOWNRANGE", !no.length, `needs ${no.map(k => `"${k}"`).join(", ")} (or leave DOWNRANGE out to hide the Downrange page)`);
    need("DOWNRANGE", !d.url || /^https:\/\/script\.google\.com\//.test(d.url), `"url" must be the Apps Script web app link (https://script.google.com/…/exec)`);
    need("DOWNRANGE", !d.email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email), `"email" isn't an email address`);
    need("DOWNRANGE", !d.start || /^\d{4}-\d{2}-\d{2}$/.test(d.start), `"start" must be a date like 2027-01-01`);
  }
  const optional = (t, f) => (t === "sites" && f === "challenge" && !cfg.challenge) || (t === "roster" && f === "named") || (t === "master" && /^dr/.test(f) && !cfg.downrange) || (!usesQsource(cfg) && isQsourceCol(t, f));
  for (const t of tabs) for (const f of Object.keys(cfg.cols[t])) if (!cfg.cols[t][f] && !optional(t, f)) noCols.push(`${t}.${f}`);
  const allCols = tabs.reduce((n, t) => n + Object.keys(cfg.cols[t]).filter(f => !optional(t, f)).length, 0);
  need("COLUMNS", noCols.length < allCols, "missing");
  need("COLUMNS", !noCols.length, `needs ${noCols.join(", ")}`);
  if (cfg.challenge){
    const noCh = CHALLENGE_KEYS.filter(k => !(QSOURCE_GOALS.includes(k) && !usesQsource(cfg)) && (k === "name" ? !cfg.tower[k] : cfg.tower[k] == null || cfg.tower[k] < 0));
    need("CHALLENGE", !noCh.length, `needs ${noCh.map(k => `"${k}"`).join(", ")} (or leave CHALLENGE out to hide the challenge)`);
  }
  return out;
}
const sheetIdOf = s => { const m = /\/d\/([a-zA-Z0-9_-]{20,})/.exec(s || "") || /^([a-zA-Z0-9_-]{20,})$/.exec((s || "").trim()); return m ? m[1] : "" };
const SITE_CONFIG = normalizeConfig(typeof DEFAULT_CONFIG === "object" ? DEFAULT_CONFIG : {});
const SETUP = configProblems(SITE_CONFIG);
const SETUP_NEEDED = SETUP.length > 0;

// Everyone sees the same settings (no per-device overrides); clear any left from earlier versions
try { localStorage.removeItem("site-config") } catch(e) {}
const CONFIG = SITE_CONFIG;
const HAS_CHALLENGE = CONFIG.challenge && !SETUP_NEEDED;
// FiA regions don't show Q-Source anywhere. The Q-Source Matrix has no tab, and its address goes to the Gloom Report
const HAS_QSOURCE_PAGE = usesQsource(CONFIG);
const SHOW_QSOURCE = HAS_QSOURCE_PAGE;   // FiA: no Q-Source anywhere (page, Vault card/list/calendar dots/table, challenge goals)
if (!HAS_QSOURCE_PAGE && typeof document !== "undefined" && document.body && document.body.dataset.page === "qsource") location.replace("gloom-report.html" + location.hash);
// headers=1: row 1 is always the header. Without it, Google guesses, and drops header text in columns
// it decides hold dates or numbers (a "Date Joined" header over a column of dates came back blank).
const csvUrl = (cfg, tab) => `https://docs.google.com/spreadsheets/d/${sheetIdOf(cfg.sheet)}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;
// Downrange page (DOWNRANGE): PAX enter posts, Qs and Q-Source from other regions, written to the sheet by its web app
const HAS_DOWNRANGE = !!CONFIG.downrange && !SETUP_NEEDED;
// The previous region's sheet (PREVIOUS_REGION): its workout data, for when a PAX first posted anywhere
const HAS_PREVIOUS = !!CONFIG.previous && !SETUP_NEEDED;
const PREVIOUS_CSV_URL = HAS_PREVIOUS ? csvUrl({sheet: CONFIG.previous}, CONFIG.tabs.previous) : "";
const BRAND = `${CONFIG.org} ${CONFIG.region}`.trim();
