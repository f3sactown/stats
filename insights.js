// Gloom Report page (gloom-report.html): summary cards with sparklines, trend, workout-size histogram,
// day / city / home-region breakdowns, AO and PAX leaderboards, new PAX and
// regulars gone quiet. Every card and chart has an ⓘ explaining its data.
// Sheet, tab and column names come from config.js; counting rules from data.js.

const DAY = 864e5;
const DOW_ORDER = [1,2,3,4,5,6,0];
const DOW_FULL = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const HOME_REGION = CONFIG.region;
const MIA_MIN_POSTS = 10, MIA_FROM_DAYS = 21, MIA_TO_DAYS = 182;
const QK_FROM = 30, QK_TO = 364;   // Q Kotters: last Q 30 to 364 days ago, as on the PAX Vault
const MS_EVERY = 100, MS_NEAR = 15, MS_ACTIVE_DAYS = 30;   // post milestones every 100; "almost there" = within 15 and posted in the last 30 days

let WORKOUTS = [], SITES = sitesFromCache(), ROSTER = rosterFromCache(), PREV = previousFromCache(), FIRST = new Map();
let FIRSTQ = new Map(), LASTVIEW = null;   // first Q on record per PAX (VQs); what the cards last showed (detail view)
let DRC = {w: [], qs: []}, QSOURCE = null, TOWER = towerFromCache(), twAll = false, twRest = false;   // twRest: also list PAX who can no longer finish
let CUR = null;   // current date range {k,label,a,b,pa,pb,prior}; a/b are day numbers
const aoSort = {key:"avg",dir:-1};

