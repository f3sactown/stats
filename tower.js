// Challenge progress, shared by the PAX Vault, the Gloom Report and the Challenge page.
// A challenge (CHALLENGE variable, one or several) has dates and any of these goals: posts, every challenge
// site N times (or Q'd there), Qs, Q-Source posts and Qs, and qualifying 1st F and 3rd F events (Tower Data tab).
// Tower % = everything done (each goal capped at its target) ÷ everything required,
// which ranks PAX the same way as the F3 South Fork tools.

// G is always the challenge being shown (CONFIG.tower) and TOWER its events; useChallenge() switches both
Object.defineProperty(globalThis, "G", {get: () => CONFIG.tower});
let TOWERS = towersFromCache(), TOWER = TOWERS.get(G.tab) || null;
function useChallenge(ch){ CONFIG.tower = ch || CONFIG.tower; TOWER = TOWERS.get(CONFIG.tower.tab) || null }
function setTowers(map){ TOWERS = map; useChallenge() }
const challengeById = id => CONFIG.challenges.find(c => c.id === id) || null;

// The challenge's name (CHALLENGE variable / site-config.js), and the label for its % ("Tower %")
const challengeName = (G = CONFIG.tower) => G.name || "Tower Challenge";
const challengeTitle = (G = CONFIG.tower) => { const n = challengeName(G); return /\b(19|20)\d\d\b/.test(n) ? n : `${n} ${G.year}` };
const challengePctLabel = (G = CONFIG.tower) => (challengeName(G).replace(/\s*challenge\s*$/i, "").replace(/\s*\b(19|20)\d\d\b/, "") || "Challenge") + " %";
// Its dates: "January 1 – December 31, 2026", "Jan 15 – Jun 30, 2027"; and in a sentence: "in 2026", "from Jan 15 to Jun 30, 2027"
const isCalendarYear = (G = CONFIG.tower) => G.start === `${G.year}-01-01` && G.end === `${G.year}-12-31`;
const chDay = (s, y) => { const [Y, m, d] = s.split("-").map(Number); return `${MON[m-1].slice(0,3)} ${d}${y ? `, ${Y}` : ""}` };
const sameYear = G => G.start.slice(0,4) === G.end.slice(0,4);
const challengeDates = (G = CONFIG.tower) => !G.start ? "" : isCalendarYear(G) ? `January 1 – December 31, ${G.year}` : `${chDay(G.start, !sameYear(G))} – ${chDay(G.end, true)}`;
const challengeWhen = (G = CONFIG.tower) => !G.start ? "" : isCalendarYear(G) ? `in ${G.year}` : `from ${chDay(G.start, !sameYear(G))} to ${chDay(G.end, true)}`;
const inChallenge = (w, G = CONFIG.tower) => { const t = Date.UTC(w.y, w.m - 1, w.d) / 864e5; return t >= G.startT && t <= G.endT };   // w: anything with y, m, d
// Link to the Challenge page with this challenge (left out when it's the one shown anyway) and PAX picked
const challengeLink = pax => "challenge.html#" + new URLSearchParams({...(pax ? {pax} : {}), ...(G.id && G !== challengesOnShow(CONFIG.challenges)[0] ? {ch: G.id} : {})});
// Buttons to switch between challenges, shown only when there's more than one to pick from
function challengePicker(el, list, pick){
  el.hidden = list.length < 2;
  const note = c => ({before: ` · starts ${chDay(c.start)}`, over: " · ended"}[challengePhase(c)] || "");
  el.innerHTML = list.map(c => `<button type="button" data-ch="${escHTML(c.id)}" aria-pressed="${c === CONFIG.tower}">${escHTML(challengeTitle(c))}${note(c)}</button>`).join("");
  el.onclick = e => { const b = e.target.closest("button[data-ch]"); if (!b) return; e.stopPropagation(); pick(challengeById(b.dataset.ch)) };
}
// Challenge sites: the challenge's own "sites" list, else Sites rows with Challenge = Y; with no Challenge column, every active site
function towerSites(sites, G = CONFIG.tower){
  if (!G.siteVisits && !G.siteQs) return [];
  if (G.sites.length) return G.sites;
  const marked = [...sites].filter(([,v]) => v.challenge).map(([ao]) => ao);
  return marked.length ? marked : [...sites].filter(([,v]) => !v.retired && !v.qsourceOnly).map(([ao]) => ao);
}
// Visits still needed to complete a site: the quicker of visiting it siteVisits times or Qing it siteQs times (a Q is a visit)
const siteLeft = (v, q, G = CONFIG.tower) => Math.min(G.siteVisits ? Math.max(0, G.siteVisits - v) : Infinity, G.siteQs ? Math.max(0, G.siteQs - q) : Infinity);
const siteDone = (r, a, G = CONFIG.tower) => siteLeft(r.visits[a], r.siteQs[a], G) === 0;
const siteFrac = (r, a, G = CONFIG.tower) => Math.min(1, Math.max(G.siteVisits ? r.visits[a] / G.siteVisits : 0, G.siteQs ? r.siteQs[a] / G.siteQs : 0));
const nTimes = n => n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;
const siteRule = (G = CONFIG.tower) => [G.siteVisits && `${G.siteVisits} visit${G.siteVisits === 1 ? "" : "s"}`, G.siteQs && (G.siteQs === 1 ? "a Q there" : `${G.siteQs} Qs there`)].filter(Boolean).join(" or ");
const siteGoalLabel = (G = CONFIG.tower) => "All sites " + [G.siteVisits && `${G.siteVisits}x`, G.siteQs && (G.siteQs === 1 ? "Q" : `${G.siteQs} Qs`)].filter(Boolean).join(" or ");
// Each goal, in order: [key in towerProgress(), label, target]. Only the goals the challenge sets
const challengeGoals = (G = CONFIG.tower, siteCount = 0) => [["posts", "Posts", G.posts], ["sitesDone", siteGoalLabel(G), siteCount], ["qs", "Qs", G.qs],
  ["qsource", "Q Source", G.qsource], ["qsourceQs", "Q Source Qs", G.qsourceQs], ["events", "1st F events", G.events], ["events3", "3rd F events", G.events3]].filter(([,, n]) => n > 0);
