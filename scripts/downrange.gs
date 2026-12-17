/**
 * Downrange entries for the stats site's Downrange page (the DOWNRANGE repository variable).
 *
 * Install, once, as someone who can edit the Google Sheet:
 *   1. In the sheet: Extensions › Apps Script. Replace the code with this file and save.
 *   2. Deploy › New deployment › type Web app. Execute as: Me. Who has access: Anyone. Deploy, and allow access.
 *   3. Copy the web app URL (https://script.google.com/macros/s/…/exec) into DOWNRANGE's "url".
 * After editing this file later: Deploy › Manage deployments › Edit › Version: New version, so the URL stays the same.
 *
 * Each entry adds one or two rows at the bottom of the workout tab (the site sends the tab and header names
 * from TABS / COLUMNS): a workout row when the PAX posted or Q'd (Post = 1, Q = 1 if they Q'd) and a Q-Source row
 * when they went to Q-Source (QSource = 1, Q QSource = 1 if they led it). Every row gets the date, the PAX,
 * the downrange AO name and the DR Location. DR Verified is never written: someone checks the photo and marks it.
 * Columns the site doesn't send are left as the row above has them: formulas carry down, and so does formatting.
 */
const FIELDS = ["date", "ao", "pax", "post", "q", "qsource", "qqsource", "drLocation"];

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActive().getSheetByName(String(b.tab || ""));
    if (!sheet) return reply({ ok: false, error: `There's no tab named "${b.tab}".` });
    const cols = b.cols || {}, rows = Array.isArray(b.rows) ? b.rows : [];
    if (!rows.length || rows.length > 2) return reply({ ok: false, error: "Nothing to add." });

    // Check every value before writing anything
    const today = new Date(), latest = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);   // a day of slack for time zones
    const clean = rows.map(r => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(r.date || ""));
      const date = m && new Date(+m[1], +m[2] - 1, +m[3]);
      if (!date || date > latest || date.getFullYear() < 2000) throw new Error("The date is missing or in the future.");
      const pax = String(r.pax || "").trim(), ao = String(r.ao || "").trim(), loc = String(r.drLocation || "").trim();
      if (!pax || pax.length > 80) throw new Error("The PAX name is missing.");
      if (!ao || ao.length > 40) throw new Error("The AO name is missing.");
      if (!loc || loc.length > 120) throw new Error("The location is missing.");
      const flag = v => (v === 1 || v === "1") ? 1 : "";
      const out = { date, pax, ao, drLocation: loc, post: flag(r.post), q: flag(r.q), qsource: flag(r.qsource), qqsource: flag(r.qqsource) };
      if (!out.post && !out.q && !out.qsource && !out.qqsource) throw new Error("Pick what they did.");
      return out;
    });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const width = sheet.getLastColumn(), headers = sheet.getRange(1, 1, 1, width).getValues()[0].map(h => String(h).trim().toLowerCase());
      const col = {};
      for (const f of FIELDS) {
        const name = String(cols[f] || "").trim().toLowerCase();
        col[f] = name ? headers.indexOf(name) : -1;
      }
      for (const f of ["date", "ao", "pax", "post", "drLocation"]) if (col[f] < 0) throw new Error(`Column not found for ${f}: ${cols[f] || "(not set)"}`);
      // The last row with a PAX name (formula columns can run further down the sheet)
      const names = sheet.getRange(1, col.pax + 1, sheet.getLastRow() || 1, 1).getValues();
      let last = names.length; while (last > 1 && String(names[last - 1][0]).trim() === "") last--;
      for (const r of clean) {
        const at = last + 1;
        if (at > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 1);
        const used = FIELDS.filter(f => col[f] >= 0);
        if (last >= 2) {   // formatting and per-row formulas from the row above (array formulas fill in by themselves)
          const prev = sheet.getRange(last, 1, 1, width);
          prev.copyTo(sheet.getRange(at, 1, 1, width), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
          const skip = new Set(used.map(f => col[f]));
          prev.getFormulasR1C1()[0].forEach((f, i) => { if (f && !skip.has(i)) sheet.getRange(at, i + 1).setFormulaR1C1(f) });
        }
        for (const f of used) sheet.getRange(at, col[f] + 1).setValue(r[f]);   // only the site's columns, one by one
        last = at;
      }
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    return reply({ ok: true, added: clean.length });
  } catch (err) {
    return reply({ ok: false, error: String(err && err.message || err) });
  }
}

// Opening the link in a browser: a quick check that it's deployed
function doGet() {
  return reply({ ok: true, ready: true });
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