const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const dOf = t => new Date(t*DAY);
const short = t => { const d = dOf(t); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}` };
const long = t => `${short(t)}, ${dOf(t).getUTCFullYear()}`;
const isEvent = isEventAO;   // shared rule in data.js

// ---- Preparing data --------------------------------------------------------
function prep(){
  DRC = drCredit(WORKOUTS.downrange);   // verified downrange entries: only the Tower Challenge standings count them
  QSOURCE = WORKOUTS.qsource || null;   // Q-Source rows (Tower Challenge); kept apart from workouts
  WORKOUTS = WORKOUTS.filter(w => !(SITES.get(w.ao) || {}).qsourceOnly);   // Sites "Q Source Only" AOs aren't workouts
  dropEarlyFngs(WORKOUTS, ROSTER, PREV);   // joined F3 before their FNG post here: not an FNG here
  WORKOUTS.forEach(w => { w.t = Date.UTC(w.y, w.m-1, w.d)/DAY; w.dow = dOf(w.t).getUTCDay() });
  WORKOUTS.sort((a,b) => a.t-b.t || a.ao.localeCompare(b.ao));
  FIRST = new Map(); FIRSTQ = new Map();
  for (const w of WORKOUTS){ for (const p of w.pax) if (!FIRST.has(p)) FIRST.set(p, w); for (const q of w.qs) if (!FIRSTQ.has(q)) FIRSTQ.set(q, w) }
}
const HAS_FNG = () => WORKOUTS.some(w => w.fng);
function siteOf(ao){
  if (isEvent(ao)) return {city:"Event", day:"", retired:false};
  const s = SITES.get(ao);
  return s ? {...s, city: s.city || "Other"} : {city:"Other", day:"", retired:false};
}
const inRange = (a,b) => WORKOUTS.filter(w => w.t >= a && w.t <= b);

// Every summary number for a set of workouts in a..b
// Regulars: PAX who averaged at least one post a week in the range (4+ in a month, 13+ in a quarter, 52+ in a
// year), and at least 2 posts in a short range; a range still under way counts up to the latest workout
const regularPosts = (a, b) => Math.max(2, Math.floor((Math.min(b, WORKOUTS.length ? WORKOUTS[WORKOUTS.length-1].t : b) - a + 1) / 7));
function metrics(ws, a, b){
  const posts = ws.reduce((s,w) => s+w.n, 0), pax = new Map(), qs = new Set(), days = new Set(), aos = new Set();
  let fng = 0;
  ws.forEach(w => { w.pax.forEach(p => pax.set(p, (pax.get(p) || 0) + 1)); w.qs.forEach(q => qs.add(q)); days.add(w.t); if (!isEvent(w.ao)) aos.add(w.ao); if (w.fng) fng += w.fng.length });
  const need = regularPosts(a, b), regulars = [...pax.values()].filter(n => n >= need).length;
  return {days:days.size, workouts:ws.length, posts, postsPerDay: days.size ? posts/days.size : 0, uniqueQ:qs.size, unique:pax.size, regulars,
          fng: HAS_FNG() ? fng : null, aoCount:aos.size, postsPerPax: pax.size ? posts/pax.size : 0,
          avg: ws.length ? posts/ws.length : 0, idealPct: ws.length ? ws.filter(w => ideal(w.n)).length/ws.length*100 : 0};
}

// ---- Date range picker (shared, picker.js) ------------------------------------
const ymd = (y,m,d) => Date.UTC(y,m,d)/DAY;            // month is 0-based; overflow rolls over
const picker = makeRangePicker({
  compare: true,
  el: $("picker"), storageKey: "ins-range",
  first: () => WORKOUTS[0].t, last: () => WORKOUTS[WORKOUTS.length-1].t,
  hasData: (a, b) => WORKOUTS.some(w => w.t >= a && w.t <= b),
  onChange: r => { CUR = r; render() }
});
function pickRange(keep){ CUR = picker.pick(keep) }

// ---- Render ----------------------------------------------------------------
function render(){
  picker.draw(CUR);
  const ws = inRange(CUR.a, CUR.b);
  const prev = CUR.pa != null ? inRange(CUR.pa, CUR.pb) : null;
  document.title = pageTitle(`${CUR.k === "custom" ? `${short(CUR.a)} – ${long(CUR.b)}` : CUR.label} Gloom Report`);
  const B = buckets(ws);
  LASTVIEW = {ws, prev, B};
  kpis(ws, prev, B);
  trend(B);
  histogram(ws);
  byDow(ws);
  byCity(ws);
  byRegion(ws);
  aoTable(ws, prev);
  boards(ws);
  newPax();
  milestones();
  mia();
  qKotters();
  towerBoard();
}

// ---- Summary cards ---------------------------------------------------------
const W_COLS = () => colsUsed("master", ["date","ao","pax","post"]);
const CARDS = [
  {k:"days",        label:"1st F Days",            f:v => fmt(v),        tip:() => `Days with at least one workout.\nCalc: count of distinct workout dates.\nData: ${colsUsed("master",["date","post"])}`},
  {k:"workouts",    label:"Total Workouts",        f:v => fmt(v),        tip:() => `Each AO + date with at least one post is one workout.\nCalc: count of AO/date pairs.\nData: ${W_COLS()}`},
  {k:"posts",       label:"Total Posts",           f:v => fmt(v),        tip:() => `Calc: PAX at every workout, added up. A PAX listed twice at one workout counts once${SHOW_QSOURCE ? "; Q-Source rows are left out" : ""}.\nData: ${colsUsed("master",["date","ao","pax","post","qsource","qqsource"])}`},
  {k:"postsPerDay", label:"Average Posts per Day", f:v => v.toFixed(2),  tip:() => `Calc: Total Posts ÷ 1st F Days.\nData: ${W_COLS()}`},
  {k:"uniqueQ",     label:"Unique Q's",            f:v => fmt(v),        tip:() => `Different PAX who led at least one workout.\nCalc: distinct names with ${CONFIG.cols.master.q} = 1.\nData: ${colsUsed("master",["pax","q","post"])}`},
  {k:"unique",      label:"Unique PAX",            f:v => fmt(v),        tip:() => `Different PAX who posted at least once.\nCalc: distinct PAX names.\nData: ${colsUsed("master",["pax","post"])}`},
  {k:"regulars",    label:"Regulars",              f:v => fmt(v),        tip:() => `PAX who averaged at least one post a week in the range.\nCalc: PAX with at least ${regularPosts(CUR.a, CUR.b)} post${regularPosts(CUR.a, CUR.b) === 1 ? "" : "s"} here (one per full week of the range, and at least 2: 4 in a month, 13 in a quarter, 52 in a year; a range still under way counts up to the latest workout).\nData: ${colsUsed("master",["date","pax","post"])}`},
  {k:"fng",         label:"FNG",                   f:v => v == null ? "–" : fmt(v), tip:() => `First-time PAX marked in the workout data.\nCalc: posts with ${CONFIG.cols.master.fng} = 1.\nData: ${colsUsed("master",["pax","fng","post"])}`},
  {k:"aoCount",     label:"AO Count",              f:v => fmt(v),        tip:() => `AOs with at least one workout, not counting special events (names with a year or CSAUP, e.g. "2026 Holla Turkey Bowl").\nCalc: count of distinct AO names.\nData: ${colsUsed("master",["ao","post"])}`},
  {k:"postsPerPax", label:"Average Posts per PAX", f:v => v.toFixed(2),  tip:() => `How often the average PAX posted.\nCalc: Total Posts ÷ Unique PAX.\nData: ${W_COLS()}`},
  {k:"avg",         label:"Avg PAX per Workout",   f:v => v.toFixed(1),  tip:() => `Calc: Total Posts ÷ Total Workouts.\nData: ${W_COLS()}`},
  {k:"idealPct",    label:"Ideal Attendance", f:v => Math.round(v) + "%", pts:true, tip:() => `Share of workouts with ${IDEAL_LO} to ${IDEAL_HI} PAX, the ideal size.\nCalc: workouts with ${IDEAL_LO}–${IDEAL_HI} PAX ÷ Total Workouts. Change is in percentage points.\nData: ${W_COLS()}`}
];
function spark(values){
  const vals = values.map(v => v ?? 0), lo = Math.min(...vals), hi = Math.max(...vals), n = vals.length;
  if (n < 2) return "";
  const y = v => hi === lo ? 14 : 25 - (v - lo)/(hi - lo)*22;
  const pts = vals.map((v,i) => `${(i/(n-1)*100).toFixed(2)},${y(v).toFixed(2)}`).join(" ");
  return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}
function kpis(ws, prev, B){
  const s = metrics(ws, CUR.a, CUR.b), p = prev && prev.length ? metrics(prev, CUR.pa, CUR.pb) : null;
  const per = B.rows.map(r => metrics(r.list, r.a, r.b));
  $("kpis").innerHTML = CARDS.map(c => {
    const v = s[c.k], pv = p ? p[c.k] : null;
    let change = "&nbsp;";
    if (p && v != null && pv != null){
      const d = c.pts ? Math.round(v - pv) : pv ? (v - pv)/pv*100 : null;
      if (d == null) change = `<span class="flat">${c.f(pv)} in ${CUR.prior}</span>`;
      else if (Math.abs(d) < 0.05) change = `<span class="flat">no change</span> vs ${CUR.prior}`;
      else change = `<span class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${c.pts ? Math.abs(d) + " pts" : Math.abs(d).toFixed(1) + "%"}</span> vs ${CUR.prior}`;
    } else if (v == null) change = `<span class="flat">needs the live sheet</span>`;
    const line = v == null ? "" : spark(per.map(m => m[c.k]));
    return `<div class="kpi" data-k="${c.k}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${c.label}: ${c.f(v)}. Show details"><span class="lab">${c.label}${infoTip(c.tip() + `\nLine: per ${B.unit} across the range.\nTap the card for details.`, c.label)}</span><b>${c.f(v)}</b><small>${change}</small>${line}</div>`;
  }).join("");
}

function nice(max){
  if (max <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  for (const m of [1,2,2.5,5,10]) if (m*step >= max) return m*step;
  return 10*step;
}
function grid(max){ return [max, max/2].map(v => `<div class="gl" style="bottom:${v/max*100}%"><span>${fmt(Math.round(v))}</span></div>`).join("") }

// Split the range into day / week / month buckets: {unit, rows:[{k,a,b,label,full,list}]}
function buckets(ws){
  const span = CUR.b - CUR.a + 1, monthly = span > 400, daily = span <= 45;
  const m = new Map();
  if (daily){
    for (let t = CUR.a; t <= CUR.b; t++) m.set(t, {a:t, b:t, label:short(t), full:`${DOW_FULL[dOf(t).getUTCDay()]}, ${long(t)}`});
  } else if (monthly){
    const a = dOf(CUR.a), b = dOf(CUR.b);
    for (let y=a.getUTCFullYear(), mo=a.getUTCMonth(); y*12+mo <= b.getUTCFullYear()*12+b.getUTCMonth(); mo===11 ? (y++, mo=0) : mo++){
      const k = y*100+mo+1;
      m.set(k, {a:Math.max(CUR.a, ymd(y,mo,1)), b:Math.min(CUR.b, ymd(y,mo+1,0)), label:`${MON[mo].slice(0,3)}${mo===0 || m.size===0 ? " ’"+String(y).slice(2) : ""}`, full:`${MON[mo]} ${y}`});
    }
  } else {
    for (let t = CUR.a - ((dOf(CUR.a).getUTCDay()+6)%7); t <= CUR.b; t += 7) m.set(t, {a:Math.max(t, CUR.a), b:Math.min(t+6, CUR.b), label:short(t), full:`Week of ${long(t)}`});
  }
  const keyOf = monthly ? w => w.y*100+w.m : daily ? w => w.t : w => w.t - ((w.dow+6)%7);
  for (const r of m.values()) r.list = [];
  ws.forEach(w => { const r = m.get(keyOf(w)); if (r) r.list.push(w) });
  return {unit: monthly ? "month" : daily ? "day" : "week", rows:[...m.values()]};
}
function trend(B){
  const rows = B.rows.map(r => { const pax = new Set(); r.list.forEach(w => w.pax.forEach(p => pax.add(p)));
    return {...r, posts:r.list.reduce((s,w) => s+w.n, 0), workouts:r.list.length, unique:pax.size} });
  $("trendTitle").textContent = `Posts per ${B.unit}`;
  $("trendUnit").textContent = B.unit;
  const max = nice(Math.max(1, ...rows.map(r => r.posts)));
  $("trend").innerHTML = grid(max) + rows.map(r =>
    `<div class="bar" data-tip="${esc(r.full)}\n${fmt(r.posts)} posts · ${r.workouts} workouts\n${r.unique} unique PAX"><i style="height:${r.posts/max*100}%"></i></div>`).join("");
  const every = Math.ceil(rows.length / (innerWidth < 600 ? 5 : 9));
  $("trendX").innerHTML = rows.map((r,i) => `<span>${i % every === 0 ? r.label : ""}</span>`).join("");
}

function histogram(ws){
  const CAP = 25, counts = Array(CAP+1).fill(0);
  ws.forEach(w => counts[Math.min(w.n, CAP)]++);
  const max = nice(Math.max(1, ...counts));
  const N = CAP, pos = i => `calc(34px + (100% - 34px) * ${i/N})`;
  let h = grid(max);
  h += `<div class="band" style="left:${pos(IDEAL_LO-1)};width:calc((100% - 34px) * ${(IDEAL_HI-IDEAL_LO+1)/N})"><span>IDEAL</span></div>`;
  h += `<div class="cap" style="left:${pos(18)}"><span>DRTF · 18</span></div>`;
  for (let n = 1; n <= CAP; n++){
    const b = bin(n), c = counts[n], lab = n === CAP ? `${CAP}+ PAX` : `${n} PAX`;
    h += `<div class="bar" data-tip="${lab}\n${c} workout${c===1?"":"s"}"><i style="height:${c/max*100}%;background:var(${b.c})"></i></div>`;
  }
  $("hist").innerHTML = h;
  const show = new Set([1,4,IDEAL_LO,12,IDEAL_HI,18,22,CAP]);
  $("histX").innerHTML = Array.from({length:CAP}, (_,i) => i+1).map(n => `<span>${show.has(n) ? (n===CAP ? CAP+"+" : n) : ""}</span>`).join("");
}

function hbars(el, rows, valueOf, labelOf){
  if (!rows.length){ el.innerHTML = `<p class="empty">No workouts in this period.</p>`; return }
  const max = Math.max(...rows.map(valueOf));
  el.innerHTML = rows.map(r => `<div class="hb"><span class="lab">${esc(r.name)}</span><span class="track"><i style="width:${valueOf(r)/max*100}%"></i></span><span class="val">${labelOf(r)}</span></div>`).join("");
}
function byDow(ws){
  const rows = DOW_ORDER.map(d => {
    const list = ws.filter(w => w.dow === d && !isEvent(w.ao));
    return {name: DOW_FULL[d], workouts: list.length, avg: list.length ? list.reduce((s,w) => s+w.n, 0)/list.length : 0};
  }).filter(r => r.workouts);
  hbars($("dow"), rows, r => r.avg, r => `<b>${r.avg.toFixed(1)}</b> · ${r.workouts}`);
}
function byCity(ws){
  const m = new Map();
  ws.forEach(w => { const s = siteOf(w.ao).city; if (!m.has(s)) m.set(s, {name:s, posts:0, workouts:0}); const r = m.get(s); r.posts += w.n; r.workouts++ });
  m.delete("Event");   // special events aren't in a city
  const rows = [...m.values()].sort((a,b) => b.posts-a.posts);
  hbars($("city"), rows, r => r.posts, r => `<b>${fmt(r.posts)}</b> · ${(r.posts/r.workouts).toFixed(1)} avg`);
}

// ---- Tables ----------------------------------------------------------------
function sortRows(rows, st){
  return rows.sort((a,b) => {
    const x = a[st.key], y = b[st.key];
    if (typeof x === "string") return x.localeCompare(y) * st.dir;
    return ((x ?? -1e9) - (y ?? -1e9)) * st.dir || a.name.localeCompare(b.name);
  });
}
function thead(cols, st){
  return `<thead><tr>${cols.map(([k,l,c]) => `<th${c ? ` class="${c}"` : ""}${st.key===k ? ` aria-sort="${st.dir>0?"ascending":"descending"}"` : ""}><button type="button" data-sort="${k}">${l}</button></th>`).join("")}</tr></thead>`;
}
function onSort(tableId, st, redraw){
  $(tableId).addEventListener("click", e => {
    const b = e.target.closest("button[data-sort]"); if (!b) return;
    const k = b.dataset.sort;
    if (st.key === k) st.dir *= -1; else { st.key = k; st.dir = k === "name" ? 1 : -1 }
    redraw();
  });
}
const chip = v => { const b = bin(Math.round(v)) || BINS[0]; return `<span class="chip${ideal(Math.round(v)) ? " ideal" : ""}" style="background:var(${b.c});color:${b.t}">${v.toFixed(1)}</span>` };

let AO_ROWS = [];
function aoTable(ws, prev){
  const group = list => { const m = new Map(); list.forEach(w => { if (!m.has(w.ao)) m.set(w.ao, []); m.get(w.ao).push(w) }); return m };
  const now = group(ws), before = prev ? group(prev) : new Map();
  AO_ROWS = [...now].map(([ao, list]) => {
    const posts = list.reduce((s,w) => s+w.n, 0), pax = new Set(), qs = {};
    list.forEach(w => { w.pax.forEach(p => pax.add(p)); w.qs.forEach(q => qs[q] = (qs[q]||0) + 1) });
    const site = siteOf(ao), avg = posts/list.length;
    const usual = site.day || DOW_FULL[Object.entries(list.reduce((c,w) => (c[w.dow]=(c[w.dow]||0)+1, c), {})).sort((a,b) => b[1]-a[1])[0][0]];
    const pl = before.get(ao), pavg = pl ? pl.reduce((s,w) => s+w.n, 0)/pl.length : null;
    const topQ = Object.entries(qs).sort((a,b) => b[1]-a[1])[0];
    return {name:ao, day:usual, city:site.city, retired:site.retired, workouts:list.length, avg,
            idealPct: list.filter(w => ideal(w.n)).length/list.length*100, unique:pax.size,
            topQ: topQ ? `${topQ[0]} (${topQ[1]})` : "", change: pavg == null ? null : avg - pavg};
  });
  drawAo();
}
function drawAo(){
  const t = $("aoTable");
  if (!AO_ROWS.length){ t.innerHTML = `<tbody><tr><td class="empty">No workouts in this period.</td></tr></tbody>`; return }
  const cols = [["name","AO"],["workouts","Workouts"],["avg","Avg PAX"],["idealPct",`In ${IDEAL_LO}–${IDEAL_HI}`],["unique","Unique PAX"],["topQ","Top Q","l"],["change","Change"]];
  const sorted = sortRows(AO_ROWS, aoSort), rows = sorted.filter(r => r.city !== "Event").concat(sorted.filter(r => r.city === "Event"));
  t.innerHTML = thead(cols, aoSort) + "<tbody>" + rows.map(r =>
    `<tr><td class="name">${esc(r.name)}${r.retired ? `<span class="tag">retired</span>` : ""}<small>${esc([r.day, r.city].filter(Boolean).join(" · "))}</small></td>
     <td>${r.workouts}</td><td>${chip(r.avg)}</td><td>${Math.round(r.idealPct)}%</td><td>${r.unique}</td>
     <td class="l">${esc(r.topQ) || "–"}</td>
     <td class="delta">${r.change == null ? "new" : (r.change >= 0 ? "▲ " : "▼ ") + Math.abs(r.change).toFixed(1)}</td></tr>`).join("") + "</tbody>";
}
onSort("aoTable", aoSort, drawAo);

// Leaderboards: most posts, most Qs and longest weekly streaks in the range; each name opens the PAX in the PAX Vault
const BOARD_ROWS = 10;
const weekOf = t => t - ((dOf(t).getUTCDay()+6)%7);          // Monday of that week
// Daily streak: consecutive region workout days with a post (days with no workout anywhere don't break it)
function bestDaily(ts, dayIx){
  const ix = [...new Set(ts.map(t => dayIx.get(t)))].sort((a,b) => a-b); let best = 0, run = 0, prev = null;
  for (const i of ix){ run = prev != null && i - prev === 1 ? run + 1 : 1; best = Math.max(best, run); prev = i }
  return best;
}
let STREAK_UNIT = "weeks", streakBoard = () => {};
try { if ((localStorage.getItem("streak-unit") || localStorage.getItem("gr-streak")) === "days") STREAK_UNIT = "days" } catch(e) {}   // shared with the PAX Vault
$("streakUnit").addEventListener("click", e => { const b = e.target.closest("button[data-u]"); if (!b) return;
  STREAK_UNIT = b.dataset.u; try { localStorage.setItem("streak-unit", STREAK_UNIT) } catch(err) {} streakBoard(); drawPanelInfo() });
function bestWeekly(ts){
  const weeks = [...new Set(ts.map(weekOf))].sort((a,b) => a-b); let best = 0, run = 0, prev = null;
  for (const wk of weeks){ run = prev != null && wk - prev === 7 ? run + 1 : 1; best = Math.max(best, run); prev = wk }
  return best;
}
const vaultLink = n => `<a class="namebtn" href="pax-vault.html#${new URLSearchParams({pax:n, range:picker.keyOf(CUR)})}">${esc(n)}</a>`;
function boards(ws){
  const posts = new Map(), qs = new Map(), days = new Map();
  ws.forEach(w => { w.pax.forEach(p => { posts.set(p, (posts.get(p)||0) + 1); if (!days.has(p)) days.set(p, []); days.get(p).push(w.t) }); w.qs.forEach(q => qs.set(q, (qs.get(q)||0) + 1)) });
  const top = m => [...m].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0, BOARD_ROWS);
  const li = (rows, unit) => rows.map(([n,v],i) => `<li><span><span class="rank">${i+1}.</span>${vaultLink(n)}</span><span>${fmt(v)} ${unit}</span></li>`).join("") || `<li><span class="empty">No data.</span></li>`;
  $("bPosts").innerHTML = li(top(posts), "posts");
  $("bQs").innerHTML = li(top(qs), "Qs");
  streakBoard = () => {
    document.querySelectorAll("#streakUnit button").forEach(b => b.setAttribute("aria-pressed", b.dataset.u === STREAK_UNIT));
    const daily = STREAK_UNIT === "days", dayIx = daily ? new Map([...new Set(ws.map(w => w.t))].sort((a,b) => a-b).map((t,i) => [t,i])) : null;
    $("bStreak").innerHTML = li(top(new Map([...days].map(([p,t]) => [p, daily ? bestDaily(t, dayIx) : bestWeekly(t)]))), daily ? "days" : "weeks");
  };
  streakBoard();
}

// Tower Challenge standings for the challenge year (not the date range): most complete first.
// Downrange PAX and 2.0s are left out, as on the PAX Vault's table by default. Shared maths in tower.js.
const TW_ROWS = 15;
function towerBoard(){
  $("towerPanel").hidden = !HAS_CHALLENGE; if (!HAS_CHALLENGE) return;   // no CHALLENGE variable: no challenge section
  const G = CONFIG.tower, byPax = new Map();
  WORKOUTS.concat(DRC.w).forEach(w => { if (w.y === G.year) w.pax.forEach(p => { if (!byPax.has(p)) byPax.set(p, []); byPax.get(p).push(w) }) });
  const qsrc = QSOURCE && QSOURCE.concat(DRC.qs);
  const rows = [...byPax].filter(([p]) => !isDownrangeName(p) && !/\(\s*2\.0\s*\)/.test(p))
    .map(([p, ws]) => ({name:p, ...towerProgress(p, ws, qsrc, SITES, TOWER)}))
    .sort((a,b) => b.pct - a.pct || b.posts - a.posts || a.name.localeCompare(b.name));
  // the days left start the day after the newest workout in the sheet
  const from = WORKOUTS.reduce((m,w) => Math.max(m, Date.UTC(w.y, w.m-1, w.d) / 864e5), 0) + 1;
  rows.forEach((r,i) => { r.rank = i + 1; r.can = towerCanFinish(r, SITES, from) });
  const out = rows.filter(r => !r.can).length, list = twRest ? rows : rows.filter(r => r.can);
  const done = rows.filter(r => r.pct >= 100).length, missing = [SHOW_QSOURCE && !QSOURCE && "Q Source (needs the live sheet)", !TOWER && `1st F events (the ${CONFIG.tabs.tower} tab couldn't be read)`].filter(Boolean);
  $("twTitle").textContent = `${challengeName()} ${G.year}`;
  $("twSub").textContent = `${towerRuleText(SITES)}. Showing those who have finished or can still finish in the days left; most complete first. Tap a name for their full progress on the Challenge page. Not affected by the date range.` + (missing.length ? ` Not available yet: ${missing.join("; ")}.` : "");
  const avg = rows.length ? rows.reduce((s,r) => s + r.pct, 0)/rows.length : 0;
  $("twSum").innerHTML = rows.length ? [`<span><b>${fmt(rows.length)}</b> PAX taking part</span>`, `<span><b>${done}</b> complete</span>`, `<span><b>${rows.filter(r => r.can && r.pct < 100).length}</b> can still finish</span>`, `<span><b>${rows.filter(r => r.pct >= 75).length}</b> at 75%+</span>`, `<span>average <b>${Math.floor(avg)}%</b></span>`].join("")
    + (out ? `<label class="chk tw-rest"><input type="checkbox" id="twRest"${twRest ? " checked" : ""}>Show the ${fmt(out)} who can't finish</label>` : "") : "";
  if ($("twRest")) $("twRest").addEventListener("change", e => { twRest = e.target.checked; towerBoard() });
  const shown = twAll ? list : list.slice(0, TW_ROWS);
  const link = n => `<a class="namebtn" href="challenge.html#${new URLSearchParams({pax:n})}">${esc(n)}</a>`;
  const SHORT = {"Posts":"Posts", "Qs":"Qs", "Q Source":"Q Source", "Q Source Qs":"QS Qs", "1st F events":"1st F"};
  $("twList").innerHTML = shown.map((r,i) => `<li class="tw${r.pct >= 100 ? " done" : ""}${r.can ? "" : " out"}" data-pax="${esc(r.name)}"><span class="rank">${r.rank}.</span><span class="who">${link(r.name)}${r.can ? "" : ` <span class="tw-out">Out of time</span>`}</span>
      <span class="pct" data-tip="${esc(r.name)}\n${r.parts.map(x => `${x.label}: ${fmt(x.value)} of ${fmt(x.goal)}`).join("\n")}">${`<span class="pbar"><i style="width:${Math.min(100, r.pct)}%"></i></span>`}<b>${Math.floor(r.pct)}%</b></span>
      <span class="goals">${r.parts.map(x => `<span class="g${x.ratio >= 1 ? " ok" : ""}" style="--p:${Math.round(x.ratio*100)}%">${SHORT[x.label] || "Sites"} <b>${fmt(x.value)}/${fmt(x.goal)}</b></span>`).join("")}</span></li>`).join("")
    || `<li class="tw"><span></span><span class="empty">${rows.length ? `No one can finish in the time left. Tick “Show the ${fmt(out)} who can't finish” to see everyone.` : `No posts in ${G.year} yet.`}</span></li>`;
  $("twMore").hidden = list.length <= TW_ROWS;
  $("twMore").textContent = twAll ? `Show the top ${TW_ROWS}` : `Show all ${fmt(list.length)} PAX`;
}
$("twMore").addEventListener("click", () => { twAll = !twAll; towerBoard() });
// Tapping anywhere on a PAX's row opens the Challenge page with them picked
$("twList").addEventListener("click", e => { const li = e.target.closest("li[data-pax]"); if (!li || e.target.closest("a, .info")) return;
  location.href = "challenge.html#" + new URLSearchParams({pax: li.dataset.pax}) });

