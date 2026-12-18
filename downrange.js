// Downrange: a PAX logs a post, Q, Q-Source or Q-Source Q at another region (DOWNRANGE variable).
// The entry is written to the workout tab by the sheet's web app (scripts/downrange.gs): AO = DOWNRANGE's "ao",
// with the DR Location. It counts toward the PAX's totals once someone marks DR Verified (Yes / True).
// Below the form: every downrange entry for the picked PAX and whether it's verified.
// Uses the workout data (date, AO, PAX, post, Q, QSource, Q QSource, DR Location, DR Verified).

const DAY = 864e5;
let WORKOUTS = [], NAMES = [], DR = [], SENT = [];   // SENT: entries sent from this page, until the sheet shows them
const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const D = CONFIG.downrange || {};
const todayISO = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}` };
const pretty = iso => { const [y,m,d] = iso.split("-").map(Number), t = Date.UTC(y, m-1, d)/DAY; return `${DOW[new Date(t*DAY).getUTCDay()]} ${MON[m-1].slice(0,3)} ${d}, ${y}` };
const TYPES = [["post", "Posted"], ["q", "Q'd"], ...(SHOW_QSOURCE ? [["qsource", "Attended Q-Source"], ["qqsource", "Q'd Q-Source"]] : [])];

// ---- Data
function prep(){
  DR = (WORKOUTS.downrange || []).slice();
  const s = new Set(); WORKOUTS.forEach(w => w.pax.forEach(p => s.add(p))); DR.forEach(r => s.add(r.pax));
  NAMES = [...s].sort((a,b) => a.localeCompare(b));
  $("paxList").innerHTML = NAMES.map(n => `<option value="${esc(n)}"></option>`).join("");
  // sent entries that now show in the sheet don't need the local copy any more
  SENT = SENT.filter(x => !DR.some(r => r.pax === x.pax && r.y === x.y && r.m === x.m && r.d === x.d && r.location === x.location));
}
const findPax = v => { v = v.trim().toLowerCase(); return NAMES.find(n => n.toLowerCase() === v) || null };

// ---- Form
$("drTypes").innerHTML = TYPES.map(([k, l]) => `<label class="chk"><input type="checkbox" name="type" value="${k}">${l}</label>`).join("");
$("drDate").max = todayISO();
// DOWNRANGE "start": no entries dated before it, so nothing can be added until that day comes
const START = /^\d{4}-\d{2}-\d{2}$/.test(D.start || "") ? D.start : "";
const notYet = () => START && todayISO() < START;
if (START){
  $("drDate").min = START;
  $("drDateHint").textContent = `From ${pretty(START)} to today.`;
}
function soon(){
  const wait = notYet();
  $("drSoon").hidden = !wait;
  if (wait) $("drSoon").innerHTML = `<b>Downrange entries start ${esc(pretty(START))}.</b> Logging downrange posts, Qs and Q-Source opens then, for workouts on or after that date. Nothing can be added before it.`;
  $("drForm").querySelectorAll("input:not(#drPax)").forEach(i => i.disabled = wait);   // the name stays, so the list below still works
}
$("drEmail").innerHTML = `<a href="mailto:${esc(D.email || "")}">${esc(D.email || "")}</a>`;
function form(){
  const pax = findPax($("drPax").value), date = $("drDate").value, loc = $("drLoc").value.trim();
  const types = [...document.querySelectorAll('#drTypes input:checked')].map(i => i.value);
  return {pax, date, loc, types};
}
function problems(f){
  const out = [];
  if (!f.pax) out.push($("drPax").value.trim() ? `No PAX named “${$("drPax").value.trim()}”: pick a name from the list` : "your F3 name");
  if (notYet()) return [`downrange entries start ${pretty(START)}`];
  if (!f.date) out.push("the date");
  else if (START && f.date < START) out.push(`a date on or after ${pretty(START)}, when downrange entries start`);
  else if (f.date > todayISO()) out.push("a date that isn't in the future");
  if (!f.loc) out.push("where you posted");
  if (!f.types.length) out.push("what you did");
  if (f.pax && f.date && f.types.length){
    const [y,m,d] = f.date.split("-").map(Number), same = [...DR, ...SENT].filter(r => r.pax === f.pax && r.y === y && r.m === m && r.d === d);
    const dup = f.types.filter(k => same.some(r => r[k]));
    if (dup.length) out.push(`a different date: ${TYPES.filter(([k]) => dup.includes(k)).map(([,l]) => l).join(" and ")} is already entered for ${pretty(f.date)}`);
  }
  return out;
}
function check(){
  const f = form(), p = problems(f);
  $("drSubmit").disabled = p.length > 0;
  $("drNeed").textContent = notYet() ? `Opens ${pretty(START)}.` : p.length ? `Still needed: ${p.join("; ")}.` : "Ready to submit.";
  $("drNeed").classList.toggle("ready", !p.length);
  if (f.pax !== WHO){ WHO = f.pax; if (WHO) remember(WHO); list() }
}
let WHO = null;
function remember(p){
  history.replaceState(null, "", location.pathname + location.search + "#" + new URLSearchParams({pax: p}));
  try { localStorage.setItem("downrange", JSON.stringify({who: p})) } catch(e) {}
}
["input", "change"].forEach(ev => $("drForm").addEventListener(ev, e => {
  if (e.target.name === "type" && e.target.checked){   // Q'd means posted; Q'd Q-Source means attended
    const also = {q: "post", qqsource: "qsource"}[e.target.value];
    const box = also && document.querySelector(`#drTypes input[value="${also}"]`); if (box) box.checked = true;
  }
  if (e.target.name === "type" && !e.target.checked){
    const also = {post: "q", qsource: "qqsource"}[e.target.value];
    const box = also && document.querySelector(`#drTypes input[value="${also}"]`); if (box) box.checked = false;
  }
  check();
}));

