// F3versaries (FiAversaries for FiA regions): each PAX's yearly anniversary of their first F3 workout:
// the earliest of their first post in the previous region (PREVIOUS_REGION), their Date Named on the
// Roster, and their first post here when they were marked FNG on it (data.js versaryStart).
// PAX with none of these (posting before the data starts, no Date Named) aren't listed.
// Uses only the configured workout data columns (date, AO, PAX, post, FNG), Sites (Q-Source-only AOs),
// Roster (name, Date Named) and the previous region's workout data (date, PAX).

const DAY = 864e5;
const NAME = `${CONFIG.org || "F3"}versaries`;
let WORKOUTS = [], SITES = sitesFromCache(), ROSTER = rosterFromCache(), PREV = previousFromCache(), CUR = null, ROWS = [];
let FIRST = new Map(), POSTS = new Map(), LAST = new Map();

const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const dOf = t => new Date(t * DAY);
const ymd = (y, m, d) => Date.UTC(y, m, d) / DAY;
const short = t => { const d = dOf(t); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}` };
const long = t => `${short(t)}, ${dOf(t).getUTCFullYear()}`;
const todayT = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY };
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th","st","nd","rd"][n % 10] || "th");
const W = f => colsUsed("master", f);
const HAS_FNG = () => WORKOUTS.some(w => w.fng) || !!PREV || [...(ROSTER || new Map()).values()].some(r => r.named != null);
// Where a PAX's start date comes from
const SRC = {previous: "first post, previous region", named: "Date Named (Roster)", fng: "first post (FNG)"};

// ---- Data: each PAX's first post (and whether they were an FNG on it), post count and last post
function prep(){
  WORKOUTS = WORKOUTS.filter(w => !(SITES.get(w.ao) || {}).qsourceOnly);
  WORKOUTS.forEach(w => w.t = ymd(w.y, w.m - 1, w.d));
  WORKOUTS.sort((a, b) => a.t - b.t || a.ao.localeCompare(b.ao));
  FIRST = new Map(); POSTS = new Map(); LAST = new Map();
  for (const w of WORKOUTS) for (const p of w.pax){
    if (!FIRST.has(p)) FIRST.set(p, {t: w.t, ao: w.ao, fng: !!(w.fng && w.fng.includes(p))});
    POSTS.set(p, (POSTS.get(p) || 0) + 1); LAST.set(p, w.t);
  }
}
// Every anniversary that falls in a..b (Feb 29 starters celebrate on Feb 28 in other years)
function anniversaries(a, b){
  const out = [], y0 = dOf(a).getUTCFullYear(), y1 = dOf(b).getUTCFullYear();
  for (const [p, f] of FIRST){
    const s = versaryStart(p, f, ROSTER, PREV); if (!s) continue;
    const d = dOf(s.t), fy = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
    for (let y = Math.max(fy + 1, y0); y <= y1; y++){
      const t = ymd(y, m, Math.min(day, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()));
      if (t >= a && t <= b) out.push({name: p, t, years: y - fy, start: s, first: f, posts: POSTS.get(p), last: LAST.get(p)});
    }
  }
  return out.sort((x, y) => x.t - y.t || y.years - x.years || x.name.localeCompare(y.name));
}

// ---- Picker: looks ahead, since most anniversaries worth knowing are coming up
const picker = makeRangePicker({
  el: $("picker"), storageKey: "vers-range", defaultKey: "this-month", future: true,
  first: () => WORKOUTS.length ? WORKOUTS[0].t : todayT(), last: () => WORKOUTS.length ? WORKOUTS[WORKOUTS.length - 1].t : todayT(),
  hasData: () => true,
  onChange: r => { CUR = r; render() }
});
const rangeLabel = () => CUR.label === "Custom" ? `${short(CUR.a)} – ${long(CUR.b)}`
  : /^(Next|This|Last|All)/.test(CUR.label) ? CUR.label.toLowerCase() : CUR.label;   // "this month", "January 2027", "Q2 2026"

// ---- Render
const vaultLink = n => `<a class="namebtn" href="pax-vault.html#${new URLSearchParams({pax: n, range: "all"})}">${esc(n)}</a>`;
function render(){
  picker.draw(CUR);
  const now = todayT();
  ROWS = anniversaries(CUR.a, CUR.b);
  document.title = pageTitle(`${CUR.label === "Custom" ? "" : CUR.label + " "}${NAME}`);

  // today's, whatever the range
  const today = anniversaries(now, now);
  $("today").hidden = !today.length;
  $("today").innerHTML = today.length ? `<span class="big" aria-hidden="true">🎉</span><div><b>Today: ${today.map(r => `${vaultLink(r.name)} (${ordinal(r.years)})`).join(", ")}</b><div class="sub" style="margin:2px 0 0">Happy ${NAME.replace(/ies$/, "y")}!</div></div>` : "";

  const by = {}; ROWS.forEach(r => by[r.years] = (by[r.years] || 0) + 1);
  const breakdown = Object.keys(by).map(Number).sort((a, b) => a - b).map(y => `${by[y]} ${ordinal(y)}`).join(", ");
  $("listTitle").textContent = NAME;
  $("listSub").textContent = !HAS_FNG() ? "Needs the FNG column in the workout data (see Settings › Site setup)."
    : ROWS.length ? `${fmt(ROWS.length)} ${ROWS.length === 1 ? NAME.replace(/ies$/, "y") : NAME} in ${rangeLabel()}: ${breakdown}. ${(n => n ? `${fmt(n)} coming up. ` : "")(ROWS.filter(r => r.t > now).length)}By date: past ones are greyed out, today's are highlighted and coming up ones are tagged.`
    : `No ${NAME} in ${rangeLabel()}.`;
  $("vtab").innerHTML = `<thead><tr><th class="l">Date</th><th class="l">PAX</th><th>Year</th><th class="l">Started</th><th>Posts</th><th class="l">Last post</th></tr></thead><tbody>${
    ROWS.map(r => `<tr class="${r.t === now ? "today" : r.t < now ? "past" : ""}">
      <td class="l">${DOW[dOf(r.t).getUTCDay()]} ${short(r.t)}${dOf(r.t).getUTCFullYear() !== dOf(now).getUTCFullYear() ? `, ${dOf(r.t).getUTCFullYear()}` : ""}</td>
      <td class="name">${vaultLink(r.name)}${r.t > now ? `<span class="soon">Coming up</span>` : ""}</td>
      <td><span class="yrs">${ordinal(r.years)}</span></td>
      <td class="l">${long(r.start.t)}<small>${r.start.src === "fng" ? `FNG at ${esc(r.first.ao)}` : SRC[r.start.src]}</small></td>
      <td>${fmt(r.posts)}</td>
      <td class="l">${long(r.last)}<small>${fmt(now - r.last)} days ago</small></td></tr>`).join("")
    || `<tr><td class="empty" colspan="6">${HAS_FNG() ? `No ${NAME} in this range.` : "No FNG data yet."}</td></tr>`}</tbody>`;
  $("copy").hidden = !ROWS.length; $("copyMsg").textContent = "";
}

