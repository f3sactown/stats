// Challenge: the current challenge (CHALLENGE variable: name, year and goals) for one PAX:
// progress on each goal, what's left and the pace needed, every qualifying post, site visit,
// Q, Q-Source session and 1st F event, plus the region's standings. The challenge sets the
// period (its year), so there is no date range. Shared maths in tower.js.
// Uses the workout data (date, AO, PAX, post, Q, QSource, Q QSource), Sites (AO, Day, City,
// Q Source Only, Retired, Challenge) and Tower Data (PAX, 1st F Events, event columns).

const DAY = 864e5, STAND_ROWS = 25;
let WORKOUTS = [], SITES = sitesFromCache(), QSOURCE = null, TOWER = towerFromCache();
let PAX = new Map(), WHO = null, standAll = false, ROWS = [];
const G = CONFIG.tower || {};

const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const dOf = t => new Date(t*DAY);
const short = t => `${MON[dOf(t).getUTCMonth()].slice(0,3)} ${dOf(t).getUTCDate()}`;
const dated = t => `${DOW[dOf(t).getUTCDay()]} ${short(t)}`;
const pbar = v => `<span class="pbar"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></span>`;
const one = n => n >= 10 || Number.isInteger(n) ? fmt(Math.ceil(n)) : n.toFixed(1);
const W = f => colsUsed("master", f);
const inStandings = p => !isDownrangeName(p) && !/\(\s*2\.0\s*\)/.test(p);

// ---- Data ------------------------------------------------------------------
function prep(){
  const credit = drCredit(WORKOUTS.downrange);   // verified downrange posts, Qs and Q-Source count toward the challenge
  QSOURCE = WORKOUTS.qsource ? WORKOUTS.qsource.concat(credit.qs) : null;
  if (QSOURCE) QSOURCE.forEach(r => r.t = Date.UTC(r.y, r.m-1, r.d)/DAY);
  WORKOUTS = WORKOUTS.filter(w => !(SITES.get(w.ao) || {}).qsourceOnly).concat(credit.w);
  WORKOUTS.forEach(w => w.t = Date.UTC(w.y, w.m-1, w.d)/DAY);
  WORKOUTS.sort((a,b) => a.t-b.t || a.ao.localeCompare(b.ao));
  PAX = new Map();
  for (const w of WORKOUTS) for (const p of w.pax){ if (!PAX.has(p)) PAX.set(p, []); PAX.get(p).push(w) }
  ROWS = [...PAX].filter(([,l]) => l.some(w => w.y === G.year))
    .map(([p]) => ({name:p, ...prog(p)}))
    .sort((a,b) => b.pct - a.pct || b.posts - a.posts || a.name.localeCompare(b.name));
}
const ranked = () => ROWS.filter(r => inStandings(r.name) || r.name === WHO);   // standings list: no downrange PAX or 2.0s, but always the picked PAX
const prog = p => towerProgress(p, PAX.get(p) || [], QSOURCE, SITES, TOWER);
const inYear = p => (PAX.get(p) || []).filter(w => w.y === G.year);
const missing = () => [SHOW_QSOURCE && !QSOURCE && "Q Source (needs the live sheet)", !TOWER && `1st F events (the ${CONFIG.tabs.tower} tab couldn't be read)`].filter(Boolean);
// Each goal's key, from its label in towerProgress()
const keyOf = label => /^All sites/.test(label) ? "sites" : {"Posts":"posts", "Qs":"qs", "Q Source":"qsource", "Q Source Qs":"qsourceQs", "1st F events":"events"}[label];