const mailto = f => `mailto:${D.email}?${new URLSearchParams({subject: `Downrange - ${f.pax} - ${pretty(f.date)}`,
  body: `${f.pax}: ${TYPES.filter(([k]) => f.types.includes(k)).map(([,l]) => l).join(", ")} downrange on ${pretty(f.date)} at ${f.loc}.\n\nGroup photo attached.`}).toString().replace(/\+/g, "%20")}`;

$("drForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = form(); if (problems(f).length) return check();   // includes "not started yet" (DOWNRANGE start)
  const C = CONFIG.cols.master, on = k => f.types.includes(k) ? 1 : "";
  const rows = [];
  if (on("post") || on("q")) rows.push({date: f.date, ao: D.ao, pax: f.pax, post: 1, q: on("q"), drLocation: f.loc});
  if (on("qsource") || on("qqsource")) rows.push({date: f.date, ao: D.ao, pax: f.pax, qsource: 1, qqsource: on("qqsource"), drLocation: f.loc});
  const cols = Object.fromEntries(["date","ao","pax","post","q","qsource","qqsource","drLocation"].map(k => [k, C[k] || ""]));
  $("drSubmit").disabled = true; $("drSubmit").textContent = "Sending…"; $("drMsg").hidden = true;
  try {
    // text/plain keeps this a simple request (Apps Script web apps don't answer CORS preflights)
    const r = await fetch(D.url, {method: "POST", body: JSON.stringify({tab: CONFIG.tabs.master, cols, rows})});
    const j = await r.json().catch(() => ({ok: false, error: `The sheet answered ${r.status}`}));
    if (!j.ok) throw new Error(j.error || "The sheet didn't accept it");
    const [y,m,d] = f.date.split("-").map(Number);
    SENT.push({y, m, d, ao: D.ao, pax: f.pax, post: !!(on("post") || on("q")), q: !!on("q"), qsource: !!(on("qsource") || on("qqsource")), qqsource: !!on("qqsource"), location: f.loc, verified: false, sent: true});
    $("drMsg").className = "dr-msg ok";
    $("drMsg").innerHTML = `<b>Thanks, ${esc(f.pax)}! It's in the sheet.</b> It counts once it's verified. Last step: email the group photo.
      <a class="more dr-mail" href="${esc(mailto(f))}">Email the photo to ${esc(D.email)}</a>`;
    $("drMsg").hidden = false;
    $("drDate").value = ""; $("drLoc").value = ""; document.querySelectorAll('#drTypes input').forEach(i => i.checked = false);
    list(); setTimeout(reload, 4000);
  } catch(err) {
    $("drMsg").className = "dr-msg bad";
    $("drMsg").textContent = `Couldn't save it: ${err.message}. Nothing was added; try again, or tell the site admin.`;
    $("drMsg").hidden = false;
  }
  $("drSubmit").textContent = "Submit"; check();
});

