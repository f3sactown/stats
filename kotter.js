// Kotter Corner (kotter-corner.html): PAX who've gone quiet and what the post history says about getting them
// back. Kotters (regulars gone 3 to 26 weeks) and Q Kotters (moved here from the Gloom Report), an early
// warning list, FNGs to follow up, and charts on lapses and comebacks.
// Uses only the configured workout data columns (date, AO, PAX, post, Q, FNG) and Sites.

const DAY = 864e5;
const MIN_POSTS = 10, FROM = 21, TO = 182;     // Kotter: 10+ posts, last one 3 to 26 weeks before the latest workout
const SLIP_FROM = 14;                          // starting to slip: 2 weeks, not yet 3
const QK_FROM = 30, QK_TO = 364;               // Q Kotter: last Q 30 to 364 days ago (to today), as on the PAX Vault
const RECENT = 28, RATE_DAYS = 84, MONTHS = 12; // "last 4 weeks"; usual pace = the 12 weeks up to their last post
const FNG_DAYS = 90, FNG_QUIET = 14, FNG_MAX = 3;
let WORKOUTS = [], SITES = sitesFromCache(), PAX = new Map(), LAPSES = [], END = 0, NOW = null;
const SORT = {key: "posts", dir: -1};

const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const dOf = t => new Date(t * DAY);
const short = t => { const d = dOf(t); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}` };
const long = t => `${short(t)}, ${dOf(t).getUTCFullYear()}`;
const W = f => colsUsed("master", f);
const pct = (x, y) => y ? Math.round(x / y * 100) : 0;
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`;
const wks = d => plural(Math.floor(d / 7), "wk");
const is2 = n => /\(\s*2\.0\s*\)/.test(n);
const link = (p, board) => `<a class="namebtn" href="pax-vault.html#${new URLSearchParams({pax: p, range: "all", ...(board ? {board} : {})})}">${esc(p)}</a>`;