// ---- The challenge's clock: Jan 1 – Dec 31 of the challenge year, against today
const START = Date.UTC(G.year, 0, 1)/DAY, END = Date.UTC(G.year, 11, 31)/DAY;
function clock(){
  const n = new Date(), today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())/DAY, span = END - START + 1;
  if (today < START) return {state:"before", daysLeft:span, frac:0, toStart: START - today};
  if (today > END) return {state:"over", daysLeft:0, frac:1};
  return {state:"on", daysLeft: END - today + 1, frac: (today - START + 1) / span};   // today counts as a day left
}
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`;

// ---- PAX picker; the PAX is in the link: #pax=Name
function fillPicker(){
  $("paxList").innerHTML = ROWS.slice().sort((a,b) => b.posts - a.posts || a.name.localeCompare(b.name))
    .map(r => `<option value="${esc(r.name)}">${r.posts} posts in ${G.year}</option>`).join("");
}
function findPax(q){
  q = q.trim().toLowerCase(); if (!q) return null;
  const names = [...ROWS.map(r => r.name), ...PAX.keys()];
  return names.find(n => n.toLowerCase() === q) || names.find(n => n.toLowerCase().startsWith(q)) || names.find(n => n.toLowerCase().includes(q)) || null;
}
function choose(name, scroll = true){
  WHO = name; $("findErr").textContent = ""; if (name) $("find").value = name;
  history.replaceState(null, "", location.pathname + location.search + (name ? "#" + new URLSearchParams({pax:name}) : ""));
  try { localStorage.setItem("challenge", JSON.stringify({who:name})) } catch(e) {}
  render();
  if (name && scroll) $("me").scrollIntoView({block:"start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
$("find").addEventListener("change", () => {
  const v = $("find").value; if (!v.trim()) return;
  const n = findPax(v);
  if (n === WHO){ $("find").value = WHO; return }
  if (n) choose(n); else $("findErr").textContent = `No PAX matches “${v}”.`;
});
$("find").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); $("find").dispatchEvent(new Event("change")) } });
document.addEventListener("click", e => { const b = e.target.closest("button.namebtn[data-pax]"); if (b) choose(b.dataset.pax) });
function loadState(){
  const h = new URLSearchParams(location.hash.slice(1)), asked = h.get("pax");
  let who = asked;
  if (!who) try { who = (JSON.parse(localStorage.getItem("challenge")) || {}).who } catch(e) {}
  if (!who) try { who = (JSON.parse(localStorage.getItem("vault")) || {}).who } catch(e) {}
  WHO = who && PAX.has(who) ? who : null;
  $("find").value = WHO || "";
  $("findErr").textContent = asked && !WHO ? `No PAX named “${asked}” has posted yet.` : "";
}
addEventListener("hashchange", () => { if (WORKOUTS.length){ loadState(); render() } });

// ---- The challenge: rules, time left, region summary ----------------------
function rules(){
  const c = clock(), sites = towerSites(SITES), R = ROWS.filter(r => inStandings(r.name)), done = R.filter(r => r.pct >= 100).length;
  $("chTitle").textContent = `${challengeName()} ${G.year}`;
  document.querySelector("h1").textContent = challengeName();
  $("chSub").textContent = `${towerRuleText(SITES)}. Runs January 1 – December 31, ${G.year}.` + (missing().length ? ` Not available yet: ${missing().join("; ")}.` : "");
  $("chClock").innerHTML = (c.state === "on" ? `<b>${plural(c.daysLeft, "day")}</b><span>left · ${Math.round(c.frac*100)}% of the year gone</span>`
      : c.state === "before" ? `<b>${plural(c.toStart, "day")}</b><span>until it starts</span>` : `<b>Finished</b><span>the challenge year is over</span>`)
    + pbar(c.frac*100);
  const goals = [[fmt(G.posts), "posts"], [`${sites.length} × ${G.siteVisits}`, `visits to every challenge site`], [G.qs, "Qs"],
    ...(SHOW_QSOURCE ? [[G.qsource, "Q Source posts"], [G.qsourceQs, `Q Source Q${G.qsourceQs === 1 ? "" : "s"}`]] : []), [G.events, `1st F event${G.events === 1 ? "" : "s"}`]];
  $("chGoals").innerHTML = goals.map(([n, l]) => `<div class="goal"><b>${n}</b><span>${l}</span></div>`).join("");
  const avg = R.length ? R.reduce((s,r) => s + r.pct, 0) / R.length : 0;
  $("chSum").innerHTML = R.length ? [`<span><b>${fmt(R.length)}</b> PAX in the running</span>`, `<span><b>${done}</b> complete</span>`, `<span><b>${R.filter(r => r.pct >= 75).length}</b> at 75%+</span>`, `<span>average <b>${Math.floor(avg)}%</b></span>`].join("") : `<span>No posts in ${G.year} yet.</span>`;
}

// ---- One PAX ---------------------------------------------------------------
function paceText(x, c){
  const left = Math.max(0, x.goal - x.value);
  if (!left) return `<span class="ok">✓ Done</span>`;
  if (c.state === "over") return `${fmt(left)} short`;
  const weeks = Math.max(1, c.daysLeft / 7);
  let s = `${fmt(left)} to go`;
  if (["posts", "qs", "qsource"].includes(keyOf(x.label)) && c.state === "on"){
    s += ` · ${one(left / weeks)}/week`;
    const due = Math.floor(x.goal * c.frac), d = x.value - due;
    s += d >= 0 ? ` · <span class="ok">on pace</span>` : ` · <span class="behind">${fmt(-d)} behind pace</span>`;
  }
  return s;
}
function profile(){
  const p = WHO, t = prog(p), c = clock(), sites = towerSites(SITES), R = ranked(), rank = R.findIndex(r => r.name === p);
  $("meName").textContent = p;
  const left = t.parts.filter(x => x.value < x.goal);
  $("meMeta").innerHTML = [rank >= 0 ? `<span>Rank <b>${rank+1}</b> of ${fmt(R.length)}</span>` : `<span>No posts in ${G.year} yet</span>`,
    `<span><b>${t.parts.length - left.length}</b> of ${t.parts.length} goals met</span>`,
    t.pct >= 100 ? `<span class="ok"><b>Complete</b></span>` : c.state === "over" ? `<span>Didn't finish</span>` : `<span>Still to do: ${left.map(x => x.label.replace(/^All sites.*/, "sites").toLowerCase()).join(", ")}</span>`].join("");
  $("mePct").innerHTML = `<b>${Math.floor(t.pct)}%${infoTip(pctTip(t), challengePctLabel())}</b>${pbar(t.pct)}${t.pct >= 100 ? `<span class="done">Complete</span>` : ""}`;
  $("meGoals").innerHTML = t.parts.map(x => `<div class="kpi gk${x.ratio >= 1 ? " ok" : ""}"${kdCard(keyOf(x.label), x.label, `${x.value} of ${x.goal}`)}>
      <div class="lab">${x.label}</div><b>${fmt(x.value)}<small> / ${fmt(x.goal)}</small></b>${pbar(x.ratio*100)}<small>${paceText(x, c)}</small></div>`).join("");
  // Challenge sites
  $("meSitesSub").textContent = `${t.sitesDone} of ${sites.length} sites visited ${G.siteVisits}+ times in ${G.year}. Tap a site for each visit.`;
  $("meSites").innerHTML = sites.slice().sort((a,b) => (t.visits[a] >= G.siteVisits) - (t.visits[b] >= G.siteVisits) || t.visits[b] - t.visits[a] || a.localeCompare(b)).map(a => {
    const s = SITES.get(a) || {}, v = t.visits[a], where = [s.day, s.city].filter(Boolean).join(" · ");
    return `<div class="st${v >= G.siteVisits ? " ok" : v ? " some" : ""}"${kdCard("site:" + a, a, `${v} of ${G.siteVisits} visits`)}><span class="ao">${esc(a)}</span>${where ? `<span class="wd">${esc(where)}</span>` : ""}
      <span class="n"><b>${v}</b>of ${G.siteVisits}${v >= G.siteVisits ? " ✓" : ""}</span>${pbar(Math.min(1, v / G.siteVisits) * 100)}</div>`}).join("");
  // 1st F events
  $("meEvents").innerHTML = !TOWER ? `<p class="sub" style="margin:0">The ${esc(CONFIG.tabs.tower)} tab couldn't be read.</p>`
    : TOWER.events.length ? TOWER.events.map(e => `<span class="site${t.attended.includes(e) ? " ok" : ""}">${t.attended.includes(e) ? "✓ " : ""}${esc(e)}</span>`).join("") : `<p class="sub" style="margin:0">No events listed yet.</p>`;
  $("meEvSub").textContent = TOWER ? `${plural(t.events, "event")} attended of ${G.events} needed (${CONFIG.tabs.tower} tab, Y = attended).` : "";
  // Posts by month against the pace needed
  const ws = inYear(p), per = Array.from({length:12}, (_, m) => ws.filter(w => w.m === m+1)), pace = G.posts / 12;
  const top = Math.max(pace, ...per.map(l => l.length)), sc = Math.pow(10, Math.floor(Math.log10(top))), cap = [1,2,2.5,5,10].map(m => m*sc).find(m => m >= top);
  $("meMonths").innerHTML = [cap, cap/2].map(v => `<div class="gl" style="bottom:${v/cap*100}%"><span>${Math.round(v)}</span></div>`).join("")
    + `<div class="pace" style="bottom:${pace/cap*100}%"><span>pace ${one(pace)}</span></div>`
    + per.map((l, m) => { const qs = l.filter(w => w.qs.includes(p)).length;
        return `<div class="bar${l.length >= pace ? " hit" : ""}" data-tip="${MON[m]} ${G.year}\n${plural(l.length, "post")}${qs ? ` · ${plural(qs, "Q")}` : ""}"><i style="height:${l.length/cap*100}%"></i></div>` }).join("");
  $("meMonthsX").innerHTML = MON.map(m => `<span>${m.slice(0,3)}</span>`).join("");
  $("meMonthsSub").textContent = `Posts each month of ${G.year}. The dashed line is the pace for ${fmt(G.posts)} posts (${one(pace)} a month); bars at or above it are green.`;
}
function pctTip(t){
  const total = t.parts.reduce((s,x) => s + x.goal, 0), done = t.parts.reduce((s,x) => s + Math.min(x.value, x.goal), 0);
  return `${challengePctLabel()} = everything done (each goal counts up to its target) ÷ everything required.\n${t.parts.map(x => `${x.label}: ${fmt(Math.min(x.value, x.goal))} of ${fmt(x.goal)}`).join("\n")}\n= ${fmt(done)} of ${fmt(total)} = ${Math.floor(done/total*100)}%`;
}