// FNG's: PAX marked as an FNG (the workout data's FNG column) on a post in the range, newest first
function newPax(){
  const list = [];
  for (const w of inRange(CUR.a, CUR.b)) for (const p of (w.fng || [])) list.push({name:p, ao:w.ao, t:w.t});
  list.sort((a,b) => b.t-a.t || a.name.localeCompare(b.name));
  const known = WORKOUTS.some(w => w.fng);
  $("newPaxSub").textContent = !known ? "Needs the live sheet (the built-in copy has no FNG column)."
    : `${list.length} FNG${list.length === 1 ? "" : "s"} in the range, newest first, with where they posted.`;
  $("newPax").innerHTML = list.length ? list.map(r => `<li><span>${esc(r.name)}</span><span>${esc(r.ao)} · ${short(r.t)}</span></li>`).join("")
    : `<li><span class="empty">${known ? "No FNGs marked in this range." : "No FNG data yet."}</span></li>`;
  $("newPax").style.cssText = list.length > 12 ? "max-height:440px;overflow:auto" : "";
}

function byRegion(ws){
  const el = $("region");
  if (!ROSTER){ el.innerHTML = `<p class="empty">Needs the Roster tab, which couldn't be read.</p>`; return }
  const m = new Map();
  ws.forEach(w => w.pax.forEach(p => {
    const reg = (ROSTER.get(p) || {}).region || "Not on roster";
    if (!m.has(reg)) m.set(reg, {name:reg, posts:0, pax:new Set()});
    const r = m.get(reg); r.posts++; r.pax.add(p);
  }));
  // named regions by posts, then "Not on roster", then "Other" at the bottom
  const last = n => n === "Other" ? 2 : n === "Not on roster" ? 1 : 0;
  const rows = [...m.values()].sort((a,b) => last(a.name) - last(b.name) || b.posts - a.posts);
  hbars(el, rows, r => r.posts, r => `<b>${fmt(r.posts)}</b> · ${r.pax.size} PAX`);
}

