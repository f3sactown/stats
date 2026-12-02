# Changelog

## v1.40.0 (build 67) - 2026-12-02

- New Share button at the top right of every page. It shares a link that opens the page exactly as shown: date range and comparison, the PAX Vault's PAX and leaderboard tab, and Site Query's AO. Phones get the share sheet; computers copy the link, with a "Link copied" note.
- The page address now always matches the screen, including a range or AO remembered from an earlier visit. The PAX Vault's leaderboard tab is in the address too (&board=…).

## v1.39.0 (build 66) - 2026-12-02

- PAX Vault: "Region tables" are now "Leaderboards" and show where the selected PAX ranks. Each tab shows the top 10, then a gap, then the PAX's own row (highlighted, with their rank) and 2 PAX either side. A rank column and "Name: #150 of 299" were added. The table search is gone; Show all still lists everyone.
- The selected PAX is always ranked, even when a checkbox would hide them. A note says when they aren't on a list (e.g. not on Kotter).

## v1.38.1 (build 65) - 2026-12-02

- Settings: picking a theme color now always shows it straight away. Before, during a holiday with Automatic holiday colors on, the holiday colors stayed and the pick only took effect after the holiday. Now the pick wins, Automatic holiday colors switches off, and a note says so.

## v1.38.0 (build 64) - 2026-12-02

- Settings: the Region section is now read only and at the top. It shows everything the site was published with, each labelled with the GitHub variable it comes from (ORG, REGION, WEBSITE, LOGO_URL, APP_NAME, SHEET, TABS, COLUMNS, CHALLENGE), with the logo and name previewed.
- Removed the editable Region form and its Save on this device / Copy GitHub variables / Reset buttons. There are no per-device overrides any more; any left from earlier versions are cleared.

## v1.37.1 (build 63) - 2026-12-02

- The build adds a fingerprint of the icons (?v=…) to every logo and icon link: page logo, favicons, apple-touch icon and app-manifest icons. A new logo now shows straight away, instead of browsers and Cloudflare serving the old image for hours.

## v1.37.0 (build 62) - 2026-12-02

- No defaults: the code no longer contains any region's settings. site-config.js is empty in the repo, and the build fills it in from the repository variables.
- Required variables: SHEET, ORG, REGION, LOGO_URL, WEBSITE, APP_NAME, TABS and COLUMNS (every tab and column). If any is missing or wrong, every page shows "This site isn't set up yet" with a table of what to fix, instead of loading data. Nothing is fetched from the sheet until then.
- CHALLENGE is optional. Without it, the challenge sections (Gloom Report standings, PAX Vault card and table tab) are hidden and the Tower Data tab isn't read.
- The build never fails over a variable: it publishes the explanation page and lists the problems as warnings.
- The pages and app manifest no longer mention SacTown before the build fills them in. The placeholder icons are neutral, and SacTown's logo is now logos/f3-sactown.png.
- Fixed: cards marked hidden could still show because of their display style.

## v1.36.0 (build 61) - 2026-12-02

- The TOWER repository variable is now CHALLENGE, and it takes a "name" first, e.g. {"name": "Tower Challenge", "year": 2027}. The name is used in the Gloom Report and PAX Vault titles, the Vault's table tab, the % column (e.g. "Tower %") and the explanations.
- The build checks all variables before writing anything, so a failed build never leaves a half-built site.

## v1.35.0 (build 60) - 2026-12-02

- New deploy workflow (.github/workflows/pages.yml) and build script (scripts/build.py). Each region sets its sheet, org, region name, logo, website, tab and column names and Tower goals as GitHub repository variables; no code changes needed.
- The build makes the page logo, favicon and home-screen icons from LOGO_URL, using the logo's own background colour (or white behind dark see-through logos). It also puts the region's name into the pages and app manifest.
- Settings: "Download site-config.js" is now "Copy GitHub variables".
- README: new "Run it for your region" guide.

## v1.34.0 (build 59) - 2026-12-02

- Launch animation works with any region's logo. Round badges fill the ring as before. Square, wide and tall logos are sized to stay inside the ring. Dark logos on see-through backgrounds get a white disc behind them.
- The ring, glow and "Stats" in the launch animation use the theme's accent colour (e.g. red at Christmas).
- A broken logo link now shows the org's initials (F3 / FiA) in a ring in the launch animation, page header and Settings preview, instead of falling back to the SacTown logo.