// ---- Details: every qualifying post, visit, Q, Q-Source session and event ---------
const visitCols = p => [["#", r => r.i], ["Date", r => dated(r.t), "l"], ["AO", r => esc(r.ao), "l"], ["PAX", r => fmt(r.n)], ["Q", r => r.qs.includes(p) ? "<b>Q</b>" : esc(r.q || "–"), "l"]];
const numbered = l => l.map((w, i) => ({...w, i: i+1})).reverse();
const qsrcOf = (p, f) => { const m = new Map(); (QSOURCE || []).filter(r => r.pax === p && r.y === G.year && r[f]).forEach(r => { if (!m.has(r.t)) m.set(r.t, r) }); return [...m.values()].sort((a,b) => a.t - b.t) };
function detail(k){
  const p = WHO, t = prog(p), ws = inYear(p), c = clock(), range = `${challengeName()} · Jan 1 – Dec 31, ${G.year}`;
  const x = t.parts.find(x => keyOf(x.label) === k), months = MON.map((m, i) => ({label: m.slice(0,3), full: `${m} ${G.year}`}));
  const head = x => ({value: `${fmt(x.value)} of ${fmt(x.goal)}`, change: paceText(x, c)});
  if (k.startsWith("site:")){
    const a = k.slice(5), l = ws.filter(w => w.ao === a), s = SITES.get(a) || {};
    return kdOpen({title: a, range, desc: `${p}'s visits to ${a}${s.day ? ` (${s.day}${s.city ? `, ${s.city}` : ""})` : ""} in ${G.year}. The challenge needs ${G.siteVisits} at every challenge site.`,
      value: `${l.length} of ${G.siteVisits}`, change: l.length >= G.siteVisits ? `<span class="ok">✓ Done</span>` : `${G.siteVisits - l.length} to go`,
      bars: {rows: months.map((r, i) => ({...r, v: l.filter(w => w.m === i+1).length})), name: "Visits"},
      secs: kdSec("Every visit", "Newest first.", kdTable(visitCols(p), numbered(l), `No visits in ${G.year} yet.`))});
  }
  if (!x) return;
  if (k === "posts") return kdOpen({title: "Posts", range, desc: `Every workout ${p} posted at in ${G.year}. Q-Source sessions don't count here.`, ...head(x),
    bars: {rows: months.map((r, i) => ({...r, v: ws.filter(w => w.m === i+1).length})), name: "Posts"},
    secs: kdSec("Every post", "Newest first.", kdTable(visitCols(p), numbered(ws), `No posts in ${G.year} yet.`))});
  if (k === "qs"){ const l = ws.filter(w => w.qs.includes(p));
    return kdOpen({title: "Qs", range, desc: `Every workout ${p} Q'd (or co-Q'd) in ${G.year}.`, ...head(x),
      bars: {rows: months.map((r, i) => ({...r, v: l.filter(w => w.m === i+1).length})), name: "Qs"},
      secs: kdSec("Every Q", "Newest first.", kdTable([["#", r => r.i], ["Date", r => dated(r.t), "l"], ["AO", r => esc(r.ao), "l"], ["PAX", r => fmt(r.n)], ["Co-Qs", r => esc(r.qs.filter(q => q !== p).join(", ") || "–"), "l"]], numbered(l), `No Qs in ${G.year} yet.`))});
  }
  if (k === "sites"){ const sites = towerSites(SITES);
    return kdOpen({title: x.label, range, desc: `Challenge sites (Challenge = Y on the ${CONFIG.tabs.sites} tab) ${p} has visited ${G.siteVisits}+ times in ${G.year}.`, ...head(x),
      secs: kdSec("Every challenge site", "", kdTable([["Site", r => esc(r.a), "l"], ["Day", r => esc(r.s.day || "–"), "l"], ["Visits", r => fmt(r.v)], ["Left", r => r.v >= G.siteVisits ? "✓" : G.siteVisits - r.v], ["Last visit", r => r.last ? dated(r.last) : "–", "l"]],
        sites.map(a => { const l = ws.filter(w => w.ao === a); return {a, s: SITES.get(a) || {}, v: l.length, last: l.length ? l[l.length-1].t : null} }).sort((a,b) => a.v - b.v || a.a.localeCompare(b.a))))});
  }
  if (k === "qsource" || k === "qsourceQs"){ const l = qsrcOf(p, k === "qsource" ? "post" : "q");
    return kdOpen({title: x.label, range, desc: k === "qsource" ? `Q-Source sessions ${p} attended in ${G.year} (one per day).` : `Q-Source sessions ${p} led in ${G.year}.`, ...head(x),
      secs: kdSec("Every session", "Newest first.", kdTable([["#", r => r.i], ["Date", r => dated(r.t), "l"], ["Where", r => esc(r.ao || "–"), "l"]], numbered(l), `None in ${G.year} yet.`))});
  }
  if (k === "events") return kdOpen({title: "1st F events", range, desc: `Qualifying 1st F events, from the ${CONFIG.tabs.tower} tab (Y = attended).`, ...head(x),
    secs: kdSec("Events", "", kdTable([["Event", r => esc(r.e), "l"], ["Attended", r => r.y ? "<b>✓ Yes</b>" : "–"]], (TOWER ? TOWER.events : []).map(e => ({e, y: t.attended.includes(e)})), "No events listed yet."))});
}
kdBind($("meGoals"), detail);
kdBind($("meSites"), detail);

