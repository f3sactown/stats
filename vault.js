// PAX Vault: one PAX's full record (posts, Qs, Post %, streaks, milestones,
// calendar, where they post and Q, buddies, special events, Q history, workout log),
// region leaderboards, region tables (All PAX, Kotter, Q Kotter, Q Source, AOs,
// Tower Challenge) and each PAX's Tower Challenge progress (Tower Data tab + Sites Challenge).
// Uses only the configured workout data (date, AO, PAX, post, Q, FNG, QSource,
// Q QSource) and Roster (date joined, region) columns; Sites only to drop
// Q-Source-only AOs. Period: all time, a year (2026) or a month (2026-11).

const DAY = 864e5;
const DOW_ORDER = [1,2,3,4,5,6,0];
const DOW_FULL = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const POST_MILESTONES = [1,25,50,100,150,200,250,300,400,500,750,1000,1500,2000];
const Q_MILESTONES = [1,10,25,50,100,200];
const LOG_ROWS = 25;

let WORKOUTS = [], SITES = sitesFromCache(), ROSTER = rosterFromCache(), QSOURCE = null, TOWER = towerFromCache(), PREV = previousFromCache();
let PAX = new Map();          // name -> [workouts], all time, oldest first
let CUR = null, WHO = null, logAll = false;   // CUR = date range from the shared picker

