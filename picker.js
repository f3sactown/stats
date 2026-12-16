// Shared date-range picker, used on every page: ◀ ▶ step buttons, presets
// (This month, Last month, Last 30/90 days, This year, Last year, Q1–Q4 of this year, All time), an
// exact start/end range, and (where a page shows changes) a "Compare to" choice:
// the previous period, the same dates last year, custom dates, or no comparison.
// The choice is kept in the link and remembered in this browser; "Reset" (shown once
// the range differs from the page's default) goes back to the default.
//
//   const picker = makeRangePicker({
//     el: document.getElementById("picker"),     // empty <div class="picker">
//     storageKey: "ins-range", defaultKey: "this-year",
//     first: () => firstDay, last: () => lastDay,  // the data's span (UTC day numbers)
//     hasData: (a, b) => bool,                   // any data in a..b
//     compare: true,                             // show "Compare to" (pages with ▲/▼ changes)
//     future: true,                              // look ahead (F3versaries): This month/year cover the whole
//                                                // period, a "Next 30 days" preset, ▶ steps up to a year ahead
//     readKey / writeKey: optional, to keep the range alongside other link details
//     onChange: range => { ... }
//   });
//   range = {k, label, a, b, pa, pb, prior, cmp}; pa..pb is the comparison period (null for none)
//   Link key: "this-month", "2026-01-01_2026-03-31", optionally "~ly", "~none" or "~2025-01-01_2025-03-31".
const PICK_DAY = 864e5;
const pickToday = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())/PICK_DAY };
const pickYmd = (y,m,d) => Date.UTC(y,m,d)/PICK_DAY;      // month is 0-based; overflow rolls over
const pickD = t => new Date(t*PICK_DAY);
const pickIso = t => pickD(t).toISOString().slice(0,10);
const pickFromIso = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v||""); return m ? Date.UTC(+m[1], m[2]-1, +m[3])/PICK_DAY : null };
const pickShort = t => { const d = pickD(t); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}` };
const pickLong = t => `${pickShort(t)}, ${pickD(t).getUTCFullYear()}`;
const pickSpan = (a,b) => pickD(a).getUTCFullYear() === pickD(b).getUTCFullYear() ? `${pickShort(a)} – ${pickLong(b)}` : `${pickLong(a)} – ${pickLong(b)}`;
const pickYearBack = (t, n = 1) => { const d = pickD(t); return pickYmd(d.getUTCFullYear() - n, d.getUTCMonth(), Math.min(d.getUTCDate(), new Date(Date.UTC(d.getUTCFullYear() - n, d.getUTCMonth() + 1, 0)).getUTCDate())) };

function makeRangePicker(o){
  const el = o.el, withCmp = !!o.compare;
  const readKey = o.readKey || (() => decodeURIComponent(location.hash.slice(1)));
  const writeKey = o.writeKey || (k => history.replaceState(null, "", location.pathname + location.search + "#" + k));
  el.innerHTML = `
    <div class="pick-row">
      <button type="button" class="pick-step" data-d="-1" aria-label="Previous period">◀</button>
      <button type="button" class="pick-btn" aria-haspopup="dialog" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>
        <span class="pick-label">This year</span><span class="range"></span>
        <svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <button type="button" class="pick-step" data-d="1" aria-label="Next period">▶</button>
      <button type="button" class="pick-reset" hidden title="Back to this page's default range">↺ Reset</button>
    </div>
    <div class="pick-pop" role="dialog" aria-label="Date range" hidden>
      <div class="pick-presets"></div>
      <form class="pick-custom" novalidate>
        <h3>Custom range</h3>
        <div class="dates">
          <label>Start date<input type="date" class="d-start" required></label>
          <label>End date<input type="date" class="d-end" required></label>
        </div>
        <p class="pick-err" aria-live="polite"></p>
        <div class="pick-actions"><button type="button" class="pick-cancel">Cancel</button><button type="submit">Apply</button></div>
      </form>
      ${withCmp ? `<form class="pick-cmp" novalidate>
        <h3>Compare to</h3>
        <div class="cmp-modes" role="radiogroup" aria-label="Compare to">
          <label><input type="radio" name="cmp" value="prev">Previous period</label>
          <label><input type="radio" name="cmp" value="ly">Same dates last year</label>
          <label><input type="radio" name="cmp" value="custom">Custom dates</label>
          <label><input type="radio" name="cmp" value="none">No comparison</label>
        </div>
        <div class="cmp-custom" hidden>
          <div class="dates">
            <label>Compare from<input type="date" class="c-start"></label>
            <label>to<input type="date" class="c-end"></label>
          </div>
          <div class="pick-actions"><span class="pick-err c-err" aria-live="polite"></span><button type="submit">Apply comparison</button></div>
        </div>
        <p class="cmp-now"></p>
      </form>` : ""}
    </div>`;
  const q = s => el.querySelector(s), btn = q(".pick-btn"), pop = q(".pick-pop"), dS = q(".d-start"), dE = q(".d-end"), err = q(".pick-err");
  let cur = null;
  // The latest day a range can reach: today when looking ahead, otherwise the last day with data
  // ("Last Updated"), so ranges never run past it — This month on Dec 15 with data to Dec 12 is Dec 1 – Dec 12
  const ceil = () => {
    const t = pickToday(); if (o.future) return t + 366;
    let l; try { l = o.last() } catch(e) {}
    return Number.isFinite(l) ? Math.min(t, l) : t;
  };

  // ---- ranges and their default comparison
  // A calendar quarter, as its number (1–4), or 0
  function quarterOf(a, b){
    const da = pickD(a), db = pickD(b);
    return da.getUTCDate() === 1 && da.getUTCMonth() % 3 === 0 && pickD(b + 1).getUTCDate() === 1 && db.getUTCFullYear() === da.getUTCFullYear()
      && db.getUTCMonth() === da.getUTCMonth() + 2 ? da.getUTCMonth() / 3 + 1 : 0;
  }
  const quarterRange = (y, n) => ({k:`${y}-q${n}`, label:`Q${n} ${y}`, a:pickYmd(y, (n-1)*3, 1), b:pickYmd(y, n*3, 0), quarter:n});
  function labelFor(a, b){
    const da = pickD(a), db = pickD(b), monthEnd = pickD(b + 1).getUTCDate() === 1;
    if (quarterOf(a, b)) return `Q${quarterOf(a, b)} ${da.getUTCFullYear()}`;
    if (da.getUTCDate() === 1 && monthEnd && da.getUTCFullYear() === db.getUTCFullYear() && da.getUTCMonth() === db.getUTCMonth()) return `${MON[da.getUTCMonth()]} ${da.getUTCFullYear()}`;
    if (da.getUTCMonth() === 0 && da.getUTCDate() === 1 && db.getUTCMonth() === 11 && db.getUTCDate() === 31 && da.getUTCFullYear() === db.getUTCFullYear()) return String(da.getUTCFullYear());
    return "Custom";
  }
  function defaultPrior(r){
    if (r.dpa != null) return {pa:r.dpa, pb:r.dpb, prior:r.dprior};
    if (r.k === "all") return {pa:null, pb:null, prior:null};
    const da = pickD(r.a), y = da.getUTCFullYear(), m = da.getUTCMonth();
    if (/^[A-Z][a-z]+ \d{4}$/.test(r.label)) return {pa:pickYmd(y,m-1,1), pb:pickYmd(y,m,0), prior:"the month before"};
    if (/^\d{4}$/.test(r.label)) return {pa:pickYmd(y-1,0,1), pb:pickYmd(y-1,11,31), prior:String(y-1)};
    if (/^Q[1-4] \d{4}$/.test(r.label)) return {pa:pickYmd(y,m-3,1), pb:pickYmd(y,m,0), prior:"the quarter before"};
    const len = r.b - r.a + 1; return {pa:r.a - len, pb:r.a - 1, prior:`prior ${len} days`};
  }
  // cmp: "prev" | "ly" | "none" | [a, b]
  function withCompare(r, cmp){
    r = {...r, cmp: cmp || "prev"};
    if (!withCmp || r.cmp === "prev"){ Object.assign(r, defaultPrior(r)); if (!withCmp) r.cmp = "prev";
      if (r.pa != null && !o.hasData(r.pa, r.pb)) r.pa = r.pb = r.prior = null; return r }
    if (r.cmp === "none"){ r.pa = r.pb = r.prior = null; return r }
    if (r.cmp === "ly"){ r.pa = pickYearBack(r.a); r.pb = pickYearBack(r.b); r.prior = "same dates last year"; return r }
    r.pa = r.cmp[0]; r.pb = r.cmp[1]; r.prior = pickSpan(r.pa, r.pb); return r;
  }
  function presets(){
    const t = pickToday(), d = pickD(t), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate(), fut = !!o.future;
    if (fut) return [
      {k:"next-30",    label:"Next 30 days", a:t,                b:t+29},
      {k:"this-month", label:"This month",   a:pickYmd(y,m,1),   b:pickYmd(y,m+1,0)},
      {k:"next-month", label:"Next month",   a:pickYmd(y,m+1,1), b:pickYmd(y,m+2,0)},
      {k:"last-month", label:"Last month",   a:pickYmd(y,m-1,1), b:pickYmd(y,m,0)},
      {k:"this-year",  label:"This year",    a:pickYmd(y,0,1),   b:pickYmd(y,11,31)},
      {k:"last-year",  label:"Last year",    a:pickYmd(y-1,0,1), b:pickYmd(y-1,11,31)},
      {k:"all",        label:"All time",     a:o.first(),        b:Math.max(t, o.last())},
      ...[1,2,3,4].map(n => quarterRange(y, n))   // this year's quarters, all four
    ];
    const c = ceil(), e = Math.max(pickYmd(y,m,1), c), de = pickD(e), em = de.getUTCMonth(), eday = de.getUTCDate();
    return [
      {k:"this-month", label:"This month",   a:pickYmd(y,m,1),   b:e,                  dpa:pickYmd(y,m-1,1), dpb:Math.min(pickYmd(y,m-1,eday), pickYmd(y,m,0)), dprior:"same days last month"},
      {k:"last-month", label:"Last month",   a:pickYmd(y,m-1,1), b:pickYmd(y,m,0),     dpa:pickYmd(y,m-2,1), dpb:pickYmd(y,m-1,0), dprior:"the month before"},
      {k:"last-30",    label:"Last 30 days", a:c-29,             b:c},
      {k:"last-90",    label:"Last 90 days", a:c-89,             b:c},
      {k:"this-year",  label:"This year",    a:pickYmd(y,0,1),   b:e,                  dpa:pickYmd(y-1,0,1), dpb:pickYmd(y-1,em,eday), dprior:"same span last year"},
      {k:"last-year",  label:"Last year",    a:pickYmd(y-1,0,1), b:pickYmd(y-1,11,31), dpa:pickYmd(y-2,0,1), dpb:pickYmd(y-2,11,31), dprior:String(y-2)},
      {k:"all",        label:"All time",     a:o.first(),        b:c},
      ...[1,2,3,4].map(n => { const q = quarterRange(y, n); return {...q, b:Math.min(q.b, Math.max(q.a, c)), future: q.a > c} })   // this year's quarters
    ];
  }
  // A range that's exactly a calendar quarter keeps its quarter key (2026-q2), so links and the Q buttons match
  const custom = (a, b) => { const n = quarterOf(a, b); return n ? quarterRange(pickD(a).getUTCFullYear(), n) : {k:"custom", label:labelFor(a, b), a, b} };

  // ---- link keys
  function parseCmp(c){
    if (!c || c === "prev") return "prev";
    if (c === "ly" || c === "none") return c;
    const m = /^(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})$/.exec(c);
    if (m){ const a = pickFromIso(m[1]), b = pickFromIso(m[2]); if (a != null && b != null && a <= b) return [a, b] }
    return "prev";
  }
  function fromKey(key){
    if (!key) return null;
    let [k, c] = String(key).split("~");
    const old = {p4w:"last-30", p13w:"last-90", pall:"all"}[k]; if (old) k = old;
    let base = null, m;
    if ((m = /^p(\d{4})$/.exec(k))) base = custom(pickYmd(+m[1],0,1), pickYmd(+m[1],11,31));
    else if ((m = /^(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})$/.exec(k))){ const a = pickFromIso(m[1]), b = pickFromIso(m[2]); if (a != null && b != null && a <= b) base = custom(a, b) }
    else if ((m = /^(\d{4})-q([1-4])$/.exec(k))) base = presets().find(p => p.k === k) || quarterRange(+m[1], +m[2]);   // any year's quarter
    else base = presets().find(p => p.k === k) || null;
    // a saved or shared range that runs past the last day with data stops there
    if (base && !o.future && base.b > ceil() && base.a <= ceil() && base.b !== ceil()) base = base.quarter ? {...base, b:ceil()} : custom(base.a, ceil());
    return base ? withCompare(base, parseCmp(c)) : null;
  }
  function keyOf(r){
    const k = r.k === "custom" ? `${pickIso(r.a)}_${pickIso(r.b)}` : r.k;
    if (!withCmp || !r.cmp || r.cmp === "prev") return k;
    return `${k}~${Array.isArray(r.cmp) ? `${pickIso(r.cmp[0])}_${pickIso(r.cmp[1])}` : r.cmp}`;
  }

  // ---- stepping: by month / year when the range is whole months / a year (or this month / this year), else by its length
  function stepped(r, dir){
    const s = steppedRaw(r, dir), c = ceil();
    if (s.b <= c || s.a > c) return s;
    // stepping into the current month / year lands on This month / This year, else the range stops at the ceiling
    const p = presets().find(p => p.a === s.a && (p.k === s.k || p.k === "this-month" || p.k === "this-year"));
    return p || custom(s.a, c);
  }
  function steppedRaw(r, dir){
    const da = pickD(r.a), db = pickD(r.b), y = da.getUTCFullYear(), m = da.getUTCMonth(), monthEnd = pickD(r.b + 1).getUTCDate() === 1;
    if (r.k === "this-year" || r.k === "last-year" || (m === 0 && da.getUTCDate() === 1 && db.getUTCMonth() === 11 && db.getUTCDate() === 31 && db.getUTCFullYear() === y))
      return custom(pickYmd(y + dir, 0, 1), pickYmd(y + dir, 11, 31));
    if (da.getUTCDate() === 1 && (monthEnd || r.k === "this-month")){
      const n = (db.getUTCFullYear() - y)*12 + db.getUTCMonth() - m + 1;
      return custom(pickYmd(y, m + dir*n, 1), pickYmd(y, m + dir*n + n, 0));
    }
    const len = r.b - r.a + 1; return custom(r.a + dir*len, r.b + dir*len);
  }

  function close(refocus){ if (pop.hidden) return; pop.hidden = true; btn.setAttribute("aria-expanded", "false"); if (refocus) btn.focus() }
  function open(){
    const lo = pickIso(o.first()), hi = pickIso(o.future ? Math.max(ceil(), o.last()) : ceil());
    for (const i of [dS, dE]) { i.min = lo; i.max = hi }
    dS.value = pickIso(cur.a); dE.value = pickIso(cur.b); err.textContent = "";
    if (withCmp) drawCmp();
    pop.hidden = false; btn.setAttribute("aria-expanded", "true");
    (pop.querySelector('.pick-presets [aria-pressed="true"]') || dS).focus();
  }
  function set(r){
    cur = r;
    try { localStorage.setItem(o.storageKey, keyOf(r)) } catch(e) {}
    writeKey(keyOf(r));
    close(); o.onChange(r);
  }
  // keep the current comparison choice when the range changes
  const carry = base => withCompare(base, cur ? (Array.isArray(cur.cmp) ? cur.cmp : cur.cmp) : "prev");

  btn.addEventListener("click", () => pop.hidden ? open() : close());
  el.querySelectorAll(".pick-step").forEach(b => b.addEventListener("click", () => { if (cur) set(carry(stepped(cur, +b.dataset.d))) }));
  q(".pick-presets").addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (b) set(carry(presets().find(p => p.k === b.dataset.k))) });
  q(".pick-cancel").addEventListener("click", () => close(true));
  // Reset: back to the page's default range (and comparison)
  const defKey = () => o.defaultKey || "this-year";
  q(".pick-reset").addEventListener("click", () => { const r = fromKey(defKey()); if (r) set(r) });
  q(".pick-custom").addEventListener("submit", e => {
    e.preventDefault();
    const a = pickFromIso(dS.value), b = pickFromIso(dE.value);
    if (a == null || b == null) { err.textContent = "Pick both a start and an end date."; return }
    if (a > b) { err.textContent = "The start date has to be on or before the end date."; return }
    if (!o.future && b > ceil()) { err.textContent = `The data runs to ${pickLong(ceil())}, so the end date can't be later.`; return }
    set(carry(custom(a, b)));
  });
  // ---- compare to
  function drawCmp(){
    const mode = Array.isArray(cur.cmp) ? "custom" : (cur.cmp || "prev");
    el.querySelectorAll('input[name="cmp"]').forEach(i => i.checked = i.value === mode);
    q(".cmp-custom").hidden = mode !== "custom"; q(".c-err").textContent = "";
    const ca = q(".c-start"), cb = q(".c-end");
    ca.value = pickIso(cur.pa != null ? cur.pa : cur.a - (cur.b - cur.a + 1)); cb.value = pickIso(cur.pb != null ? cur.pb : cur.a - 1);
    q(".cmp-now").textContent = cur.pa != null ? `Comparing with ${pickSpan(cur.pa, cur.pb)}${mode === "prev" ? ` (${cur.prior})` : ""}.` : mode === "none" ? "Changes are hidden." : "No earlier data to compare with.";
  }
  if (withCmp){
    q(".pick-cmp").addEventListener("change", e => {
      if (e.target.name !== "cmp") return;
      if (e.target.value === "custom"){ q(".cmp-custom").hidden = false; q(".c-start").focus(); return }
      set(withCompare(cur, e.target.value));
    });
    q(".pick-cmp").addEventListener("submit", e => {
      e.preventDefault();
      const a = pickFromIso(q(".c-start").value), b = pickFromIso(q(".c-end").value);
      if (a == null || b == null) { q(".c-err").textContent = "Pick both dates."; return }
      if (a > b) { q(".c-err").textContent = "The first date has to be on or before the second."; return }
      set(withCompare(cur, [a, b]));
    });
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) close(true) });
  document.addEventListener("pointerdown", e => { if (!pop.hidden && !el.contains(e.target)) close() });

  return {
    pick(keep){
      let r = keep ? fromKey(keyOf(keep)) : fromKey(readKey());
      if (!r) try { r = fromKey(localStorage.getItem(o.storageKey)) } catch(e) {}
      cur = r || fromKey(o.defaultKey || "this-year");
      try { writeKey(keyOf(cur)) } catch(e) {}   // the address always says what's shown, so a shared link opens the same view
      return cur;
    },
    draw(r){
      cur = r;
      q(".pick-label").textContent = r.label;
      q(".range").textContent = (r.label === pickSpan(r.a, r.b) ? "" : pickSpan(r.a, r.b)) + (withCmp && r.pa != null ? ` · vs ${r.prior}` : "");
      const ps = presets(), btn = p => `<button type="button" data-k="${p.k}" aria-pressed="${p.k===r.k}"${p.future ? " disabled" : ""}>${p.quarter ? `Q${p.quarter}` : p.label}</button>`;
      q(".pick-presets").innerHTML = ps.filter(p => !p.quarter).map(btn).join("")
        + `<div class="pick-q" role="group" aria-label="Quarters of ${pickD(pickToday()).getUTCFullYear()}"><span>${pickD(pickToday()).getUTCFullYear()}</span>${ps.filter(p => p.quarter).map(btn).join("")}</div>`;
      el.querySelector('.pick-step[data-d="1"]').disabled = r.b >= (o.future ? Math.max(ceil(), o.last()) : ceil());
      el.querySelector('.pick-step[data-d="-1"]').disabled = r.a <= o.first();
      const d = fromKey(defKey()); q(".pick-reset").hidden = !d || keyOf(d) === keyOf(r);
    },
    keyOf,
    set disabled(v){ el.querySelectorAll("button").forEach(b => b.disabled = v) }
  };
}