// ---- Standings -------------------------------------------------------------
function standings(){
  const rows = ranked(), shown = standAll ? rows : rows.slice(0, STAND_ROWS);
  const me = rows.findIndex(r => r.name === WHO);
  const cols = [["pct", challengePctLabel()], ["posts", "Posts"], ["sitesDone", "Sites"], ["qs", "Qs"], ...(SHOW_QSOURCE ? [["qsource", "Q Source"], ["qsourceQs", "QS Qs"]] : []), ["events", "1st F"]];
  const cell = (r, k) => k === "pct" ? `<span class="pcell">${pbar(r.pct)}${Math.floor(r.pct)}%</span>` : fmt(r[k]);
  const row = (r, i) => `<tr${r.name === WHO ? ' class="me" aria-current="true"' : ""}${r.pct >= 100 ? ' data-done=""' : ""}><td class="rk">${i+1}</td><td class="name"><button type="button" class="namebtn" data-pax="${esc(r.name)}">${esc(r.name)}</button></td>${cols.map(([k]) => `<td>${cell(r, k)}</td>`).join("")}</tr>`;
  $("stand").innerHTML = `<thead><tr><th class="rk">#</th><th>Name</th>${cols.map(([,l]) => `<th>${l}</th>`).join("")}</tr></thead><tbody>${shown.map(row).join("")
    }${!standAll && me >= STAND_ROWS ? `<tr class="gap"><td colspan="${cols.length + 2}">···</td></tr>` + row(rows[me], me) : ""}</tbody>`;
  $("standMore").hidden = rows.length <= STAND_ROWS;
  $("standMore").textContent = standAll ? `Show the top ${STAND_ROWS}` : `Show all ${fmt(rows.length)} PAX`;
  $("standSub").textContent = `Everyone who has posted in ${G.year}, most complete first. Downrange PAX and 2.0s are left out. Tap a name to see their progress.`;
}
$("standMore").addEventListener("click", () => { standAll = !standAll; standings() });