// Post milestones: who reached a multiple of 100 posts in the range, and active PAX closing in on the next one
function milestones(){
  const end = WORKOUTS[WORKOUTS.length-1].t, m = new Map(), hit = [];
  for (const w of WORKOUTS) for (const p of w.pax){
    if (!m.has(p)) m.set(p, {posts: 0, last: 0, recent: 0});
    const r = m.get(p); r.posts++; r.last = w.t;
    if (end - w.t < 56) r.recent++;
    if (r.posts % MS_EVERY === 0 && w.t >= CUR.a && w.t <= CUR.b && !isDownrangeName(p)) hit.push({p, n: r.posts, t: w.t, ao: w.ao});
  }
  const link = p => `<a class="namebtn" href="pax-vault.html#${new URLSearchParams({pax: p, range: "all"})}">${esc(p)}</a>`;
  hit.sort((a, b) => b.t - a.t || b.n - a.n || a.p.localeCompare(b.p));
  $("msSub").textContent = `${hit.length} milestone${hit.length === 1 ? "" : "s"} of ${MS_EVERY}, ${MS_EVERY * 2}, ${MS_EVERY * 3}… posts reached in the range, newest first. Counts every post on record.`;
  $("msHit").innerHTML = hit.length ? hit.map(r => `<li><span>${link(r.p)} <b class="ms-n">${fmt(r.n)}</b></span><span>${esc(r.ao)} · ${short(r.t)}</span></li>`).join("")
    : `<li><span class="empty">No one hit a ${MS_EVERY}-post milestone in this range.</span></li>`;
  $("msHit").style.cssText = hit.length > 10 ? "max-height:400px;overflow:auto" : "";
  const near = [...m].filter(([p, r]) => !isDownrangeName(p) && end - r.last < MS_ACTIVE_DAYS && r.posts >= MS_EVERY - MS_NEAR && MS_EVERY - r.posts % MS_EVERY <= MS_NEAR)
    .map(([p, r]) => ({p, posts: r.posts, next: (Math.floor(r.posts / MS_EVERY) + 1) * MS_EVERY, perWk: r.recent / 8}))
    .sort((a, b) => (a.next - a.posts) - (b.next - b.posts) || b.next - a.next || a.p.localeCompare(b.p));
  $("msNearSub").textContent = `Active PAX (a post in the last ${MS_ACTIVE_DAYS} days) within ${MS_NEAR} posts of their next milestone, as of ${long(end)}. Closest first, with a guess at when.`;
  $("msNear").innerHTML = near.length ? near.map(r => { const togo = r.next - r.posts, wks = r.perWk ? Math.ceil(togo / r.perWk) : null;
      return `<li><span>${link(r.p)} <small style="color:var(--muted)">· ${fmt(r.posts)} → ${fmt(r.next)}</small></span><span>${togo} to go${wks != null ? ` · ~${wks} wk${wks === 1 ? "" : "s"}` : ""}</span></li>` }).join("")
    : `<li><span class="empty">Nobody is within ${MS_NEAR} posts right now.</span></li>`;
  $("msNear").style.cssText = near.length > 10 ? "max-height:400px;overflow:auto" : "";
}

