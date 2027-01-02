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
    name: "PAX name (matches workout data)", events: "Number of qualifying 1st F events (the event columns after it count toward it)",
    events3: "Number of qualifying 3rd F events (with an events3 goal); the event columns after it count toward it" } },
  previous: { label: "Previous region", fields: {
    date: "Date of the workout", pax: "PAX name (matches workout data)" } }
};

// ---- Site settings: no defaults. Everything comes from the repository variables
// (scripts/build.py writes them into site-config.js when the site is published).
// If a required one is missing or wrong, every page explains what to set instead of loading data.
const TAB_KEYS = Object.keys(FIELD_INFO);                                     // master, sites, roster, tower, previous
const DOWNRANGE_KEYS = ["url", "email", "ao", "start"];   // DOWNRANGE: the sheet's web app link, where photos go, the AO name written, and (optional) the first date entries are taken
// CHALLENGE: one challenge ({...}) or a list of them ([{...}, {...}]). Each needs a name, its dates (a year, or start
// and end) and at least one goal; goals left out or 0 aren't part of it.
const CHALLENGE_GOALS = ["posts", "siteVisits", "siteQs", "qs", "qsourceQs", "qsource", "events", "events3"];
const CHALLENGE_KEYS = ["name", "year", "start", "end", ...CHALLENGE_GOALS, "tab", "sites"];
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
    tabs: {}, cols: {}, challenge: false, challenges: [], tower: {}, problems: Array.isArray(raw.problems) ? raw.problems : []};
  for (const t of TAB_KEYS){
    cfg.tabs[t] = str((raw.tabs || {})[t]); cfg.cols[t] = {};
    for (const f of Object.keys(FIELD_INFO[t].fields)) cfg.cols[t][f] = str(((raw.cols || {})[t] || {})[f]);
  }
  cfg.challenges = (Array.isArray(raw.challenges) ? raw.challenges : raw.tower ? [raw.tower] : []).filter(c => c && typeof c === "object").map(c => normalizeChallenge(c, cfg));
  const seen = {};   // the id used in links (challenge.html#ch=…): the name and year, numbered if two are the same
  cfg.challenges.forEach(c => { const id = `${c.name} ${c.year || ""}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); seen[id] = (seen[id] || 0) + 1; c.id = id + (seen[id] > 1 ? "-" + seen[id] : "") });
  cfg.challenge = cfg.challenges.length > 0;
  cfg.tower = challengesOnShow(cfg.challenges)[0] || normalizeChallenge({}, cfg);   // the challenge being shown (tower.js useChallenge)
  return cfg;
}
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayNumber = s => { if (!DATE_RE.test(s)) return null; const [y, m, d] = s.split("-").map(Number), t = Date.UTC(y, m - 1, d); return new Date(t).getUTCDate() === d ? t / 864e5 : null };
// One challenge in a fixed shape: goals not set are 0. Without start / end it runs January 1 – December 31 of its year
function normalizeChallenge(c, cfg){
  const num = v => v !== "" && v != null && Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : 0;
  const out = {name: str(c.name), year: num(c.year), start: str(c.start), end: str(c.end), tab: str(c.tab), sites: Array.isArray(c.sites) ? c.sites.map(str).filter(Boolean) : []};
  if (!out.year) out.year = Number((out.start || out.end).slice(0, 4)) || 0;
  if (!out.start && out.year) out.start = `${out.year}-01-01`;
  if (!out.end && out.start) out.end = `${out.start.slice(0, 4)}-12-31`;
  for (const k of CHALLENGE_GOALS) out[k] = QSOURCE_GOALS.includes(k) && !usesQsource(cfg) ? 0 : num(c[k]);   // FiA: no Q-Source goals
  out.startT = dayNumber(out.start); out.endT = dayNumber(out.end);
  out.tab = out.tab || cfg.tabs.tower;   // the tab with its 1st F / 3rd F events
  return out;
}
const challengeHasEvents = c => c.events > 0 || c.events3 > 0;
// "on", "before" or "over", against today on this device
function challengePhase(c){
  const n = new Date(), t = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5;
  return t < c.startT ? "before" : t > c.endT ? "over" : "on";
}
// The challenges to show on top: every one running now; between challenges the latest one that ended, else the next one
function challengesOnShow(list){
  const on = list.filter(c => challengePhase(c) === "on"); if (on.length) return on;
  const over = list.filter(c => challengePhase(c) === "over").sort((a, b) => b.endT - a.endT);
  return over.length ? over.slice(0, 1) : [...list].sort((a, b) => a.startT - b.startT).slice(0, 1);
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
  const tabs = ["master", "sites", "roster"].concat(cfg.challenges.some(c => challengeHasEvents(c) && !c.tab) ? ["tower"] : [], cfg.previous ? ["previous"] : []);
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
  const evCols = cfg.challenges.some(challengeHasEvents), goal = k => cfg.challenges.some(c => c[k] > 0);
  if (evCols && !tabs.includes("tower")) tabs.push("tower");   // its columns are needed, whichever tab they're on
  const optional = (t, f) => (t === "tower" && ((f === "events" && !goal("events")) || (f === "events3" && !goal("events3")))) || (t === "sites" && f === "challenge" && !cfg.challenge) || (t === "roster" && f === "named") || (t === "master" && /^dr/.test(f) && !cfg.downrange) || (!usesQsource(cfg) && isQsourceCol(t, f));
  for (const t of tabs) for (const f of Object.keys(cfg.cols[t])) if (!cfg.cols[t][f] && !optional(t, f)) noCols.push(`${t}.${f}`);
  const allCols = tabs.reduce((n, t) => n + Object.keys(cfg.cols[t]).filter(f => !optional(t, f)).length, 0);
  need("COLUMNS", noCols.length < allCols, "missing");
  need("COLUMNS", !noCols.length, `needs ${noCols.join(", ")}`);
  if (cfg.challenge){
    cfg.challenges.forEach((c, i) => {
      const which = cfg.challenges.length > 1 ? `challenge ${i + 1}${c.name ? ` ("${c.name}")` : ""} ` : "", hide = " (or leave CHALLENGE out to hide the challenge)";
      need("CHALLENGE", c.name, `${which}needs "name"${hide}`);
      need("CHALLENGE", c.start && c.end, `${which}needs "year", or "start" and "end"${hide}`);
      need("CHALLENGE", !(c.start && c.end) || (c.startT != null && c.endT != null), `${which}"start" and "end" must be dates like 2027-01-01`);
      need("CHALLENGE", c.startT == null || c.endT == null || c.startT <= c.endT, `${which}ends before it starts`);
      need("CHALLENGE", CHALLENGE_GOALS.some(k => c[k] > 0), `${which}needs at least one goal: ${CHALLENGE_GOALS.filter(k => usesQsource(cfg) || !QSOURCE_GOALS.includes(k)).map(k => `"${k}"`).join(", ")}${hide}`);
    });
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