const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const dOf = t => new Date(t*DAY);
const short = t => { const d = dOf(t); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}` };
const long = t => `${short(t)}, ${dOf(t).getUTCFullYear()}`;
const weekOf = t => t - ((dOf(t).getUTCDay()+6)%7);          // Monday of that week
const ymd = (y,m,d) => Date.UTC(y,m,d)/DAY;
const W = (f) => colsUsed("master", f);
const iso = t => dOf(t).toISOString().slice(0,10);

// ---- Data ------------------------------------------------------------------
let DAYS = [], DAY_IX = new Map();   // every date with at least one workout in the region
let DR = [];                          // downrange entries (verified or not), for the Downrange list
function prep(){
  DR = (WORKOUTS.downrange || []).map(r => ({...r, t: Date.UTC(r.y, r.m-1, r.d)/DAY}));
  const credit = drCredit(DR);        // verified downrange posts, Qs and Q-Source count toward the PAX's own totals
  QSOURCE = WORKOUTS.qsource ? WORKOUTS.qsource.concat(credit.qs) : null;
  if (QSOURCE) QSOURCE.forEach(r => r.t = Date.UTC(r.y, r.m-1, r.d)/DAY);
  WORKOUTS = WORKOUTS.filter(w => !(SITES.get(w.ao) || {}).qsourceOnly).concat(credit.w);
  dropEarlyFngs(WORKOUTS, ROSTER, PREV);   // joined F3 before their FNG post here: not an FNG here
  WORKOUTS.forEach(w => { w.t = Date.UTC(w.y, w.m-1, w.d)/DAY; w.dow = dOf(w.t).getUTCDay() });
  WORKOUTS.sort((a,b) => a.t-b.t || a.ao.localeCompare(b.ao));
  PAX = new Map();
  for (const w of WORKOUTS) for (const p of w.pax){ if (!PAX.has(p)) PAX.set(p, []); PAX.get(p).push(w) }
  DAYS = [...new Set(WORKOUTS.filter(w => !w.dr).map(w => w.t))].sort((a,b) => a-b); DAY_IX = new Map(DAYS.map((t,i) => [t,i]));
}
const lastT = () => WORKOUTS[WORKOUTS.length-1].t;
const isAll = () => CUR.k === "all";
function scopeRange(){ return {a: isAll() ? WORKOUTS[0].t : CUR.a, b: CUR.b} }   // {a,b} day numbers for the period
const inScope = w => w.t >= CUR.a && w.t <= CUR.b;
function scopeLabel(){
  if (isAll()) return "all time";
  if (CUR.k !== "custom") return CUR.label.toLowerCase();        // "this month", "last 30 days", ...
  return CUR.label === "Custom" ? `${short(CUR.a)} – ${long(CUR.b)}` : CUR.label;   // "October 2026", "2025"
}

// Daily streak: consecutive region workout days (days with no workout anywhere don't break it)
function dailyStreak(list){
  const ix = [...new Set(list.map(w => DAY_IX.get(w.t)).filter(i => i != null))].sort((a,b) => a-b);
  let best = 0, end = null, run = 0, prev = null;
  for (const i of ix){ run = prev != null && i - prev === 1 ? run + 1 : 1; if (run > best){ best = run; end = i } prev = i }
  return {best, start: end != null ? DAYS[end - best + 1] : null, end: end != null ? DAYS[end] : null};
}
// Current daily streak: consecutive region workout days with a post, ending on the latest workout day (or the one before)
function currentDaily(list){
  const ix = [...new Set(list.map(w => DAY_IX.get(w.t)).filter(i => i != null))].sort((a,b) => a-b);
  if (!ix.length || ix[ix.length-1] < DAYS.length - 2) return 0;
  let n = 1; for (let i = ix.length-1; i > 0 && ix[i] - ix[i-1] === 1; i--) n++;
  return n;
}
// Streak unit (Days / Weeks), shared with the Gloom Report's leaderboard
let STREAK_UNIT = "weeks";
try { if ((localStorage.getItem("streak-unit") || localStorage.getItem("gr-streak")) === "days") STREAK_UNIT = "days" } catch(e) {}
$("streakUnit").addEventListener("click", e => { const b = e.target.closest("button[data-u]"); if (!b) return;
  STREAK_UNIT = b.dataset.u; try { localStorage.setItem("streak-unit", STREAK_UNIT) } catch(err) {} render() });
// Post %: posts ÷ region workout days from the PAX's first post (or the period start) to the period end
function postPct(all, list){
  if (!list.length) return 0;
  const r = scopeRange(), from = Math.max(all[0].t, r.a), to = Math.min(r.b, lastT());
  const days = DAYS.filter(t => t >= from && t <= to).length;
  return days ? Math.min(100, list.length / days * 100) : 0;
}

function streaks(list){                       // list of workouts, oldest first
  const weeks = [...new Set(list.map(w => weekOf(w.t)))].sort((a,b) => a-b);
  let best = 0, bestEnd = null, run = 0, prev = null;
  for (const wk of weeks){ run = prev != null && wk - prev === 7 ? run + 1 : 1; if (run > best){ best = run; bestEnd = wk } prev = wk }
  const thisWeek = weekOf(lastT());
  let current = 0;
  if (weeks.length && thisWeek - weeks[weeks.length-1] <= 7){ current = 1; for (let i = weeks.length-1; i > 0 && weeks[i]-weeks[i-1] === 7; i--) current++ }
  return {best, bestStart: bestEnd != null ? bestEnd - (best-1)*7 : null, bestEnd, current};
}
const isQ = (w, p) => w.qs.includes(p);
// KPI card notes: how many of the count are verified downrange entries ("2 downrange", or "2 downrange (1 Q'd)" for Q Source)
const drN = (n, q) => n ? `${fmt(n)} downrange${q ? ` (${fmt(q)} Q'd)` : ""}` : "";
const DR_NOTE = ". Verified downrange entries (Downrange page) count too; the note says how many";
// Q-Source sessions for one PAX (separate from workouts): one per date, {t, ao, post, q}, oldest first
function qsourceOf(p){
  if (!QSOURCE) return null;
  const m = new Map();
  for (const r of QSOURCE){ if (r.pax !== p) continue; const x = m.get(r.t) || {t:r.t, ao:r.ao, post:false, q:false}; x.post = x.post || r.post; if (r.dr){ x.drPost = x.drPost || r.post; x.drQ = x.drQ || r.q } x.q = x.q || r.q; if (!x.ao) x.ao = r.ao; m.set(r.t, x) }
  return [...m.values()].sort((a,b) => a.t - b.t);
}

// ---- Picker and scope ------------------------------------------------------
function fillPicker(){
  const names = [...PAX].sort((a,b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  $("paxList").innerHTML = names.map(([n,l]) => `<option value="${esc(n)}">${l.length} posts</option>`).join("");
}
function findPax(q){
  q = q.trim().toLowerCase(); if (!q) return null;
  const names = [...PAX.keys()];
  return names.find(n => n.toLowerCase() === q) || names.find(n => n.toLowerCase().startsWith(q)) || names.find(n => n.toLowerCase().includes(q)) || null;
}
function choose(name){
  WHO = name; logAll = false; TBL.all = false; $("findErr").textContent = "";   // leaderboards fold back to the top 10 + this PAX
  if (name) $("find").value = name;
  saveState(); render();
  if (name) $("profile").scrollIntoView({block:"start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
$("find").addEventListener("change", () => {
  const v = $("find").value; if (!v.trim()) return;
  const n = findPax(v);
  if (n === WHO){ $("find").value = WHO; return }
  if (n) choose(n); else $("findErr").textContent = `No PAX matches “${v}”.`;
});
$("find").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); $("find").dispatchEvent(new Event("change")) } });
// ---- Date range (shared picker); the PAX and range share the link: #pax=Name&range=this-year
function hashRange(){
  const h = location.hash.slice(1);
  if (!h.includes("=")) return h ? decodeURIComponent(h) : null;
  const p = new URLSearchParams(h), y = p.get("y");
  if (p.get("range")) return p.get("range");
  if (/^\d{4}$/.test(y || "")) return "p" + y;                    // older links: &y=2026
  const m = /^(\d{4})-(\d{2})$/.exec(y || "");                    // older links: &y=2026-11
  if (m){ const iso = t => new Date(t*DAY).toISOString().slice(0,10); return iso(ymd(+m[1], +m[2]-1, 1)) + "_" + iso(ymd(+m[1], +m[2], 0)) }
  return null;
}
function writeHash(key){
  const h = new URLSearchParams(); if (WHO) h.set("pax", WHO); if (key && key !== "all") h.set("range", key);
  try { if (TBL.tab !== "pax") h.set("board", TBL.tab) } catch(e) {}   // the leaderboard tab, for shared links
  history.replaceState(null, "", location.pathname + location.search + (h.toString() ? "#" + h.toString() : ""));
}
const picker = makeRangePicker({
  el: $("picker"), storageKey: "vault-range", defaultKey: "all",
  first: () => WORKOUTS[0].t, last: () => lastT(),
  hasData: (a, b) => WORKOUTS.some(w => w.t >= a && w.t <= b),
  readKey: hashRange, writeKey: writeHash,
  onChange: r => { CUR = r; logAll = false; render() }
});
document.addEventListener("click", e => { const b = e.target.closest("button.namebtn[data-pax]"); if (b) choose(b.dataset.pax) });

function saveState(){
  writeHash(picker.keyOf(CUR));
  try { localStorage.setItem("vault", JSON.stringify({who:WHO})) } catch(e) {}
}
function loadState(){
  const h = location.hash.includes("=") ? new URLSearchParams(location.hash.slice(1)) : new URLSearchParams();
  let who = h.get("pax");
  if (!who) try { who = (JSON.parse(localStorage.getItem("vault")) || {}).who } catch(e) {}
  WHO = who && PAX.has(who) ? who : null;
  if (WHO) $("find").value = WHO;
  const board = h.get("board"); if (board && TABLES[board]) TBL.tab = board;
  CUR = picker.pick();
}

// ---- Render ----------------------------------------------------------------
function render(){
  picker.draw(CUR);
  document.title = pageTitle(WHO ? `${WHO} · PAX Vault` : "PAX Vault");
  $("profile").hidden = !WHO;
  if (WHO) profile(WHO);
  regionTable();
}

const nameBtn = n => `<button type="button" class="namebtn" data-pax="${esc(n)}">${esc(n)}</button>`;
function hbars(el, rows, valueOf, labelOf, nameOf = r => esc(r.name)){
  if (!rows.length){ el.innerHTML = `<p class="empty">Nothing in this period.</p>`; return }
  const max = Math.max(...rows.map(valueOf)) || 1;
  el.innerHTML = rows.map(r => `<div class="hb"><span class="lab">${nameOf(r)}</span><span class="track"><i style="width:${valueOf(r)/max*100}%"></i></span><span class="val">${labelOf(r)}</span></div>`).join("");
}
function nice(max){ if (max <= 4) return 4; const step = Math.pow(10, Math.floor(Math.log10(max))); for (const m of [1,2,2.5,5,10]) if (m*step >= max) return m*step; return 10*step }
const gridLines = max => [max, max/2].map(v => `<div class="gl" style="bottom:${v/max*100}%"><span>${fmt(Math.round(v))}</span></div>`).join("");

function profile(p){
  const all = PAX.get(p) || [], list = all.filter(inScope);
  const roster = ROSTER && ROSTER.get(p);
  const aoCount = {}; list.forEach(w => { if (!w.dr) aoCount[w.ao] = (aoCount[w.ao]||0) + 1 });   // downrange isn't an AO here
  const home = Object.entries(aoCount).sort((a,b) => b[1]-a[1])[0];
  const fngW = all.find(w => w.fng && w.fng.includes(p));
  const qList = list.filter(w => isQ(w, p));
  const st = streaks(all.filter(inScope));
  const ds = dailyStreak(list), pct = postPct(all, list);
  const stAll = streaks(all), curD = currentDaily(all);
  const qsrAll = qsourceOf(p), qsr = qsrAll && qsrAll.filter(inScope);

  // header
  $("paxName").textContent = p;
  const meta = [], fact = (k, v, sub, tip) => meta.push(`<div class="fact"${tip ? ` data-tip="${esc(tip)}"` : ""}><span class="k">${k}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ""}</div>`);
  const ago = t => { const y = Math.floor((lastT() - t) / 365.25); return y >= 1 ? `${y} year${y === 1 ? "" : "s"} ago` : `${fmt(Math.max(0, Math.round(lastT() - t)))} days ago` };
  if (home) fact("Home AO", esc(home[0]), `${fmt(home[1])} of ${fmt(list.length)} posts`);
  if (roster && roster.region) fact("Region", esc(roster.region));
  // Joined: their F3versary (first post in the previous region, Date Named, or FNG post here); else the Roster's Date Joined
  const start = versaryStart(p, all.length ? {t: all[0].t, fng: !!(all[0].fng && all[0].fng.includes(p))} : null, ROSTER, PREV);
  const SRC = {previous: "first post in the previous region", named: `${CONFIG.cols.roster.named || "Date Named"} on the Roster`, fng: "first post here, as an FNG"};
  const SRC_SHORT = {previous: "previous region", named: "Date Named", fng: "FNG here"};
  if (start) fact(`Joined ${esc(CONFIG.org || "F3")}`, long(start.t), `${ago(start.t)} · ${SRC_SHORT[start.src]}`, `Joined ${CONFIG.org || "F3"}: ${long(start.t)}\nFrom their ${SRC[start.src]}`);
  else if (roster && roster.joined != null) fact("Joined", long(roster.joined), ago(roster.joined));
  if (fngW) fact("FNG at", esc(fngW.ao), long(fngW.t));
  if (all.length) fact(`First post in ${esc(CONFIG.region || "region")}`, long(all[0].t), esc(all[0].ao));
  $("paxMeta").innerHTML = meta.join("");

  // rank among all PAX in scope
  const counts = new Map(); WORKOUTS.filter(inScope).forEach(w => w.pax.forEach(x => counts.set(x, (counts.get(x)||0) + 1)));
  const rank = list.length ? 1 + [...counts.values()].filter(c => c > list.length).length : null;
  const end = lastT(), first = list.length ? list[0].t : null, lastPost = list.length ? list[list.length-1].t : null;
  const weeksSpan = first != null ? Math.max(1, Math.round((Math.min(end, scopeRange().b) - weekOf(first))/7) + 1) : 0;
  const avgSize = list.length ? list.reduce((s,w) => s+w.n, 0)/list.length : 0;
  const D = W(["date","ao","pax","post"]);
  const cards = [
    ["Posts", fmt(list.length), [rank ? `#${rank} of ${fmt(counts.size)} PAX` : "", drN(list.filter(w => w.dr).length)].filter(Boolean).join(" · "), `Workouts this PAX posted at in ${scopeLabel()}.\nCalc: count of workouts listing this PAX (once per workout)${DR_NOTE}.\nData: ${D}`],
    ["Q's", fmt(qList.length), [list.length ? `${Math.round(qList.length/list.length*100)}% of posts` : "", drN(qList.filter(w => w.dr).length)].filter(Boolean).join(" · "), `Workouts this PAX led.\nCalc: workouts where this PAX has ${CONFIG.cols.master.q} = 1 (co-Qs count for each Q)${DR_NOTE}.\nData: ${W(["date","ao","pax","post","q"])}`],
    ["AOs Visited", fmt(Object.keys(aoCount).length), home ? `most at ${home[0]}` : "", `Different AOs this PAX posted at.\nCalc: count of distinct AO names among their workouts.\nData: ${D}`],
    ["Posts per Week", weeksSpan ? (list.length/weeksSpan).toFixed(2) : "0", weeksSpan ? `over ${fmt(weeksSpan)} weeks` : "", `How often this PAX posts.\nCalc: posts ÷ weeks from their first post in ${scopeLabel()} to the end of the period.\nData: ${D}`],
    ["Post %", `${Math.round(pct)}%`, `of region workout days`, `How often this PAX posts on days the region has a workout.\nCalc: posts ÷ days with at least one workout in the region, from their first post (or the start of ${scopeLabel()}) to the end of the period. Matches Post % on the F3 South Fork tools.\nData: ${D}`],
    ...(STREAK_UNIT === "days" ? [
    ["Longest Streak", `${ds.best} day${ds.best===1?"":"s"}`, ds.best ? `${short(ds.start)} – ${long(ds.end)}` : "", `Longest run of consecutive region workout days with a post, in ${scopeLabel()}. Days with no workout anywhere in the region don't break it. Matches Daily Streak on the F3 South Fork tools. Switch with Days / Weeks.\nData: ${D}`],
    ["Current Streak", `${curD} day${curD===1?"":"s"}`, `as of ${long(end)}`, `Consecutive region workout days with a post, counting back from the latest workout day (or the one before). Always all time. Switch with Days / Weeks.\nData: ${D}`]
    ] : [
    ["Longest Streak", `${st.best} wk${st.best===1?"":"s"}`, st.best ? `${short(st.bestStart)} – ${long(st.bestEnd+6)}` : "", `Most consecutive Monday–Sunday weeks with at least one post, in ${scopeLabel()}. Switch with Days / Weeks.\nData: ${D}`],
    ["Current Streak", `${stAll.current} wk${stAll.current===1?"":"s"}`, `as of ${long(end)}`, `Consecutive weeks with a post, counting back from the latest week in the data (or the week before). Always all time. Switch with Days / Weeks.\nData: ${D}`]
    ]),
    ["Last Post", lastPost != null ? short(lastPost) : "–", lastPost != null ? `${fmt(end - lastPost)} day${end - lastPost === 1 ? "" : "s"} before the latest workout` : "", `Most recent workout this PAX posted at in ${scopeLabel()}.\nData: ${D}`],
    ["Avg Workout Size", avgSize.toFixed(1), "PAX at their workouts", `Average number of PAX at the workouts this PAX attended.\nCalc: sum of PAX at their workouts ÷ their posts.\nData: ${D}`],
    ...!SHOW_QSOURCE ? [] : [["Q Source", qsr ? fmt(qsr.filter(x => x.post).length) : "–", qsr ? [`${fmt(qsr.filter(x => x.q).length)} Q'd`, qsrAll.length ? `last ${short(qsrAll[qsrAll.length-1].t)}` : "never", drN(qsr.filter(x => x.drPost).length, qsr.filter(x => x.drQ).length)].filter(Boolean).join(" · ") : "needs the live sheet", `Q-Source sessions this PAX attended in ${scopeLabel()} (kept separate from workouts), and how many they led.\nCalc: dates with ${CONFIG.cols.master.qsource} = 1 for this PAX; Q'd = dates with ${CONFIG.cols.master.qqsource} = 1. One per date.\nData: ${W(["date","pax","qsource","qqsource"])}`]]
  ];
  document.querySelectorAll("#streakUnit button").forEach(b => b.setAttribute("aria-pressed", b.dataset.u === STREAK_UNIT));
  LASTP = {p, all, list, qList, qsrAll, qsr, cards};
  $("cards").innerHTML = cards.map(([l,v,n,t]) => `<div class="kpi"${kdCard(CARD_KEY[l], l, v)}><span class="lab">${l}${infoTip(t + "\nTap the card for details.", l)}</span><b>${v}</b><span class="note">${esc(n) || "&nbsp;"}</span></div>`).join("");

  calendar(p, all, SHOW_QSOURCE ? qsrAll || [] : []);
  document.querySelector(".cal-key .key-qs").hidden = !SHOW_QSOURCE;
  qmap(p, all);
  aomap(p, list);
  monthChart(p, list);
  hbars($("dow"), DOW_ORDER.map(d => ({name:DOW_FULL[d], posts:list.filter(w => w.dow === d).length})).filter(r => r.posts),
    r => r.posts, r => `<b>${r.posts}</b> · ${Math.round(r.posts/list.length*100)}%`);
  const bud = new Map(); list.forEach(w => w.pax.forEach(x => { if (x !== p) bud.set(x, (bud.get(x)||0) + 1) }));
  hbars($("buddies"), [...bud].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0, 10).map(([name,n]) => ({name, n})),
    r => r.n, r => `<b>${r.n}</b> · ${Math.round(r.n/list.length*100)}%`, r => nameBtn(r.name));
  milestones(p, all);
  $("qSub").textContent = qList.length ? `${qList.length} Q${qList.length===1?"":"s"} in ${scopeLabel()}, newest first, with PAX count.` : `No Qs in ${scopeLabel()}.`;
  $("qList").innerHTML = qList.slice().reverse().map(w => `<li><span>${esc(w.ao)}${w.qs.length > 1 ? ` <small style="color:var(--muted)">· with ${esc(w.qs.filter(x => x !== p).join(", "))}</small>` : ""}</span><span>${long(w.t)} · ${w.n} PAX</span></li>`).join("");
  $("qList").style.cssText = qList.length > 12 ? "max-height:440px;overflow:auto" : "";
  events(p, list);
  $("qsrc").closest(".panel").hidden = !SHOW_QSOURCE;
  if (SHOW_QSOURCE) qsourcePanel(qsr);
  drPanel(p);
  document.querySelector(".panel.tower").hidden = !HAS_CHALLENGE;
  if (HAS_CHALLENGE) towerPanel(p);
  log(p, list);
}