## v1.33.0 (build 58) - 2026-12-01

- Removed the built-in copy of the data from the site (data.js shrank from 163 KB to 10 KB). Each browser now saves the last live data it loaded and shows it straight away on the next visit while it checks the sheet.
- The status line under the date picker says when you're looking at the saved copy. It shows "checking the sheet…" while loading, and a red warning with the saved time if the sheet can't be reached. It switches to "Last Updated · …" once live data arrives.
- Only the fields the site uses are saved, never the raw sheet, and the saved copy is kept per sheet and tab.

## v1.32.1 (build 57) - 2026-11-30

- Holiday themes: every card title now gets an emoji, cycling through that holiday's set (e.g. 🎅🎁⛄❄️🎄 for Christmas).

## v1.32.0 (build 56) - 2026-11-30

- Holiday emojis are spread out instead of bunched up. The main one sits on each side of the region name (🦃 F3 SacTown 🦃), and the others appear in turn after every other card title on every page.

## v1.31.0 (build 55) - 2026-11-30

- Settings › Theme colors: each swatch now previews the chart bar colors (a mini bar chart) as well as the heatmap shades and ideal ring, and the description explains both.
- Holiday themes have five emojis each (e.g. 🎄🎅🎁⛄❄️ for Christmas), shown on the swatch and next to the region name.

## v1.30.1 (build 54) - 2026-11-30

- Gloom Report: fixed the spacing around the Longest streaks Days / Weeks toggle. The shared card-header style had gone missing. Also widened the rank column so "10." no longer touches the name.

## v1.30.0 (build 53) - 2026-11-30

- PAX Vault: Days / Weeks toggle for streaks. The Longest Streak and Current Streak cards and the All PAX table's streak column switch together. The choice is shared with the Gloom Report's leaderboard.
- "Site Closed (Archived)" is never counted as a PAX. Workouts already skipped it; it is now also left out of Q-Source rows (3 were counted), the Roster and Tower Data.

## v1.29.0 (build 52) - 2026-11-30

- Gloom Report: Longest streaks has a Days / Weeks toggle (remembered in the browser). Days counts consecutive region workout days with a post, the same as Daily Streak on the PAX Vault.

## v1.28.0 (build 51) - 2026-11-30

- Gloom Report: new Tower Challenge section ranking PAX from most to least complete, with a progress bar and a chip per goal that wraps on small screens (no sideways scrolling). Names open the PAX in the Vault.
- The Tower Challenge maths now lives in one shared file (tower.js), so the Gloom Report and PAX Vault always agree.

## v1.27.0 (build 50) - 2026-11-30

- Date picker: a "↺ Reset" button appears once the range differs from the page's default and goes back to it (comparison included).
- Gloom Report: special events are left out of By city.
- Chart bars cycle through 8 colours from the theme: shades and neighbouring hues for everyday palettes, a festive mix for each holiday (e.g. red, green, gold and silver for Christmas). Workout-size bars keep their size colours.

## v1.26.2 (build 49) - 2026-11-30

- Site Query: removed the "challenge site" tag next to the AO name.

## v1.26.1 (build 48) - 2026-11-30

- PAX Vault: fixed the attendance calendar going out of line. Days with 2+ workouts were picking up the month-label style and jumping into the month row.

## v1.26.0 (build 47) - 2026-11-30

- Gloom Report: the PAX table is gone; the leaderboards (most posts, most Qs, longest streaks) moved here from the PAX Vault, and each name opens that PAX in the Vault.
- PAX Vault: new "Where they've Q'd" panel, showing every active AO, Q'd or not, with Q counts and the last time Q'd.
- PAX Vault: Q Source card and list for the PAX. The attendance calendar marks Q-Source days with a green dot and shows a number on days with 2+ workouts.
- PAX Vault: the "Find a PAX above" box is removed (tap any name to switch PAX); profile details are separated by " · "; the Workouts table states its count, which matches Posts (checked against the raw sheet).
- Site Query: special events are left out of All AOs compared.
- Heatmap: the title always reads "Attendance Heatmap".
- Q-Source Matrix: starts on this month compared with the same dates last year.

