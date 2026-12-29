// Tower Challenge progress, shared by the PAX Vault and the Gloom Report.
// In the challenge year (CONFIG.tower): posts, every challenge site N times, Qs,
// Q-Source posts and Qs, and qualifying 1st F events (Tower Data tab).
// Tower % = everything done (each goal capped at its target) ÷ everything required,
// which ranks PAX the same way as the F3 South Fork tools.

// The challenge's name (CHALLENGE variable / site-config.js), and the label for its % ("Tower %")
const challengeName = () => CONFIG.tower.name || "Tower Challenge";
const challengePctLabel = () => (challengeName().replace(/\s*challenge\s*$/i, "") || "Challenge") + " %";
// Challenge sites: Sites rows with Challenge = Y; with no Challenge column, every active site
function towerSites(sites){
  const marked = [...sites].filter(([,v]) => v.challenge).map(([ao]) => ao);
  return marked.length ? marked : [...sites].filter(([,v]) => !v.retired && !v.qsourceOnly).map(([ao]) => ao);
}
// p = PAX name; workouts = that PAX's workouts ({y, ao, qs}); qsource = Q-Source rows ({y,m,d,pax,post,q}) or null;
// tower = towerFromRows() result or null
function towerProgress(p, workouts, qsource, sites, tower){
  const G = CONFIG.tower, ws = workouts.filter(w => w.y === G.year), list = towerSites(sites), visits = {};
  list.forEach(a => visits[a] = 0); ws.forEach(w => { if (w.ao in visits) visits[w.ao]++ });
  const qsr = (qsource || []).filter(r => r.pax === p && r.y === G.year), day = r => `${r.y}-${r.m}-${r.d}`;
  const t = tower && tower.pax.get(p);
  const r = {posts: ws.length, sitesDone: list.filter(a => visits[a] >= G.siteVisits).length, siteCount: list.length, visits,
    qs: ws.filter(w => w.qs.includes(p)).length,
    qsource: new Set(qsr.filter(x => x.post).map(day)).size, qsourceQs: new Set(qsr.filter(x => x.q).map(day)).size,
    events: t ? t.count : 0, attended: t ? t.attended : []};
  r.parts = [["Posts", r.posts, G.posts], [`All sites ${G.siteVisits}x`, r.sitesDone, r.siteCount], ["Qs", r.qs, G.qs],
             ["Q Source", r.qsource, G.qsource], ["Q Source Qs", r.qsourceQs, G.qsourceQs], ["1st F events", r.events, G.events]]
    .filter(([label]) => SHOW_QSOURCE || !/^Q Source/.test(label))   // FiA: no Q-Source goals
    .map(([label, value, goal]) => ({label, value, goal, ratio: goal ? Math.min(1, value/goal) : 1}));
  r.pct = r.parts.reduce((s,x) => s + Math.min(x.value, x.goal), 0) / (r.parts.reduce((s,x) => s + x.goal, 0) || 1) * 100;
  return r;
}
function towerRuleText(sites){
  const G = CONFIG.tower, f = n => n.toLocaleString("en-US");
  return SHOW_QSOURCE
    ? `${f(G.posts)} posts, every challenge site ${G.siteVisits} times, ${G.qs} Qs, ${G.qsourceQs} Q Source Q${G.qsourceQs===1?"":"s"}, ${G.qsource} Q Source posts and ${G.events} qualifying 1st F event${G.events===1?"":"s"} in ${G.year}`
    : `${f(G.posts)} posts, every challenge site ${G.siteVisits} times, ${G.qs} Qs and ${G.events} qualifying 1st F event${G.events===1?"":"s"} in ${G.year}`;
}