function mia(){
  const end = WORKOUTS[WORKOUTS.length-1].t, m = new Map();
  WORKOUTS.forEach(w => w.pax.forEach(p => {
    if (!m.has(p)) m.set(p, {posts:0, last:0, aos:{}});
    const r = m.get(p); r.posts++; r.last = Math.max(r.last, w.t); r.aos[w.ao] = (r.aos[w.ao]||0) + 1;
  }));
  const list = [...m].filter(([p,r]) => !isDownrangeName(p) && r.posts >= MIA_MIN_POSTS && end - r.last >= MIA_FROM_DAYS && end - r.last <= MIA_TO_DAYS)
    .sort((a,b) => b[1].posts - a[1].posts || b[1].last - a[1].last);
  $("miaSub").textContent = `Regulars (${MIA_MIN_POSTS}+ posts) whose last post was 3 to 26 weeks before ${long(end)}. Downrange PAX are left out. Worth a call.`;
  $("mia").innerHTML = list.length ? list.map(([p,r]) => {
    const home = Object.entries(r.aos).sort((a,b) => b[1]-a[1])[0][0], wk = Math.floor((end - r.last)/7);
    return `<li><span>${esc(p)} <small style="color:var(--muted)">· ${r.posts} posts, mostly ${esc(home)}</small></span><span>${short(r.last)} · ${wk} wk${wk===1?"":"s"}</span></li>`;
  }).join("") : `<li><span class="empty">Everyone's posting. Nobody to chase.</span></li>`;
  $("mia").style.cssText = list.length > 12 ? "max-height:440px;overflow:auto" : "";
}