// ---- Data
function prep(){
  WORKOUTS = WORKOUTS.filter(w => !(SITES.get(w.ao) || {}).qsourceOnly);
  WORKOUTS.forEach(w => w.t = Date.UTC(w.y, w.m - 1, w.d) / DAY);
  WORKOUTS.sort((a, b) => a.t - b.t || a.ao.localeCompare(b.ao));
  PAX = new Map(); LAPSES = [];
  if (!WORKOUTS.length) return;
  END = WORKOUTS[WORKOUTS.length - 1].t;
  for (const w of WORKOUTS) for (const p of w.pax){ if (!PAX.has(p)) PAX.set(p, []); PAX.get(p).push(w) }
  // A lapse: 21+ days without a post by a PAX who had 10+ posts by then. to = the day they came back, or null
  for (const [p, l] of PAX){
    if (isDownrangeName(p)) continue;
    for (let i = MIN_POSTS - 1; i < l.length; i++){
      const from = l[i].t, next = l[i + 1], to = next ? next.t : null;
      if ((to ?? END) - from >= FROM) LAPSES.push({p, from, to, ao: next ? next.ao : null, posts: i + 1, gap: (to ?? END) - from});
    }
  }
}
// PAX whose last post up to day T was lo..hi days before it, with at least `min` posts by then
function quietAt(T, lo, hi, min = MIN_POSTS){
  const out = [];
  for (const [p, l] of PAX){
    if (isDownrangeName(p)) continue;
    let n = l.length; while (n && l[n - 1].t > T) n--;
    if (n < min) continue;
    const last = l[n - 1].t, days = T - last;
    if (days >= lo && days <= hi) out.push({p, posts: n, last, days, list: l.slice(0, n)});
  }
  return out;
}
// Posts a week over the 12 weeks up to their last post (fewer weeks if they were newer, at least 4)
function pace(r){
  const span = Math.min(RATE_DAYS, Math.max(28, r.last - r.list[0].t + 1));
  return r.list.filter(w => w.t > r.last - span).length / (span / 7);
}
function homeOf(list){
  const m = new Map(), reg = list.filter(w => !isEventAO(w.ao));
  (reg.length ? reg : list).forEach(w => m.set(w.ao, (m.get(w.ao) || 0) + 1));
  return [...m].sort((a, b) => b[1] - a[1])[0][0];
}
// Who knows them best: the PAX still posting (last 3 weeks) they shared the most workouts with
function buddyOf(r){
  const m = new Map();
  r.list.forEach(w => w.pax.forEach(p => { if (p !== r.p && !isDownrangeName(p) && !is2(p)) m.set(p, (m.get(p) || 0) + 1) }));
  const still = p => { const l = PAX.get(p); return END - l[l.length - 1].t < FROM };
  let best = null; for (const [p, n] of m) if (n >= 3 && (!best || n > best.n) && still(p)) best = {p, n};
  return best;
}
const detail = r => ({...r, pace: pace(r), home: homeOf(r.list), buddy: buddyOf(r)});
function qKotters(){
  const n = new Date(), today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY, rows = [];
  for (const [p, l] of PAX){
    if (isDownrangeName(p) || is2(p)) continue;
    const q = l.filter(w => w.qs.includes(p)); if (!q.length) continue;
    const lastQ = q[q.length - 1].t, days = today - lastQ;
    if (days >= QK_FROM && days <= QK_TO) rows.push({p, posts: l.length, q: q.length, lastQ, last: l[l.length - 1].t, days, active: today - l[l.length - 1].t < QK_FROM});
  }
  return {today, rows: rows.sort((a, b) => b.days - a.days || a.p.localeCompare(b.p))};
}
const backIn = (a, b) => LAPSES.filter(x => x.to != null && x.to >= a && x.to <= b).sort((x, y) => y.to - x.to || y.gap - x.gap);
const quietIn = (a, b) => LAPSES.filter(x => x.from + FROM >= a && x.from + FROM <= b);
// Lapses old enough to know how they ended: last post 26 to 78 weeks before the latest workout
const settled = () => LAPSES.filter(x => x.from <= END - TO && x.from > END - TO - 364);
const cameBack = x => x.to != null && x.to - x.from <= TO;
// The last 12 months, the current one up to the latest workout; months before the data could show a lapse are left out
function months(){
  const e = dOf(END), out = [], first = WORKOUTS[0].t + 90;
  for (let i = MONTHS - 1; i >= 0; i--){
    const a = Date.UTC(e.getUTCFullYear(), e.getUTCMonth() - i, 1) / DAY, b = Math.min(END, Date.UTC(e.getUTCFullYear(), e.getUTCMonth() - i + 1, 0) / DAY), d = dOf(a);
    if (a >= first) out.push({a, b, label: MON[d.getUTCMonth()].slice(0,3), full: `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}${b === END ? " so far" : ""}`});
  }
  return out;
}
function compute(){
  const sum = l => l.reduce((s, r) => s + r.pace, 0), set = settled();
  const kot = quietAt(END, FROM, TO).map(detail), was = quietAt(END - RECENT, FROM, TO).map(r => ({...r, pace: pace(r)}));
  const slip = quietAt(END, SLIP_FROM, FROM - 1).map(detail).sort((a, b) => b.pace - a.pace || b.posts - a.posts);
  NOW = {kot, was, slip, slipWas: quietAt(END - RECENT, SLIP_FROM, FROM - 1), qk: qKotters(), months: months(),
    back: backIn(END - RECENT + 1, END), backWas: backIn(END - 2 * RECENT + 1, END - RECENT), settled: set, returned: set.filter(cameBack),
    missing: sum(kot), missingWas: sum(was)};
}