// p = PAX name; workouts = that PAX's workouts ({y, m, d, ao, qs}); qsource = Q-Source rows ({y,m,d,pax,post,q}) or null;
// tower = towerFromRows() result or null; G = the challenge
function towerProgress(p, workouts, qsource, sites, tower, G = CONFIG.tower){
  const ws = workouts.filter(w => inChallenge(w, G)), list = towerSites(sites, G), visits = {}, siteQs = {};
  list.forEach(a => visits[a] = siteQs[a] = 0);
  ws.forEach(w => { if (w.ao in visits){ visits[w.ao]++; if (w.qs.includes(p)) siteQs[w.ao]++ } });
  const qsr = (qsource || []).filter(r => r.pax === p && inChallenge(r, G)), day = r => `${r.y}-${r.m}-${r.d}`;
  const t = tower && tower.pax.get(p);
  const r = {posts: ws.length, sitesDone: 0, siteCount: list.length, visits, siteQs, qs: ws.filter(w => w.qs.includes(p)).length,
    qsource: new Set(qsr.filter(x => x.post).map(day)).size, qsourceQs: new Set(qsr.filter(x => x.q).map(day)).size,
    events: t ? t.count : 0, attended: t ? t.attended : [], events3: t ? t.count3 : 0, attended3: t ? t.attended3 : []};
  r.sitesDone = list.filter(a => siteDone(r, a, G)).length;
  r.parts = challengeGoals(G, list.length).map(([k, label, goal]) => ({key: k, label, value: r[k], goal, ratio: Math.min(1, r[k] / goal)}));
  r.pct = r.parts.reduce((s,x) => s + Math.min(x.value, x.goal), 0) / (r.parts.reduce((s,x) => s + x.goal, 0) || 1) * 100;
  return r;
}
function towerRuleText(sites, G = CONFIG.tower){
  const f = n => n.toLocaleString("en-US"), s = (n, one) => `${f(n)} ${one}${n === 1 ? "" : "s"}`;
  const l = [G.posts && s(G.posts, "post"),
    (G.siteVisits || G.siteQs) && (G.siteVisits ? `every challenge site ${nTimes(G.siteVisits)}${G.siteQs ? ` (or Q it ${nTimes(G.siteQs)})` : ""}` : `a Q at every challenge site${G.siteQs > 1 ? ` ${nTimes(G.siteQs)}` : ""}`),
    G.qs && s(G.qs, "Q"), G.qsourceQs && s(G.qsourceQs, "Q Source Q"), G.qsource && s(G.qsource, "Q Source post"),
    G.events && s(G.events, "qualifying 1st F event"), G.events3 && s(G.events3, "qualifying 3rd F event")].filter(Boolean);
  return `${l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length-1]}` : l[0] || ""} ${challengeWhen(G)}`;
}
// Goals that can't be filled in yet because their data couldn't be read
const challengeMissing = () => [(G.qsource || G.qsourceQs) && !QSOURCE && "Q Source (needs the live sheet)",
  challengeHasEvents(G) && !TOWER && `${[G.events && "1st F", G.events3 && "3rd F"].filter(Boolean).join(" and ")} events (the ${G.tab} tab couldn't be read)`,
  G.events3 && TOWER && !TOWER.has3 && `3rd F events (no ${CONFIG.cols.tower.events3} column on the ${G.tab} tab)`].filter(Boolean);