// ---- Card details: tap a card for a bigger chart, a description and the breakdown behind its number
let LASTP = null;
const CARD_KEY = {"Posts":"posts", "Q's":"qs", "AOs Visited":"aos", "Posts per Week":"perWeek", "Post %":"pct", "Longest Streak":"longest", "Current Streak":"current", "Last Post":"last", "Avg Workout Size":"avgSize", "Q Source":"qsrc"};
const dayCell = t => `${DOW[dOf(t).getUTCDay()]} ${long(t)}`;
const inB = (l, a, b) => l.filter(w => w.t >= a && w.t <= b);
function weekRuns(list){
  const weeks = [...new Set(list.map(w => weekOf(w.t)))].sort((a, b) => a - b), out = [];
  for (const wk of weeks){ const r = out[out.length - 1]; if (r && wk - r.endWk === 7){ r.n++; r.endWk = wk } else out.push({n: 1, start: wk, endWk: wk}) }
  return out.map(r => ({n: r.n, start: r.start, end: r.endWk + 6}));
}
function dayRuns(list){
  const ix = [...new Set(list.map(w => DAY_IX.get(w.t)).filter(i => i != null))].sort((a, b) => a - b), out = [];
  for (const i of ix){ const r = out[out.length - 1]; if (r && i - r.e === 1){ r.n++; r.e = i } else out.push({n: 1, s: i, e: i}) }
  return out.map(r => ({n: r.n, start: DAYS[r.s], end: DAYS[r.e]}));
}
const runsTable = (runs, unit) => kdTable([["Length", r => `${r.n} ${unit}${r.n === 1 ? "" : "s"}`, "l"], ["From", r => long(r.start), "l"], ["To", r => long(r.end), "l"]],
  runs.filter(r => r.n > 1).sort((a, b) => b.n - a.n || b.start - a.start).slice(0, 10), "No streaks longer than one " + unit + ".");
