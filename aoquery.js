// Site (Q)uery: one AO's numbers for a date range: cards with change and trend
// lines, attendance for the last 12 months, every workout, top posts and Qs,
// FNGs, site regulars and their Qs (who's due), where its PAX also post, Site
// Kotter, all AOs compared, and a workout log. The AO is kept in ?ao= and the
// date range in the #hash (shared picker).

const DAY = 864e5;
const DOW_FULL = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const DAY_ORDER = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const TOP_ROWS = 10, LOG_ROWS = 25;
const REG_DAYS = 90, REG_MONTHS = 3, KOTTER_DAYS = 180, KOTTER_MIN = 5, KOTTER_FROM = 21;

let WORKOUTS = [], SITES = sitesFromCache(), AO = null, CUR = null, logAll = false;
const cmpSort = {key:"posts", dir:-1};
const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const dOf = t => new Date(t*DAY);
const short = t => { const d = dOf(t); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}` };
const long = t => `${short(t)}, ${dOf(t).getUTCFullYear()}`;
const ymd = (y,m,d) => Date.UTC(y,m,d)/DAY;
const todayT = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())/DAY };
const W = f => colsUsed("master", f);
const isEvent = isEventAO;   // shared rule in data.js
const nameBtn = n => `<a class="namebtn" href="pax-vault.html#pax=${encodeURIComponent(n)}">${esc(n)}</a>`;
const aoBtn = a => `<button type="button" class="aobtn" data-ao="${esc(a)}">${esc(a)}</button>`;

// ---- Data ------------------------------------------------------------------
let ROSTER = rosterFromCache(), PREV = previousFromCache();
function prep(){
  WORKOUTS = WORKOUTS.filter(w => !(SITES.get(w.ao) || {}).qsourceOnly);
  dropEarlyFngs(WORKOUTS, ROSTER, PREV);   // joined F3 before their FNG post here: not an FNG here
  WORKOUTS.forEach(w => { w.t = Date.UTC(w.y, w.m-1, w.d)/DAY; w.dow = dOf(w.t).getUTCDay() });
  WORKOUTS.sort((a,b) => a.t - b.t || a.ao.localeCompare(b.ao));
}
const aoWorkouts = ao => WORKOUTS.filter(w => w.ao === ao);
const inR = (list, a, b) => list.filter(w => w.t >= a && w.t <= b);
function usualDay(ao){
  const s = SITES.get(ao); if (s && s.day) return s.day.trim();
  if (isEvent(ao)) return "Events";
  const c = {}; aoWorkouts(ao).forEach(w => c[w.dow] = (c[w.dow]||0) + 1);
  const top = Object.entries(c).sort((a,b) => b[1]-a[1])[0]; return top ? DOW_FULL[top[0]] : "Other";
}

// ---- AO picker (?ao=) ---------------------------------------------------------
function fillAoSelect(){
  const aos = [...new Set(WORKOUTS.map(w => w.ao))], groups = new Map();
  for (const ao of aos){ const s = SITES.get(ao), g = s && s.retired ? "Retired" : usualDay(ao); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(ao) }
  const order = [...DAY_ORDER, "Events", "Retired"].filter(g => groups.has(g)).concat([...groups.keys()].filter(g => ![...DAY_ORDER, "Events", "Retired"].includes(g)));
  $("aoSel").innerHTML = order.map(g => `<optgroup label="${esc(g)}">${groups.get(g).sort().map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join("")}</optgroup>`).join("");
}
function chooseAo(a){
  AO = a; $("aoSel").value = a; logAll = false;
  const u = new URL(location.href); u.searchParams.set("ao", a); history.replaceState(null, "", u.pathname + u.search + u.hash);
  try { localStorage.setItem("aoq-ao", a) } catch(e) {}
  render();
}
$("aoSel").addEventListener("change", () => chooseAo($("aoSel").value));
document.addEventListener("click", e => { const b = e.target.closest("button.aobtn[data-ao]"); if (b){ chooseAo(b.dataset.ao); scrollTo({top:0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}) } });
function pickAo(){
  const all = new Set(WORKOUTS.map(w => w.ao));
  let a = new URLSearchParams(location.search).get("ao");
  if (!a || !all.has(a)) try { a = localStorage.getItem("aoq-ao") } catch(e) {}
  if (!a || !all.has(a)){ const c = {}; WORKOUTS.forEach(w => c[w.ao] = (c[w.ao]||0) + w.n); a = Object.entries(c).sort((x,y) => y[1]-x[1])[0][0] }
  AO = a; $("aoSel").value = a;
  const u = new URL(location.href); u.searchParams.set("ao", a); history.replaceState(null, "", u.pathname + u.search + u.hash);   // shared links open this AO
}

// ---- Date range picker (shared) ----------------------------------------------
const picker = makeRangePicker({
  compare: true,
  el: $("picker"), storageKey: "aoq-range", defaultKey: "all",
  first: () => WORKOUTS[0].t, last: () => WORKOUTS[WORKOUTS.length-1].t,
  hasData: (a, b) => WORKOUTS.some(w => w.ao === AO && w.t >= a && w.t <= b),
  onChange: r => { CUR = r; logAll = false; render() }
});

// ---- Cards -------------------------------------------------------------------
function metrics(a, b){
  const all = inR(WORKOUTS, a, b), ws = all.filter(w => w.ao === AO);
  const posts = ws.reduce((s,w) => s + w.n, 0), regionPosts = all.reduce((s,w) => s + w.n, 0);
  const firstHere = new Map(); for (const w of aoWorkouts(AO)) for (const p of w.pax) if (!firstHere.has(p)) firstHere.set(p, w.t);
  return {workouts: ws.length, uniqueQ: new Set(ws.flatMap(w => w.qs)).size, posts, unique: new Set(ws.flatMap(w => w.pax)).size,
    fng: ws.some(w => w.fng) ? ws.reduce((s,w) => s + (w.fng ? w.fng.length : 0), 0) : null,
    perDay: ws.length ? posts/ws.length : 0, idealPct: ws.length ? ws.filter(w => ideal(w.n)).length/ws.length*100 : 0,
    share: regionPosts ? posts/regionPosts*100 : 0, firsts: [...firstHere.values()].filter(t => t >= a && t <= b).length};
}
const WD = () => W(["date","ao","pax","post"]);
const CARDS = [
  {k:"workouts", label:"Total Workouts", f:v => fmt(v), tip:() => `Workouts at this AO: each date with at least one post.\nData: ${WD()}`},
  {k:"uniqueQ", label:"Unique Q's", f:v => fmt(v), tip:() => `Different PAX who Q'd here.\nCalc: distinct names with ${CONFIG.cols.master.q} = 1.\nData: ${W(["ao","pax","post","q"])}`},
  {k:"posts", label:"Total Posts", f:v => fmt(v), tip:() => `PAX at every workout here, added up. A PAX listed twice at one workout counts once.\nData: ${WD()}`},
  {k:"unique", label:"Unique PAX", f:v => fmt(v), tip:() => `Different PAX who posted here.\nData: ${WD()}`},
  {k:"fng", label:"FNG", f:v => v == null ? "–" : fmt(v), tip:() => `First-timers marked at this AO.\nCalc: posts here with ${CONFIG.cols.master.fng} = 1.\nData: ${W(["ao","pax","post","fng"])}`},
  {k:"perDay", label:"Average Posts per Day", f:v => v.toFixed(2), tip:() => `Average PAX per workout day here.\nCalc: Total Posts ÷ Total Workouts.\nData: ${WD()}`},
  {k:"idealPct", label:"Ideal Attendance", f:v => Math.round(v) + "%", pts:true, tip:() => `Share of workouts here with ${IDEAL_LO} to ${IDEAL_HI} PAX, the ideal size. Change is in percentage points.\nData: ${WD()}`},
  {k:"share", label:"Share of Region", f:v => v.toFixed(1) + "%", pts:true, tip:() => `This AO's posts as a share of all posts in the region in the range. Change is in percentage points.\nData: ${WD()}`},
  {k:"firsts", label:"First Visits", f:v => fmt(v), tip:() => `PAX whose first post at this AO (on record) is in the range, including PAX new to ${CONFIG.org} and regulars of other AOs trying this one.\nData: ${WD()}`}
];
function nice(max){ if (max <= 4) return 4; const s = Math.pow(10, Math.floor(Math.log10(max))); for (const m of [1,2,2.5,5,10]) if (m*s >= max) return m*s; return 10*s }
const gridLines = max => [max, max/2].map(v => `<div class="gl" style="bottom:${v/max*100}%"><span>${fmt(Math.round(v))}</span></div>`).join("");
function spark(values){
  const vals = values.map(v => v ?? 0), lo = Math.min(...vals), hi = Math.max(...vals), n = vals.length;
  if (n < 2) return "";
  const y = v => hi === lo ? 14 : 25 - (v - lo)/(hi - lo)*22;
  return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="${vals.map((v,i) => `${(i/(n-1)*100).toFixed(2)},${y(v).toFixed(2)}`).join(" ")}"/></svg>`;
}
function buckets(){
  const span = CUR.b - CUR.a + 1, out = [];
  if (span > 200){ const a = dOf(CUR.a), b = dOf(CUR.b);
    for (let y = a.getUTCFullYear(), m = a.getUTCMonth(); y*12+m <= b.getUTCFullYear()*12+b.getUTCMonth(); m === 11 ? (y++, m = 0) : m++) out.push({a:Math.max(CUR.a, ymd(y,m,1)), b:Math.min(CUR.b, ymd(y,m+1,0))});
    return {unit:"month", rows:out} }
  for (let t = CUR.a - ((dOf(CUR.a).getUTCDay()+6)%7); t <= CUR.b; t += 7) out.push({a:Math.max(t, CUR.a), b:Math.min(t+6, CUR.b)});
  return {unit:"week", rows:out};
}
function kpis(){
  const s = metrics(CUR.a, CUR.b), p = CUR.pa != null ? metrics(CUR.pa, CUR.pb) : null, B = buckets(), per = B.rows.map(r => metrics(r.a, r.b));
  $("kpis").innerHTML = CARDS.map(c => {
    const v = s[c.k], pv = p ? p[c.k] : null;
    let change = "&nbsp;";
    if (v == null) change = `<span class="flat">needs the live sheet</span>`;
    else if (p && pv != null){ const d = c.pts ? +(v - pv).toFixed(1) : pv ? (v - pv)/pv*100 : null;
      if (d == null) change = `<span class="flat">${c.f(pv)} in ${CUR.prior}</span>`;
      else if (Math.abs(d) < 0.05) change = `<span class="flat">no change</span> vs ${CUR.prior}`;
      else change = `<span class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${c.pts ? Math.abs(d) + " pts" : Math.abs(d).toFixed(1) + "%"}</span> vs ${CUR.prior}` }
    return `<div class="kpi"${kdCard(c.k, c.label, c.f(v))}><span class="lab">${c.label}${infoTip(c.tip() + `\nLine: per ${B.unit} across the range.\nTap the card for details.`, c.label)}</span><b>${c.f(v)}</b><small>${change}</small>${v == null ? "" : spark(per.map(m => m[c.k]))}</div>`;
  }).join("");
}

// ---- Panels --------------------------------------------------------------------
function header(){
  const s = SITES.get(AO), all = aoWorkouts(AO), meta = [];
  $("aoName").innerHTML = esc(AO) + (s && s.retired ? `<span class="tag">retired</span>` : "");
  meta.push(`Day <b>${esc(usualDay(AO))}</b>`);
  if (s && s.city) meta.push(`City <b>${esc(s.city)}</b>`);
  if (all.length) meta.push(`First workout on record <b>${long(all[0].t)}</b>`, `Latest <b>${long(all[all.length-1].t)}</b>`, `All time <b>${fmt(all.length)}</b> workouts · <b>${fmt(all.reduce((x,w) => x + w.n, 0))}</b> posts`);
  $("aoMeta").innerHTML = meta.map(m => `<span>${m}</span>`).join("");
}
function months(){
  const end = todayT(), d = dOf(end), rows = [], all = aoWorkouts(AO);
  for (let i = 11; i >= 0; i--){ const y = d.getUTCFullYear(), m = d.getUTCMonth() - i, a = ymd(y,m,1), b = ymd(y,m+1,0), ws = inR(all, a, b), dd = dOf(a);
    rows.push({label:`${MON[dd.getUTCMonth()].slice(0,3)}${dd.getUTCMonth() === 0 || !rows.length ? " ’" + String(dd.getUTCFullYear()).slice(2) : ""}`, full:`${MON[dd.getUTCMonth()]} ${dd.getUTCFullYear()}`, posts: ws.reduce((s,w) => s + w.n, 0), workouts: ws.length}) }
  const max = nice(Math.max(1, ...rows.map(r => r.posts)));
  $("months").innerHTML = gridLines(max) + rows.map(r => `<div class="bar" data-tip="${r.full}\n${fmt(r.posts)} posts · ${r.workouts} workouts${r.workouts ? `\n${(r.posts/r.workouts).toFixed(1)} PAX per workout` : ""}"><i style="height:${r.posts/max*100}%"></i></div>`).join("");
  $("monthsX").innerHTML = rows.map((r,i) => `<span>${innerWidth < 600 && i % 2 ? "" : r.label}</span>`).join("");
}
function workoutBars(ws){
  if (!ws.length){ $("wbars").innerHTML = `<p class="empty" style="margin:auto">No workouts here in this range.</p>`; $("wbarsX").innerHTML = ""; return }
  const max = nice(Math.max(IDEAL_HI + 1, ...ws.map(w => w.n)));
  const band = `<div class="hband" style="bottom:${(IDEAL_LO-0.5)/max*100}%;height:${(IDEAL_HI-IDEAL_LO+1)/max*100}%"><span>IDEAL</span></div>`;
  $("wbars").innerHTML = gridLines(max) + band + ws.map(w => { const b = bin(w.n);
    return `<div class="bar" data-tip="${DOW_FULL[w.dow]}, ${long(w.t)}\n${w.n} PAX${ideal(w.n) ? " · in the ideal range" : ""}\nQ: ${esc(w.q || "not recorded")}${w.fng && w.fng.length ? `\nFNG: ${esc(w.fng.join(", "))}` : ""}"><i style="height:${w.n/max*100}%;background:var(${b.c})"></i></div>` }).join("");
  const every = Math.ceil(ws.length / (innerWidth < 600 ? 5 : 9));
  $("wbarsX").innerHTML = ws.map((w,i) => `<span>${i % every === 0 ? short(w.t) : ""}</span>`).join("");
}
const li = (rows, unit) => rows.map(([n,v],i) => `<li><span><span class="rank">${i+1}.</span>${nameBtn(n)}</span><span>${fmt(v)} ${v === 1 ? unit.replace(/s$/, "") : unit}</span></li>`).join("") || `<li><span class="empty">Nobody in this range.</span></li>`;
const topN = m => [...m].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0, TOP_ROWS);
function tally(ws, f){ const m = new Map(); ws.forEach(w => f(w).forEach(p => m.set(p, (m.get(p)||0) + 1))); return m }

function regulars(){
  const end = todayT(), ws = aoWorkouts(AO).filter(w => w.t >= end - REG_DAYS && w.t <= end), m = new Map();
  ws.forEach(w => w.pax.forEach(p => { if (!m.has(p)) m.set(p, {months:new Set(), posts:0, qs:0, lastQ:null}); const x = m.get(p); x.months.add(w.y*100 + w.m); x.posts++; if (w.qs.includes(p)){ x.qs++; x.lastQ = w.t } }));
  const rows = [...m].map(([p,x]) => ({name:p, months:x.months.size, posts:x.posts, qs:x.qs, lastQ:x.lastQ})).filter(r => r.months >= REG_MONTHS);
  const allQ = new Map(); aoWorkouts(AO).forEach(w => w.qs.forEach(q => allQ.set(q, w.t)));
  $("regulars").innerHTML = `<thead><tr><th>PAX</th><th>Months active</th><th>Posts</th></tr></thead><tbody>${rows.slice().sort((a,b) => b.months - a.months || b.posts - a.posts || a.name.localeCompare(b.name)).map(r => `<tr><td class="name">${nameBtn(r.name)}</td><td>${r.months}</td><td>${r.posts}</td></tr>`).join("") || `<tr><td class="empty" colspan="3">No regulars in the last ${REG_DAYS} days.</td></tr>`}</tbody>`;
  $("regQs").innerHTML = `<thead><tr><th>PAX</th><th>Q's (90 days)</th><th class="l">Last Q here</th></tr></thead><tbody>${rows.slice().sort((a,b) => a.qs - b.qs || b.posts - a.posts || a.name.localeCompare(b.name)).map(r => `<tr><td class="name">${nameBtn(r.name)}</td><td>${r.qs || "–"}</td><td class="l">${allQ.has(r.name) ? long(allQ.get(r.name)) : "never"}</td></tr>`).join("") || `<tr><td class="empty" colspan="3">No regulars in the last ${REG_DAYS} days.</td></tr>`}</tbody>`;
}
function also(ws){
  const here = new Set(ws.flatMap(w => w.pax)), m = new Map();
  inR(WORKOUTS, CUR.a, CUR.b).filter(w => w.ao !== AO && !isEvent(w.ao)).forEach(w => w.pax.forEach(p => { if (here.has(p)){ if (!m.has(w.ao)) m.set(w.ao, new Set()); m.get(w.ao).add(p) } }));
  const rows = [...m].map(([ao,s]) => ({name:ao, n:s.size})).sort((a,b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 10);
  const el = $("also");
  if (!rows.length){ el.innerHTML = `<p class="empty">No overlap in this range.</p>`; return }
  const max = rows[0].n;
  el.innerHTML = rows.map(r => `<div class="hb"><span class="lab">${aoBtn(r.name)}</span><span class="track"><i style="width:${r.n/max*100}%"></i></span><span class="val"><b>${r.n}</b> · ${Math.round(r.n/here.size*100)}%</span></div>`).join("");
}
function kotter(){
  const end = todayT(), m = new Map();
  aoWorkouts(AO).filter(w => w.t >= end - KOTTER_DAYS).forEach(w => w.pax.forEach(p => { if (!m.has(p)) m.set(p, {posts:0, last:0}); const x = m.get(p); x.posts++; x.last = Math.max(x.last, w.t) }));
  const rows = [...m].filter(([,x]) => x.posts >= KOTTER_MIN && end - x.last >= KOTTER_FROM).map(([p,x]) => ({name:p, posts:x.posts, last:x.last, days:end - x.last})).sort((a,b) => b.days - a.days || a.name.localeCompare(b.name));
  $("kotter").innerHTML = rows.map(r => `<li><span>${nameBtn(r.name)} <small style="color:var(--muted)">· ${r.posts} posts here</small></span><span>${short(r.last)} · ${r.days} days</span></li>`).join("") || `<li><span class="empty">All the regulars are still showing up.</span></li>`;
  $("kotter").style.cssText = rows.length > 12 ? "max-height:440px;overflow:auto" : "";
}
function compare(){
  const all = inR(WORKOUTS, CUR.a, CUR.b), region = all.reduce((s,w) => s + w.n, 0), m = new Map();
  // special events (a year or CSAUP in the name) aren't AOs, so they're left out
  all.forEach(w => { if (isEventAO(w.ao)) return; if (!m.has(w.ao)) m.set(w.ao, []); m.get(w.ao).push(w) });
  const rows = [...m].map(([ao, ws]) => { const posts = ws.reduce((s,w) => s + w.n, 0);
    return {name:ao, day:usualDay(ao), workouts:ws.length, posts, avg: posts/ws.length, ideal: ws.filter(w => ideal(w.n)).length/ws.length*100,
      unique: new Set(ws.flatMap(w => w.pax)).size, uq: new Set(ws.flatMap(w => w.qs)).size, fng: ws.some(w => w.fng) ? ws.reduce((s,w) => s + (w.fng ? w.fng.length : 0), 0) : null, share: region ? posts/region*100 : 0} });
  rows.sort((a,b) => { const x = a[cmpSort.key], y = b[cmpSort.key]; return (typeof x === "string" ? x.localeCompare(y) : (x ?? -1) - (y ?? -1)) * cmpSort.dir || a.name.localeCompare(b.name) });
  const cols = [["name","AO"],["day","Day","l"],["workouts","Workouts"],["posts","Posts"],["avg","Avg PAX"],["ideal",`In ${IDEAL_LO}–${IDEAL_HI}`],["unique","Unique PAX"],["uq","Unique Q's"],["fng","FNG"],["share","Share"]];
  const chip = v => { const b = bin(Math.round(v)) || BINS[0]; return `<span class="chip${ideal(Math.round(v)) ? " ideal" : ""}" style="background:var(${b.c});color:${b.t}">${v.toFixed(1)}</span>` };
  $("cmp").innerHTML = `<thead><tr>${cols.map(([k,l,c]) => `<th${c ? ` class="${c}"` : ""}${cmpSort.key === k ? ` aria-sort="${cmpSort.dir > 0 ? "ascending" : "descending"}"` : ""}><button type="button" data-sort="${k}">${l}</button></th>`).join("")}</tr></thead><tbody>${rows.map(r =>
    `<tr${r.name === AO ? ' class="cur"' : ""}><td class="name">${aoBtn(r.name)}</td><td class="l">${esc(r.day)}</td><td>${r.workouts}</td><td>${fmt(r.posts)}</td><td>${chip(r.avg)}</td><td>${Math.round(r.ideal)}%</td><td>${r.unique}</td><td>${r.uq}</td><td>${r.fng == null ? "–" : r.fng}</td><td>${r.share.toFixed(1)}%</td></tr>`).join("")}</tbody>`;
}
$("cmp").addEventListener("click", e => { const b = e.target.closest("button[data-sort]"); if (!b) return; const k = b.dataset.sort; if (cmpSort.key === k) cmpSort.dir *= -1; else { cmpSort.key = k; cmpSort.dir = k === "name" || k === "day" ? 1 : -1 } compare() });
function log(){
  const q = $("logSearch").value.trim().toLowerCase();
  const rows = inR(aoWorkouts(AO), CUR.a, CUR.b).slice().reverse().filter(w => !q || w.pax.some(p => p.toLowerCase().includes(q)));
  const shown = logAll || q ? rows : rows.slice(0, LOG_ROWS);
  $("log").innerHTML = `<thead><tr><th>Date</th><th class="l">Q</th><th>PAX</th><th class="l">FNG</th><th class="l">Who came</th></tr></thead><tbody>${shown.map(w =>
    `<tr><td class="name">${DOW[w.dow]} ${long(w.t)}</td><td class="l">${esc(w.q) || "–"}</td><td>${w.n}</td><td class="l">${w.fng && w.fng.length ? esc(w.fng.join(", ")) : "–"}</td><td class="l" style="white-space:normal;min-width:240px">${esc(w.pax.join(", "))}</td></tr>`).join("") || `<tr><td class="empty" colspan="5">No workouts match.</td></tr>`}</tbody>`;
  $("logCount").textContent = `${fmt(rows.length)} workout${rows.length === 1 ? "" : "s"}`;
  $("logMore").hidden = !!q || rows.length <= LOG_ROWS;
  $("logMore").textContent = logAll ? `Show the latest ${LOG_ROWS}` : `Show all ${fmt(rows.length)} workouts`;
}
$("logSearch").addEventListener("input", log);
$("logMore").addEventListener("click", () => { logAll = !logAll; log() });

const INFO = {
  months: () => `Posts at this AO in each of the last 12 months (to today).\nData: ${WD()}`,
  workouts: () => `Each bar is one workout here in the range; height = PAX. Colours match the heatmap; the shaded band marks ${IDEAL_LO}–${IDEAL_HI} PAX.\nData: ${W(["date","ao","pax","post","q","fng"])}`,
  topPosts: () => `Most posts at this AO in the range.\nData: ${WD()}`,
  topQs: () => `Most Qs at this AO in the range (co-Qs count for each).\nData: ${W(["ao","pax","post","q"])}`,
  fngs: () => `PAX marked as an FNG at this AO in the range, with the date.\nData: ${W(["date","ao","pax","fng"])}`,
  regulars: () => `PAX who posted here in at least ${REG_MONTHS} different months within the last ${REG_DAYS} days (to today), with their posts here in that window.\nData: ${WD()}`,
  regQs: () => `Site regulars ordered by fewest Qs here in the last ${REG_DAYS} days, with their last Q here ever. The top of the list is who's due to Q.\nData: ${W(["date","ao","pax","post","q"])}`,
  also: () => `Of the PAX who posted here in the range, how many also posted at each other AO in the range (and what share of them). One-off events are left out.\nData: ${WD()}`,
  kotter: () => `PAX with ${KOTTER_MIN}+ posts here in the last ${KOTTER_DAYS} days whose last post here was ${KOTTER_FROM}+ days ago (counted to today), longest first. They may be posting at other AOs.\nData: ${WD()}`,
  compare: () => `Every AO with a workout in the range (special events, with a year or CSAUP in the name, are left out): workouts, posts, average PAX, share of workouts with ${IDEAL_LO}–${IDEAL_HI} PAX, unique PAX, unique Qs, FNGs, and share of all posts in the region.\nData: ${W(["date","ao","pax","post","q","fng"])}; ${colsUsed("sites",["ao","day"])}`,
  log: () => `Every workout here in the range: date, Q, PAX count, FNGs and who came.\nData: ${W(["date","ao","pax","post","q","fng"])}`
};

// ---- Render / start --------------------------------------------------------------
// ---- Card details: tap a card for a bigger chart, a description and the breakdown behind its number
const DOW_ORDER = [1,2,3,4,5,6,0];
const dayCell = t => `${DOW[dOf(t).getUTCDay()]} ${long(t)}`;
function paxHere(ws){ const m = new Map(); ws.forEach(w => w.pax.forEach(p => m.set(p, (m.get(p) || 0) + 1))); return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) }
function byDow(ws){ const m = {}; ws.forEach(w => { const d = m[w.dow] || (m[w.dow] = {workouts: 0, posts: 0}); d.workouts++; d.posts += w.n }); return m }
const sizeOf = n => ideal(n) ? "ideal" : n < IDEAL_LO ? "under" : "over";
const AQ_DESC = {
  workouts: "Every workout held at this AO in the range: each date with at least one post counts once.",
  uniqueQ: "How many different men led a workout here. More names means the AO isn't leaning on one or two Qs.",
  posts: "Total attendance here: every PAX at every workout, added up. A PAX who posts five times counts five times.",
  unique: "How many different PAX posted here at least once, from the regulars to men who came out a single time.",
  fng: () => `New guys whose first post was marked FNG at this AO: the people this AO brought into ${CONFIG.org}.`,
  perDay: "How many PAX were at a typical workout here.",
  idealPct: () => `How many workouts here landed in the ${IDEAL_LO}–${IDEAL_HI} PAX sweet spot: big enough for energy, small enough that every man is known and has a chance to lead.`,
  share: "This AO's slice of all the posts in the region. It shows how much of the region's attendance this AO carries.",
  firsts: () => `PAX who came to this AO for the first time in the range: men new to ${CONFIG.org}, and regulars of other AOs trying this one.`
};
const AQ_DETAILS = {
  workouts: ws => { const d = byDow(ws);
    return kdSec("By weekday", "", kdTable([["Weekday", k => DOW_FULL[k], "l"], ["Workouts", k => d[k].workouts], ["Avg PAX", k => (d[k].posts / d[k].workouts).toFixed(1)]], DOW_ORDER.filter(k => d[k])))
      + kdSec("Every workout", "Newest first.", kdTable([["Date", w => dayCell(w.t), "l"], ["Q", w => w.qs.map(esc).join(", ") || "–", "l"], ["PAX", w => w.n]], ws.slice().reverse())) },
  uniqueQ: ws => { const m = new Map(); ws.forEach(w => w.qs.forEach(q => { const x = m.get(q) || {n: 0, last: 0}; x.n++; x.last = w.t; m.set(q, x) }));
    const firstQ = new Map(); for (const w of WORKOUTS) for (const q of w.qs) if (!firstQ.has(q)) firstQ.set(q, w);
    const vqs = [...firstQ].filter(([, w]) => w.ao === AO && w.t >= CUR.a && w.t <= CUR.b);
    return kdSec("Every Q here", "Workouts led here in the range (co-Qs each count).", kdTable([["PAX", r => nameBtn(r[0]), "l"], ["Qs", r => r[1].n], ["Last Q", r => long(r[1].last), "l"]], [...m].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))))
      + kdSec("VQs here", "First Q on record, led at this AO in the range.", kdTable([["PAX", r => nameBtn(r[0]), "l"], ["Date", r => long(r[1].t), "l"]], vqs.reverse(), "No first-time Qs here in this range.")) },
  posts: ws => { const tot = ws.reduce((s, w) => s + w.n, 0);
    return kdSec("Top PAX", "Most posts here in the range, and their share of the AO's posts.", kdTable([["PAX", r => nameBtn(r[0]), "l"], ["Posts", r => r[1]], ["Share", r => kdPct(r[1], tot)]], paxHere(ws).slice(0, 25)))
      + kdSec("Biggest workouts", "The 10 workouts with the most PAX.", kdTable([["Date", w => dayCell(w.t), "l"], ["PAX", w => w.n]], ws.slice().sort((a, b) => b.n - a.n || b.t - a.t).slice(0, 10))) },
  unique: ws => { const pp = paxHere(ws), bands = [["1 post", 1, 1], ["2–4 posts", 2, 4], ["5–9 posts", 5, 9], ["10+ posts", 10, Infinity]].map(([l, lo, hi]) => ({l, n: pp.filter(r => r[1] >= lo && r[1] <= hi).length}));
    return kdSec("How often they posted", "", kdTable([["Posts here", r => r.l, "l"], ["PAX", r => r.n], ["Share", r => kdPct(r.n, pp.length)]], bands))
      + kdSec("Every PAX", "Most posts first.", kdTable([["PAX", r => nameBtn(r[0]), "l"], ["Posts", r => r[1]]], pp)) },
  fng: ws => { const list = ws.flatMap(w => (w.fng || []).map(p => ({p, t: w.t})));
    const since = p => WORKOUTS.filter(w => w.pax.includes(p)).length;
    return kdSec("Every FNG", "Newest first, with how many times they've posted since (anywhere).", kdTable([["PAX", r => nameBtn(r.p), "l"], ["Date", r => long(r.t), "l"], ["Posts since", r => since(r.p)]], list.sort((a, b) => b.t - a.t), "No FNGs marked here in this range.")) },
  perDay: ws => { const d = byDow(ws);
    return kdSec("By weekday", "Average PAX on each weekday.", kdTable([["Weekday", k => DOW_FULL[k], "l"], ["Workouts", k => d[k].workouts], ["Avg PAX", k => (d[k].posts / d[k].workouts).toFixed(1)]], DOW_ORDER.filter(k => d[k])))
      + kdSec("Biggest workouts", "The 10 workouts with the most PAX.", kdTable([["Date", w => dayCell(w.t), "l"], ["PAX", w => w.n]], ws.slice().sort((a, b) => b.n - a.n || b.t - a.t).slice(0, 10))) },
  idealPct: ws => { const c = {under: 0, ideal: 0, over: 0}; ws.forEach(w => c[sizeOf(w.n)]++);
    return kdSec("Workout sizes", `The ideal is ${IDEAL_LO}–${IDEAL_HI} PAX.`, kdTable([["Size", r => r[0], "l"], ["Workouts", r => r[1]], ["Share", r => kdPct(r[1], ws.length)]], [[`Under ${IDEAL_LO}`, c.under], [`${IDEAL_LO}–${IDEAL_HI} (ideal)`, c.ideal], [`Over ${IDEAL_HI}`, c.over]]))
      + kdSec("Outside the ideal", "Newest first.", kdTable([["Date", w => dayCell(w.t), "l"], ["PAX", w => w.n], ["Size", w => sizeOf(w.n) === "under" ? "small" : "big", "l"]], ws.filter(w => !ideal(w.n)).reverse(), "Every workout was in the ideal range.")) },
  share: () => { const all = inR(WORKOUTS, CUR.a, CUR.b), m = new Map(); all.forEach(w => m.set(w.ao, (m.get(w.ao) || 0) + w.n)); const tot = all.reduce((s, w) => s + w.n, 0);
    return kdSec("Every AO", "Each AO's posts and share of the region, biggest first. This AO is in bold.", kdTable([["AO", r => r[0] === AO ? `<b>${esc(r[0])}</b>` : aoBtn(r[0]), "l"], ["Posts", r => fmt(r[1])], ["Share", r => (r[1] / tot * 100).toFixed(1) + "%"]], [...m].sort((a, b) => b[1] - a[1]))) },
  firsts: () => { const firstHere = new Map(), firstAny = new Map();
    for (const w of WORKOUTS) for (const p of w.pax){ if (!firstAny.has(p)) firstAny.set(p, w.t); if (w.ao === AO && !firstHere.has(p)) firstHere.set(p, w.t) }
    const rows = [...firstHere].filter(([, t]) => t >= CUR.a && t <= CUR.b).sort((a, b) => b[1] - a[1]);
    const back = p => aoWorkouts(AO).filter(w => w.pax.includes(p)).length;
    return kdSec("Every first visit", `Newest first. “New to ${CONFIG.org}” means it was their first post anywhere.`, kdTable([["PAX", r => nameBtn(r[0]), "l"], ["Date", r => long(r[1]), "l"], [`New to ${CONFIG.org}`, r => firstAny.get(r[0]) === r[1] ? "yes" : "", "l"], ["Posts here", r => back(r[0])]], rows, "No first visits in this range.")) }
};
function openDetail(k){
  const c = CARDS.find(x => x.k === k); if (!c || !CUR) return;
  const v = metrics(CUR.a, CUR.b)[k], p = CUR.pa != null ? metrics(CUR.pa, CUR.pb)[k] : null, B = kdBuckets(CUR.a, CUR.b), d = AQ_DESC[k];
  kdOpen({title: `${c.label} · ${AO}`, desc: typeof d === "function" ? d() : d, value: v == null ? "–" : c.f(v),
    range: kdRange(CUR),
    change: p != null && v != null ? `${c.f(p)} in ${esc(CUR.prior)}` : "",
    bars: v == null ? null : {f: c.f, name: c.label, rows: B.rows.map(r => ({...r, v: metrics(r.a, r.b)[k]}))},
    secs: AQ_DETAILS[k](inR(aoWorkouts(AO), CUR.a, CUR.b))});
}
kdBind($("kpis"), openDetail);