// ---- Cards
const CARDS = [
  {k: "kot", label: "Kotters", v: () => NOW.kot.length, p: () => NOW.was.length, f: fmt, low: true,
    tip: () => `PAX with ${MIN_POSTS}+ posts whose last one was 3 to 26 weeks before the latest workout.\nData: ${W(["date","ao","pax","post"])}`,
    desc: "Regulars who've gone quiet. They know the region and the region knows them, so they're the ones most worth a call."},
  {k: "slip", label: "Starting to Slip", v: () => NOW.slip.length, p: () => NOW.slipWas.length, f: fmt, low: true,
    tip: () => `PAX with ${MIN_POSTS}+ posts whose last one was 14 to 20 days before the latest workout: not Kotters yet.\nData: ${W(["date","pax","post"])}`,
    desc: "Two weeks without a post, but not yet three. A text now can keep these men off the Kotter list."},
  {k: "back", label: "Welcomed Back", v: () => NOW.back.length, p: () => NOW.backWas.length, f: fmt,
    tip: () => `Comebacks in the last 4 weeks: PAX with ${MIN_POSTS}+ posts who posted again after 3 weeks or more away.\nData: ${W(["date","ao","pax","post"])}`,
    desc: "Men who posted again in the last 4 weeks after at least 3 weeks away."},
  {k: "rate", label: "Comeback Rate", v: () => pct(NOW.returned.length, NOW.settled.length), f: v => NOW.settled.length ? v + "%" : "–", note: () => `${fmt(NOW.returned.length)} of ${fmt(NOW.settled.length)} lapses`,
    tip: () => `Of the times a PAX with ${MIN_POSTS}+ posts went 3 weeks without posting, the share where he posted again within 26 weeks of his last post.\nCovers lapses that began 26 to 78 weeks before the latest workout, so each has had its full 26 weeks. One PAX can have several.\nData: ${W(["date","pax","post"])}`,
    desc: "When a regular goes quiet for 3 weeks, how often he turns up again within 26 weeks."},
  {k: "missing", label: "Posts Missed per Week", v: () => NOW.missing, p: () => NOW.missingWas, f: v => v.toFixed(1), low: true,
    tip: () => `What the Kotters used to add up to.\nCalc: each Kotter's posts per week over the 12 weeks up to his last post (fewer if he was newer), added up.\nData: ${W(["date","pax","post"])}`,
    desc: "How many more posts the region would have each week if every Kotter came back at his old pace."},
  {k: "qk", label: "Q Kotters", v: () => NOW.qk.rows.length, f: fmt, note: () => `${fmt(NOW.qk.rows.filter(r => r.active).length)} still posting`,
    tip: () => `PAX who have Q'd, but not for ${QK_FROM} to ${QK_TO} days (to today). 2.0s are left out.\nData: ${W(["date","pax","post","q"])}`,
    desc: "Men who have led before but not lately. The ones still posting are the easiest Qs to fill."}
];
function change(c){
  if (c.note) return c.note();
  const d = +(c.v() - c.p()).toFixed(1);
  return d ? `<span class="${(d > 0) !== !!c.low ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${c.f(Math.abs(d))}</span> vs 4 weeks before` : `<span class="flat">no change</span> vs 4 weeks before`;
}
function kpis(){
  $("kpis").innerHTML = CARDS.map(c => { const v = c.f(c.v());
    return `<div class="kpi"${kdCard(c.k, c.label, v)}><span class="lab">${c.label}${infoTip(forOrg(c.tip()) + "\nTap the card for details.", c.label)}</span><b>${v}</b><small>${change(c)}</small></div>` }).join("");
}
const NAME = ["PAX", r => link(r.p), "l"], LAST = ["Last post", r => short(r.last), "l"], PACE = ["Posts/wk", r => r.pace.toFixed(1)];
const DETAILS = {
  kot: () => { const now = new Set(NOW.kot.map(r => r.p)), then = new Set(NOW.was.map(r => r.p));
    return kdSec("New on the list", "Weren't Kotters 4 weeks ago.", kdTable([NAME, ["Posts", r => r.posts], LAST], NOW.kot.filter(r => !then.has(r.p)).sort((a, b) => b.posts - a.posts), "Nobody new."))
      + kdSec("Off the list", "Were Kotters 4 weeks ago: back, or now gone over 26 weeks.", kdTable([NAME, ["Posts", r => r.posts], ["Now", r => { const l = PAX.get(r.p); return l[l.length - 1].t > r.last ? "back" : "26+ wks" }, "l"]], NOW.was.filter(r => !now.has(r.p)).sort((a, b) => b.posts - a.posts), "Nobody left it.")) },
  slip: () => kdSec("Everyone slipping", "Their usual pace first.", kdTable([NAME, PACE, LAST, ["Home AO", r => esc(r.home), "l"]], NOW.slip, "Nobody right now.")),
  back: () => kdSec("Last 4 weeks", "Newest first.", kdTable(BACKCOLS, NOW.back, "Nobody yet.")) + kdSec("The 4 weeks before", "", kdTable(BACKCOLS, NOW.backWas, "Nobody.")),
  rate: () => kdSec("Came back", "Longest away first.", kdTable(BACKCOLS, [...NOW.returned].sort((a, b) => b.gap - a.gap), "None."))
    + kdSec("Didn't", "No post within 26 weeks.", kdTable([NAME, ["Posts then", r => r.posts], ["Last post", r => long(r.from), "l"], ["Since", r => r.to ? `back ${long(r.to)}` : "not yet", "l"]], NOW.settled.filter(x => !cameBack(x)).sort((a, b) => b.posts - a.posts), "None.")),
  missing: () => kdSec("Missed the most", "Posts a week before they went quiet.", kdTable([NAME, PACE, LAST], [...NOW.kot].sort((a, b) => b.pace - a.pace)))
    + kdSec("By home AO", "", kdTable([["AO", r => esc(r.ao), "l"], ["Kotters", r => r.n], ["Posts/wk", r => r.pace.toFixed(1)]], byAo().sort((a, b) => b.pace - a.pace))),
  qk: () => kdSec("Still posting", `Posted in the last ${QK_FROM} days: ask them this week.`, kdTable([["PAX", r => link(r.p, "qkotter"), "l"], ["Qs", r => r.q], ["Days since Q", r => r.days]], NOW.qk.rows.filter(r => r.active), "Nobody."))
    + kdSec("Gone quiet too", "Kotter first, Q later.", kdTable([["PAX", r => link(r.p, "qkotter"), "l"], ["Qs", r => r.q], ["Last post", r => long(r.last), "l"]], NOW.qk.rows.filter(r => !r.active).sort((a, b) => b.q - a.q), "Nobody."))
};
const BACKCOLS = [["PAX", r => link(r.p), "l"], ["Away", r => wks(r.gap)], ["Came back", r => `${short(r.to)} · ${esc(r.ao)}`, "l"]];
const HIST = {kot: m => quietAt(m.b, FROM, TO).length, slip: m => quietAt(m.b, SLIP_FROM, FROM - 1).length, back: m => backIn(m.a, m.b).length,
  missing: m => quietAt(m.b, FROM, TO).reduce((s, r) => s + pace(r), 0)};