function regionDays(a, b){ return DAYS.filter(t => t >= a && t <= b).length }
const VD_DESC = {
  posts: "Every workout this PAX posted at in the range, and where that puts them among everyone who posted.",
  qs: "Every workout this PAX led in the range. Co-Qs count for each Q.",
  aos: "The different AOs this PAX posted at in the range. More AOs means getting around the region.",
  perWeek: "How often this PAX comes out in a typical week, counted from their first post in the range.",
  pct: "How often this PAX posts on days the region holds a workout. 100% means a post every day there's a workout.",
  longest: () => STREAK_UNIT === "days" ? "The longest run of region workout days in a row with a post. Days with no workout anywhere don't break it." : "The most Monday–Sunday weeks in a row with at least one post.",
  current: () => STREAK_UNIT === "days" ? "Region workout days in a row with a post, counting back from the latest one. Always all time." : "Weeks in a row with at least one post, counting back from the latest week. Always all time.",
  last: "The most recent workouts this PAX posted at.",
  avgSize: "How many PAX are usually at the workouts this PAX goes to: big beatdowns or small ones.",
  qsrc: "Q-Source studies this PAX came to in the range, and the ones they led."
};
const VD_BAR = {
  posts: (l) => l.length, qs: (l, x) => x.filter(w => isQ(w, LASTP.p)).length, aos: l => new Set(l.map(w => w.ao)).size,
  perWeek: (l, x, a, b) => l.length / ((b - a + 1) / 7),
  pct: (l, x, a, b) => { const d = regionDays(Math.max(a, LASTP.all[0].t), b); return d ? Math.min(100, l.length / d * 100) : 0 },
  avgSize: l => l.length ? l.reduce((s, w) => s + w.n, 0) / l.length : null,
  qsrc: (l, x, a, b) => LASTP.qsr ? LASTP.qsr.filter(r => r.post && r.t >= a && r.t <= b).length : 0
};
const VD_FMT = {perWeek: v => v.toFixed(2), pct: v => Math.round(v) + "%", avgSize: v => v.toFixed(1)};
const VD_DETAILS = {
  posts: ({p, list}) => { const ao = {}; list.forEach(w => ao[w.ao] = (ao[w.ao] || 0) + 1);
    const counts = new Map(); WORKOUTS.filter(inScope).forEach(w => w.pax.forEach(x => counts.set(x, (counts.get(x) || 0) + 1)));
    const board = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), i = board.findIndex(r => r[0] === p);
    const near = i < 0 ? [] : board.slice(Math.max(0, i - 5), i + 6).map(r => ({r, rank: 1 + board.filter(x => x[1] > r[1]).length}));
    return kdSec("By AO", "Posts at each AO and the share of all their posts.", kdTable([["AO", r => esc(r[0]), "l"], ["Posts", r => r[1]], ["Share", r => kdPct(r[1], list.length)]], Object.entries(ao).sort((a, b) => b[1] - a[1])))
      + kdSec("On the leaderboard", "The PAX just above and below.", kdTable([["Rank", x => "#" + x.rank, "l"], ["PAX", x => x.r[0] === p ? `<b>${esc(p)}</b>` : nameBtn(x.r[0]), "l"], ["Posts", x => x.r[1]]], near)) },
  qs: ({p, qList}) => { const ao = {}; qList.forEach(w => ao[w.ao] = (ao[w.ao] || 0) + 1);
    return kdSec("By AO", "", kdTable([["AO", r => esc(r[0]), "l"], ["Qs", r => r[1]]], Object.entries(ao).sort((a, b) => b[1] - a[1]), "No Qs in this range."))
      + kdSec("Every Q", "Newest first, with PAX count.", kdTable([["Date", w => dayCell(w.t), "l"], ["AO", w => esc(w.ao) + (w.qs.length > 1 ? `<small> with ${esc(w.qs.filter(x => x !== p).join(", "))}</small>` : ""), "l"], ["PAX", w => w.n]], qList.slice().reverse(), "No Qs in this range.")) },
  aos: ({p, list}) => { const m = new Map(); list.forEach(w => { if (!m.has(w.ao)) m.set(w.ao, {ao: w.ao, posts: 0, qs: 0, first: w.t, last: w.t}); const a = m.get(w.ao); a.posts++; if (isQ(w, p)) a.qs++; a.last = w.t });
    return kdSec("Every AO", "Most posts first, with the first and latest visit in the range.", kdTable([["AO", r => esc(r.ao), "l"], ["Posts", r => r.posts], ["Qs", r => r.qs], ["First", r => short(r.first), "l"], ["Latest", r => short(r.last), "l"]], [...m.values()].sort((a, b) => b.posts - a.posts || a.ao.localeCompare(b.ao)))) },
  perWeek: ({list}) => { if (!list.length) return ""; const per = new Map(); list.forEach(w => per.set(weekOf(w.t), (per.get(weekOf(w.t)) || 0) + 1));
    const weeks = []; for (let wk = weekOf(list[0].t); wk <= Math.min(scopeRange().b, lastT()); wk += 7) weeks.push(per.get(wk) || 0);
    const bands = [["No posts", 0, 0], ["1 post", 1, 1], ["2 posts", 2, 2], ["3 posts", 3, 3], ["4+ posts", 4, 99]].map(([l, lo, hi]) => [l, weeks.filter(n => n >= lo && n <= hi).length]);
    return kdSec("Weeks by posts", `The ${fmt(weeks.length)} weeks from their first post in the range.`, kdTable([["Posts that week", r => r[0], "l"], ["Weeks", r => r[1]], ["Share", r => kdPct(r[1], weeks.length)]], bands)) },
  pct: ({all, list}) => { if (!list.length) return ""; const B = kdBuckets(Math.max(scopeRange().a, all[0].t), Math.min(scopeRange().b, lastT()));
    return kdSec(`By ${B.unit}`, "Posts, region workout days and the Post %.", kdTable([["When", r => r.full, "l"], ["Posts", r => inB(list, r.a, r.b).length], ["Workout days", r => regionDays(r.a, r.b)], ["Post %", r => kdPct(inB(list, r.a, r.b).length, regionDays(r.a, r.b))]], B.rows.slice().reverse())) },
  longest: ({list}) => kdSec("Longest streaks", `In ${scopeLabel()}.`, STREAK_UNIT === "days" ? runsTable(dayRuns(list), "day") : runsTable(weekRuns(list), "week")),
  current: ({all}) => kdSec("Longest streaks", "All time.", STREAK_UNIT === "days" ? runsTable(dayRuns(all), "day") : runsTable(weekRuns(all), "week")),
  last: ({p, list}) => kdSec("Latest posts", "The 15 most recent in the range.", kdTable([["Date", w => dayCell(w.t), "l"], ["AO", w => esc(w.ao) + (isQ(w, p) ? ` <small class="tag">Q</small>` : ""), "l"], ["PAX", w => w.n]], list.slice(-15).reverse())),
  avgSize: ({list}) => { const m = new Map(); list.forEach(w => { const a = m.get(w.ao) || {ao: w.ao, n: 0, sum: 0}; a.n++; a.sum += w.n; m.set(w.ao, a) });
    return kdSec("By AO", "Average PAX at their workouts there.", kdTable([["AO", r => esc(r.ao), "l"], ["Avg PAX", r => (r.sum / r.n).toFixed(1)], ["Posts", r => r.n]], [...m.values()].sort((a, b) => b.sum / b.n - a.sum / a.n)))
      + kdSec("Biggest workouts", "The 10 biggest they posted at.", kdTable([["Date", w => dayCell(w.t), "l"], ["AO", w => esc(w.ao), "l"], ["PAX", w => w.n]], list.slice().sort((a, b) => b.n - a.n || b.t - a.t).slice(0, 10))) },
  qsrc: ({qsr}) => qsr ? kdSec("Every session", "Newest first.", kdTable([["Date", r => dayCell(r.t), "l"], ["AO", r => esc(r.ao || ""), "l"], ["Led", r => r.q ? "Q" : "", "l"]], qsr.slice().reverse(), "No Q-Source in this range.")) : `<p class="empty">Needs the live sheet.</p>`
};
function openDetail(k){
  if (!LASTP || !VD_DETAILS[k]) return;
  const c = LASTP.cards.find(x => CARD_KEY[x[0]] === k), d = VD_DESC[k], {all, list} = LASTP;
  let bars = null;
  if (VD_BAR[k] && all.length){
    const a = Math.max(scopeRange().a, all[0].t), b = Math.min(scopeRange().b, lastT());
    if (b >= a) bars = {f: VD_FMT[k] || fmt, name: c[0], rows: kdBuckets(a, b).rows.map(r => { const x = inB(all, r.a, r.b); return {...r, v: VD_BAR[k](x, x, r.a, r.b)} })};
  }
  kdOpen({title: `${c[0]} · ${LASTP.p}`, desc: typeof d === "function" ? d() : d, value: c[1], change: esc(c[2] || ""),
    range: k === "current" ? `All time · as of ${long(lastT())}` : isAll() ? `All time · ${long(WORKOUTS[0].t)} – ${long(lastT())}` : kdRange(CUR),
    bars, secs: VD_DETAILS[k](LASTP)});
}
kdBind($("cards"), openDetail);

function calendar(p, all, qsr){
  let a, b;
  if (isAll()){ b = lastT(); a = b - 364 } else ({a, b} = scopeRange());
  $("calSub").textContent = isAll() ? `The 52 weeks up to ${long(lastT())}. Hover or tap a day for the workouts.` : `Every day of ${scopeLabel()}. Hover or tap a day for the workouts.`;
  const byDay = new Map(); all.forEach(w => { if (w.t >= a && w.t <= b){ if (!byDay.has(w.t)) byDay.set(w.t, []); byDay.get(w.t).push(w) } });
  const qsDay = new Map(qsr.map(x => [x.t, x]));
  const qsLine = x => `\nQ Source${x.ao ? ` · ${esc(x.ao)}` : ""}${x.q ? " · Q" : ""}`;
  let h = "", lastMonth = -1;
  for (let wk = weekOf(a); wk <= b; wk += 7){
    const mo = dOf(Math.max(wk, a)).getUTCMonth();
    h += `<span class="m">${mo !== lastMonth ? MON[mo].slice(0,3) : ""}</span>`; lastMonth = mo;
    for (let i = 0; i < 7; i++){
      const t = wk + i;
      if (t < a || t > b){ h += `<span class="d x"></span>`; continue }
      const ws = byDay.get(t), qs = qsDay.get(t), sq = qs ? " s" : "", day = `${DOW_FULL[dOf(t).getUTCDay()]}, ${long(t)}`;
      if (!ws){ h += `<span class="d${sq}" data-tip="${day}\n${qs ? "No workout" : "No post"}${qs ? qsLine(qs) : ""}"></span>`; continue }
      const q = ws.some(w => isQ(w, p)), many = ws.length > 1;
      h += `<span class="d ${many ? "multi" : "p"}${q ? " q" : ""}${sq}" data-tip="${day}${many ? ` · ${ws.length} workouts` : ""}\n${ws.map(w => `${esc(w.ao)} · ${w.n} PAX${isQ(w,p) ? " · Q" : ""}`).join("\n")}${qs ? qsLine(qs) : ""}">${many ? ws.length : ""}</span>`;
    }
  }
  $("cal").innerHTML = h;
  const wrap = $("cal").parentElement; wrap.scrollLeft = wrap.scrollWidth;   // show the latest weeks first on small screens
}

function monthChart(p, list){
  if (!list.length){ $("months").innerHTML = ""; $("monthsX").innerHTML = ""; return }
  const short1 = CUR.b - CUR.a < 100;                        // short ranges show the months of their year
  const y0 = dOf(CUR.a).getUTCFullYear(), y1 = dOf(CUR.b).getUTCFullYear();
  const b = isAll() ? dOf(lastT()) : dOf(short1 ? ymd(y1,11,31) : Math.min(CUR.b, Math.max(lastT(), CUR.a)));
  const start = isAll() ? dOf(list[0].t) : dOf(short1 ? ymd(y0,0,1) : CUR.a);
  const rows = [];
  for (let y = start.getUTCFullYear(), m = start.getUTCMonth(); y*12+m <= b.getUTCFullYear()*12+b.getUTCMonth(); m === 11 ? (y++, m = 0) : m++){
    const ws = list.filter(w => w.y === y && w.m === m+1);
    rows.push({label:`${MON[m].slice(0,3)}${m === 0 || !rows.length ? " ’"+String(y).slice(2) : ""}`, full:`${MON[m]} ${y}`, posts:ws.length, qs:ws.filter(w => isQ(w,p)).length});
  }
  const max = nice(Math.max(1, ...rows.map(r => r.posts)));
  $("months").innerHTML = gridLines(max) + rows.map(r => `<div class="bar" data-tip="${r.full}\n${r.posts} post${r.posts===1?"":"s"}${r.qs ? ` · ${r.qs} Q` : ""}"><i style="height:${r.posts/max*100}%"></i></div>`).join("");
  const every = Math.ceil(rows.length / (innerWidth < 600 ? 5 : 10));
  $("monthsX").innerHTML = rows.map((r,i) => `<span>${i % every === 0 ? r.label : ""}</span>`).join("");
}

function milestones(p, all){
  const qs = all.filter(w => isQ(w, p)), out = [];
  const add = (list, marks, noun) => {
    for (const m of marks){
      if (list.length >= m) out.push({t:list[m-1].t, done:true, text: m === 1 ? `First ${noun}` : `${fmt(m)} ${noun}s`, where:list[m-1].ao});
      else { out.push({t:Infinity, done:false, text:`${fmt(m)} ${noun}s`, where:`${fmt(m - list.length)} to go`}); break }
    }
  };
  add(all, POST_MILESTONES, "post"); add(qs, Q_MILESTONES, "Q");
  out.sort((a,b) => a.t - b.t);
  $("ms").innerHTML = out.map(m => `<li class="${m.done ? "done" : "next"}"><span>${m.text}</span><span>${m.done ? `${esc(m.where)} · ${long(m.t)}` : `next · ${m.where}`}</span></li>`).join("") || `<li><span class="empty">No posts yet.</span></li>`;
}