// ---- Info tips -------------------------------------------------------------
const INFO = {
  challenge: () => `The ${challengeName()} runs January 1 – December 31, ${G.year}: ${towerRuleText(SITES)}. Days left counts today.\nData: ${colsUsed("sites", ["ao","day","city","challenge"])}`,
  goals: () => `Each goal's progress in ${G.year}. Pace: what's left ÷ weeks left in the year; "on pace" compares with an even share of the goal by today. Each goal counts up to its target toward ${challengePctLabel()}.\nData: ${W(["date","ao","pax","post","q","qsource","qqsource"])}; ${colsUsed("tower", ["name","events"])} + event columns`,
  sites: () => `Challenge sites are AOs with Challenge = Y on the ${CONFIG.tabs.sites} tab (with no Challenge column, every active site). Each needs ${G.siteVisits} visits in ${G.year}.\nData: ${W(["date","ao","pax","post"])}; ${colsUsed("sites", ["ao","day","city","challenge","retired","qsourceOnly"])}`,
  events: () => `1st F events from the ${CONFIG.tabs.tower} tab: a Y under an event means the PAX attended.\nData: ${colsUsed("tower", ["name","events"])} + event columns`,
  months: () => `Posts each month of ${G.year}, against the even pace needed for ${fmt(G.posts)} posts.\nData: ${W(["date","pax","post","q"])}`,
  tower: towerBoardInfo,
  stand: () => `${challengePctLabel()} = everything done (each goal capped at its target) ÷ everything required. Ties go to more posts.\nData: ${W(["date","ao","pax","post","q","qsource","qqsource"])}; ${colsUsed("sites", ["ao","challenge"])}; ${colsUsed("tower", ["name","events"])} + event columns`
};
function drawInfo(){ document.querySelectorAll("[data-info]").forEach(el => el.innerHTML = infoTip(INFO[el.dataset.info](), el.dataset.what)) }