kdBind($("kpis"), k => {
  const c = CARDS.find(x => x.k === k); if (!c || !NOW) return;
  kdOpen({title: c.label, range: `As of ${long(k === "qk" ? NOW.qk.today : END)}`, desc: c.desc, value: c.f(c.v()), change: change(c),
    bars: HIST[k] ? {f: c.f, name: k === "back" ? "In the month" : "At month end", rows: NOW.months.map(m => ({...m, v: HIST[k](m)}))} : null, secs: DETAILS[k]()});
});

// ---- Lists
const scroll = (id, n, max) => $(id).style.cssText = n > max ? "max-height:480px;overflow:auto" : "";
const li = (l, r) => `<li><span>${l}</span><span>${r}</span></li>`;
const sm = t => ` <small style="color:var(--muted)">· ${t}</small>`;
const MIA_COLS = [["p","PAX","l"],["days","Gone"],["last","Last post"],["posts","Posts"],["pace","Used to post"],["home","Home AO","l"],["buddy","Who knows him","l"]];
function mia(){
  const val = r => SORT.key === "buddy" ? (r.buddy ? r.buddy.p : "~") : r[SORT.key];
  const rows = [...NOW.kot].sort((a, b) => { const x = val(a), y = val(b); return (typeof x === "string" ? x.localeCompare(y) : x - y) * SORT.dir || b.posts - a.posts || b.last - a.last });
  $("miaSub").textContent = forOrg(`${plural(rows.length, "regular")} (${MIN_POSTS}+ posts) whose last post was 3 to 26 weeks before ${long(END)}. “Who knows him” is the man still posting who's shared the most workouts with him: a good one to make the call.`);
  $("mia").innerHTML = rows.length ? `<thead><tr>${MIA_COLS.map(([k, l, c]) => `<th${c ? ` class="${c}"` : ""}${SORT.key === k ? ` aria-sort="${SORT.dir < 0 ? "descending" : "ascending"}"` : ""}><button type="button" data-sort="${k}">${CONFIG.org === "FiA" ? l.replace("him", "her") : l}</button></th>`).join("")}</tr></thead><tbody>${
    rows.map(r => `<tr><td class="name">${link(r.p, "kotter")}</td><td>${wks(r.days)}</td><td>${short(r.last)}</td><td>${fmt(r.posts)}</td><td>${r.pace.toFixed(1)}/wk</td><td class="l">${esc(r.home)}</td><td class="l">${r.buddy ? `${link(r.buddy.p)}<small>${r.buddy.n} together</small>` : "–"}</td></tr>`).join("")}</tbody>`
    : `<tbody><tr><td class="empty">Everyone's posting. Nobody to chase.</td></tr></tbody>`;
  scroll("miaWrap", rows.length, 12);
}
$("mia").addEventListener("click", e => { const b = e.target.closest("button[data-sort]"); if (!b) return; const k = b.dataset.sort;
  if (SORT.key === k) SORT.dir *= -1; else { SORT.key = k; SORT.dir = ["p","home","buddy"].includes(k) ? 1 : -1 }
  mia(); $("mia").querySelector(`[data-sort="${k}"]`).focus() });