// Special events: AO names with a year or CSAUP (e.g. "2026 Holla Turkey Bowl"); see isEventAO in data.js
function events(p, list){
  const ev = list.filter(w => isEventAO(w.ao)).reverse();
  $("evSub").textContent = ev.length ? `${ev.length} special event${ev.length===1?"":"s"} in ${scopeLabel()}, newest first.` : `No special events in ${scopeLabel()}.`;
  $("events").innerHTML = ev.map(w => `<li><span>${esc(w.ao)}${isQ(w,p) ? ` <small style="color:var(--muted)">· Q</small>` : ""}</span><span>${long(w.t)} · ${w.n} PAX</span></li>`).join("");
}

// Where they've Q'd: every active AO (Sites tab: not retired, not Q-Source only; special events left out), Q'd or not, all time
// Where they've posted: every AO they went to in the period, shaded by visits, plus the active AOs they haven't been to
function aomap(p, list){
  const by = new Map();
  list.forEach(w => { const x = by.get(w.ao) || {n:0, q:0, last:0}; x.n++; if (isQ(w, p)) x.q++; x.last = Math.max(x.last, w.t); by.set(w.ao, x) });
  const active = [...SITES].filter(([ao,v]) => !v.retired && !v.qsourceOnly && !isEventAO(ao)).map(([ao]) => ao);
  const max = Math.max(1, ...[...by.values()].map(x => x.n)), total = list.length;
  const shade = n => "h" + Math.min(6, 1 + Math.floor(n / max * 5.999));   // 6 steps, the most-visited AO darkest
  const tag = ao => isEventAO(ao) ? "event" : (SITES.get(ao) || {}).retired ? "retired" : (SITES.get(ao) || {}).day || "";
  const went = [...by].map(([ao, x]) => ({ao, ...x})).sort((a, b) => b.n - a.n || b.last - a.last || a.ao.localeCompare(b.ao));
  const missed = active.filter(ao => !by.has(ao)).sort((a, b) => a.localeCompare(b));
  const been = active.filter(ao => by.has(ao)).length;
  $("amapSub").textContent = total ? `${fmt(total)} post${total === 1 ? "" : "s"} at ${went.length} AO${went.length === 1 ? "" : "s"} in ${scopeLabel()}. The darker the tile, the more visits; the line is the share of their posts. Tap a tile for every visit.${missed.length ? " Dashed tiles are active AOs they haven't posted at in this period." : ""}` : `No posts in ${scopeLabel()}.`;
  $("amapSum").innerHTML = active.length && total ? `<b>${been}<span style="font-size:22px;color:var(--muted)"> / ${active.length}</span></b>${pbar(been / active.length * 100)}<span class="sub" style="margin:0">active AOs visited</span>` : "";
  $("amap").innerHTML = went.map(x => { const pct = x.n / total * 100;
      return `<div class="at ${shade(x.n)}"${kdCard(x.ao, x.ao, `${x.n} post${x.n === 1 ? "" : "s"}`)}><span class="ao">${esc(x.ao)}</span><span class="n"><b>${fmt(x.n)}</b>${Math.round(pct)}%${x.q ? ` · ${x.q} Q` : ""}</span><span class="wd">${esc(tag(x.ao))}${tag(x.ao) ? " · " : ""}last ${short(x.last)}</span><span class="bar"><i style="width:${pct}%"></i></span></div>` }).join("")
    + (total ? missed.map(ao => `<div class="at"${kdCard(ao, ao, "no posts")}><span class="ao">${esc(ao)}</span><span class="n"><b>0</b></span><span class="wd">${esc((SITES.get(ao) || {}).day || "")}</span></div>`).join("") : "");
  $("amapKey").innerHTML = total ? `<span>Fewer</span>${[1,2,3,4,5,6].map(i => `<i style="background:var(--h${i})"></i>`).join("")}<span>More visits (most: ${fmt(max)})</span>` : "";
}

// Tap an AO tile (Where they've posted / Where they've Q'd) for every visit or Q there, with the date
function aoVisits(ao, qOnly){
  if (!WHO) return;
  const p = WHO, all = PAX.get(p) || [], here = all.filter(w => w.ao === ao), list = qOnly ? here.filter(w => isQ(w, p)) : here.filter(inScope);
  const num = new Map(list.map((w, i) => [w, i + 1]));
  const others = w => w.qs.filter(x => x !== p);
  const qCell = w => isQ(w, p) ? `<b style="color:var(--ink)">${esc(p)}</b>${others(w).length ? ` + ${esc(others(w).join(", "))}` : ""}` : esc(w.qs.join(", ")) || "–";
  const site = SITES.get(ao) || {}, when = [site.day, site.city].filter(Boolean).join(" · ");
  const n = list.length, word = qOnly ? "Q" : "post";
  let bars = null;
  if (n){ const a = qOnly ? list[0].t : Math.max(scopeRange().a, all[0].t), b = qOnly ? lastT() : Math.min(scopeRange().b, lastT());
    if (b >= a) bars = {name: qOnly ? "Qs" : "Visits", rows: kdBuckets(a, b).rows.map(r => ({...r, v: list.filter(w => w.t >= r.a && w.t <= r.b).length}))} }
  const allHere = here.length, qsHere = here.filter(w => isQ(w, p)).length;
  kdOpen({title: `${ao} · ${p}`,
    range: qOnly ? `All time · as of ${long(lastT())}` : isAll() ? `All time · ${long(WORKOUTS[0].t)} – ${long(lastT())}` : kdRange(CUR),
    desc: qOnly ? `Every workout ${p} has led at ${ao}${when ? ` (${when})` : ""}, newest first. Co-Qs are listed with each one.`
                : `Every workout ${p} posted at ${ao}${when ? ` (${when})` : ""} in ${scopeLabel()}, newest first, with who Q'd and how many PAX were there.`,
    value: `${fmt(n)} ${word}${n === 1 ? "" : "s"}`,
    change: qOnly ? `${fmt(allHere)} post${allHere === 1 ? "" : "s"} here all time` : `${fmt(qsHere)} Q${qsHere === 1 ? "" : "s"} · ${fmt(allHere)} post${allHere === 1 ? "" : "s"} here all time`,
    bars,
    secs: kdSec(qOnly ? "Every Q here" : "Every visit", n ? (qOnly ? `First Q here: ${long(list[0].t)}.` : `First visit in the range: ${long(list[0].t)}. Latest: ${long(list[n - 1].t)}.`) : "",
      kdTable([["#", w => num.get(w)], ["Date", w => `${DOW[w.dow]} ${long(w.t)}`, "l"], ["PAX", w => w.n], [qOnly ? "Co-Qs" : "Q", w => qOnly ? (esc(others(w).join(", ")) || "–") : qCell(w), "l"]],
        list.slice().reverse(), qOnly ? `${esc(p)} hasn't Q'd at ${esc(ao)} yet.` : `No posts at ${esc(ao)} in ${esc(scopeLabel())}.`))});
}
kdBind($("amap"), ao => aoVisits(ao, false));
kdBind($("qmap"), ao => aoVisits(ao, true));

