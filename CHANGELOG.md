# Changelog

## v1.65.0 (build 116) - 2027-01-02

- Several challenges: CHALLENGE can be a list. Current ones are at the top of the Challenge page (and switch on the Gloom Report and PAX Vault), and prior ones have their results at the bottom, with full results a tap away. A single challenge works as before.
- Challenge dates: optional `start` and `end` instead of a `year`.
- New optional goals: `siteQs` (Qing a site completes it instead of the visits, in any mix) and `events3` (3rd F events).
- Optional `tab` (a challenge's own events tab) and `sites` (its own site list). Every goal is now optional.

## v1.64.1 (build 115) - 2026-12-29

- Tower Challenge "can still finish": a site that meets on the newest day in the sheet still counts until its workout is entered. Entering a morning site used to rule out that evening's site.

## v1.64.0 (build 114) - 2026-12-27

- New page: **Kotter Corner**. The Kotters and Q Kotters lists moved here from the Gloom Report, with the same rules.
- Six cards at the top (Kotters, Starting to Slip, Welcomed Back, Comeback Rate, Posts Missed per Week, Q Kotters), each with details.
- The Kotters list is now a sortable table with their old pace, home AO and the PAX who knows them best.
- New lists: Starting to slip, FNGs to follow up, Welcome back. New charts: went quiet vs came back, odds of a comeback, Kotters over time, how long gone, how many posts they had, and where they're missed.

## v1.63.4 (build 113) - 2026-12-27

- Tower Challenge "can still finish" now allows two workouts a day, since PAX often double up. It assumed one, which wrongly hid PAX who need two sites that meet on the same day.

## v1.63.3 (build 112) - 2026-12-24

- README links to the step-by-step setup guide (Google Doc) from the intro and from "Run it for your region".

## v1.63.2 (build 111) - 2026-12-24

- README brought up to date: it now describes the whole multi-page stats site (not just the Heatmap) with every page listed, points other regions to "Run it for your region", lists which variables are optional (LIGHT_THEME_LOGO, CHALLENGE, PREVIOUS_REGION, DOWNRANGE with its `start` date, AUTO_SYNC), and drops outdated notes about the old Insights page, editing `data.js` and a built-in data copy.

## v1.63.1 (build 110) - 2026-12-20

- PAX Vault › Where they've Q'd: smaller tiles, so they sit two across on a phone instead of one full-width tile each.

## v1.63.0 (build 109) - 2026-12-18

- Tower Challenge standings: the checkbox now reads "Show all PAX".
- Challenge page: the Gloom Report's standings graphic (who has finished or can still finish, with "Show all PAX") is now at the bottom too, titled "Who can still finish". The picked PAX is highlighted, and tapping a row picks that PAX. The graphic's code and styles are now shared (tower.js, charts.css).

## v1.62.0 (build 108) - 2026-12-18

- Gloom Report › Tower Challenge: lists only PAX who have finished or can still finish in the days left in the challenge year (one workout a day, each challenge site on its Day, Q-Source on Q-Source days; 1st F events don't rule anyone out). A "Show the N who can't finish" checkbox adds the rest, dimmed and tagged "Out of time"; ranks stay the same either way. The summary adds "can still finish".

## v1.61.0 (build 107) - 2026-12-18

- Downrange: new optional `start` date in the `DOWNRANGE` variable (e.g. `"start": "2027-01-01"`). Before that day the form shows "Downrange entries start Fri Jan 1, 2027" and nothing can be added; after it, entries dated before the start are refused.

## v1.60.1 (build 106) - 2026-12-18

- Page descriptions under each title run wider on larger screens (up to about 84 characters a line from 900 px up), so they take fewer lines.

## v1.60.0 (build 105) - 2026-12-18

- New optional variable **LIGHT_THEME_LOGO**: the logo shown in light mode (the page header and the Settings preview), switching with the theme. `LOGO_URL` shows in dark mode and stays the source for the favicon, app icons and link previews. With only one of the two set, it's used everywhere, so `LOGO_URL` is no longer required when `LIGHT_THEME_LOGO` is set.

## v1.59.3 (build 104) - 2026-12-17

- A PAX who joined F3 before their FNG post here (their Date Named, or a post in the previous region, is earlier) isn't treated as an FNG here: their FNG mark is ignored for that PAX only. The PAX Vault drops their "FNG at" tile, and they're left out of the FNG counts and lists on the Gloom Report and Site Query.

## v1.59.2 (build 103) - 2026-12-17

- F3versaries: anniversaries still to come in the range get a green "Coming up" tag (past ones stay greyed out, today's highlighted), and the subtitle says how many are coming up and what the shading means.
- F3versaries: the Copy list button stays on one line.

## v1.59.1 (build 102) - 2026-12-17

- PAX Vault cards: Posts, Q's and Q Source now say how many of their count are verified downrange entries, e.g. "#13 of 335 PAX · 2 downrange" or "2 Q'd · last Dec 4 · 1 downrange (1 Q'd)". No new cards.
- PAX Vault: AOs Visited (and the most-visited AO) no longer counts Downrange as an AO.

## v1.59.0 (build 101) - 2026-12-17

- New optional **Downrange** page (variable `DOWNRANGE`: the sheet's web app link, the photo email and the AO name). A PAX picks their name, the date (no future dates), the location and what they did (Posted, Q'd, Attended Q-Source, Q'd Q-Source; none ticked to start). Every field is required. Submitting adds the row(s) to the workout tab in the usual format, with AO "Downrange" and the new DR Location column. The page then asks them to email the group photo, with a button that fills in the subject ("Downrange - Name - date").
- `scripts/downrange.gs`: the Apps Script to install in the Google Sheet, which writes the entries (it never touches DR Verified).
- Below the form and on the PAX Vault: each PAX's downrange entries, marked Verified (DR Verified = Yes / True) or Pending.
- Only verified downrange entries count, toward the PAX's own posts, Qs, Q Source and challenge progress. Region numbers (workouts, AOs, heatmap) leave downrange out. New optional `COLUMNS` master fields: `drLocation`, `drVerified`.

## v1.58.1 (build 100) - 2026-12-17

- PAX Vault: the name card's details are now labelled tiles (Home AO with their posts there, Region, Joined F3 with how long ago and where the date comes from, FNG at, First post in the region with the AO) instead of one wrapping line, and the Streaks in Days / Weeks switch sits below a divider.

## v1.58.0 (build 99) - 2026-12-17

- New optional repository variable **PREVIOUS_REGION**: the Google Sheet link of the region PAX came from, with `TABS` `previous` (its workout tab) and `COLUMNS` `previous` (`date`, `pax`). A PAX's first post there counts as when they started.
- New optional Roster column **Date Named** (`COLUMNS` `roster.named`).
- F3versaries / FiAversaries: each PAX's anniversary is now the earliest of their first post in the previous region, their Date Named, and their first post here as an FNG. PAX with a Date Named or a previous-region post are listed even if they weren't marked FNG here. The table's "Started" column says where the date comes from.
- PAX Vault: **Joined** is now that same date (hover for where it comes from), falling back to the Roster's Date Joined. First post is unchanged (the first post in this region).
- Settings and the setup page list PREVIOUS_REGION.

## v1.57.1 (build 98) - 2026-12-17

- Gloom Report › Tower Challenge: tapping anywhere on a PAX's row (their chips, bar or %), not just the name, opens the Challenge page with that PAX picked.

## v1.57.0 (build 97) - 2026-12-16

- New **Challenge** page (tab after PAX Vault, shown only when a challenge is set up). Pick a PAX to see the current challenge in full: the goals, days left, their rank and challenge %, a card per goal with what's left, the weekly pace needed and whether they're on pace, a tile per challenge site with visits, posts by month against the pace, and the 1st F events they've attended. Tap a goal or a site for every post, visit, Q, Q-Source session or event that counts. The standings list everyone in the challenge year; tap a name to switch. No date range: the challenge sets the period.
- PAX Vault: tapping the Tower Challenge panel (or its new "Full details →" button) opens the Challenge page with that PAX picked. The Gloom Report's Tower Challenge names open the Challenge page too.

## v1.56.1 (build 96) - 2026-12-16

- PAX Vault › Tower Challenge: each site chip (e.g. "The Ruff 3") stays on one line, so the count no longer drops under the name in downloaded pictures. The goal bars (Posts, All sites 3x, Qs…) now all end at the same point.
- Downloaded pictures in general keep chips, tags and counts on one line with their label.

## v1.56.0 (build 95) - 2026-12-16

- PAX Vault: tap any AO tile for the exact dates.
    - Where they've posted: every visit in the chosen period, newest first and numbered (#1 = first visit), with the weekday and date, PAX count and who Q'd. It also shows visits per week or month and their all-time posts and Qs there.
    - Where they've Q'd: every Q at that AO (all time), with the date, PAX count and co-Qs.
- PAX Vault: removed Favorite AOs (Where they've posted replaces it). By day of week and Workout buddies now share a row.

## v1.55.0 (build 94) - 2026-12-16

- PAX Vault: new "Where they've posted" map, below "Where they've Q'd". It has a tile for every AO the PAX posted at in the chosen period, shaded darker the more visits, most-visited first.
    - Each tile shows the visits, the share of their posts (as a % and a bar), Qs there, the AO's day (or event / retired) and the latest visit.
    - Active AOs they haven't been to in the period show as dashed tiles with 0, and a summary bar counts active AOs visited (e.g. 17 / 18).

## v1.54.3 (build 93) - 2026-12-15

- 

## v1.54.2 (build 92) - 2026-12-15

- Dates with 2-digit years (e.g. 7/22/23) are now read, in workout dates and Roster Date Joined. Sheets formatted that way showed "Couldn't read the sheet: no workouts found" because every row was skipped. Found on F3 Plumas Lake.
- Sites › Retired: a date in that column (when the AO retired) now counts as retired, as well as Yes / TRUE / 1.

## v1.54.1 (build 91) - 2026-12-15

- Downloaded pictures: long tables and lists that scroll on the page (e.g. Q Kotters, Kotters, FNG's, Post milestones, Site Query Kotters, Q-Source milestones, the PAX Vault Q history) now show in full, so the footer line lands at the bottom instead of partway down. Any box with a height limit is opened up while the picture is taken, then put back.

## v1.54.0 (build 90) - 2026-12-15

- Gloom Report: new Q Kotters table at the bottom. It shows PAX who have Q'd but not for 30 to 364 days (counted to today), longest since their last Q first, with posts, Qs, last Q, last post and days since their last Q.
    - It's the same list as the PAX Vault's Q Kotter leaderboard, with downrange PAX and 2.0s left out, and it isn't affected by the date range.
    - An "active" tag marks those who posted in the last 30 days: still around, so they're easy to ask to Q. Names open the PAX Vault.

## v1.53.1 (build 89) - 2026-12-15

- Downloaded pictures: a tab bar (e.g. the PAX Vault Leaderboards) shows only the chosen tab, e.g. "Q Kotter". Phones can draw the picture's text a little wider than the page, which wrapped the tabs onto a second line and cut off "AOs".

## v1.53.0 (build 88) - 2026-12-13

- Gloom Report: new Post milestones card above the FNG's and Kotters row.
    - Reached: everyone whose 100th, 200th, 300th… post (counting every post on record) fell in the date range, newest first, with the AO and date.
    - Almost there: active PAX (a post in the last 30 days) within 15 posts of their next 100, closest first, with how many to go and a rough guess in weeks from their last 8 weeks of posting.
    - Downrange PAX are left out, as in Kotters. Names open the PAX Vault.

## v1.52.1 (build 87) - 2026-12-12

- Launch animation: the ring, glow and "Stats" under the name are vibrant teal for FiA regions and red for F3 regions, instead of the theme's gold. Only the intro animation changes; the rest of the site keeps its theme colors.

## v1.52.0 (build 86) - 2026-12-11

- Every page's summary cards now open a detail panel when tapped, like the Gloom Report's: a plain description, the number and its comparison, a bigger chart across the range, and the tables behind it.
    - PAX Vault: all 10 cards (e.g. Posts by AO and the PAX around them on the leaderboard, Post % by month, the longest streaks, every Q-Source session).
    - Site Query: all 9 cards (e.g. every Q and VQ at the AO, every FNG and how much they've posted since, every first visit, every AO's share of the region).
    - Q Wrangler: all 6 cards (e.g. who posted but didn't Q, every VQ with the posts it took, who's carrying the load).
    - Q-Source Matrix: all 9 cards (e.g. who to invite, how much Q-Source the region got, every study).
    - Heatmap: the five numbers above the grid (e.g. every workout under 8 PAX, by AO).
- FiA: "man", "men" and "guys" become "woman", "women" in the descriptions and the Q Wrangler lists ("New Women", "Ask these women…"). Site Query says "new to FiA" instead of "new to F3".
- The panel is shared code now (site.js); the date line shows both years when a range crosses one.

## v1.51.1 (build 85) - 2026-12-11

- Gloom Report card details: each opens with a plain description of what the number means (the calculation stays in the card's ⓘ). For example, Ideal Attendance: "How many workouts landed in the 8–15 PAX sweet spot…"

## v1.51.0 (build 84) - 2026-12-11

- Gloom Report: every summary card opens a detail view when tapped. It shows the number and its comparison, a bigger chart across the range, and the breakdown behind it:
    - 1st F Days: by weekday, and days with no workout. Total Workouts: by AO and weekday. Total Posts: by AO, and top PAX. Avg Posts per Day: by weekday, and busiest days.
    - Unique Q's: every Q, and VQs. Unique PAX and Avg Posts per PAX: how often PAX posted, and every PAX. Regulars: the regulars, and who's 1–2 posts short.
    - FNG: by AO, and every FNG. AO Count: every AO. Avg PAX per Workout: by AO, and the biggest workouts. Ideal Attendance: by size and by AO.

## v1.50.0 (build 83) - 2026-12-10

- Gloom Report: new Regulars card, next to Unique PAX. It counts PAX who averaged at least one post a week in the range (4+ in a month, 13+ in a quarter, 52+ in a year, and at least 2), with Compare to and a trend line like the other cards.

## v1.49.0 (build 82) - 2026-12-10

- New page: Q Wrangler (tab after Site Query), for finding who should Q next.
    - Range totals with Compare to: workouts, unique Qs, unique PAX, VQs, Q coverage, workouts per Q. Plus the top Qs.
    - Data Studio's four lists: Future VQ's, Q More!, New Guys, Veteran Q's. With downrange included, the counts match the report.
    - New lists: Due for a Q, Never Q'd their home AO, Q-Source ready for a VQ (F3 only), Carrying the load, and AOs leaning on one Q.

## v1.48.0 (build 81) - 2026-12-10

- New page: F3versaries (FiAversaries for FiA regions). It lists each PAX's anniversary of their first post, for PAX marked FNG on that post. It has a "today" banner, a table by date (anniversary, FNG AO and date, posts, last post) and Copy list for group chats. Tab before Settings.
- Date picker: an optional look-ahead mode (used by F3versaries) with Next 30 days, Next month, whole-month and whole-year ranges, and ▶ up to a year ahead.

## v1.47.1 (build 80) - 2026-12-07

- Fixed: a sheet tab could load without some of its column names. Google's CSV export guesses which row is the header and drops header text above a column of dates or numbers (e.g. a Roster whose "Date Joined" came back blank, so the Roster didn't load). The site now tells Google that row 1 is the header.

## v1.47.0 (build 79) - 2026-12-07

- Settings: Theme colors is now at the top. The region's published settings moved to a collapsed "Site setup" section at the bottom, for whoever runs the site when troubleshooting.

## v1.46.0 (build 78) - 2026-12-07

- FiA regions now show no Q-Source anywhere. Hidden: the Q-Source Matrix, the PAX Vault's Q Source card and list, the calendar's green dots and their key, the Q Source leaderboard tab, the challenge's Q Source goals (the challenge has four goals), and Q-Source wording in notes, explanations and Settings.
- For FiA, the Q-Source columns (master qsource/qqsource, sites qsource/qsourceOnly) and the challenge's qsource/qsourceQs goals are optional.
- Fixed: a blank column name could match an unnamed column in the sheet. Blank names now match nothing.

## v1.45.0 (build 77) - 2026-12-07

- FiA regions (ORG = FiA) don't show the Q-Source Matrix. Its tab is gone, its address (and the old qsource.html) opens the Gloom Report, and link previews leave it out. F3 regions are unchanged.

## v1.44.0 (build 76) - 2026-12-07

- Nightly auto-sync for other regions' copies (forks). A new workflow, "Sync from the original", pulls in this repository's changes each night and republishes their site with their own settings. It never runs here. If it can't sync on its own, it fails so GitHub emails the owner to click Sync fork once. AUTO_SYNC = off turns it off.

## v1.43.2 (build 75) - 2026-12-06

- Removed the "Share this page" button from the footer. The Share button at the top right of each page stays.

## v1.43.1 (build 74) - 2026-12-06

- Fixed: the Share button at the top right was hidden by ad and content blockers (uBlock, AdGuard, Brave and browsers' built-in blockers). Fanboy's Social Blocking List hides anything named "share-btn". Renamed the Share buttons and link-copied note so blockers leave them alone. That hidden button is also why the page title once jumped to the top right.

## v1.43.0 (build 73) - 2026-12-06

- "Share this page" button at the bottom of every page too, by the Light / Dark / System switch, so it's there after scrolling down. It does the same as the Share button at the top right.

## v1.42.2 (build 72) - 2026-12-02

- Fixed: the page title could jump to the top right of the header, next to the region name, when the Share button wasn't there (e.g. a phone still running the previous version's script). The region name and title now always sit beside the logo.

## v1.42.1 (build 71) - 2026-12-02

- Gloom Report: "Missing in action" is now "Kotters".

## v1.42.0 (build 70) - 2026-12-02

- Date picker: quarter quick options. A row of this year's Q1–Q4 (quarters that haven't started are greyed out). A quarter is labelled "Q2 2026", compares with the quarter before by default, steps a quarter at a time with ◀ ▶ (across years too), and shares as #2026-q2.

## v1.41.1 (build 69) - 2026-12-02

- Link previews always use https for the card image and page links. GitHub reported the site address as http://, and some apps skip non-https preview images.

## v1.41.0 (build 68) - 2026-12-02

- Link previews. Every page now names its page and region in its title (e.g. "PAX Vault · F3 SacTown") and has a description and preview tags. Links pasted into messages and social apps show a large card instead of a plain title.
- The build makes the preview card (1200×630) from each region's logo, name and app name: the logo in a gold ring on the site's dark background, in the site's heading font. Other regions' links preview as their own.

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