// Can this PAX still finish before the challenge year ends? r = towerProgress() result; from = first day (UTC day
// number) not yet in the data. Assumes up to two workouts a day (PAX do double up, e.g. two sites on one
// morning), one visit to a site each time it meets, on its Day (Sites tab), and
// Q-Source only on the days a Q-Source site meets. 1st F events can't be foreseen, so they never rule anyone out.
// today = towerToday(): the newest day in the data may be half entered (a morning site is in, an evening one hasn't
// met), so sites that meet that day and aren't in yet still count, up to the PAX's two workouts that day.
const WEEKDAY_RE = [/\bsun/i, /\bmon/i, /\btue/i, /\bwed/i, /\bthu/i, /\bfri/i, /\bsat/i];
const siteDays = v => WEEKDAY_RE.map((re, i) => re.test((v && v.day) || "") ? i : -1).filter(i => i >= 0);
function towerDaysLeft(from){
  const G = CONFIG.tower, a = Math.max(from, Date.UTC(G.year, 0, 1) / 864e5), b = Date.UTC(G.year, 11, 31) / 864e5, left = [0,0,0,0,0,0,0];
  for (let t = a; t <= b; t++) left[new Date(t * 864e5).getUTCDay()]++;
  return left;   // days left, by weekday (0 = Sunday)
}
const POSTS_A_DAY = 2;
function towerToday(workouts, qsource, sites, t){
  const d = new Date(t * 864e5), dow = d.getUTCDay(), on = x => !x.dr && x.y === d.getUTCFullYear() && x.m === d.getUTCMonth() + 1 && x.d === d.getUTCDate();
  if (d.getUTCFullYear() !== CONFIG.tower.year) return null;
  const ws = workouts.filter(on), inYet = new Set(ws.map(w => w.ao)), posted = new Map();
  ws.forEach(w => w.pax.forEach(p => posted.set(p, (posted.get(p) || 0) + 1)));
  const meets = [...sites].filter(([,v]) => !v.retired && siteDays(v).includes(dow));
  return {dow, posted, open: new Set(meets.filter(([ao,v]) => !v.qsourceOnly && !inYet.has(ao)).map(([ao]) => ao)),
    qsource: !!qsource && meets.some(([,v]) => v.qsource || v.qsourceOnly) && !qsource.some(on)};
}
function towerCanFinish(r, sites, from, today){
  if (r.pct >= 100) return true;
  const G = CONFIG.tower, left = towerDaysLeft(from), total = left.reduce((s,n) => s+n, 0);
  const room = today ? Math.max(0, Math.min(today.open.size, POSTS_A_DAY - (today.posted.get(r.name) || 0))) : 0;   // workouts still possible on the newest day
  if (!total && !room && !(today && today.qsource)) return false;
  const perDay = [0,0,0,0,0,0,0]; let siteNeed = 0;
  for (const [ao, v] of Object.entries(r.visits)){
    const k = Math.max(0, G.siteVisits - v); if (!k) continue;
    siteNeed += k;
    const d = siteDays(sites.get(ao)), extra = room && today.open.has(ao) ? 1 : 0;
    if (k > (d.length ? d.reduce((s,i) => s + left[i], 0) : total) + extra) return false;   // this site doesn't meet often enough
    if (d.length === 1) perDay[d[0]] += k;
  }
  if (perDay.some((k, d) => k > left[d] * POSTS_A_DAY + (today && today.dow === d ? room : 0))) return false;
  if (Math.max(G.posts - r.posts, G.qs - r.qs, siteNeed) > total * POSTS_A_DAY + room) return false;
  const qsDays = new Set([...sites].filter(([,v]) => (v.qsource || v.qsourceOnly) && !v.retired).flatMap(([,v]) => siteDays(v)));
  const qsLeft = qsDays.size ? [...qsDays].reduce((s,d) => s + left[d], 0) : total;
  return Math.max(G.qsource - r.qsource, G.qsourceQs - r.qsourceQs) <= qsLeft + (today && today.qsource ? 1 : 0);
}