## v1.25.0 (build 46) - 2026-11-30

- "In 8–15 Range" is now "Ideal Attendance" (Gloom Report, Site Query, Heatmap).
- Gloom Report: Events sit at the bottom of By city.
- Gloom Report: "New PAX" is now "FNG's", listing PAX marked as an FNG on a post in the period.
- The region name at the top no longer has "Workout data" (or the page name) after it.

## v1.24.0 (build 45) - 2026-11-30

- **Theme colors** on the Settings page (saved per device): everyday palettes Blue, Green, Teal, Purple, Crimson, Orange and Slate, plus holiday palettes New Year 🎉, Valentine's 💘, St. Patrick's ☘️, Easter 🐣, Fourth of July 🎆, Halloween 🎃, Thanksgiving 🦃 and Christmas 🎄 (each with its own accent ring and an emoji by the region name). **Automatic holiday colors** switches to the holiday palette around each holiday and back afterwards. Every palette has light and dark versions with readable text on every heat cell.
- Settings no longer shows the Google Sheet, Columns or Tower Challenge sections (those stay as set in `site-config.js`).
- Wording that assumed blue / gold colours is now colour-neutral ("the stronger the color", "ringed cells", "shaded band").

## v1.23.7 (build 44) - 2026-11-30

- **Install fix:** if a phone shows an older cached copy of a page without the app manifest link (GitHub Pages ignores `?v=`, so the newest script could run on an old page), the script now adds the manifest and iPhone icon links itself, so Chrome sees the app setup. Pages also carry their own build number, and the Install app diagnostics now show the page build vs the script build and whether the manifest link came with the page.

## v1.23.6 (build 43) - 2026-11-30

- The Install app help now includes **"What Chrome sees"**: whether the browser has offered to install, whether the manifest and each icon load, the display mode, service workers and Chrome version, to pin down install problems on a phone.

## v1.23.5 (build 42) - 2026-11-30