function lists(){
  $("slipSub").textContent = `Regulars whose last post was 14 to 20 days before ${long(END)}. Most frequent posters first: for them, two weeks off is unusual.`;
  $("slip").innerHTML = NOW.slip.map(r => li(link(r.p) + sm(`${r.pace.toFixed(1)}/wk, mostly ${esc(r.home)}`), `${short(r.last)} · ${r.days} days`)).join("") || li(`<span class="empty">Nobody's slipping right now.</span>`, "");
  scroll("slip", NOW.slip.length, 12);

  const known = WORKOUTS.some(w => w.fng), f = [];
  for (const w of WORKOUTS) if (w.t > END - FNG_DAYS) for (const p of w.fng || []){
    const l = PAX.get(p) || [], last = l.length ? l[l.length - 1].t : w.t;
    if (!isDownrangeName(p) && l.length <= FNG_MAX && END - last >= FNG_QUIET) f.push({p, ao: w.ao, n: Math.max(1, l.length), last});
  }
  f.sort((a, b) => b.last - a.last || b.n - a.n || a.p.localeCompare(b.p));
  $("fngsSub").textContent = known ? `FNGs from the last ${FNG_DAYS} days with ${FNG_MAX} posts or fewer and none in 2 weeks: ${fmt(f.length)}. Most recent first.` : "No FNG data yet.";
  $("fngs").innerHTML = f.map(r => li(link(r.p) + sm(`${plural(r.n, "post")}, FNG at ${esc(r.ao)}`), `${short(r.last)} · ${END - r.last} days`)).join("") || li(`<span class="empty">Nobody to follow up.</span>`, "");
  scroll("fngs", f.length, 12);

  const {rows, today} = NOW.qk, d = t => { const x = dOf(t); return `${x.getUTCMonth() + 1}/${x.getUTCDate()}/${String(x.getUTCFullYear()).slice(2)}` };
  $("qkSub").textContent = `${rows.length} PAX who have Q'd, but not for ${QK_FROM} to ${QK_TO} days (as of today, ${long(today)}). Longest since their last Q first; “active” means they posted in the last ${QK_FROM} days, so they're still around to ask.`;
  $("qk").innerHTML = rows.length ? `<thead><tr><th class="l">PAX</th><th>Posts</th><th>Qs</th><th>Last Q</th><th>Last post</th><th>Days since Q</th></tr></thead><tbody>${
    rows.map(r => `<tr><td class="name">${link(r.p, "qkotter")}${r.active ? ` <span class="tag" title="Posted in the last ${QK_FROM} days">active</span>` : ""}</td><td>${fmt(r.posts)}</td><td>${r.q}</td><td>${d(r.lastQ)}</td><td>${d(r.last)}</td><td>${r.days}</td></tr>`).join("")}</tbody>`
    : `<tbody><tr><td class="empty">Everyone who has Q'd has led in the last ${QK_FROM} days.</td></tr></tbody>`;
  scroll("qkWrap", rows.length, 12);

  $("backSub").textContent = `Comebacks in the last 4 weeks, newest first, after 3 weeks or more away.`;
  $("back").innerHTML = NOW.back.map(r => li(link(r.p) + sm(`away ${wks(r.gap)}`), `${esc(r.ao)} · ${short(r.to)}`)).join("") || li(`<span class="empty">No comebacks yet. Make a call!</span>`, "");
  scroll("back", NOW.back.length, 12);
}