function render(){
  picker.draw(CUR);
  document.title = pageTitle(`${AO} · Site Query`);
  const ws = inR(aoWorkouts(AO), CUR.a, CUR.b);
  header(); kpis(); months(); workoutBars(ws);
  $("topPosts").innerHTML = li(topN(tally(ws, w => w.pax)), "posts");
  $("topQs").innerHTML = li(topN(tally(ws, w => w.qs)), "Qs");
  const f = ws.flatMap(w => (w.fng || []).map(p => [p, w.t])).sort((a,b) => b[1] - a[1]);
  $("fngSub").textContent = ws.some(w => w.fng) ? `${f.length} FNG${f.length === 1 ? "" : "s"} here in the range, newest first.` : "Needs the live sheet (the built-in copy has no FNG column).";
  $("fngs").innerHTML = f.map(([p,t]) => `<li><span>${nameBtn(p)}</span><span>${long(t)}</span></li>`).join("") || `<li><span class="empty">No FNGs here in this range.</span></li>`;
  $("fngs").style.cssText = f.length > 12 ? "max-height:440px;overflow:auto" : "";
  regulars(); also(ws); kotter(); compare(); log();
}
const src = $("source");
function start(){
  document.querySelectorAll("[data-info]").forEach(el => el.innerHTML = infoTip(INFO[el.dataset.info](), el.dataset.what));
  const has = WORKOUTS.length > 0;
  document.querySelectorAll(".needs-data").forEach(el => el.hidden = !has);
  picker.disabled = !has; $("aoSel").disabled = !has;
  if (!has) return;
  fillAoSelect(); if (!AO || !WORKOUTS.some(w => w.ao === AO)) pickAo(); else $("aoSel").value = AO;
  CUR = picker.pick(CUR); render();
}
WORKOUTS = fromCache(); prep(); start();
if (WORKOUTS.length) setSource(src, "checking"); else src.textContent = "Loading from the Google Sheet…";
Promise.allSettled([fetchCSV(SHEET_CSV_URL), fetchCSV(SITES_CSV_URL), fetchCSV(ROSTER_CSV_URL), fetchPrevious()]).then(([m, s, ro, pv]) => {
  if (ro.status === "fulfilled") try { const live = rosterFromRows(ro.value); if (live.size) ROSTER = live } catch(e) {}
  if (pv.status === "fulfilled" && pv.value) PREV = pv.value;
  if (s.status === "fulfilled") try { const live = sitesFromRows(s.value); if (live.size) SITES = live } catch(e) {}
  let live = null, why = m.status === "rejected" ? "check the link and that it's shared as Anyone with the link" : "";
  if (m.status === "fulfilled") try { const l = fromRows(m.value); if (l.length) live = l; else why = "no workouts found" } catch(e) { why = e.message }
  WORKOUTS = live || fromCache(); prep(); start();
  if (live) setSource(src, "live", lastUpdated(WORKOUTS));
  else if (WORKOUTS.length) setSource(src, "cached");
  else setSource(src, "error", `Couldn't read the sheet: ${why}. See Settings.`);
});
