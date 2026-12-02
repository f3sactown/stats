// Shared date-range picker, used on every page: ◀ ▶ step buttons, presets
// (This month, Last month, Last 30/90 days, This year, Last year, All time), an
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

  // ---- ranges and their default comparison
  function labelFor(a, b){
    const da = pickD(a), db = pickD(b), monthEnd = pickD(b + 1).getUTCDate() === 1;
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
    const t = pickToday(), d = pickD(t), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
    return [
      {k:"this-month", label:"This month",   a:pickYmd(y,m,1),   b:t,                  dpa:pickYmd(y,m-1,1), dpb:Math.min(pickYmd(y,m-1,day), pickYmd(y,m,0)), dprior:"same days last month"},
      {k:"last-month", label:"Last month",   a:pickYmd(y,m-1,1), b:pickYmd(y,m,0),     dpa:pickYmd(y,m-2,1), dpb:pickYmd(y,m-1,0), dprior:"the month before"},
      {k:"last-30",    label:"Last 30 days", a:t-29,             b:t},
      {k:"last-90",    label:"Last 90 days", a:t-89,             b:t},
      {k:"this-year",  label:"This year",    a:pickYmd(y,0,1),   b:t,                  dpa:pickYmd(y-1,0,1), dpb:pickYmd(y-1,m,day), dprior:"same span last year"},
      {k:"last-year",  label:"Last year",    a:pickYmd(y-1,0,1), b:pickYmd(y-1,11,31), dpa:pickYmd(y-2,0,1), dpb:pickYmd(y-2,11,31), dprior:String(y-2)},
      {k:"all",        label:"All time",     a:o.first(),        b:Math.max(t, o.last())}
    ];
  }
  const custom = (a, b) => ({k:"custom", label:labelFor(a, b), a, b});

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
    else base = presets().find(p => p.k === k) || null;
    return base ? withCompare(base, parseCmp(c)) : null;
  }
  function keyOf(r){
    const k = r.k === "custom" ? `${pickIso(r.a)}_${pickIso(r.b)}` : r.k;
    if (!withCmp || !r.cmp || r.cmp === "prev") return k;
    return `${k}~${Array.isArray(r.cmp) ? `${pickIso(r.cmp[0])}_${pickIso(r.cmp[1])}` : r.cmp}`;
  }

  // ---- stepping: by month / year when the range is whole months / a year (or this month / this year), else by its length
  function stepped(r, dir){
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
    const lo = pickIso(o.first()), hi = pickIso(Math.max(pickToday(), o.last()));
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
      q(".pick-presets").innerHTML = presets().map(p => `<button type="button" data-k="${p.k}" aria-pressed="${p.k===r.k}">${p.label}</button>`).join("");
      el.querySelector('.pick-step[data-d="1"]').disabled = r.b >= Math.max(pickToday(), o.last());
      el.querySelector('.pick-step[data-d="-1"]').disabled = r.a <= o.first();
      const d = fromKey(defKey()); q(".pick-reset").hidden = !d || keyOf(d) === keyOf(r);
    },
    keyOf,
    set disabled(v){ el.querySelectorAll("button").forEach(b => b.disabled = v) }
  };
}