// ---- Charts
// Columns with the number on top: rows = [{label, tip, v}]
function columns(id, rows){
  const max = Math.max(1, ...rows.map(r => r.v));
  $(id).innerHTML = rows.map(r => `<div class="bar" data-tip="${esc(r.tip)}"><i style="height:${r.v / max * 100}%"></i><b style="bottom:calc(${r.v / max * 100}% + 3px)">${fmt(r.v)}</b></div>`).join("");
  $(id + "X").innerHTML = rows.map(r => `<span>${esc(r.label)}</span>`).join("");
  $(id).style.paddingLeft = $(id + "X").style.paddingLeft = 0;
}
const bar = (lab, w, val, tip) => `<div class="hb"${tip ? ` data-tip="${esc(tip)}"` : ""}><span class="lab">${lab}</span><span class="track"><i style="width:${w}%"></i></span><span class="val">${val}</span></div>`;
function byAo(){
  const m = new Map(); NOW.kot.forEach(r => { const a = m.get(r.home) || {ao: r.home, n: 0, pace: 0}; a.n++; a.pace += r.pace; m.set(r.home, a) });
  return [...m.values()].sort((a, b) => b.n - a.n || b.pace - a.pace);
}
const ODDS = [3, 4, 6, 8, 12, 16, 20];
function charts(){
  const M = NOW.months, K = NOW.kot, end = short(END);
  const fl = M.map(m => ({...m, up: backIn(m.a, m.b).length, dn: quietIn(m.a, m.b).length})), top = Math.max(1, ...fl.flatMap(m => [m.up, m.dn]));
  const up = fl.reduce((s, m) => s + m.up, 0), dn = fl.reduce((s, m) => s + m.dn, 0);
  $("flowSub").textContent = `Over ${plural(fl.length, "month")}, regulars went quiet (3 weeks without a post) ${fmt(dn)} times and came back ${fmt(up)} times.`;
  $("flow").innerHTML = fl.map(m => `<div class="ud" data-tip="${esc(m.full)}\nCame back: ${m.up}\nWent quiet: ${m.dn}"><div class="u"><span>${m.up}</span><i style="height:${m.up / top * 84}px"></i></div><div class="z"></div><div class="d"><i style="height:${m.dn / top * 84}px"></i><span>${m.dn}</span></div><div class="m">${m.label}</div></div>`).join("");

  const od = ODDS.map(w => { const l = NOW.settled.filter(x => x.gap >= w * 7); return {w, n: l.length, back: l.filter(cameBack).length} }).filter(r => r.n >= 5);
  $("oddsSub").textContent = od.length > 1 ? `Once a regular has been gone this long, how often he still came back within 26 weeks. At ${od[0].w} weeks it's ${pct(od[0].back, od[0].n)}%; by ${od[od.length-1].w} weeks it's ${pct(od[od.length-1].back, od[od.length-1].n)}%.` : "Not enough history yet.";
  $("oddsSub").textContent = forOrg($("oddsSub").textContent);
  $("odds").innerHTML = od.map(r => { const v = pct(r.back, r.n); return bar(`${r.w} weeks gone`, v, `<b>${v}%</b> · ${r.back} of ${r.n}`, `Gone ${r.w}+ weeks: ${r.n} lapses\nCame back within 26 weeks: ${r.back} (${v}%)`) }).join("");

  const tr = M.map(m => ({label: m.label, v: quietAt(m.b, FROM, TO).length, full: m.full}));
  $("trendSub").textContent = `How many were on the Kotter list at the end of each month${tr.length ? ` (${tr[tr.length-1].label}: as of ${end})` : ""}.`;
  columns("trend", tr.map(r => ({...r, tip: `${r.full}\nKotters: ${r.v}`})));

  const bands = [[3,4],[5,8],[9,13],[14,19],[20,26]].map(([a, b]) => ({label: `${a}–${b} wks`, v: K.filter(r => { const w = Math.floor(r.days / 7); return w >= a && w <= b }).length}));
  const fresh = bands[0].v + bands[1].v;
  $("goneSub").textContent = `${fresh} of ${K.length} have been gone 8 weeks or less. They're the likeliest to come back.`;
  columns("gone", bands.map(r => ({...r, tip: `Gone ${r.label}\nKotters: ${r.v}`})));

  const deep = [[10,24],[25,49],[50,99],[100,199],[200,1e9]].map(([a, b]) => ({label: b > 1e8 ? `${a}+` : `${a}–${b}`, v: K.filter(r => r.posts >= a && r.posts <= b).length}));
  $("rootsSub").textContent = `All-time posts of the PAX on the Kotter list. ${K.filter(r => r.posts >= 100).length} of ${K.length} have 100 or more.`;
  columns("roots", deep.map(r => ({...r, tip: `${r.label} posts\nKotters: ${r.v}`})));

  const ao = byAo(), mx = ao.length ? ao[0].n : 1;
  $("aosSub").textContent = "Kotters by home AO (where they posted most), and the posts a week they used to add up to.";
  $("aos").innerHTML = ao.map(a => bar(esc(a.ao), a.n / mx * 100, `<b>${a.n}</b> · ${a.pace.toFixed(1)}/wk`, `${a.ao}\nKotters: ${a.n}\nUsed to post: ${a.pace.toFixed(1)} a week`)).join("") || `<p class="empty">Nobody missing.</p>`;
}