- **Install fix, modelled on the Rocket app that installs correctly on the same phone:** no service worker (while one was installing on a first visit, Android Chrome hadn't finished reading the manifest and fell back to a plain install with the white-plated tab icon), and root-based app settings (`id` and `scope` `/`, start `/gloom-report.html`, `/manifest.webmanifest`, `/icons/…`). `sw.js` is now a retire-only worker that clears the old saved copies and unregisters itself. Trade-off: the app no longer opens offline.

## v1.23.4 (build 41) - 2026-11-30

- **Fix for the white-plated app icon on Android:** the site no longer swaps the app manifest for a browser-made copy when a device has its own Settings saved. Android Chrome ignored that copy and installed Stats as a plain app with no manifest (blank "Manifest URL" in chrome://webapks), using the round tab icon on a white plate. The real `manifest.webmanifest`, with the solid full-bleed icons, is now always used. The app icon is set site-wide by `icons/app-*.png`.

## v1.23.3 (build 40) - 2026-11-30

- **App icons are now solid squares with no transparency** (the logo on black running to the edges), following the standard recipe: `icons/app-192.png` and `icons/app-512.png` ("any"), `icons/app-maskable-192.png` and `icons/app-maskable-512.png` (logo inside the central 80%), and `icons/apple-touch-icon.png`. Previously only the maskable icons were solid; the regular ones were the transparent round logo, which Android puts on a white plate. New file names so phones fetch fresh icons. App background and theme colour are black to match. The page header and browser tab keep the transparent round logo.

## v1.23.2 (build 39) - 2026-11-30

- The app is now called **Stats** (home screen, app drawer, install dialog and iPhone home screen).
- Install steps match Chrome on Android today: ⋮ → **Install and create shortcut** → **Install** (not "Create shortcut", which makes a plain Chrome shortcut with a small icon named after the page).

## v1.23.1 (build 38) - 2026-11-30

- **Launch animation now plays every time the app is opened from its icon**, including from a home-screen shortcut, and again when you come back after 10+ minutes away (it previously showed only once per app session, so reopening from recent apps skipped it). It still doesn't play when moving between pages inside the app.
- The app's start address is now `gloom-report.html?app` so launches from any kind of home-screen icon are recognised; the marker is removed from the address bar straight away.

## v1.23.0 (build 37) - 2026-11-30

- **Full app icon:** Android now gets full-bleed ("maskable") icons with the whole region logo filling the icon on its own black, instead of a small logo on a white circle; the iPhone home-screen icon is redone the same way. A custom logo from Settings gets the same treatment on its own edge colour.
- **Launch animation:** the installed app opens with the logo springing in on black, a gold ring drawing around it with a glow, "F3 SacTown Stats" rising underneath, then a zoom into the app. Once per launch; calmer with reduced motion; add `?splash` to any page to preview. The system splash screen is now black to match.

## v1.22.1 (build 36) - 2026-11-29

- The **Install app** button is now always shown (except inside the installed app). If the browser's install prompt is ready, tapping it opens that; otherwise it shows the steps for your device, e.g. Android Chrome: ⋮ menu → Install app; iPhone Safari: Share → Add to Home Screen. Previously it only appeared once Chrome offered an install, which Chrome on Android often holds back.

## v1.22.0 (build 35) - 2026-11-29

- **Installable app.** Install from the new footer button (Chrome / Edge / Android) or Share → Add to Home Screen (iPhone). It opens full-screen on the Gloom Report and works offline with the last data it fetched; new data and updates still show as soon as there's a connection.
- The app icon is the **region logo** from the settings: the built-in SacTown icons by default, or icons (and an app name like "FiA Testville Stats") built from a different logo or region set in Settings / `site-config.js`.
- New files: `manifest.webmanifest`, `sw.js`. `scripts/bump.sh` keeps the service worker's cache name in step with each build.

## v1.21.1 (build 34) - 2026-11-29

- The status line under the date picker now reads **"Last Updated · Nov 27, 2026"**: the date of the latest post entry in the sheet (workouts, plus Q-Source sessions on the PAX Vault and Q-Source pages), instead of "Live from the Google Sheet" and the time the page loaded. The snapshot / error messages are unchanged.

## v1.21.0 (build 33) - 2026-11-29

- **Retired PAX are hidden everywhere** (names marked "(Retired)", e.g. "Wedge (Retired)"): no list, table, leaderboard, search, profile, export, tooltip or attendee list shows them, and per-person counts (unique PAX, Qs, regulars, Kotter, Tower Challenge, Q-Source, Roster…) leave them out. Each workout's headcount still includes them, so attendance totals stay accurate. Done once in the shared data layer.
- PAX Vault: the "Include retired" checkbox is gone (nothing retired to include).

## v1.20.1 (build 32) - 2026-11-29

- Gloom Report: the **Missing in action** card no longer lists downrange PAX (a region in parentheses, e.g. "Raid (Delta)"). The downrange rule is now shared with the PAX Vault's "Include downrange" checkbox.

## v1.20.0 (build 31) - 2026-11-29

- **Download a picture of any section:** a small ⤓ button at the top right of every card panel, the summary cards and the heatmap grid saves a PNG of that section exactly as shown (current theme, double resolution, scrolling tables in full), with a caption like "F3 SacTown · Site Query · The Rock · Last 90 days (Sep 1 – Nov 29, 2026) · vs prior 90 days". Uses the site's own fonts.

## v1.19.1 (build 30) - 2026-11-29

- Gloom Report: in the Home region card, "Other" is now always at the bottom (after "Not on roster"); named regions stay ordered by posts.

## v1.19.0 (build 29) - 2026-11-29

- Gloom Report: removed the New PAX card (the New PAX list further down stays).
- Gloom Report: **AO Count** no longer counts special events.
- One shared rule for special events on every page: an AO name with a year in it or "CSAUP" (e.g. "2026 Holla Turkey Bowl", "2026 CSAUP - Gloom Beach Classic"). Used by AO Count, the Heatmap's Events group, by-day and by-city charts, the AO table, Site Query and the PAX Vault's special events.

## v1.18.0 (build 28) - 2026-11-29

- **Insights is now the Gloom Report.**
- **New tab order:** Gloom Report, PAX Vault, Site Query, Heatmap, Q-Source, Settings.
- **Page addresses match their titles:** `gloom-report.html`, `pax-vault.html`, `site-query.html`, `heatmap.html`, `q-source.html`. The old addresses (`insights.html`, `vault.html`, `aoquery.html`, `qsource.html`) forward to the new ones, keeping the PAX, AO and date range. The site root opens the Gloom Report; old root links with a date after `#` still open the Heatmap.

## v1.17.0 (build 27) - 2026-11-29

- **One date picker on every page.** The Heatmap's month dropdown and the PAX Vault's year/month buttons are replaced by the shared picker used on Insights, the Q-Source Matrix and Site Query: presets, exact dates, and new **◀ ▶** buttons that step by month or year (or by the range's length). The Heatmap now shows any range, one column per week.
- **Changeable comparisons.** Wherever a number shows a ▲/▼ change (Insights, Q-Source Matrix, Site Query), the picker has **Compare to**: previous period (as before), same dates last year, custom dates, or no comparison. The button shows what it's comparing with, and the choice is kept in the link.
- Older links (`#m202610`, `#pax=…&y=2025`) still work. Heatmap totals now use thousands separators.

## v1.16.0 (build 26) - 2026-11-29

- New **Site (Q)uery** page (Site Query tab), modelled on the Data Studio Site (Q)uery report: pick an AO and a date range to see Total Workouts, Unique Q's, Total Posts, Unique PAX, FNG and Average Posts per Day (plus In 8–15 Range, Share of Region and First Visits) with % change and trend lines; attendance for the last 12 months; every workout as a bar; top posts, top Q's and FNG's; Site regulars and Site regulars' Q's (who's due to Q); where its PAX also post; Site Kotter; all AOs compared; and a workout log. Numbers checked against the Data Studio report (The Rock: 99 workouts, 30 Q's, 103 PAX, 12 FNGs, same regulars and Q order).
- Phones: the page tabs are now one row that scrolls sideways and starts at the current page. Fixed pages that were a little wider than small phones (charts with many bars, long list rows, the Settings org switch).

## v1.15.0 (build 25) - 2026-11-28

- New **Q-Source Matrix** page (Q-Source tab), modelled on the Data Studio Q-Source Matrix: cards for Total Studies, AO Count, Total Posts, Avg Post Per PAX, Unique Qs and Unique PAX (plus Avg PAX per Study, Reach and First-timers) with % change and trend lines; study attendance; attendance by day of week; by AO; milestones; top Q-Source posts and Q's; Regulars (1+ post a month in 6+ of the last 180 days); plus new insights: Q-Source vs workouts, Ready to lead, Q-Source Kotter with Export list, and a study log. Numbers checked against the Data Studio report.
- QSource and Q QSource were already read from Master Data; they now power this page too.
- The date-range picker moved to a shared `picker.js` used by Insights and the Q-Source Matrix.
- Phone tabs tightened so all five fit on one line.

## v1.14.2 (build 24) - 2026-11-28

- Footnotes now span the full width of the page content (lined up with the tables and cards above) instead of stopping at about 75 characters, on every page.

## v1.14.1 (build 23) - 2026-11-28

- PAX Vault: the Export list button now sits at the top right of the Region tables card (still shown only on the Kotter and Q Kotter tabs).

## v1.14.0 (build 22) - 2026-11-28

- PAX Vault: **Export list** button on the Kotter and Q Kotter tables. It asks whether to add formatting: **Yes** gives a `| PAX Name | Days Since |` table with one `| @Name | days |` row per PAX; **No** gives just `@Name @Name …`. Copy to the clipboard or download a .txt. Exports the whole list in the table's current order, following the checkboxes and search.

## v1.13.0 (build 21) - 2026-11-28

- PAX Vault region tables: new checkboxes **Include downrange** (names with a region in parentheses, e.g. Raid (Delta)), **Include 2.0s** and **Include retired**. All unchecked by default, so those PAX are hidden; your choice is remembered in this browser.
- Kotter and Q Kotter now sort by Days Since, longest first.
- Tower % explained: an ⓘ on the Tower % column and on the profile panel shows the formula, and hovering a PAX's % shows their own numbers (e.g. 150 + 15 + 15 + 20 + 1 + 1 = 202 of 203 = 99%).
- Fix: the sort arrow no longer repeats after an ⓘ in a sorted column header.

## v1.12.1 (build 20) - 2026-11-28

- Hovering a table row now highlights the whole row for easier reading: Insights (AOs, PAX), PAX Vault (workouts and all region tables) and the Heatmap (AO name, average and empty weeks). Works in light and dark mode, and when tabbing through a row with the keyboard.

## v1.12.0 (build 19) - 2026-11-28

- **Tower Challenge** in the PAX Vault: each PAX's progress toward the 2026 challenge (150 posts, every challenge site 3 times, 15 Qs, 20 Q Source posts, 1 Q Source Q, 1 qualifying 1st F event) with a bar per goal, site chips showing visits, and events attended; plus a ranked **Tower Challenge** tab in the region tables. Numbers and ranking checked against the F3 South Fork tools.
- Now reads the **Tower Data** tab (PAX Name, 1st F Events, event columns) and the Sites **Challenge** column; both added to the approved list in `CLAUDE.md`.
- Settings: new Tower Challenge section for the year and goals; Tower Data tab and its columns can be renamed and checked like the others.

## v1.11.0 (build 18) - 2026-11-28

- PAX Vault: added what the Data Studio PAX Vault and the F3 South Fork tools show, keeping everything already there. New **Month** filter next to All time and the years. New cards **Post %** and **Daily Streak** (weekly streak cards renamed to say "Weekly"). New **Special events** list. New **Region tables** with tabs: All PAX (posts, Q, 1st post, Post %, Daily Streak, Q ratio), Kotter, Q Kotter, Q Source and AOs, each searchable and sortable, with names that open that PAX's vault. Checked against the South Fork site with live data: the numbers match.
- Q-Source rows (QSource / Q QSource columns) are now kept for the Q Source table; they still don't count as workouts anywhere.

## v1.10.0 (build 17) - 2026-11-28

- New **PAX Vault** page (tab between Insights and Settings): find any PAX (or tap a leaderboard name) and pick All time or a year to see their profile (home AO, region, join and FNG dates), cards (posts with rank, Q's, AOs visited, posts per week, longest and current streak, last post, average workout size), an attendance calendar, posts per month, favorite AOs, weekdays, workout buddies, milestones, Q history and a full workout log, plus leaderboards for most posts, most Qs and longest streaks. Every card and chart has an ⓘ explanation. Uses only the approved sheet columns.
- Shared card/chart/table styles moved to `charts.css`. On phones the page tabs drop their icons so all four fit on one line. `scripts/bump.sh` now updates every page.

## v1.9.0 (build 16) - 2026-11-23

- New **Settings** page (third tab): choose F3 or FiA, region name, website and logo links, the Google Sheet link, tab names, and the header for each column the site uses. **Check sheet** confirms every column is found. Save on this device to try it, or **Download site-config.js** to change the site for everyone. The org + region name now fill in the headers and page titles.
- Insights: the summary cards now match Data Studio (1st F Days, Total Workouts, Total Posts, Average Posts per Day, Unique Q's, Unique PAX, FNG, AO Count, Average Posts per PAX) plus Avg PAX per Workout, In 8–15 Range and New PAX, each with % change (green up, red down) and a mini trend line.
- An ⓘ on every card and chart (Heatmap and Insights) explains which tab and columns it uses and how it's calculated.
- Co-Qs are now all counted (Unique Q's, Top Q, PAX Qs), and rows marked QSource or Q QSource are left out.
- New files: `site-config.js` (site-wide settings), `config.js`, `settings.html`, `settings.js`.

## v1.8.0 (build 15) - 2026-11-23

- Insights: the period buttons are replaced by a **date range picker** like Data Studio's. Presets: This month, Last month, Last 30 days, Last 90 days, This year, Last year, All time; or enter an exact start and end date. Totals compare against the matching earlier period. Short ranges (45 days or less) show posts per day. The chosen range is kept in the link (e.g. `#last-month`, `#2026-01-01_2026-03-31`) and remembered; older `#p2025`-style links still work.
- Insights: tidier change text on the total tiles (no forced capitals; average PAX change always shows one decimal).

## v1.7.1 (build 14) - 2026-11-23

- Fix: right after a release, browsers could load the new page with an old cached script, leaving the Insights page half empty. Shared CSS and JS links now carry the build number (`?v=14`), which `scripts/bump.sh` updates on every release, so the page and its scripts always match.

## v1.7.0 (build 13) - 2026-11-23

- The site now uses only these sheet columns: Master Data (Post Date, AO Name, PAX Name, FNG, Post, Q, QSource, Q QSource), Sites (AO Name, Day, City, Q Source, Q Source Only, Retired) and Roster (F3 Name, Date Joined, Region). Sites Style, Area and Launch are no longer read or stored.
- Insights: "By workout style" is replaced by **By city**, and AO rows show day · city. New **Home region** chart shows posts by each PAX's Roster region.
- Insights: **New PAX** now comes from the Roster's Date Joined (SacTown PAX), falling back to first post if the Roster can't be read. AOs marked Q Source Only on Sites are left out.

## v1.6.0 (build 12) - 2026-11-22

- New **Insights** page, linked from Heatmap / Insights tabs at the top of both pages. Pick a period (last 4 or 13 weeks, a year, or all time) to see totals with change vs the prior period, posts per week or month, a workout-size histogram with the 8–15 ideal and the 18 DRTF line, average PAX by day and posts by style, sortable AO and PAX tables, new PAX, and regulars who have gone quiet. Day and style come from the Sites tab.
- Shared code split out of `index.html`: `data.js` (snapshot, sheet links, counting rules) and `site.css` / `site.js` (colours, theme switch, footer, version). `scripts/bump.sh` now updates `site.js`.

## v1.5.0 (build 11) - 2026-11-16

- Light and dark mode, chosen with a Light / Dark / System switch at the bottom of the page. System follows the device setting, and the choice is remembered. In dark mode the heat ramp runs dim to bright so busy workouts still stand out; the legend note now reads "The stronger the blue, the more PAX."

## v1.4.0 (build 10) - 2026-11-15

- Ideal range changed from 5–8 to 8–15 PAX: gold rings, stat counts (in range, under 8, over 15), the cell detail verdict, the legend IDEAL marker (now over the 8–11 and 12–15 swatches) and the page text all follow it.

## v1.3.1 (build 9) - 2026-11-15

- Added a footnote: past 18 PAX at a workout, DRTF (diminishing returns to fellowship) sets in (Freed to Lead, Chapter 4).

## v1.3.0 (build 8) - 2026-11-15

- Heatmap shade ranges changed to 1–3, 4–7, 8–11, 12–15, 16–18 and 19+. The IDEAL marker on the legend now sits over 5–8 across the second and third swatches, and the legend note mentions the gold ring.

## v1.2.0 (build 7) - 2026-11-05

- F3 SacTown logo added beside the page title, linking to f3sactown.com.

## v1.2.0 (build 6) - 2026-11-05

- Added the F3 SacTown logo as the site icon: browser tab favicon and phone home-screen icon.

## v1.1.0 (build 5) - 2026-11-05

- Built-in snapshot: The Refinery's Aug 17 entries moved to Aug 15 to match the fix in the sheet (7 PAX that day).

## v1.1.0 (build 4) - 2026-11-05

- Mobile layout: AO and event names wrap onto multiple lines so the counts sit closer to them, and all week columns are the same width.
- Name column stays frozen on the left when the grid scrolls sideways on small screens.
- Day of week is now a heading row above each group (Monday, Tuesday, …, Events) instead of its own column.
- Week headers stack the month over the date range to save width.

## v1.0.1 (build 3) - 2026-11-05

- Heatmap shading changed from green to blue, with neutrals tinted to match.

## v1.0.0 (build 2) - 2026-11-05

- Repo renamed from `heat` to `stats`; site now served at `stats.f3sactown.com` (CNAME added).
- README links updated to the new address.

## v1.0.0 (build 1) - 2026-11-05

- First release: monthly attendance heatmap for F3 SacTown, one row per AO grouped by workout day, one column per Mon–Sun week.
- Shading runs light (few PAX) to dark (many PAX); 5–8 PAX is ringed in gold as the ideal range.
- Month picker with previous/next arrows; months can be linked directly with `#mYYYYMM`.
- Reads the Master Data tab of the Google Sheet live on every load, with a built-in snapshot (through Nov 5, 2026) as a fallback.
- Counts only the Post column, so Q-Source rows are excluded; a PAX listed twice at one workout counts once; "Site Closed" rows are ignored.
- Tap a workout to see the Q and the PAX list.
- Version and build shown at the bottom of the page.