function qmap(p, all){
  const qs = all.filter(w => isQ(w, p)), by = new Map();
  qs.forEach(w => { const x = by.get(w.ao) || {n:0, last:0}; x.n++; x.last = Math.max(x.last, w.t); by.set(w.ao, x) });
  const active = [...SITES].filter(([ao,v]) => !v.retired && !v.qsourceOnly && !isEventAO(ao));
  const tiles = active.map(([ao,v]) => ({ao, v, ...(by.get(ao) || {n:0, last:null})}))
    .sort((a,b) => (b.n > 0) - (a.n > 0) || (b.last || 0) - (a.last || 0) || a.ao.localeCompare(b.ao));
  const done = tiles.filter(x => x.n).length, lastQ = qs.length ? qs[qs.length-1] : null;
  $("qmapSub").textContent = active.length ? `All time, at the region's ${active.length} active AOs. Tap a tile for every Q there.${lastQ ? ` Last Q: ${lastQ.ao}, ${long(lastQ.t)} (${fmt(lastT() - lastQ.t)} days before the latest workout).` : " No Qs yet."}` : "Needs the Sites tab.";
  $("qmapSum").innerHTML = active.length ? `<b>${done}<span style="font-size:22px;color:var(--muted)"> / ${active.length}</span></b>${pbar(done/active.length*100)}<span class="sub" style="margin:0">AOs Q'd</span>` : "";
  $("qmap").innerHTML = tiles.map(x => `<div class="qt${x.n ? " yes" : ""}"${kdCard(x.ao, x.ao, x.n ? `${x.n} Q${x.n===1?"":"s"}` : "no Qs yet")}><span class="ao">${esc(x.ao)}</span><span class="wd">${esc([x.v.day, x.v.city].filter(Boolean).join(" · "))}</span><span class="n">${x.n ? `<b>${x.n}</b>Q${x.n===1?"":"s"}</span><span class="wd">Last Q'd ${long(x.last)}` : "Not Q'd yet"}</span></div>`).join("");
  const other = [...by].filter(([ao]) => !active.some(([a]) => a === ao)).sort((a,b) => b[1].last - a[1].last);
  $("qmapOther").textContent = other.length ? `Also Q'd at (retired AOs and special events): ${other.map(([ao,x]) => `${ao} (${x.n}, last ${short(x.last)} ’${String(dOf(x.last).getUTCFullYear()).slice(2)})`).join(", ")}.` : "";
}

function qsourcePanel(qsr){
  if (!qsr){ $("qsrcSub").textContent = "Needs the live sheet: the built-in copy has no Q-Source columns."; $("qsrc").innerHTML = ""; return }
  const rows = qsr.slice().reverse(), q = rows.filter(x => x.q).length;
  $("qsrcSub").textContent = rows.length ? `${rows.length} Q-Source session${rows.length===1?"":"s"} in ${scopeLabel()}${q ? `, ${q} as Q` : ""}, newest first. These are separate from workouts.` : `No Q-Source sessions in ${scopeLabel()}.`;
  $("qsrc").innerHTML = rows.map(x => `<li><span>${esc(x.ao || "Q Source")}${x.q ? ` <small style="color:var(--muted)">· Q</small>` : ""}${!x.post && x.q ? ` <small style="color:var(--muted)">(Q only)</small>` : ""}</span><span>${DOW[dOf(x.t).getUTCDay()]} ${long(x.t)}</span></li>`).join("");
  $("qsrc").style.cssText = rows.length > 12 ? "max-height:440px;overflow:auto" : "";
}

function log(p, list){
  const rows = list.slice().reverse(), shown = logAll ? rows : rows.slice(0, LOG_ROWS);
  $("log").innerHTML = `<thead><tr><th>Date</th><th class="l">AO</th><th>PAX</th><th class="l">Q</th></tr></thead><tbody>${shown.map(w =>
    `<tr><td class="name">${DOW[w.dow]} ${long(w.t)}</td><td class="l">${esc(w.ao)}</td><td>${w.n}</td><td class="l">${isQ(w,p) ? `<b style='color:var(--ink)'>${esc(p)}</b>` + (w.qs.length > 1 ? " + " + esc(w.qs.filter(x => x !== p).join(", ")) : "") : esc(w.q) || "–"}</td></tr>`).join("")}</tbody>`;
  $("logSub").textContent = `${fmt(rows.length)} workout${rows.length===1?"":"s"} in ${scopeLabel()} (the same as Posts above), newest first.`;
  $("logMore").hidden = rows.length <= LOG_ROWS;
  $("logMore").textContent = logAll ? `Show the latest ${LOG_ROWS}` : `Show all ${fmt(rows.length)} workouts`;
}
$("logMore").addEventListener("click", () => { logAll = !logAll; log(WHO, (PAX.get(WHO) || []).filter(inScope)) });

// ---- Region tables: All PAX, Kotter, Q Kotter, Q Source, AOs (as on the F3 South Fork tools)
const KOTTER_FROM = 14, Q_KOTTER_FROM = 30, KOTTER_TO = 364;
const TOP_N = 10, NEIGHBORS = 2;   // leaderboards: the top 10, then the selected PAX with 2 either side
const todayT = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())/DAY };   // Kotter "days since" counts to today
const TBL = {tab:"pax", all:false, sort:{pax:{key:"posts",dir:-1}, kotter:{key:"days",dir:-1}, qkotter:{key:"days",dir:-1}, qsource:{key:"posts",dir:-1}, aos:{key:"aos",dir:-1}}};
const dateCell = t => t == null ? "–" : `${dOf(t).getUTCMonth()+1}/${dOf(t).getUTCDate()}/${String(dOf(t).getUTCFullYear()).slice(2)}`;
function allTimeStats(){
  const m = new Map();
  for (const [p, l] of PAX){ const qs = l.filter(w => isQ(w, p)); m.set(p, {posts:l.length, q:qs.length, last:l[l.length-1].t, lastQ: qs.length ? qs[qs.length-1].t : null, first:l[0].t}) }
  return m;
}
const TABLES = {
  pax: {label:"All PAX", get cols(){ return [["name","Name"],["posts","Posts"],["q","Q"],["first","1st Post"],["pct","Post %"],["streak", STREAK_UNIT === "days" ? "Daily Streak" : "Weekly Streak"],["ratio","Q Ratio"]] },
    sub: () => `Every PAX who posted in ${scopeLabel()}. 1st Post is all time.`,
    info: () => `Posts and Qs in the period; 1st Post = first post on record; Post % = posts ÷ region workout days since their first post (or the period start); Daily Streak = longest run of consecutive region workout days with a post (Weekly Streak = most consecutive Monday–Sunday weeks with a post; switch with Days / Weeks above the cards); Q Ratio = Qs ÷ posts.\nData: ${W(["date","ao","pax","post","q"])}`,
    rows(){ const out = [];
      for (const [p, all] of PAX){ const l = all.filter(inScope); if (!l.length) continue; const q = l.filter(w => isQ(w,p)).length;
        out.push({name:p, posts:l.length, q, first:all[0].t, pct:postPct(all, l), streak: STREAK_UNIT === "days" ? dailyStreak(l).best : streaks(l).best, ratio: q/l.length*100}) }
      return out },
    cell: {first:dateCell, pct:v => Math.round(v)+"%", ratio:v => Math.round(v)+"%"}},
  kotter: {label:"Kotter", cols:[["name","Name"],["posts","Posts"],["q","Q"],["last","Last Post"],["days","Days Since"]],
    sub: () => `PAX whose last post was ${KOTTER_FROM} to ${KOTTER_TO} days ago (as of today, ${long(todayT())}). All-time counts; not affected by the period. Worth a call.`,
    info: () => `PAX who haven't posted in ${KOTTER_FROM}+ days (up to a year), with all-time posts and Qs. Days Since counts back from today.\nData: ${W(["date","pax","post","q"])}`,
    rows(){ const end = todayT(); return [...allTimeStats()].map(([p,r]) => ({name:p, ...r, days:end - r.last})).filter(r => r.days >= KOTTER_FROM && r.days <= KOTTER_TO) },
    cell: {last:dateCell}},
  qkotter: {label:"Q Kotter", cols:[["name","Name"],["posts","Posts"],["q","Q"],["lastQ","Last Q"],["last","Last Post"],["days","Days Since"]],
    sub: () => `PAX who have Q'd, but not for ${Q_KOTTER_FROM} to ${KOTTER_TO} days (as of today, ${long(todayT())}). Days Since is since their last Q. Not affected by the period.`,
    info: () => `PAX with at least one Q whose last Q was ${Q_KOTTER_FROM}+ days ago (up to a year, counted to today), with all-time posts and Qs and their last post.\nData: ${W(["date","pax","post","q"])}`,
    rows(){ const end = todayT(); return [...allTimeStats()].filter(([,r]) => r.lastQ != null).map(([p,r]) => ({name:p, ...r, days:end - r.lastQ})).filter(r => r.days >= Q_KOTTER_FROM && r.days <= KOTTER_TO) },
    cell: {last:dateCell, lastQ:dateCell}},
  qsource: {label:"Q Source", cols:[["name","Name"],["posts","Posts"],["q","Q"]],
    sub: () => QSOURCE ? (QSOURCE.length ? `Q-Source attendance in ${scopeLabel()} (since ${long(Math.min(...QSOURCE.map(r => r.t)))} overall).` : "No Q-Source rows in the sheet.") : "Needs the live sheet: the built-in copy has no Q-Source columns.",
    info: () => `Q-Source sessions, which aren't counted as workouts anywhere else. Posts = rows with ${CONFIG.cols.master.qsource} = 1; Q = rows with ${CONFIG.cols.master.qqsource} = 1. One per PAX per date.\nData: ${W(["date","pax","qsource","qqsource"])}`,
    rows(){ if (!QSOURCE) return []; const r0 = scopeRange(), m = new Map();
      for (const r of QSOURCE){ if (r.t < r0.a || r.t > r0.b) continue; if (!m.has(r.pax)) m.set(r.pax, {posts:new Set(), q:new Set()}); const x = m.get(r.pax); if (r.post) x.posts.add(r.t); if (r.q) x.q.add(r.t) }
      return [...m].map(([p,x]) => ({name:p, posts:x.posts.size, q:x.q.size})) },
    cell: {}},
  aos: {label:"AOs", cols:[["name","Name"],["posts","Posts"],["aos","AOs Posted"],["aoPct","AO Percent"]],
    sub: () => { const n = new Set(WORKOUTS.filter(w => inScope(w) && !w.dr).map(w => w.ao)).size; return `How many different AOs each PAX posted at in ${scopeLabel()}, out of ${n} AO${n===1?"":"s"} that met.` },
    info: () => `AOs Posted = different AOs a PAX posted at in the period. AO Percent = AOs Posted ÷ AOs with at least one workout in the period. Tip: pick a month for the "this month's AOs" view.\nData: ${W(["date","ao","pax","post"])}`,
    rows(){ const ws = WORKOUTS.filter(w => inScope(w) && !w.dr), total = new Set(ws.map(w => w.ao)).size, m = new Map();
      ws.forEach(w => w.pax.forEach(p => { if (!m.has(p)) m.set(p, {posts:0, aos:new Set()}); const x = m.get(p); x.posts++; x.aos.add(w.ao) }));
      return [...m].map(([p,x]) => ({name:p, posts:x.posts, aos:x.aos.size, aoPct: total ? x.aos.size/total*100 : 0})) },
    cell: {aoPct:v => Math.round(v)+"%"}}
};
// ---- Downrange: every entry for this PAX (all time) and whether it's verified
function drPanel(p){
  const mine = DR.filter(r => r.pax === p), panel = $("drPanel");
  panel.hidden = !mine.length && !HAS_DOWNRANGE;
  if (panel.hidden) return;
  const v = mine.filter(r => r.verified).length;
  $("drSub").textContent = mine.length ? `${fmt(mine.length)} entr${mine.length === 1 ? "y" : "ies"}, ${fmt(v)} verified. Verified ones count in the posts, Qs and Q-Source above; pending ones don't yet. All time.` : "No downrange entries yet.";
  $("drList").innerHTML = drTable(mine);
  $("drAdd").hidden = !HAS_DOWNRANGE;
  $("drAdd").href = "downrange.html#" + new URLSearchParams({pax: p});
}
// ---- Tower Challenge ---------------------------------------------------------
// In the challenge year: G.posts posts, every challenge site G.siteVisits times, G.qs Qs,
// G.qsourceQs Q-Source Qs, G.qsource Q-Source posts and G.events qualifying 1st F events.
// Tower % = sum of progress on each goal (capped at the goal) ÷ sum of the goals, as ranked on the F3 South Fork tools.
const G = CONFIG.tower;
const challengeSites = () => towerSites(SITES);
const towerOf = p => towerProgress(p, PAX.get(p) || [], QSOURCE, SITES, TOWER);   // shared with the Gloom Report (tower.js)
const towerRule = () => towerRuleText(SITES);
const towerMissing = () => [SHOW_QSOURCE && !QSOURCE && "Q Source (needs the live sheet)", !TOWER && `1st F events (the ${CONFIG.tabs.tower} tab couldn't be read)`].filter(Boolean);
// What Tower % means; with a PAX's numbers when given
function towerPctTip(t){
  const sites = challengeSites().length, total = G.posts + sites + G.qs + (SHOW_QSOURCE ? G.qsource + G.qsourceQs : 0) + G.events;
  const goals = [`${fmt(G.posts)} posts`, `${sites} sites`, `${G.qs} Qs`, ...(SHOW_QSOURCE ? [`${G.qsource} Q Source`, `${G.qsourceQs} Q Source Q`] : []), `${G.events} 1st F event`];
  let txt = `${challengePctLabel()} = progress on all ${goals.length === 6 ? "six" : "four"} goals combined.\nEach goal counts up to its target (extra doesn't carry over), then everything done is divided by everything required: ${goals.join(" + ")} = ${fmt(total)}.`;
  if (t){ const done = t.parts.reduce((s,x) => s + Math.min(x.value, x.goal), 0); txt += `\nThis PAX: ${t.parts.map(x => `${fmt(Math.min(x.value,x.goal))}`).join(" + ")} = ${fmt(done)} of ${fmt(total)} = ${Math.floor(done/total*100)}%.` }
  return txt + "\n100% means every goal is met.";
}
const pbar = v => `<span class="pbar"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></span>`;
function towerPanel(p){
  const t = towerOf(p), sites = challengeSites();
  $("towerTitle").textContent = `${challengeName()} ${G.year}`;
  $("towerGo").href = "challenge.html#" + new URLSearchParams({pax: p});
  $("towerSub").textContent = `The ${challengeName()} is ${towerRule()}. Progress = everything done so far (each goal capped) ÷ everything required.` + (towerMissing().length ? ` Not available yet: ${towerMissing().join("; ")}.` : "");
  $("towerPct").innerHTML = `<b>${Math.floor(t.pct)}%${infoTip(towerPctTip(t), challengePctLabel())}</b>${pbar(t.pct)}${t.pct >= 100 ? `<span class="done">Complete</span>` : ""}`;
  $("towerParts").innerHTML = t.parts.map(x => `<div class="tp${x.ratio >= 1 ? " ok" : ""}"><span class="lab">${x.label}</span>${pbar(x.ratio*100)}<span class="val"><b>${fmt(x.value)}</b> / ${fmt(x.goal)}</span></div>`).join("");
  $("towerSites").innerHTML = sites.map(a => `<span class="site${t.visits[a] >= G.siteVisits ? " ok" : ""}" data-tip="${esc(a)}\n${t.visits[a]} of ${G.siteVisits} visits in ${G.year}">${esc(a)} <b>${t.visits[a]}</b></span>`).join("");
  $("towerEvents").innerHTML = TOWER ? (t.attended.length ? `Events: ${t.attended.map(esc).join(", ")}` : "No qualifying 1st F events recorded yet.") : "";
}
// Tapping the Tower panel opens the Challenge page with this PAX picked
document.querySelector(".panel.tower").addEventListener("click", e => {
  if (!WHO || e.target.closest(".info, .snap")) return;
  location.href = "challenge.html#" + new URLSearchParams({pax: WHO});
});
TABLES.tower = {get label(){ return challengeName() }, get cols(){ return [["name","Name"],["pct",challengePctLabel()],["posts","Posts"],["sitesDone",`All Sites ${G.siteVisits}x`],["qs","Qs"],...(SHOW_QSOURCE ? [["qsource","Q Source"],["qsourceQs","Q Source Qs"]] : []),["events","1st F Events"]] },
  sub: () => `The ${challengeName()} is ${towerRule()}. Not affected by the period.` + (towerMissing().length ? ` Not available yet: ${towerMissing().join("; ")}.` : ""),
  info: () => `${challengePctLabel()} = everything done (each goal capped at its target) ÷ everything required, e.g. ${fmt(G.posts)} posts + ${challengeSites().length} sites + ${G.qs} Qs + ${G.qsource} Q Source + ${G.qsourceQs} + ${G.events}. All Sites ${G.siteVisits}x = challenge sites (Challenge = Y on ${CONFIG.tabs.sites}) visited ${G.siteVisits}+ times. Q Source posts/Qs come from the QSource columns; 1st F events from the ${CONFIG.tabs.tower} tab. Goals are set in site-config.js.\nData: ${W(["date","ao","pax","post","q","qsource","qqsource"])}; ${colsUsed("sites",["ao","challenge"])}; ${colsUsed("tower",["name","events"])} + event columns`,
  rows(){ const names = new Set([...PAX].filter(([,l]) => l.some(w => w.y === G.year)).map(([p]) => p));
    return [...names].map(p => ({name:p, ...towerOf(p)})) },
  tips: {pct: () => towerPctTip()},
  cell: {pct: v => `<span class="pcell">${pbar(v)}${Math.floor(v)}%</span>`}};