// ---- ⓘ
const D = W(["date","ao","pax","post"]);
const INFO = {
  mia: () => `PAX with ${MIN_POSTS}+ posts whose last one was 3 to 26 weeks before the latest workout. Tap a heading to sort.\nUsed to post: posts per week over the 12 weeks up to their last post (fewer weeks if they were newer, at least 4).\nWho knows him: of the PAX who posted in the last 3 weeks, the one at the most of the same workouts (at least 3).\nData: ${D}`,
  slip: () => `PAX with ${MIN_POSTS}+ posts whose last one was 14 to 20 days before the latest workout. At 21 days they become Kotters. The number is their posts per week over the 12 weeks up to their last post.\nData: ${D}`,
  fngs: () => `PAX marked as an FNG (${CONFIG.cols.master.fng} = 1) in the last ${FNG_DAYS} days, with ${FNG_MAX} posts or fewer in all, the last at least ${FNG_QUIET} days before the latest workout.\nData: ${W(["date","ao","pax","post","fng"])}`,
  qk: () => `PAX with at least one Q whose last Q was ${QK_FROM} to ${QK_TO} days ago, counted to today, with all-time posts and Qs and their last post. The same rule as the PAX Vault's Q Kotter leaderboard; downrange PAX and 2.0s are left out.\nData: ${W(["date","ao","pax","post","q"])}`,
  flow: () => `Went quiet: a PAX with ${MIN_POSTS}+ posts reached 21 days without one; counted in the month of that 21st day.\nCame back: he posted again after 21+ days away; counted in the month of that post. One PAX can count more than once.\nData: ${D}`,
  odds: () => `Lapses (21+ days without a post, by a PAX with ${MIN_POSTS}+ posts) that began 26 to 78 weeks before the latest workout, so each has had its full 26 weeks. For each row: of those that lasted at least that long, the share that ended with a post within 26 weeks. Rows with fewer than 5 lapses are left out.\nData: ${D}`,
  trend: () => `The Kotter rule (${MIN_POSTS}+ posts by then, last one 3 to 26 weeks earlier) applied at the end of each month.\nData: ${D}`,
  gone: () => `Weeks from each Kotter's last post to the latest workout.\nData: ${D}`,
  roots: () => `All posts on record for each PAX on the Kotter list.\nData: ${D}`,
  aos: () => `Home AO: where each Kotter posted the most (special events left out). Posts a week: their pace over the 12 weeks up to their last post, added up.\nData: ${D}`,
  back: () => `PAX with ${MIN_POSTS}+ posts who posted in the last 4 weeks after 21+ days without one, with where and when.\nData: ${D}`
};
document.querySelectorAll("[data-info]").forEach(el => el.innerHTML = infoTip(forOrg(INFO[el.dataset.info]()), el.dataset.what));