// ---- Render ----------------------------------------------------------------
function render(){
  const has = HAS_CHALLENGE && WORKOUTS.length > 0;
  $("noChallenge").hidden = HAS_CHALLENGE;
  document.querySelectorAll(".needs-data").forEach(el => el.hidden = !has);
  if (!has) return;
  rules(); standings(); towerBoard(ROWS, WORKOUTS, {pick: choose, who: WHO});
  $("me").hidden = !WHO; $("pickHint").hidden = !!WHO;
  if (WHO) profile();
}
const src = $("source");
function start(){
  drawInfo();
  if (WORKOUTS.length){ fillPicker(); loadState() }
  render();
}
if (HAS_CHALLENGE){ WORKOUTS = fromCache(); prep() }
start();
if (!HAS_CHALLENGE) src.hidden = true;
else {
  if (WORKOUTS.length) setSource(src, "checking"); else src.textContent = "Loading from the Google Sheet…";
  Promise.allSettled([fetchCSV(SHEET_CSV_URL), fetchCSV(SITES_CSV_URL), fetchCSV(TOWER_CSV_URL)]).then(([m, s, tw]) => {
    if (tw.status === "fulfilled") try { const live = towerFromRows(tw.value); if (live.pax.size) TOWER = live } catch(e) {}
    if (s.status === "fulfilled") try { const live = sitesFromRows(s.value); if (live.size) SITES = live } catch(e) {}
    let live = null, why = m.status === "rejected" ? "check the link and that it's shared as Anyone with the link" : "";
    if (m.status === "fulfilled") try { const l = fromRows(m.value); if (l.length) live = l; else why = "no workouts found" } catch(e) { why = e.message }
    const keep = WHO;
    WORKOUTS = live || fromCache(); prep();
    drawInfo();
    if (WORKOUTS.length){ fillPicker(); if (keep && PAX.has(keep)) WHO = keep; else loadState() }
    render();
    if (live) setSource(src, "live", lastUpdated(WORKOUTS, QSOURCE));
    else if (WORKOUTS.length) setSource(src, "cached");
    else setSource(src, "error", `Couldn't read the sheet: ${why}. See Settings.`);
  });
}