TBL.sort.tower = {key:"pct", dir:-1};
if (!HAS_CHALLENGE) delete TABLES.tower;   // no CHALLENGE variable: no challenge table
if (!SHOW_QSOURCE) delete TABLES.qsource;  // FiA: no Q-Source table

function drawTabs(){
  $("tblTabs").innerHTML = Object.entries(TABLES).map(([k,t]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k===TBL.tab}">${t.label}</button>`).join("");
}
// Name filters (unchecked = hidden), remembered in this browser
const NAME_FILTERS = [
  ["downrange", "Include downrange", isDownrangeName, "PAX with a region in parentheses, e.g. Raid (Delta)"],
  ["v2", "Include 2.0s", n => /\(\s*2\.0\s*\)/.test(n), "PAX marked (2.0)"]
];
let SHOW = {downrange:false, v2:false};   // retired PAX are hidden site-wide (data.js)
try { SHOW = {...SHOW, ...(JSON.parse(localStorage.getItem("vault-filters")) || {})} } catch(e) {}
const nameShown = n => NAME_FILTERS.every(([k,,test]) => SHOW[k] || !test(n));
$("tblFilters").innerHTML = NAME_FILTERS.map(([k,label,,tip]) => `<label class="chk" title="${tip}"><input type="checkbox" data-f="${k}"${SHOW[k] ? " checked" : ""}>${label}</label>`).join("");
$("tblFilters").addEventListener("change", e => {
  const k = e.target.dataset.f; if (!k) return;
  SHOW[k] = e.target.checked;
  try { localStorage.setItem("vault-filters", JSON.stringify(SHOW)) } catch(err) {}
  regionTable();
});

// ---- Export (Kotter / Q Kotter): names + days since, as a table or just @names
const EXPORTABLE = ["kotter", "qkotter"];
let EXPORT_ROWS = [];
function exportText(){
  const table = document.querySelector('input[name="xpFmt"]:checked').value === "table";
  return table ? `| PAX Name | Days Since |\n\n` + EXPORT_ROWS.map(r => `| @${r.name} | ${r.days} |`).join("\n")
               : EXPORT_ROWS.map(r => "@" + r.name).join(" ");
}
function drawExport(){ $("xpText").value = exportText(); $("xpMsg").textContent = "" }
$("tblExport").addEventListener("click", () => {
  $("xpTitle").textContent = `Export ${TABLES[TBL.tab].label} list`;
  $("xpSub").textContent = `${fmt(EXPORT_ROWS.length)} PAX, in the table's current order, using the checkboxes above.`;
  drawExport(); $("xp").showModal();
});
$("xp").addEventListener("change", e => { if (e.target.name === "xpFmt") drawExport() });
$("xpCopy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("xpText").value); $("xpMsg").textContent = "Copied." }
  catch(e) { $("xpText").select(); document.execCommand && document.execCommand("copy"); $("xpMsg").textContent = "Copied." }
});
$("xpSave").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([$("xpText").value + "\n"], {type:"text/plain"}));
  a.download = `${TBL.tab === "qkotter" ? "q-kotter" : "kotter"}-${iso(todayT())}.txt`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $("xpMsg").textContent = "Downloaded.";
});