// Q Kotters: PAX who have Q'd, but not for 30 to 364 days (to today). Same list as the PAX Vault's Q Kotter tab (downrange and 2.0s left out)
function qKotters(){
  const n = new Date(), today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY, m = new Map();
  for (const w of WORKOUTS) for (const p of w.pax){
    if (!m.has(p)) m.set(p, {posts: 0, q: 0, last: 0, lastQ: null});
    const r = m.get(p); r.posts++; r.last = w.t; if (w.qs.includes(p)){ r.q++; r.lastQ = w.t }
  }
  const rows = [...m].filter(([p, r]) => r.lastQ != null && !isDownrangeName(p) && !/\(\s*2\.0\s*\)/.test(p))
    .map(([p, r]) => ({p, ...r, days: today - r.lastQ})).filter(r => r.days >= QK_FROM && r.days <= QK_TO)
    .sort((a, b) => b.days - a.days || a.p.localeCompare(b.p));
  const d = t => { const x = dOf(t); return `${x.getUTCMonth() + 1}/${x.getUTCDate()}/${String(x.getUTCFullYear()).slice(2)}` };
  const link = p => `<a class="namebtn" href="pax-vault.html#${new URLSearchParams({pax: p, range: "all", board: "qkotter"})}">${esc(p)}</a>`;
  $("qkSub").textContent = `${rows.length} PAX who have Q'd, but not for ${QK_FROM} to ${QK_TO} days (as of today, ${long(today)}). Longest since their last Q first; “active” means they posted in the last ${QK_FROM} days, so they’re still around to ask. Not affected by the date range.`;
  $("qk").innerHTML = rows.length ? `<thead><tr><th class="l">PAX</th><th>Posts</th><th>Qs</th><th>Last Q</th><th>Last post</th><th>Days since Q</th></tr></thead><tbody>${
    rows.map(r => `<tr><td class="name">${link(r.p)}${today - r.last < QK_FROM ? ` <span class="tag" title="Posted in the last ${QK_FROM} days">active</span>` : ""}</td><td>${fmt(r.posts)}</td><td>${r.q}</td><td>${d(r.lastQ)}</td><td>${d(r.last)}</td><td>${r.days}</td></tr>`).join("")}</tbody>`
    : `<tbody><tr><td class="empty">Everyone who has Q'd has led in the last ${QK_FROM} days.</td></tr></tbody>`;
  $("qkWrap").style.cssText = rows.length > 12 ? "max-height:480px;overflow:auto" : "";
}

// ---- ⓘ explanations on each chart and table ---------------------------------
const PANEL_INFO = {
  trend: () => `Calc: PAX posts added up for each day, week or month (by range length).\nHover a bar for workouts and unique PAX.\nData: ${W_COLS()}`,
  hist: () => `Calc: number of workouts at each PAX count (25+ grouped). Shaded band = ${IDEAL_LO}–${IDEAL_HI} ideal; dashed line = 18, where DRTF sets in.\nData: ${W_COLS()}`,
  dow: () => `Calc: Total Posts ÷ Total Workouts for each weekday of the workout date; events (AO names with a year or CSAUP) left out. The second number is workouts.\nData: ${W_COLS()}`,
  city: () => `Calc: posts at AOs in each city, and Total Posts ÷ Total Workouts. AOs not on the Sites tab show as Other; special events (a year or CSAUP in the name) are left out.\nData: ${W_COLS()}; ${colsUsed("sites",["ao","city"])}`,
  region: () => `Calc: posts by each PAX's home region, and how many different PAX. PAX missing from the Roster show as Not on roster.\nData: ${colsUsed("master",["pax","post"])}; ${colsUsed("roster",["name","region"])}`,
  ao: () => `Per AO in the range: workouts; average PAX (posts ÷ workouts); share of workouts with ${IDEAL_LO}–${IDEAL_HI} PAX; different PAX; who Q'd most; change in average PAX vs the comparison period. Day, city and retired come from Sites.\nData: ${colsUsed("master",["date","ao","pax","post","q"])}; ${colsUsed("sites",["ao","day","city","retired","qsourceOnly"])}`,
  bPosts: () => `PAX with the most posts in the range. Tap a name to open them in the PAX Vault.\nData: ${colsUsed("master",["date","ao","pax","post"])}`,
  bQs: () => `PAX who Q'd the most workouts in the range (co-Qs count for each).\nData: ${colsUsed("master",["date","ao","pax","post","q"])}`,
  bStreak: () => (STREAK_UNIT === "days" ? `Longest run of consecutive region workout days with a post, within the range. Days with no workout anywhere in the region don't break it (as Daily Streak on the PAX Vault).` : `Most consecutive Monday–Sunday weeks with at least one post, within the range.`) + ` Switch with Days / Weeks.\nData: ${colsUsed("master",["date","pax","post"])}`,
  tower: () => `Everyone who posted in ${CONFIG.tower.year}, ranked by ${challengePctLabel()}: everything done (each goal capped at its target) ÷ everything required. Each chip is one goal, filled in by progress and ticked when met. Only PAX who have finished or can still finish are listed (tick the box to see the rest). "Can still finish" means it fits in the days left after the newest workout in the sheet: one workout a day, each challenge site on its Day, Q-Source on the days a Q-Source site meets; 1st F events can't be foreseen, so they don't count against anyone. Same numbers as the PAX Vault's Tower Challenge table; downrange PAX and 2.0s are left out. Goals are set in site-config.js.\nData: ${colsUsed("master",["date","ao","pax","post","q","qsource","qqsource"])}; ${colsUsed("sites",["ao","challenge"])}; ${colsUsed("tower",["name","events"])} + event columns`,
  newpax: () => `PAX marked as an FNG on a post in the range (${CONFIG.cols.master.fng} = 1), newest first, with the AO and date.\nData: ${colsUsed("master",["date","ao","pax","post","fng"])}`,
  milestones: () => `Reached: the post that took a PAX to ${MS_EVERY}, ${MS_EVERY*2}, ${MS_EVERY*3}… posts (all posts on record count), when that post is in the range.\nAlmost there: PAX who posted in the last ${MS_ACTIVE_DAYS} days and are ${MS_NEAR} or fewer posts from their next one. Not affected by the date range. The weeks guess uses their posts over the last 8 weeks.\nDownrange PAX are left out.\nData: ${colsUsed("master",["date","ao","pax","post"])}`,
  qkotter: () => `PAX with at least one Q whose last Q was ${QK_FROM} to ${QK_TO} days ago, counted to today, with all-time posts and Qs and their last post. The same list as the PAX Vault's Q Kotter leaderboard; downrange PAX and 2.0s are left out. Not affected by the date range. Tap a name to open them in the PAX Vault.\nData: ${colsUsed("master",["date","ao","pax","post","q"])}`,
  mia: () => `PAX with ${MIA_MIN_POSTS}+ posts in all the data whose last post was 3 to 26 weeks before the latest workout. Downrange PAX (a region in parentheses, e.g. Raid (Delta)) are left out. Not affected by the date range.\nData: ${colsUsed("master",["date","ao","pax","post"])}`
};
function drawPanelInfo(){
  document.querySelectorAll("[data-info]").forEach(el => { el.innerHTML = infoTip(PANEL_INFO[el.dataset.info](), el.dataset.what) });
}