// The standings infographic, shared by the Gloom Report and the Challenge page: one row per PAX with Tower %
// and a chip per goal. Lists only PAX who finished or can still finish; "Show all PAX" adds the rest.
// The page has #twTitle, #twSub, #twSum, #twList and #twMore. rows: [{name, ...towerProgress()}];
// workouts: the challenge's workouts (for the newest date in the sheet); opts.pick(name) picks a PAX on this
// page (Challenge page), otherwise names open the Challenge page; opts.who highlights that PAX.
const TW_ROWS = 15, TW = {all: false, rest: false, rows: [], opts: {}, bound: false};
function towerBoard(rows, workouts, opts = {}){
  const G = CONFIG.tower, $ = id => document.getElementById(id), fmt = n => n.toLocaleString("en-US"), esc = escHTML;
  rows = rows.filter(r => !isDownrangeName(r.name) && !/\(\s*2\.0\s*\)/.test(r.name))
    .sort((a,b) => b.pct - a.pct || b.posts - a.posts || a.name.localeCompare(b.name));
  // the days left start the day after the newest workout in the sheet (downrange entries left out)
  const from = workouts.reduce((m,w) => w.dr ? m : Math.max(m, Date.UTC(w.y, w.m-1, w.d) / 864e5), 0) + 1;
  const today = towerToday(workouts, QSOURCE, SITES, from - 1);
  rows.forEach((r,i) => { r.rank = i + 1; r.can = towerCanFinish(r, SITES, from, today) });
  TW.rows = rows; TW.opts = opts; TW.workouts = workouts;
  const out = rows.filter(r => !r.can).length, list = TW.rest ? rows : rows.filter(r => r.can);
  const done = rows.filter(r => r.pct >= 100).length, missing = [SHOW_QSOURCE && !QSOURCE && "Q Source (needs the live sheet)", !TOWER && `1st F events (the ${CONFIG.tabs.tower} tab couldn't be read)`].filter(Boolean);
  $("twTitle").textContent = opts.pick ? "Who can still finish" : `${challengeName()} ${G.year}`;
  $("twSub").textContent = `${towerRuleText(SITES)}. Showing those who have finished or can still finish in the days left; most complete first. `
    + (opts.pick ? "Tap a name to see their progress above." : "Tap a name for their full progress on the Challenge page. Not affected by the date range.")
    + (missing.length ? ` Not available yet: ${missing.join("; ")}.` : "");
  const avg = rows.length ? rows.reduce((s,r) => s + r.pct, 0)/rows.length : 0;
  $("twSum").innerHTML = rows.length ? [`<span><b>${fmt(rows.length)}</b> PAX taking part</span>`, `<span><b>${done}</b> complete</span>`, `<span><b>${rows.filter(r => r.can && r.pct < 100).length}</b> can still finish</span>`, `<span><b>${rows.filter(r => r.pct >= 75).length}</b> at 75%+</span>`, `<span>average <b>${Math.floor(avg)}%</b></span>`].join("")
    + (out ? `<label class="chk tw-rest"><input type="checkbox" id="twRest"${TW.rest ? " checked" : ""}>Show all PAX</label>` : "") : "";
  const shown = TW.all ? list : list.slice(0, TW_ROWS);
  const link = n => opts.pick ? `<button type="button" class="namebtn" data-pax="${esc(n)}">${esc(n)}</button>` : `<a class="namebtn" href="challenge.html#${new URLSearchParams({pax:n})}">${esc(n)}</a>`;
  const SHORT = {"Posts":"Posts", "Qs":"Qs", "Q Source":"Q Source", "Q Source Qs":"QS Qs", "1st F events":"1st F"};
  $("twList").innerHTML = shown.map(r => `<li class="tw${r.pct >= 100 ? " done" : ""}${r.can ? "" : " out"}${r.name === opts.who ? " me" : ""}" data-pax="${esc(r.name)}"><span class="rank">${r.rank}.</span><span class="who">${link(r.name)}${r.can ? "" : ` <span class="tw-out">Out of time</span>`}</span>
      <span class="pct" data-tip="${esc(r.name)}\n${r.parts.map(x => `${x.label}: ${fmt(x.value)} of ${fmt(x.goal)}`).join("\n")}">${`<span class="pbar"><i style="width:${Math.min(100, r.pct)}%"></i></span>`}<b>${Math.floor(r.pct)}%</b></span>
      <span class="goals">${r.parts.map(x => `<span class="g${x.ratio >= 1 ? " ok" : ""}" style="--p:${Math.round(x.ratio*100)}%">${SHORT[x.label] || "Sites"} <b>${fmt(x.value)}/${fmt(x.goal)}</b></span>`).join("")}</span></li>`).join("")
    || `<li class="tw"><span></span><span class="empty">${rows.length ? "No one can finish in the time left. Tick “Show all PAX” to see everyone." : `No posts in ${G.year} yet.`}</span></li>`;
  $("twMore").hidden = list.length <= TW_ROWS;
  $("twMore").textContent = TW.all ? `Show the top ${TW_ROWS}` : `Show all ${fmt(list.length)} PAX`;
  if (TW.bound) return; TW.bound = true;
  const redraw = () => towerBoard(TW.rows, TW.workouts, TW.opts);
  $("twMore").addEventListener("click", () => { TW.all = !TW.all; redraw() });
  $("twSum").addEventListener("change", e => { if (e.target.id === "twRest"){ TW.rest = e.target.checked; redraw() } });
  // Tapping anywhere on a PAX's row picks them (or opens the Challenge page with them picked)
  $("twList").addEventListener("click", e => { const li = e.target.closest("li[data-pax]"); if (!li || e.target.closest("a, button, .info")) return;
    if (TW.opts.pick) TW.opts.pick(li.dataset.pax); else location.href = "challenge.html#" + new URLSearchParams({pax: li.dataset.pax}) });
}
// Info tip text for the standings
const towerBoardInfo = () => `Everyone who posted in ${CONFIG.tower.year}, ranked by ${challengePctLabel()}: everything done (each goal capped at its target) ÷ everything required. Each chip is one goal, filled in by progress and ticked when met. Only PAX who have finished or can still finish are listed ("Show all PAX" adds the rest). "Can still finish" means it fits in the days left after the newest workout in the sheet: up to two workouts a day, each challenge site once each time it meets, Q-Source on the days a Q-Source site meets. Sites that meet on the newest day but aren't in the sheet yet still count; 1st F events can't be foreseen, so they don't count against anyone. Downrange PAX and 2.0s are left out.\nData: ${colsUsed("master",["date","ao","pax","post","q","qsource","qqsource"])}; ${colsUsed("sites",["ao","day","challenge","qsource","qsourceOnly"])}; ${colsUsed("tower",["name","events"])} + event columns`;