function regionTable(){
  drawTabs();
  const T = TABLES[TBL.tab], st = TBL.sort[TBL.tab];
  $("tblSub").textContent = T.sub();
  $("tblInfo").innerHTML = infoTip(T.info(), T.label);
  let rows = T.rows().filter(r => nameShown(r.name) || r.name === WHO);   // the selected PAX is always ranked
  rows.sort((a,b) => { const x = a[st.key], y = b[st.key]; return (typeof x === "string" ? x.localeCompare(y) : (x ?? -1e9) - (y ?? -1e9)) * st.dir || b.posts - a.posts || a.name.localeCompare(b.name) });
  // Top-N + anchored user rank: the top 10, a gap, then the selected PAX with their neighbours
  rows.forEach((r, i) => r.rank = i + 1);
  const me = WHO ? rows.findIndex(r => r.name === WHO) : -1;
  let shown = rows, gap = -1;
  if (!TBL.all){
    shown = rows.slice(0, TOP_N);
    if (me >= TOP_N){
      const from = Math.max(TOP_N, me - NEIGHBORS);
      if (from > TOP_N) gap = shown.length;
      shown = shown.concat(rows.slice(from, me + NEIGHBORS + 1));
    } else if (me >= 0) shown = rows.slice(0, Math.max(TOP_N, me + NEIGHBORS + 1));
  }
  const skipped = gap >= 0 ? shown[gap].rank - TOP_N - 1 : 0;
  const rowHtml = r => `<tr${r.name === WHO ? ' class="me" aria-current="true"' : ""}><td class="rk">${r.rank}</td>${T.cols.map(([k]) => k === "name" ? `<td class="name">${nameBtn(r.name)}</td>` : `<td${TBL.tab === "tower" && k === "pct" ? ` data-tip="${esc(r.name)}\n${esc(towerPctTip(r))}"` : ""}>${T.cell[k] ? T.cell[k](r[k]) : fmt(r[k])}</td>`).join("")}</tr>`;
  $("tbl").innerHTML = `<thead><tr><th class="rk">#</th>${T.cols.map(([k,l]) => `<th${st.key===k ? ` aria-sort="${st.dir>0?"ascending":"descending"}"` : ""}><button type="button" data-sort="${k}">${l}</button>${T.tips && T.tips[k] ? infoTip(T.tips[k](), l) : ""}</th>`).join("")}</tr></thead><tbody>${
    shown.length ? shown.map((r, i) => (i === gap ? `<tr class="gap"><td colspan="${T.cols.length + 1}">⋯ ${fmt(skipped)} more PAX ⋯</td></tr>` : "") + rowHtml(r)).join("")
      + (WHO && me < 0 ? `<tr class="gap"><td colspan="${T.cols.length + 1}">${esc(WHO)} isn't on this list${TBL.tab === "kotter" || TBL.tab === "qkotter" ? " (good news)" : ""}.</td></tr>` : "")
    : `<tr><td class="empty" colspan="${T.cols.length + 1}">${QSOURCE || TBL.tab !== "qsource" ? "No PAX here." : "Needs the live sheet."}</td></tr>`}</tbody>`;
  $("tblMore").hidden = rows.length <= shown.length && !TBL.all;
  $("tblMore").textContent = TBL.all ? `Show the top ${TOP_N}${WHO ? ` and ${WHO}` : ""}` : `Show all ${fmt(rows.length)}`;
  $("tblCount").textContent = me >= 0 ? `${WHO}: #${fmt(me + 1)} of ${fmt(rows.length)}` : `${fmt(rows.length)} PAX`;
  EXPORT_ROWS = rows; $("tblExport").hidden = !EXPORTABLE.includes(TBL.tab) || !rows.length;
}
$("tblTabs").addEventListener("click", e => { const b = e.target.closest("button[data-tab]"); if (!b) return; TBL.tab = b.dataset.tab; TBL.all = false; regionTable(); writeHash(picker.keyOf(CUR)) });
$("tblTabs").addEventListener("keydown", e => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; const ks = Object.keys(TABLES), i = ks.indexOf(TBL.tab); TBL.tab = ks[(i + (e.key === "ArrowRight" ? 1 : ks.length - 1)) % ks.length]; TBL.all = false; regionTable(); $("tblTabs").querySelector('[aria-selected="true"]').focus(); e.preventDefault() });
$("tbl").addEventListener("click", e => { const b = e.target.closest("button[data-sort]"); if (!b) return; const st = TBL.sort[TBL.tab], k = b.dataset.sort; if (st.key === k) st.dir *= -1; else { st.key = k; st.dir = k === "name" ? 1 : -1 } regionTable() });
$("tblMore").addEventListener("click", () => { TBL.all = !TBL.all; regionTable() });

const BOARD_INFO = {
  cal: () => `One square per day. Shaded = posted that day; darker with a number = that many workouts that day; ringed = Q'd${SHOW_QSOURCE ? "; green dot = attended Q Source" : ""}.\nData: ${W(["date","ao","pax","post","q","qsource","qqsource"])}`,
  amap: () => `Every AO this PAX posted at in the period, with how many times (once per workout), their share of this PAX's posts, Qs there and the latest visit. Tiles are shaded by visits: the most-visited AO is darkest. Dashed tiles are active AOs on the ${CONFIG.tabs.sites} tab (not retired${SHOW_QSOURCE ? ", not Q-Source only" : ""}; special events left out) with no post from this PAX in the period.\nData: ${W(["date","ao","pax","post","q"])}; ${colsUsed("sites",["ao","day","retired"])}`,
  qmap: () => `Every active AO on the ${CONFIG.tabs.sites} tab (not retired${SHOW_QSOURCE ? ", not Q-Source only" : ""}; special events left out), showing whether this PAX has Q'd there, how many times and the last time. All time, not affected by the date range.\nData: ${W(["date","ao","pax","post","q"])}; ${colsUsed("sites",["ao","day","city","retired","qsourceOnly"])}`,
  qsrc: () => `Q-Source sessions this PAX attended in the period, newest first, marked Q when they led. Kept separate from workouts and posts.\nData: ${W(["date","ao","pax","qsource","qqsource"])}`,
  months: () => `Calc: this PAX's posts in each month (from their first post, or across the chosen year).\nData: ${W(["date","pax","post","q"])}`,
  dow: () => `Calc: this PAX's posts by weekday of the workout date, and the share of their posts.\nData: ${W(["date","pax","post"])}`,
  buddies: () => `Calc: for every workout this PAX posted at, count the other PAX there; top 10 with the share of this PAX's workouts they shared.\nData: ${W(["date","ao","pax","post"])}`,
  ms: () => `Post milestones (1st, 25, 50, 100, …) and Q milestones (1st, 10, 25, …) from all of this PAX's data, with the AO and date each was reached, plus the next one to go.\nData: ${W(["date","ao","pax","post","q"])}`,
  qs: () => `Workouts this PAX led in the period, with co-Qs and PAX count.\nData: ${W(["date","ao","pax","post","q"])}`,
  tower: () => `Progress toward the ${G.year} ${challengeName()}: ${towerRule()}. Each bar is one goal; the total is everything done (each goal capped) ÷ everything required. Site chips show visits to each challenge site.\nData: ${W(["date","ao","pax","post","q","qsource","qqsource"])}; ${colsUsed("sites",["ao","challenge"])}; ${colsUsed("tower",["name","events"])} + event columns`,
  events: () => `Workouts at special events (AO names with a year or CSAUP, e.g. "2026 Holla Turkey Bowl") this PAX posted at in the period.\nData: ${W(["date","ao","pax","post","q"])}`,
  dr: () => `Posts, Qs and Q-Source at other regions, entered on the Downrange page (AO "${DR_AO || "Downrange"}" or a DR Location on the ${CONFIG.tabs.master} tab). Verified = ${CONFIG.cols.master.drVerified || "DR Verified"} is Yes or True; only verified entries count toward this PAX's totals.\nData: ${W(["date","ao","pax","post","q","qsource","qqsource","drLocation","drVerified"])}`,
  log: () => `Every workout this PAX posted at in the period: date, AO, PAX count and the Q.\nData: ${W(["date","ao","pax","post","q"])}`
};
function drawInfo(){ document.querySelectorAll("[data-info]").forEach(el => el.innerHTML = infoTip(BOARD_INFO[el.dataset.info](), el.dataset.what)) }

// ---- Start -----------------------------------------------------------------
const src = $("source");
function start(){
  drawInfo();
  if (!WORKOUTS.length){ $("tables").hidden = true; return }
  $("tables").hidden = false;
  fillPicker(); render();
}
WORKOUTS = fromCache(); prep(); if (WORKOUTS.length) loadState(); start();
if (WORKOUTS.length) setSource(src, "checking"); else src.textContent = "Loading from the Google Sheet…";
Promise.allSettled([fetchCSV(SHEET_CSV_URL), fetchCSV(SITES_CSV_URL), fetchCSV(ROSTER_CSV_URL), HAS_CHALLENGE ? fetchCSV(TOWER_CSV_URL) : Promise.reject(), fetchPrevious()]).then(([m, s, ro, tw, pv]) => {
  if (pv.status === "fulfilled" && pv.value) PREV = pv.value;
  if (tw.status === "fulfilled") try { const live = towerFromRows(tw.value); if (live.pax.size) TOWER = live } catch(e) {}
  if (s.status === "fulfilled") try { const live = sitesFromRows(s.value); if (live.size) SITES = live } catch(e) {}
  if (ro.status === "fulfilled") try { const live = rosterFromRows(ro.value); if (live.size) ROSTER = live } catch(e) {}
  let live = null, why = m.status === "rejected" ? "check the link and that it's shared as Anyone with the link" : "";
  if (m.status === "fulfilled") try { const l = fromRows(m.value); if (l.length) live = l; else why = "no workouts found" } catch(e) { why = e.message }
  const keepWho = WHO, keepRange = CUR;
  WORKOUTS = live || fromCache(); prep();
  if (WORKOUTS.length){ if (keepRange){ WHO = keepWho && PAX.has(keepWho) ? keepWho : null; CUR = picker.pick(keepRange) } else loadState() }
  start();
  if (live) setSource(src, "live", lastUpdated(WORKOUTS, QSOURCE));
  else if (WORKOUTS.length) setSource(src, "cached");
  else setSource(src, "error", `Couldn't read the sheet: ${why}. See Settings.`);
});