// ---- Start: snapshot first (default sheet only), then live sheet data -------
const src = $("source");
function start(){
  drawPanelInfo();
  const empty = !WORKOUTS.length;
  document.querySelectorAll(".needs-data").forEach(el => el.hidden = empty);
  picker.disabled = empty; if (empty) return;
  render();
}
WORKOUTS = fromCache(); prep(); if (WORKOUTS.length) pickRange(); start();
if (WORKOUTS.length) setSource(src, "checking"); else src.textContent = "Loading from the Google Sheet…";
Promise.allSettled([fetchCSV(SHEET_CSV_URL), fetchCSV(SITES_CSV_URL), fetchCSV(ROSTER_CSV_URL), HAS_CHALLENGE ? fetchCSV(TOWER_CSV_URL) : Promise.reject(), fetchPrevious()]).then(([m, s, ro, tw, pv]) => {
  if (pv.status === "fulfilled" && pv.value) PREV = pv.value;
  if (tw.status === "fulfilled") try { const live = towerFromRows(tw.value); if (live.pax.size) TOWER = live } catch(e) {}
  if (s.status === "fulfilled") try { const live = sitesFromRows(s.value); if (live.size) SITES = live } catch(e) {}
  if (ro.status === "fulfilled") try { const live = rosterFromRows(ro.value); if (live.size) ROSTER = live } catch(e) {}
  let live = null, why = m.status === "rejected" ? "check the link and that it's shared as Anyone with the link" : "";
  if (m.status === "fulfilled") try { const l = fromRows(m.value); if (l.length) live = l; else why = "no workouts found" } catch(e) { why = e.message }
  const keep = CUR; WORKOUTS = live || fromCache(); prep();
  if (WORKOUTS.length) pickRange(keep);
  start();
  if (live) setSource(src, "live", lastUpdated(WORKOUTS, QSOURCE));
  else if (WORKOUTS.length) setSource(src, "cached");
  else setSource(src, "error", `Couldn't read the sheet: ${why}. See Settings.`);
});

// ---- Card details: tap a card for a bigger chart and the breakdown behind its number ----
const sec = kdSec, pctOf = kdPct;
const paxLink = n => `<a class="namebtn" href="pax-vault.html#${new URLSearchParams({pax: n, range: picker.keyOf(CUR)})}">${esc(n)}</a>`;
function aoStats(ws){
  const m = new Map();
  ws.forEach(w => { if (!m.has(w.ao)) m.set(w.ao, {ao: w.ao, workouts: 0, posts: 0, ideal: 0, pax: new Set(), qs: new Set(), fng: 0});
    const a = m.get(w.ao); a.workouts++; a.posts += w.n; if (ideal(w.n)) a.ideal++; w.pax.forEach(p => a.pax.add(p)); w.qs.forEach(q => a.qs.add(q)); if (w.fng) a.fng += w.fng.length });
  return [...m.values()].map(a => ({...a, avg: a.posts / a.workouts, idealPct: a.ideal / a.workouts * 100, unique: a.pax.size, uq: a.qs.size}));
}
function paxPosts(ws){ const m = new Map(); ws.forEach(w => w.pax.forEach(p => m.set(p, (m.get(p) || 0) + 1))); return m }
const dateCellT = t => `${DOW[dOf(t).getUTCDay()]} ${long(t)}`;

// what each card means, in plain words (the ⓘ on the card has the calculation and columns)
const DESC = {
  days: () => "Days the region held at least one workout. Fewer than the days in the range means some days had nothing on the schedule.",
  workouts: () => "Every workout the region held: each AO on each date counts once, whether 3 PAX showed up or 30.",
  posts: () => "Total attendance: every PAX at every workout, added up. A PAX who posts five times counts five times.",
  postsPerDay: () => "How many PAX were out on a typical workout day, across all the AOs that met that day.",
  uniqueQ: () => "How many different men led at least one workout. More Qs means the leadership is shared around rather than carried by a few.",
  unique: () => "How many different PAX posted at least once, from regulars to men who came out a single time.",
  regulars: () => `PAX who came out at least once a week on average: ${regularPosts(CUR.a, CUR.b)} or more posts in this range. These are the men the AOs can count on.`,
  fng: () => "New guys whose first post was marked FNG in this range: the region's growth.",
  aoCount: () => "How many different AOs (workout sites) held at least one workout. One-off special events aren't counted.",
  postsPerPax: () => "How often the average PAX came out. Higher means the men who post are coming back more often.",
  avg: () => "How many PAX were at a typical workout.",
  idealPct: () => `How many workouts landed in the ${IDEAL_LO}–${IDEAL_HI} PAX sweet spot: big enough for energy, small enough that every man is known and has a chance to lead.`
};