// ---- The PAX's downrange entries
function list(){
  $("drList").closest(".panel").hidden = !WHO;
  if (!WHO) return;
  const mine = [...DR.filter(r => r.pax === WHO), ...SENT.filter(r => r.pax === WHO)];
  const v = mine.filter(r => r.verified), n = k => v.filter(r => r[k]).length;
  $("drListTitle").textContent = `${WHO}'s downrange`;
  $("drListSub").textContent = mine.length
    ? `Verified so far: ${[["post","post"],["q","Q"],...(SHOW_QSOURCE ? [["qsource","Q-Source"],["qqsource","Q-Source Q"]] : [])].map(([k,l]) => `${n(k)} ${l}${n(k) === 1 || l.endsWith("Source") ? "" : "s"}`).join(", ")}. Only verified entries count toward their totals; pending ones are waiting for someone to check the photo.`
    : "Nothing entered yet.";
  $("drList").innerHTML = drTable(mine, "No downrange entries yet.");
}

// ---- Info and start
const INFO = {
  form: () => `Adds a row to the ${CONFIG.tabs.master} tab with AO "${D.ao}", the date, your name and the DR Location (two rows when it's a workout and Q-Source). It counts once ${CONFIG.cols.master.drVerified || "DR Verified"} is Yes.\nData written: ${colsUsed("master", ["date","ao","pax","post","q","qsource","qqsource","drLocation"])}`,
  list: () => `Every downrange entry for this PAX: rows with AO "${D.ao}" or a DR Location. Verified = ${CONFIG.cols.master.drVerified || "DR Verified"} is Yes or True.\nData: ${colsUsed("master", ["date","ao","pax","post","q","qsource","qqsource","drLocation","drVerified"])}`
};
document.querySelectorAll("[data-info]").forEach(el => el.innerHTML = infoTip(INFO[el.dataset.info](), el.dataset.what));
const src = $("source");
function start(){
  const has = HAS_DOWNRANGE;
  $("noDr").hidden = has;
  document.querySelectorAll(".needs-dr").forEach(el => el.hidden = !has);
  if (!has) return;
  prep();
  if (!WHO){
    let who = new URLSearchParams(location.hash.slice(1)).get("pax");
    if (!who) try { who = (JSON.parse(localStorage.getItem("downrange")) || {}).who || (JSON.parse(localStorage.getItem("vault")) || {}).who } catch(e) {}
    if (who && findPax(who)) $("drPax").value = findPax(who);
  }
  soon(); check(); list();
}
function reload(){
  return fetchCSV(SHEET_CSV_URL).then(rows => { const l = fromRows(rows); if (l.length){ WORKOUTS = l; prep(); check(); list() } return l }).catch(() => null);
}
WORKOUTS = HAS_DOWNRANGE ? fromCache() : []; start();
if (!HAS_DOWNRANGE) src.hidden = true;
else {
  if (WORKOUTS.length) setSource(src, "checking"); else src.textContent = "Loading from the Google Sheet…";
  reload().then(l => {
    if (l && l.length) setSource(src, "live", lastUpdated(WORKOUTS));
    else if (WORKOUTS.length) setSource(src, "cached");
    else setSource(src, "error", "Couldn't read the sheet. See Settings.");
    start();
  });
}