// Can this PAX still finish before the challenge ends? r = towerProgress() result; from = first day (UTC day
// number) not yet in the data. Assumes up to two workouts a day (PAX do double up, e.g. two sites on one
// morning), one visit to a site each time it meets, on its Day (Sites tab), and Q-Source only on the days
// a Q-Source site meets. 1st F and 3rd F events can't be foreseen, so they never rule anyone out.
// today = towerToday(): the newest day in the data may be half entered (a morning site is in, an evening one hasn't
// met), so sites that meet that day and aren't in yet still count, up to the PAX's two workouts that day.
const WEEKDAY_RE = [/\bsun/i, /\bmon/i, /\btue/i, /\bwed/i, /\bthu/i, /\bfri/i, /\bsat/i];
const siteDays = v => WEEKDAY_RE.map((re, i) => re.test((v && v.day) || "") ? i : -1).filter(i => i >= 0);
function towerDaysLeft(from){
  const a = Math.max(from, G.startT), b = G.endT, left = [0,0,0,0,0,0,0];
  for (let t = a; t <= b; t++) left[new Date(t * 864e5).getUTCDay()]++;
  return left;   // days left, by weekday (0 = Sunday)
}
const POSTS_A_DAY = 2;
function towerToday(workouts, qsource, sites, t){
  const d = new Date(t * 864e5), dow = d.getUTCDay(), on = x => !x.dr && x.y === d.getUTCFullYear() && x.m === d.getUTCMonth() + 1 && x.d === d.getUTCDate();
  if (t < G.startT || t > G.endT) return null;
  const ws = workouts.filter(on), inYet = new Set(ws.map(w => w.ao)), posted = new Map();
  ws.forEach(w => w.pax.forEach(p => posted.set(p, (posted.get(p) || 0) + 1)));
  const meets = [...sites].filter(([,v]) => !v.retired && siteDays(v).includes(dow));
  return {dow, posted, open: new Set(meets.filter(([ao,v]) => !v.qsourceOnly && !inYet.has(ao)).map(([ao]) => ao)),
    qsource: !!qsource && meets.some(([,v]) => v.qsource || v.qsourceOnly) && !qsource.some(on)};
}
function towerCanFinish(r, sites, from, today){
  if (r.pct >= 100) return true;
  const left = towerDaysLeft(from), total = left.reduce((s,n) => s+n, 0);
  const room = today ? Math.max(0, Math.min(today.open.size, POSTS_A_DAY - (today.posted.get(r.name) || 0))) : 0;   // workouts still possible on the newest day
  if (!total && !room && !(today && today.qsource)) return false;
  const perDay = [0,0,0,0,0,0,0]; let siteNeed = 0;
  for (const [ao, v] of Object.entries(r.visits)){
    const k = siteLeft(v, r.siteQs[ao]); if (!k) continue;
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
  const over = challengePhase(G) === "over", $ = id => document.getElementById(id), fmt = n => n.toLocaleString("en-US"), esc = escHTML;
  rows = rows.filter(r => !isDownrangeName(r.name) && !/\(\s*2\.0\s*\)/.test(r.name))
    .sort((a,b) => b.pct - a.pct || b.posts - a.posts || a.name.localeCompare(b.name));
  // the days left start the day after the newest workout in the sheet (downrange entries left out)
  const from = workouts.reduce((m,w) => w.dr ? m : Math.max(m, Date.UTC(w.y, w.m-1, w.d) / 864e5), 0) + 1;
  const today = towerToday(workouts, QSOURCE, SITES, from - 1);
  rows.forEach((r,i) => { r.rank = i + 1; r.can = towerCanFinish(r, SITES, from, today) });
  TW.rows = rows; TW.opts = opts; TW.workouts = workouts;
  const out = rows.filter(r => !r.can).length, list = TW.rest ? rows : rows.filter(r => r.can);
  const done = rows.filter(r => r.pct >= 100).length, missing = challengeMissing(), canLeft = rows.filter(r => r.can && r.pct < 100).length;
  $("twTitle").textContent = opts.pick ? (over ? "Who finished" : "Who can still finish") : challengeTitle();
  $("twSub").textContent = `${towerRuleText(SITES)}. ${over ? "It's over: showing those who finished" : "Showing those who have finished or can still finish in the days left"}; most complete first. `
    + (opts.pick ? "Tap a name to see their progress above." : "Tap a name for their full progress on the Challenge page. Not affected by the date range.")
    + (missing.length ? ` Not available yet: ${missing.join("; ")}.` : "");
  const avg = rows.length ? rows.reduce((s,r) => s + r.pct, 0)/rows.length : 0;
  $("twSum").innerHTML = rows.length ? [`<span><b>${fmt(rows.length)}</b> PAX taking part</span>`, `<span><b>${done}</b> complete</span>`, ...(over && !canLeft ? [] : [`<span><b>${canLeft}</b> can still finish</span>`]), `<span><b>${rows.filter(r => r.pct >= 75).length}</b> at 75%+</span>`, `<span>average <b>${Math.floor(avg)}%</b></span>`].join("")
    + (out ? `<label class="chk tw-rest"><input type="checkbox" id="twRest"${TW.rest ? " checked" : ""}>Show all PAX</label>` : "") : "";
  const shown = TW.all ? list : list.slice(0, TW_ROWS);
  const link = n => opts.pick ? `<button type="button" class="namebtn" data-pax="${esc(n)}">${esc(n)}</button>` : `<a class="namebtn" href="${esc(challengeLink(n))}">${esc(n)}</a>`;
  const SHORT = {posts:"Posts", sitesDone:"Sites", qs:"Qs", qsource:"Q Source", qsourceQs:"QS Qs", events:"1st F", events3:"3rd F"};
  $("twList").innerHTML = shown.map(r => `<li class="tw${r.pct >= 100 ? " done" : ""}${r.can ? "" : " out"}${r.name === opts.who ? " me" : ""}" data-pax="${esc(r.name)}"><span class="rank">${r.rank}.</span><span class="who">${link(r.name)}${r.can ? "" : ` <span class="tw-out">Out of time</span>`}</span>
      <span class="pct" data-tip="${esc(r.name)}\n${r.parts.map(x => `${x.label}: ${fmt(x.value)} of ${fmt(x.goal)}`).join("\n")}">${`<span class="pbar"><i style="width:${Math.min(100, r.pct)}%"></i></span>`}<b>${Math.floor(r.pct)}%</b></span>
      <span class="goals">${r.parts.map(x => `<span class="g${x.ratio >= 1 ? " ok" : ""}" style="--p:${Math.round(x.ratio*100)}%">${SHORT[x.key]} <b>${fmt(x.value)}/${fmt(x.goal)}</b></span>`).join("")}</span></li>`).join("")
    || `<li class="tw"><span></span><span class="empty">${rows.length ? `${over ? "No one finished." : "No one can finish in the time left."} Tick “Show all PAX” to see everyone.` : `No posts ${challengeWhen()} yet.`}</span></li>`;
  $("twMore").hidden = list.length <= TW_ROWS;
  $("twMore").textContent = TW.all ? `Show the top ${TW_ROWS}` : `Show all ${fmt(list.length)} PAX`;
  if (TW.bound) return; TW.bound = true;
  const redraw = () => towerBoard(TW.rows, TW.workouts, TW.opts);
  $("twMore").addEventListener("click", () => { TW.all = !TW.all; redraw() });
  $("twSum").addEventListener("change", e => { if (e.target.id === "twRest"){ TW.rest = e.target.checked; redraw() } });
  // Tapping anywhere on a PAX's row picks them (or opens the Challenge page with them picked)
  $("twList").addEventListener("click", e => { const li = e.target.closest("li[data-pax]"); if (!li || e.target.closest("a, button, .info")) return;
    if (TW.opts.pick) TW.opts.pick(li.dataset.pax); else location.href = challengeLink(li.dataset.pax) });
}
// Info tip text: the event columns this challenge reads, and the standings
const challengeEventCols = () => challengeHasEvents(G) ? `${G.tab} tab · ${["name", ...(G.events ? ["events"] : []), ...(G.events3 ? ["events3"] : [])].map(f => CONFIG.cols.tower[f]).join(", ")} + event columns` : "no event goals";
const towerBoardInfo = () => `Everyone who posted ${challengeWhen()}, ranked by ${challengePctLabel()}: everything done (each goal capped at its target) ÷ everything required. Each chip is one goal, filled in by progress and ticked when met. Only PAX who have finished or can still finish are listed ("Show all PAX" adds the rest). "Can still finish" means it fits in the days left after the newest workout in the sheet: up to two workouts a day, each challenge site once each time it meets, Q-Source on the days a Q-Source site meets. Sites that meet on the newest day but aren't in the sheet yet still count; 1st F and 3rd F events can't be foreseen, so they don't count against anyone. Downrange PAX and 2.0s are left out.\nData: ${colsUsed("master",["date","ao","pax","post","q","qsource","qqsource"])}; ${colsUsed("sites",["ao","day","challenge","qsource","qsourceOnly"])}; ${challengeEventCols()}`;