// what each card's details show
const DETAILS = {
  days: ws => {
    const days = new Set(ws.map(w => w.t)), end = Math.min(CUR.b, WORKOUTS[WORKOUTS.length-1].t), dowAll = {}, dowOn = {}, missing = [];
    for (let t = CUR.a; t <= end; t++){ const d = dOf(t).getUTCDay(); dowAll[d] = (dowAll[d] || 0) + 1; if (days.has(t)) dowOn[d] = (dowOn[d] || 0) + 1; else missing.push(t) }
    return sec("By weekday", "Days with at least one workout, out of that weekday's days in the range.", kdTable([["Weekday", r => DOW_FULL[r], "l"], ["Days", r => dowOn[r] || 0], ["Of", r => dowAll[r] || 0], ["Share", r => pctOf(dowOn[r] || 0, dowAll[r])]], DOW_ORDER.filter(d => dowAll[d])))
      + sec("Days with no workout", `${missing.length} day${missing.length === 1 ? "" : "s"} in the range (up to the latest workout).`, kdTable([["Date", dateCellT, "l"]], missing.slice().reverse(), "A workout every day."));
  },
  workouts: ws => {
    const dow = {}; ws.forEach(w => dow[w.dow] = (dow[w.dow] || 0) + 1);
    return sec("By AO", "Most workouts first.", kdTable([["AO", r => esc(r.ao), "l"], ["Workouts", r => r.workouts], ["Avg PAX", r => r.avg.toFixed(1)]], aoStats(ws).sort((a, b) => b.workouts - a.workouts || a.ao.localeCompare(b.ao))))
      + sec("By weekday", "", kdTable([["Weekday", r => DOW_FULL[r], "l"], ["Workouts", r => dow[r]], ["Share", r => pctOf(dow[r], ws.length)]], DOW_ORDER.filter(d => dow[d])));
  },
  posts: ws => {
    const total = ws.reduce((s, w) => s + w.n, 0), pp = [...paxPosts(ws)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return sec("By AO", "Each AO's posts and its share of all posts.", kdTable([["AO", r => esc(r.ao), "l"], ["Posts", r => fmt(r.posts)], ["Share", r => pctOf(r.posts, total)]], aoStats(ws).sort((a, b) => b.posts - a.posts)))
      + sec("Top PAX", "Most posts in the range.", kdTable([["PAX", r => paxLink(r[0]), "l"], ["Posts", r => r[1]]], pp.slice(0, 25)));
  },
  postsPerDay: ws => {
    const byDay = new Map(); ws.forEach(w => { const x = byDay.get(w.t) || {t: w.t, posts: 0, workouts: 0}; x.posts += w.n; x.workouts++; byDay.set(w.t, x) });
    const dow = {}; for (const x of byDay.values()){ const d = dOf(x.t).getUTCDay(); dow[d] = dow[d] || {days: 0, posts: 0}; dow[d].days++; dow[d].posts += x.posts }
    return sec("By weekday", "Average posts on each weekday's workout days.", kdTable([["Weekday", r => DOW_FULL[r], "l"], ["Days", r => dow[r].days], ["Posts", r => fmt(dow[r].posts)], ["Per day", r => (dow[r].posts / dow[r].days).toFixed(1)]], DOW_ORDER.filter(d => dow[d])))
      + sec("Busiest days", "The 10 days with the most posts.", kdTable([["Date", r => dateCellT(r.t), "l"], ["Posts", r => r.posts], ["Workouts", r => r.workouts]], [...byDay.values()].sort((a, b) => b.posts - a.posts || b.t - a.t).slice(0, 10)));
  },
  uniqueQ: ws => {
    const m = new Map(); ws.forEach(w => w.qs.forEach(q => { const x = m.get(q) || {n: 0, aos: new Set()}; x.n++; x.aos.add(w.ao); m.set(q, x) }));
    const vqs = [...FIRSTQ].filter(([, w]) => w.t >= CUR.a && w.t <= CUR.b).sort((a, b) => b[1].t - a[1].t);
    return sec("Every Q", "Workouts led in the range (co-Qs each count) and how many AOs.", kdTable([["PAX", r => paxLink(r[0]), "l"], ["Qs", r => r[1].n], ["AOs", r => r[1].aos.size]], [...m].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))))
      + sec("VQs", `First Q on record in this range: ${vqs.length}.`, kdTable([["PAX", r => paxLink(r[0]), "l"], ["AO", r => esc(r[1].ao), "l"], ["Date", r => long(r[1].t), "l"]], vqs, "No first-time Qs in this range."));
  },
  unique: ws => {
    const pp = [...paxPosts(ws)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const bands = [["1 post", 1, 1], ["2–3", 2, 3], ["4–7", 4, 7], ["8–15", 8, 15], ["16+", 16, 1e9]].map(([l, lo, hi]) => ({l, n: pp.filter(([, c]) => c >= lo && c <= hi).length}));
    return sec("How often they posted", "", kdTable([["Posts in the range", r => r.l, "l"], ["PAX", r => r.n], ["Share", r => pctOf(r.n, pp.length)]], bands))
      + sec("Every PAX", "Most posts first.", kdTable([["PAX", r => paxLink(r[0]), "l"], ["Posts", r => r[1]]], pp));
  },
  regulars: ws => {
    const need = regularPosts(CUR.a, CUR.b), pp = [...paxPosts(ws)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const regs = pp.filter(([, n]) => n >= need), close = pp.filter(([, n]) => n < need && n >= need - 2);
    return sec("Regulars", `${regs.length} PAX with ${need}+ posts in the range.`, kdTable([["PAX", r => paxLink(r[0]), "l"], ["Posts", r => r[1]]], regs))
      + sec("Almost regulars", `1–2 posts short of ${need}: worth a nudge.`, kdTable([["PAX", r => paxLink(r[0]), "l"], ["Posts", r => r[1]], ["Short by", r => need - r[1]]], close, "Nobody is just short."));
  },
  fng: ws => {
    if (!HAS_FNG()) return `<p class="empty">Needs the FNG column in the workout data.</p>`;
    const list = []; ws.forEach(w => (w.fng || []).forEach(p => list.push({p, ao: w.ao, t: w.t})));
    return sec("By AO", "", kdTable([["AO", r => esc(r.ao), "l"], ["FNGs", r => r.fng]], aoStats(ws).filter(a => a.fng).sort((a, b) => b.fng - a.fng)))
      + sec("Every FNG", "Newest first.", kdTable([["PAX", r => paxLink(r.p), "l"], ["AO", r => esc(r.ao), "l"], ["Date", r => long(r.t), "l"]], list.sort((a, b) => b.t - a.t)));
  },
  aoCount: ws => sec("Every AO", "Special events (a year or CSAUP in the name) aren't counted as AOs; they're listed last.",
    kdTable([["AO", r => esc(r.ao) + (isEvent(r.ao) ? ` <small class="tag">event</small>` : ""), "l"], ["Workouts", r => r.workouts], ["Posts", r => fmt(r.posts)], ["Avg PAX", r => r.avg.toFixed(1)], ["Unique PAX", r => r.unique], ["Qs", r => r.uq]],
      aoStats(ws).sort((a, b) => isEvent(a.ao) - isEvent(b.ao) || b.workouts - a.workouts || a.ao.localeCompare(b.ao)))),
  postsPerPax: ws => DETAILS.unique(ws),
  avg: ws => sec("By AO", "Average PAX per workout, biggest first.", kdTable([["AO", r => esc(r.ao), "l"], ["Avg PAX", r => r.avg.toFixed(1)], ["Workouts", r => r.workouts]], aoStats(ws).sort((a, b) => b.avg - a.avg)))
    + sec("Biggest workouts", "The 10 workouts with the most PAX.", kdTable([["Date", r => dateCellT(r.t), "l"], ["AO", r => esc(r.ao), "l"], ["PAX", r => r.n]], ws.slice().sort((a, b) => b.n - a.n || b.t - a.t).slice(0, 10))),
  idealPct: ws => {
    const under = ws.filter(w => w.n < IDEAL_LO).length, mid = ws.filter(w => ideal(w.n)).length, over = ws.length - under - mid;
    return sec("Workout sizes", `The ideal is ${IDEAL_LO}–${IDEAL_HI} PAX.`, kdTable([["Size", r => r[0], "l"], ["Workouts", r => r[1]], ["Share", r => pctOf(r[1], ws.length)]], [[`Under ${IDEAL_LO}`, under], [`${IDEAL_LO}–${IDEAL_HI} (ideal)`, mid], [`Over ${IDEAL_HI}`, over]]))
      + sec("By AO", "Share of each AO's workouts in the ideal range.", kdTable([["AO", r => esc(r.ao), "l"], ["Ideal", r => Math.round(r.idealPct) + "%"], ["Workouts", r => r.workouts], ["Avg PAX", r => r.avg.toFixed(1)]], aoStats(ws).sort((a, b) => b.idealPct - a.idealPct || b.workouts - a.workouts)));
  }
};

function openDetail(k){
  const c = CARDS.find(x => x.k === k); if (!c || !LASTVIEW) return;
  const {ws, prev, B} = LASTVIEW, s = metrics(ws, CUR.a, CUR.b), p = prev && prev.length ? metrics(prev, CUR.pa, CUR.pb) : null, v = s[k];
  kdOpen({title: c.label, desc: DESC[k] ? DESC[k]() : "", value: c.f(v),
    range: kdRange(CUR),
    change: p && v != null && p[k] != null ? `${c.f(p[k])} in ${esc(CUR.prior)}` : "",
    // the card's line, as bars per day / week / month (not for Regulars: a week's worth of posts can't happen in a day)
    bars: k === "regulars" ? null : {f: c.f, rows: B.rows.map(r => ({label: r.label, full: r.full, v: metrics(r.list, r.a, r.b)[k]}))},
    secs: DETAILS[k] ? DETAILS[k](ws) : ""});
}
kdBind($("kpis"), openDetail);