// ---- Copy list: ready to paste into a group chat
$("copy").addEventListener("click", async () => {
  const text = `${NAME} · ${CUR.label === "Custom" ? `${short(CUR.a)} – ${long(CUR.b)}` : CUR.label}\n` +
    ROWS.map(r => `@${r.name}: ${ordinal(r.years)} (${short(r.t)})`).join("\n");
  try { await navigator.clipboard.writeText(text); $("copyMsg").textContent = `Copied ${ROWS.length} to paste anywhere.` }
  catch(e) { prompt("Copy this list:", text) }
});

const INFO = {
  list: () => `Each PAX's anniversary of their first ${CONFIG.org || "F3"} workout: the earliest of ${HAS_PREVIOUS ? "their first post in the previous region, " : ""}their ${CONFIG.cols.roster.named || "Date Named"} on the ${CONFIG.tabs.roster} tab, and their first post here when marked FNG (${CONFIG.cols.master.fng} = 1). Year = how many years since. Posts and last post are all time, in this region.\nData: ${W(["date","ao","pax","post","fng"])}; ${colsUsed("roster", ["name","named"])}${HAS_PREVIOUS ? `; previous region: ${colsUsed("previous", ["date","pax"])}` : ""}`
};
document.querySelectorAll("[data-info]").forEach(el => el.innerHTML = infoTip(INFO[el.dataset.info](), NAME));

// ---- Start: the copy saved in this browser first, then the live sheet
const src = $("source");
function start(){
  $("title").textContent = NAME;
  const has = WORKOUTS.length > 0;
  document.querySelectorAll(".needs-data").forEach(el => el.hidden = !has);
  if (!has) return;
  CUR = picker.pick(CUR); render();
}
WORKOUTS = fromCache(); prep(); start();
if (WORKOUTS.length) setSource(src, "checking"); else src.textContent = "Loading from the Google Sheet…";
Promise.allSettled([fetchCSV(SHEET_CSV_URL), fetchCSV(SITES_CSV_URL), fetchCSV(ROSTER_CSV_URL), fetchPrevious()]).then(([m, s, ro, pv]) => {
  if (s.status === "fulfilled") try { const live = sitesFromRows(s.value); if (live.size) SITES = live } catch(e) {}
  if (ro.status === "fulfilled") try { const live = rosterFromRows(ro.value); if (live.size) ROSTER = live } catch(e) {}
  if (pv.status === "fulfilled" && pv.value) PREV = pv.value;
  let live = null, why = m.status === "rejected" ? "check the link and that it's shared as Anyone with the link" : "";
  if (m.status === "fulfilled") try { const l = fromRows(m.value); if (l.length) live = l; else why = "no workouts found" } catch(e) { why = e.message }
  WORKOUTS = live || fromCache(); prep(); start();
  if (live) setSource(src, "live", lastUpdated(WORKOUTS));
  else if (WORKOUTS.length) setSource(src, "cached");
  else setSource(src, "error", `Couldn't read the sheet: ${why}. See Settings.`);
});