// ---- Start: the copy saved in this browser first, then the live sheet
const src = $("source");
function start(){
  const has = WORKOUTS.length > 0;
  document.querySelectorAll(".needs-data").forEach(el => el.hidden = !has);
  document.title = pageTitle("Kotter Corner");
  if (!has) return;
  compute(); kpis(); mia(); lists(); charts();
}
WORKOUTS = fromCache(); prep(); start();
if (WORKOUTS.length) setSource(src, "checking"); else src.textContent = "Loading from the Google Sheet…";
Promise.allSettled([fetchCSV(SHEET_CSV_URL), fetchCSV(SITES_CSV_URL)]).then(([m, s]) => {
  if (s.status === "fulfilled") try { const live = sitesFromRows(s.value); if (live.size) SITES = live } catch(e) {}
  let live = null, why = m.status === "rejected" ? "check the link and that it's shared as Anyone with the link" : "";
  if (m.status === "fulfilled") try { const l = fromRows(m.value); if (l.length) live = l; else why = "no workouts found" } catch(e) { why = e.message }
  WORKOUTS = live || fromCache(); prep(); start();
  if (live) setSource(src, "live", lastUpdated(WORKOUTS));
  else if (WORKOUTS.length) setSource(src, "cached");
  else setSource(src, "error", `Couldn't read the sheet: ${why}. See Settings.`);
});
