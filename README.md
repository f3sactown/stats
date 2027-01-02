# F3 Stats

A stats site for an F3 or FiA region, built straight from the region's Google Sheet: how the region is posting, every PAX's record, every AO's numbers, who should Q next, F3versaries, a yearly challenge and more. New workouts show up as soon as they're in the sheet.

**Live site (F3 SacTown):** https://stats.f3sactown.com/ — pages, left to right: [Gloom Report](https://stats.f3sactown.com/gloom-report.html), [PAX Vault](https://stats.f3sactown.com/pax-vault.html), [Challenge](https://stats.f3sactown.com/challenge.html) (when a challenge is set up), [Downrange](https://stats.f3sactown.com/downrange.html) (when set up), [Site Query](https://stats.f3sactown.com/site-query.html), [Q Wrangler](https://stats.f3sactown.com/q-wrangler.html), [Kotter Corner](https://stats.f3sactown.com/kotter-corner.html), [Heatmap](https://stats.f3sactown.com/heatmap.html), [Q-Source](https://stats.f3sactown.com/q-source.html) (F3 only), [F3versaries](https://stats.f3sactown.com/f3versaries.html), [Settings](https://stats.f3sactown.com/settings.html).

**Any region can run its own copy** for free, with its own sheet, name and logo and no code changes: follow the [step-by-step setup guide](https://docs.google.com/document/d/1jdB5HVCDNVoUohGFLp7zm7IBQ5k0Xa-jISRl3_vQQok/edit), or see [Run it for your region](#run-it-for-your-region).

Current version: see [`VERSION`](VERSION) and [`BUILD`](BUILD), or the footer of the page.

## Using it

- **Heatmap:** every workout as a grid, one row per AO and one column per Monday–Sunday week, each cell shaded by how many PAX posted. **8–15 PAX is the ideal range** and is ringed in gold; fewer PAX is lighter, more is darker. Tap any cell to see the Q and who posted.
- Pick any date range with the date picker (or step through months with ◀ ▶).
- Switch between Light, Dark and System (follows your device) at the bottom of the page. Your choice is remembered on that device.
- Link straight to a Heatmap range, e.g. `https://stats.f3sactown.com/#2026-10-01_2026-10-31` for October 2026 (older `#m202610` links still work).
- The line under the date picker shows **Last Updated · <latest post date>** once the live sheet has loaded. Until then, it says it's showing the copy saved in this browser. If the sheet can't be reached, a red warning says the page is showing the saved copy and when it was saved.

## Install as an app

The app is called **Stats** on the home screen and in the app drawer.

The site is an installable web app (`manifest.webmanifest`, set up like the Rocket app: root-based paths, `id` `/`, no service worker):

- **Android / desktop Chrome or Edge:** tap the **Install app** button in the footer. If the browser's install prompt is ready it opens straight away; otherwise the button shows the steps for that device (Android Chrome: **⋮ menu → Install and create shortcut → Install**; choosing *Create shortcut* instead makes a plain Chrome shortcut with a small icon). The button is hidden inside the installed app.
- **iPhone / iPad:** Share → **Add to Home Screen**.

It opens with a short logo animation (the logo springs in, a ring draws around it, red for F3 and vibrant teal for FiA (the theme's accent colour for other orgs), then it zooms into the app). It adapts to any region's logo: round badges fill the ring; square, wide or tall logos are sized so their corners stay inside the ring (with slightly rounded corners); dark artwork on a see-through background gets a white disc behind it so it shows on black; and if the logo link is broken, the org's initials (F3 / FiA) in a ring stand in, here and in the page header, so another region's logo never appears. Looking inside the logo needs it to be on this site, a `data:` link or a host that allows cross-site image reads; otherwise only its shape is used. It plays whenever the app is opened from its home-screen icon (installed app or shortcut) and when coming back after 10+ minutes away, not when moving between pages; calmer with reduced motion; preview it on any page by adding `?splash`, then the Gloom Report. The app icon is the region logo as solid, full-bleed icons with no transparency (the logo on black running to the edges): `icons/app-192.png`, `icons/app-512.png`, maskable `icons/app-maskable-*.png` (logo inside the central 80%) and `icons/apple-touch-icon.png`, listed in `manifest.webmanifest`. The manifest is always the real file, never generated in the browser (Android Chrome ignores generated ones and installs a shortcut-style app with a white-plated icon). For a different region, set `LOGO_URL` (see Run it for your region) and the build makes them from the logo. 

## Share (every page)

The **Share** button at the top right of every page shares a link to the page exactly as it's shown: the date range and comparison, plus the selected PAX and leaderboard tab on the PAX Vault, and the AO on Site Query. On a phone it opens the phone's share sheet; on a computer it copies the link. The page address always matches what's on screen (even when a choice came from an earlier visit), so a copied address works the same way. Theme colors and light/dark stay with each viewer.

### Link previews

When a link is pasted into a message or post, the app shows a preview card. Every page has a title with the page and region (e.g. "PAX Vault · F3 SacTown"), a one-line description, and a large image. The build makes that image (`icons/share-card.png`, 1200×630) from `LOGO_URL`, `ORG`, `REGION` and `APP_NAME`: the region's logo in a gold ring on the site's dark background, with its name. So every region's links preview as their own. The workflow looks up the site's address from GitHub Pages for the image link. Previews can't show the date range or PAX in a link, because apps read the page file, not the part of the address after `#`.

The card uses Barlow Condensed (`scripts/fonts/`, SIL Open Font License).

## Date picker (every page)

Every page uses the same date picker (`picker.js`): **◀ ▶** step back or forward (by month or year when a whole month or year is shown, otherwise by the length of the range), and the button opens presets (This month, Last month, Last 30 days, Last 90 days, This year, Last year, All time), a row of this year's quarters (**Q1–Q4**; quarters that haven't started are greyed out) and an exact start/end range. A quarter compares with the quarter before by default, ◀ ▶ step a quarter at a time (across years too, e.g. Q1 2026 → Q4 2025), and links keep it as e.g. `#2026-q2`.

Once the range differs from the page's default, a **↺ Reset** button next to the picker goes back to it.

Pages that show ▲/▼ changes (Gloom Report, Q-Source Matrix, Site Query) also have **Compare to**: the previous period (the default: same days last month, the month before, the prior N days…), the same dates last year, custom dates, or no comparison.

The choice is kept in the link and remembered in the browser, e.g. `gloom-report.html#last-month~ly` (last month vs the same dates last year), `#2026-09-01_2026-09-30~2026-08-01_2026-08-31` (September vs August), or `pax-vault.html#pax=Carter&range=this-year`. Older links (`#m202610`, `#p2026`, `&y=2025`) still work.

## Tap a card for details (every page)

Every summary card (and the numbers above the Heatmap) opens a detail panel when tapped: a plain description of what the number means, the number and its comparison, a bigger chart of it across the range, and the tables behind it. Close with ✕, Esc or a tap outside. The calculation stays in the card's ⓘ. For FiA regions the descriptions say "women" where F3 says "men".

- **Gloom Report:** see below.
- **PAX Vault:** Posts by AO and the PAX just above and below on the leaderboard; every Q; every AO visited; weeks by posts; Post % by month; the longest streaks; the latest posts; workout size by AO; every Q-Source session.
- **Site Query:** every workout by weekday; every Q and VQ at the AO; top PAX and biggest workouts; how often PAX posted; every FNG and how much they've posted since; workout sizes; every AO's share of the region; every first visit.
- **Q Wrangler:** workouts by AO and those with no Q; every Q; who posted but didn't Q; every VQ with the posts it took; coverage by AO; who's carrying the load.
- **Q-Source Matrix:** studies by AO and every study; top PAX; how much Q-Source the region got; every Q and PAX; biggest studies; who to invite; every first-timer.
- **Heatmap:** workouts and posts by AO; the ideal, under and over workouts by AO and every one of them.

## Download a picture of any section

Every card panel, the summary cards and the heatmap grid have a small download button (⤓) at the top right. It saves a PNG of the section as it's shown, in the current light or dark theme, at double resolution, with scrolling tables shown in full and a caption naming the page, PAX or AO, and date range. The picture-making library ([html-to-image](https://github.com/bubkoo/html-to-image)) loads from jsDelivr only the first time someone downloads.

## Gloom Report

`gloom-report.html` (the **Gloom Report** tab, formerly Insights) summarises any date range. Click the date button to pick a preset (This month, Last month, Last 30 days, Last 90 days, This year, Last year, All time) or enter an exact start and end date. It shows:

- Summary cards with % change against the comparison period and a mini trend line: 1st F Days, Total Workouts, Total Posts, Average Posts per Day, Unique Q's, Unique PAX, Regulars (PAX averaging at least one post a week in the range: 4+ in a month, 13+ in a quarter, 52+ in a year, at least 2), FNG, AO Count, Average Posts per PAX, Avg PAX per Workout, Ideal Attendance (share of workouts with 8–15 PAX).
- **Tap any summary card for details** (every page has these, see above): a panel with a plain description of what the number means, the number and its comparison, a bigger chart of it across the range, and the breakdown behind it, e.g. Total Posts by AO and the top PAX; Unique Q's with every Q and the VQs; Regulars with the PAX just short; FNG by AO; Ideal Attendance by workout size and AO. Close with ✕, Esc or a tap outside.
- **Post milestones** (above FNG's): who reached a multiple of 100 posts in the range (all posts on record count), and active PAX within 15 posts of their next one, with posts to go and a rough weeks guess.
- An ⓘ on every card and chart: hover or tap it to see which tab and columns it uses and how it's calculated.
- Posts per week (per month for all time), and a histogram of workout sizes with the 8–15 ideal and the 18 DRTF line marked.
- Average PAX by day of week, posts by AO city (from the Sites tab), and posts by each PAX's home region (from the Roster).
- Sortable AO table.
- Leaderboards: most posts, most Qs and longest streaks in the range (a Days / Weeks toggle, remembered in the browser; daily streaks count consecutive region workout days); tap a name to open that PAX in the PAX Vault.
- **Challenge** standings over the challenge's dates (with several running, buttons switch between them), most complete first, listing only PAX who have finished or can still finish in the days left (up to two workouts a day after the newest one in the sheet, each challenge site once each time it meets, Q-Source on the days a Q-Source site meets; a site that meets on the newest day but isn't in the sheet yet still counts; 1st F and 3rd F events don't rule anyone out). A "Show all PAX" checkbox adds the rest, dimmed and tagged "Out of time". Each row has Tower % with a bar, and a chip per goal (posts, sites, Qs, Q Source, Q Source Qs, 1st F and 3rd F events; only the goals the challenge has) that fills with progress and ticks when met. Goals wrap under the name, so nothing scrolls sideways on a phone. Top 15, then "Show all". Same maths as the PAX Vault (`tower.js`); downrange PAX and 2.0s are left out.
- FNG's (PAX marked as an FNG on a post in the period). Kotters and Q Kotters are on their own page, [Kotter Corner](#kotter-corner).

Link straight to a range with `#this-month`, `#last-month`, `#last-30`, `#last-90`, `#this-year`, `#last-year`, `#all`, or an exact range like `#2026-01-01_2026-03-31`. Totals compare against the matching earlier period: the same days last month or last year for the calendar presets, otherwise the same number of days just before.

## Site (Q)uery

`site-query.html` (the **Site Query** tab) is everything about one AO. Pick the AO (grouped by day; retired AOs at the end) and a date range (the shared picker, default All time). Link to an AO with `site-query.html?ao=The%20Rock`.

- Cards with % change and a mini trend line: Total Workouts, Unique Q's, Total Posts, Unique PAX, FNG, Average Posts per Day (posts ÷ workouts), Ideal Attendance, Share of Region (share of all posts), First Visits (first post at this AO on record).
- Attendance for the last 12 months, and one bar per workout in the range (heatmap colours, 8–15 band).
- Top posts, top Q's and FNG's.
- **Site regulars:** at least 1 post a month here in 3+ months over the last 90 days; **Site regulars' Q's:** the same PAX, fewest Qs here in the last 90 days first, with their last Q here (who's due to Q).
- **Its PAX also post at:** other AOs this AO's PAX attend; **Site Kotter:** 5+ posts here in 180 days but none for 21+ days.
- **All AOs compared** (sortable; tap one to open it; special events left out) and a searchable workout log.

## PAX Vault

`pax-vault.html` (the **PAX Vault** tab) is each PAX's full record. Find a PAX by name (or tap one in the leaderboards, here or on the Gloom Report) and pick All time, a year or a month:

- Profile tiles: home AO · region · Joined (their F3versary date, see F3versaries; else the Roster's Date Joined) · FNG AO and date (FNG column) · first post.
- Cards: posts (with rank), Q's (and Q rate), AOs visited, posts per week, Post % (posts ÷ region workout days since their first post), longest and current streak in days (consecutive region workout days with a post) or weeks, switched with a Days / Weeks toggle shared with the Gloom Report, last post, average workout size, and Q Source (sessions attended and led, from the QSource and Q QSource columns; separate from workouts).
- Attendance calendar (one square per day; darker with a number when they posted at 2+ workouts that day, Q days ringed in gold, a green dot on Q-Source days), posts per month, posts by weekday, workout buddies.
- Milestones (1st, 25, 50, 100… posts; 1st, 10, 25… Qs) with the AO and date reached, and the next one to go.
- **Challenge** progress (with several running, buttons switch between them): posts, every challenge site 3 times or Q'd (Sites › Challenge = Y), Qs, Q Source posts and Qs, and qualifying 1st F and 3rd F events (Tower Data tab), whichever goals the challenge has, with a bar per goal and a chip per challenge site showing visits. Tap the panel (or Full details →) to open it on the Challenge page.
- **Where they've posted:** a tile for every AO the PAX posted at in the period, shaded by visits (darkest = most), with visits, share of their posts, Qs there and the latest visit; active AOs they haven't been to show dashed with 0, and a bar counts active AOs visited. Tap a tile for every visit there, with dates, PAX count and who Q'd.
- **Where they've Q'd:** every active AO (Sites tab, not retired or Q-Source only), filled in where the PAX has Q'd with the count and last Q date, outlined where they haven't yet; all time. Tap a tile for every Q there, with dates and co-Qs.
- Q Source sessions, special events (AO names with a year or CSAUP), Q history and a full workout log (its count matches the Posts card).
- **Leaderboards** (formerly Region tables): each tab shows the top 10 and, below a gap ("⋯ 137 more PAX ⋯"), the selected PAX's own row highlighted with their rank and 2 PAX either side, e.g. "Bam Bam: #150 of 299". The selected PAX is always ranked even if a checkbox would hide them, a note says when they aren't on a list (e.g. Kotter), and **Show all** lists everyone. Tabs, matching the F3 South Fork tools: **All PAX** (posts, Q, 1st post, Post %, Daily Streak, Q ratio), **Kotter** (last post 14–364 days ago), **Q Kotter** (last Q 30–364 days ago), **Q Source** (from the QSource and Q QSource columns), **AOs** (different AOs each PAX posted at; pick a month for "this month's AOs") and **Tower Challenge** (everyone's progress, ranked). Checkboxes above the region tables choose whether to include downrange PAX (a region in parentheses, e.g. Raid (Delta)) and 2.0s; both unchecked by default and remembered in the browser. Kotter and Q Kotter list the longest-gone first. Their **Export list** button copies or downloads the list, either formatted as `| @Name | Days Since |` rows or as plain `@Name @Name …`.

The challenge (name, dates and goals) comes from the optional `CHALLENGE` repository variable; without it these sections are hidden. Tower % = everything done, with each goal capped at its target, ÷ everything required, which ranks PAX the same way as the F3 South Fork tools.

Link straight to a PAX with `pax-vault.html#pax=Name` (add `&range=this-year`, `&range=2026-01-01_2026-12-31`, …).

## Challenge

`challenge.html` (the **Challenge** tab, shown only when the `CHALLENGE` variable is set) has every detail of the current challenge. There's no date range: the challenge sets the dates.

- **Several challenges:** the current ones are at the top, with buttons to switch between them and any coming up. When nothing is running, the last one that ended stays on top.
- **Prior challenges** (at the bottom): each ended challenge's dates, goals, how many took part and finished, and who finished. **See full results** opens the whole page for it.

- **The challenge:** its goals, the days left (with how much of it has gone) and the region at a glance: PAX in the running, how many are complete or at 75%+, and the average.
- **One PAX** (find them by name, tap a name in the standings, or tap the Tower Challenge panel in their PAX Vault): rank, goals met, the challenge % with a bar, and a card per goal with what's left, the pace needed each week and whether they're on pace. Tap a goal for every post, Q, Q-Source session or event that counts.
- **Challenge sites:** a tile per site (with its day and city) showing visits out of the number needed (and Qs there, when a Q completes a site); tap one for each visit.
- **Posts by month** against the even pace for the posts goal, and the **1st F events** and **3rd F events** with the ones they attended ticked.
- **Standings:** everyone who posted during the challenge, most complete first (downrange PAX and 2.0s left out); tap a name to see their progress.
- **Who can still finish:** the same standings graphic as the Gloom Report (Tower % bar and a chip per goal), listing only PAX who have finished or can still finish, with a "Show all PAX" checkbox; the picked PAX is highlighted and tapping a row picks that PAX.

Link straight to a PAX with `challenge.html#pax=Name`, or to another challenge with `&ch=tower-challenge-2026` (its name and year). Tapping a PAX's row in the Gloom Report's Tower Challenge standings opens here too.

## Downrange

`downrange.html` (the **Downrange** tab, shown only when the `DOWNRANGE` variable is set) lets a PAX log a post, Q, Q-Source or Q-Source Q at another region:

- Optional `start` in `DOWNRANGE` (e.g. `"start": "2027-01-01"`): entries can't be dated before it, and until that day the form is locked with a note saying when downrange entries start (the name box still works, so PAX can see their list).
- Every field is required: their F3 name (picked from the list), the date (today or earlier, never in the future), the location (region and AO) and at least one of **Posted**, **Q'd**, **Attended Q-Source** and **Q'd Q-Source** (none are ticked to start; Q'd ticks Posted along with it). An entry that's already in the sheet for that date can't be sent twice.
- Submitting adds a row to the workout tab with the AO set to `DOWNRANGE`'s `ao` (e.g. "Downrange"), the date, the PAX, Post / Q and the DR Location, plus a second row for Q-Source (QSource / Q QSource), in the same format as every other row.
- It then asks the PAX to email the group photo to `DOWNRANGE`'s `email`, with a button that writes the email (subject "Downrange - Name - date").
- Below the form, and on the PAX Vault: every downrange entry for the PAX and whether it's **verified** (DR Verified = Yes or True).

Only verified entries count, and only toward the PAX's own numbers: PAX Vault posts, Qs, Q Source and leaderboards, and the challenge (Challenge page, Vault, Gloom Report standings). The region's own numbers (workouts, AOs, heatmap, Site Query) leave downrange out.

### Turn it on

1. In the Google Sheet: **Extensions › Apps Script**, paste `scripts/downrange.gs`, save, then **Deploy › New deployment › Web app**, Execute as **Me**, access **Anyone**. Copy the web app link.
2. Add `drLocation` and `drVerified` to `COLUMNS` › `master` (e.g. `"drLocation": "DR Location", "drVerified": "DR Verified"`).
3. Add the `DOWNRANGE` variable, e.g. `{"url": "https://script.google.com/macros/s/…/exec", "email": "contact@f3sactown.com", "ao": "Downrange", "start": "2027-01-01"}` (`start` is optional), and run the deploy workflow.

## Q-Source Matrix

Only for F3 regions: with `ORG` = `FiA` the page is hidden (no tab; its address opens the Gloom Report), along with every other Q-Source item on the site.

`q-source.html` (the **Q-Source** tab) covers Q-Source studies, from the workout data's **QSource** (attended) and **Q QSource** (led) columns. A study is one AO on one date. Pick a date range with the same picker as the other pages; it starts on this month compared with the same dates last year.

- Cards with % change and a mini trend line: Total Studies, AO Count, Total Posts, Avg Post Per PAX (Q-Source posts ÷ everyone who posted anywhere in the range), Unique Qs, Unique PAX, Avg PAX per Study, Reach (share of active PAX who came to a study), First-timers.
- Study attendance (one bar per study), attendance by day of week, by AO, and milestones (1, 10, 25, 50… Q-Source posts).
- Top Q-Source posts and Q's.
- **Q-Source and workouts:** workout posts, Qs and Q rate for PAX who came to Q-Source vs those who didn't.
- **Regulars:** at least 1 post a month in 6+ months over the last 180 days.
- **Ready to lead:** 10+ Q-Source posts and no Q-Source Qs yet.
- **Q-Source Kotter:** 5+ Q-Source posts, last one 30–364 days ago, with the same Export list as the PAX Vault.
- Study log with search.

## Q Wrangler

`q-wrangler.html` (the **Q Wrangler** tab) is for finding who should Q next, modeled on the Q Wrangler page of the region's Data Studio report.

- **Totals for the date range** (with Compare to): Total Workouts, Unique Q's, Unique PAX, **VQs** (PAX whose first Q was in the range), **Q Coverage** (share of PAX who posted that also Q'd) and **Workouts per Q** (higher = fewer PAX carrying more).
- **Top Q's** in the range.
- **Who should Q next** (everything on record; top 10, then Show all; names open the PAX Vault; an "active" tag = a post in the last 30 days):
    - **Future VQ's**: more than 10 posts, no Q yet (active first).
    - **Q More!**: 1–9 Qs (fewest Qs first, then most posts).
    - **New Guys** ("New Women" for FiA): fewer than 10 posts, awaiting their VQ.
    - **Veteran Q's**: 10+ Qs, to help mentor.
    - **Due for a Q**: active PAX with 15+ posts since their last Q.
    - **Never Q'd their home AO**: 10+ posts at their most-visited AO, never led it.
    - **Q-Source, ready for a VQ** (F3 only): 3+ Q-Source sessions, no workout Q yet.
- **Spreading the load** (the date range): **Carrying the load** (most Qs and their share of workouts) and **AOs leaning on one Q** (AOs with 4+ workouts by the top Q's share; 40%+ highlighted).
- Checkboxes include downrange PAX and 2.0s (off by default, remembered).

## Kotter Corner

`kotter-corner.html` (the **Kotter Corner** tab) is for reaching PAX who've gone quiet. There's no date range: it's always as of the latest workout in the sheet (Q Kotters count to today). Downrange PAX are left out.

- **Cards** (tap for details and the last 12 months): Kotters, Starting to Slip, Welcomed Back (last 4 weeks), Comeback Rate (share of 3-week lapses that ended with a post within 26 weeks), Posts Missed per Week (the Kotters' old pace, added up) and Q Kotters.
- **Kotters:** regulars with 10+ posts whose last post was 3–26 weeks ago, with how long they've been gone, their old pace, home AO, and "Who knows him": the PAX still posting who shared the most workouts with them. Tap a heading to sort.
- **Starting to slip:** the same regulars at 14–20 days. **FNGs to follow up:** FNGs from the last 90 days with 3 posts or fewer and none in 2 weeks.
- **Q Kotters:** PAX who have Q'd but not for 30 to 364 days, as on the PAX Vault's Q Kotter tab (downrange and 2.0s left out), with an "active" tag for those who posted in the last 30 days.
- **Charts:** went quiet vs came back by month, the odds of a comeback by weeks gone, Kotters over time, how long they've been gone, how many posts they had, and Kotters by home AO. **Welcome back!** lists the last 4 weeks' comebacks.

## F3versaries

`f3versaries.html` (the **F3versaries** tab; **FiAversaries** when `ORG` is FiA) lists each PAX's yearly anniversary of their first workout. Their start date is the earliest of: their first post in the previous region's sheet (`PREVIOUS_REGION`, when set), their Date Named on the Roster, and their first post here if they were marked FNG on it. PAX with none of these (posting before the data starts, no Date Named) aren't listed. The same date is their **Joined** date in the PAX Vault. A first post on February 29 is celebrated on February 28 in other years.

- Date picker in look-ahead mode: **Next 30 days**, **This month** (the whole month), Next month, Last month, This year (the whole year), Last year, All time, Q1–Q4; ▶ steps up to a year ahead.
- A banner for anyone celebrating today, whatever the range.
- A table by date: the PAX (tap for their PAX Vault), which anniversary (1st, 2nd…), when they started and where that date comes from (FNG at an AO, Date Named, or the previous region), their posts and their last post. Today's rows are highlighted.
- **Copy list** copies `@Name: 1st (Dec 12)` lines, ready to paste into a group chat.

## Settings page

`settings.html` (the **Settings** tab):

- **Theme colors** (saved on the device, like Light/Dark): everyday palettes Blue, Green, Teal, Purple, Crimson, Orange and Slate, and holiday palettes New Year 🎉🥂🎆🕛✨, Valentine's 💘❤️🌹💌💝, St. Patrick's ☘️🍀🌈💰🎩, Easter 🐣🐰🥚🌷🧺, Fourth of July 🎆🇺🇸🎇🦅🌭, Halloween 🎃👻🦇🕷️🍬, Thanksgiving 🦃🥧🍂🌽🏈 and Christmas 🎄🎅🎁⛄❄️ (while that palette is on, the first one sits on each side of the region name and every card title gets one, cycling through the rest). Each swatch previews the heatmap shades, the ideal ring and the 8 chart bar colors. **Automatic holiday colors** switches to the holiday palette around each holiday (Easter's date is worked out each year) and back afterwards. Each palette recolors the heatmap shades, charts, buttons and the "ideal" ring, and gives chart bars a set of 8 colours that each bar cycles through (shades and neighbouring hues for everyday palettes, a festive mix for holidays), in light and dark mode, with every cell's text kept readable. Palettes are generated by `scripts/palettes.py` into `palettes.css`; `palette.js` applies the choice before the page draws.
- **Site setup** (bottom, collapsed until tapped; for whoever runs the site, for troubleshooting; read only): everything the site was published with, each labelled with the GitHub repository variable it comes from: ORG, REGION, WEBSITE, LOGO_URL, LIGHT_THEME_LOGO, APP_NAME, SHEET, TABS, COLUMNS (by tab), CHALLENGE, DOWNRANGE and PREVIOUS_REGION ("not set" hides that feature). Changing them means editing the variables and running the deploy workflow; nothing can be overridden on one device.

## Where the data comes from

Every page reads the region's Google Sheet (`SHEET`) each time it loads, so new workouts appear on their own. The sheet must stay shared as "Anyone with the link can view." The tab and column names come from the `TABS` and `COLUMNS` variables; the table below uses SacTown's.

Only these sheet columns are used; everything else in the sheet is ignored:

| Tab | Columns |
| --- | --- |
| Master Data | Post Date, AO Name, PAX Name, FNG, Post, Q, QSource, Q QSource, DR Location and DR Verified (with `DOWNRANGE`) |
| Sites | AO Name, Day, City, Q Source, Q Source Only, Retired, Challenge |
| Tower Data (or the tab a challenge names) | PAX Name, 1st F Events and one column per qualifying 1st F event, then 3rd F Events and one column per qualifying 3rd F event (Y = attended) |
| Roster | F3 Name, Date Joined, Region, Date Named (optional) |
| Previous region's sheet (`PREVIOUS_REGION`, optional) | Master Data: Post Date, PAX Name |

Counting rules:

- A PAX who joined F3 before their FNG post here (Date Named or a previous-region post is earlier) isn't counted as an FNG here: that PAX's FNG mark is ignored everywhere (Vault, Gloom Report and Site Query FNGs).

- "Site Closed (Archived)" in the PAX column marks a closed workout: it is never counted as a PAX, a workout or a Q-Source attendee.
- Retired PAX (names marked "(Retired)") are hidden everywhere: they never appear in a list, table, search or export and aren't counted per person (unique PAX, leaderboards, Qs…). Each workout's headcount still includes them.

- Only rows with a `1` in the **Post** column count. Q-Source rows (McKinley's QSource column, and the Q-Source AO) are excluded, as are AOs marked **Q Source Only** on the Sites tab.
- A PAX listed twice at the same workout counts once.
- Dates can be written 7/22/2026, 7/22/26 or 2026-07-22. An AO is retired on the Sites tab when its Retired column says Yes / TRUE / 1 or holds a date.
- "Site Closed (Archived)" placeholder rows are ignored.
- AOs with a year or CSAUP in the name (e.g. `2026 QvQ Inter-Regional Championship`) are grouped as events.

No workout data ships with the site. Each browser keeps its own copy of the last live data (in `localStorage`), shows it straight away on the next visit while the sheet loads, then swaps in the live data and saves it again. Only the parsed fields the site uses are saved, never the raw sheet. The copy is kept per sheet and tab, so switching sheets never shows another region's data. On a first visit with no saved copy, the page waits for the sheet.

If live data stops loading, check that the sheet is still shared as Anyone with the link and that `SHEET` is right (Settings › Site setup shows the link in use). Pages also read the **Sites** and **Roster** tabs, **Tower Data** with `CHALLENGE` and the previous region's sheet with `PREVIOUS_REGION`. If Sites can't be read, the copy saved in the browser is used, if there is one; if the Roster can't be read, the Gloom Report's FNG's fall back to each PAX's first post and the home-region chart is hidden.

## Hosting

GitHub Pages serves the site at the custom domain `stats.f3sactown.com` (set in **Settings → Pages → Custom domain**).

The site is published by the deploy workflow (`.github/workflows/pages.yml`, with **Settings → Pages → Source: GitHub Actions**). On every push to `main`, and whenever it's run by hand, it runs `scripts/build.py` with the repository variables below and publishes the result. The code itself has **no region settings and no defaults**: `site-config.js` in the repo is empty, so a copy served straight from the repo (or a build with a variable missing) shows a "This site isn't set up yet" page listing what to set, instead of the stats.

## Run it for your region

No code changes needed. Everything region-specific comes from **repository variables**.

**Step-by-step guide:** [Set Up Your Region's Stats Site](https://docs.google.com/document/d/1jdB5HVCDNVoUohGFLp7zm7IBQ5k0Xa-jISRl3_vQQok/edit) walks through every step below, with values ready to copy and paste. The short version:

1. **Fork** this repository. Your copy can pick up later improvements with GitHub's **Sync fork** button.
2. Share your Google Sheet as **Anyone with the link → Viewer**. It needs the tabs and columns listed in `CLAUDE.md`; the names can differ.
3. In your fork: **Settings → Secrets and variables → Actions → Variables tab → New repository variable**, once for each. All are required except `LIGHT_THEME_LOGO`, `CHALLENGE`, `PREVIOUS_REGION`, `DOWNRANGE` and `AUTO_SYNC` (with `LIGHT_THEME_LOGO` set, `LOGO_URL` can be left out too).

   | Variable | What | Example |
   | --- | --- | --- |
   | `SHEET` | Google Sheet link or ID | `https://docs.google.com/spreadsheets/d/…/edit` |
   | `ORG` | `F3` or `FiA`. FiA regions don't use Q-Source, so nothing Q-Source shows: no Q-Source Matrix (no tab; its address goes to the Gloom Report), no Q Source card, list, calendar dots or leaderboard tab on the PAX Vault, no Q-Source challenge goals, and no mention in notes or explanations. The Q-Source columns and the `qsource` / `qsourceQs` challenge goals are optional for FiA | `F3` |
   | `REGION` | Region name, without F3 / FiA | `SacTown` |
   | `LOGO_URL` | Logo image: a full `https://` link, or an image file in the repo (e.g. `logos/my-logo.png`). The build makes the page logo, favicon and home-screen app icons from it. | `https://…/logo.png` |
   | `LIGHT_THEME_LOGO` | Optional. The logo shown in light mode, set the same way as `LOGO_URL`; `LOGO_URL` then shows in dark mode. With only one of the two set, it's used everywhere (light and dark mode, icons and link previews). The favicon, app icons and link previews always use `LOGO_URL` when it's set. | `logos/my-logo-light.png` |
   | `WEBSITE` | Where the logo links to | `https://example.com/` |
   | `APP_NAME` | Name under the home-screen icon | `Stats` |
   | `TABS` | Every tab name, as JSON: `master`, `sites`, `roster` (and `tower` with a `CHALLENGE` that has event goals, `previous` with `PREVIOUS_REGION`) | `{"master": "Master Data", "sites": "Sites", "roster": "Roster", "tower": "Tower Data"}` |
   | `COLUMNS` | Every column header, as JSON by tab then field. Fields: `master` date, ao, pax, fng, post, q, qsource, qqsource (and drLocation, drVerified with `DOWNRANGE`); `sites` ao, day, city, qsource, qsourceOnly, retired (and challenge with `CHALLENGE`); `roster` name, joined, region, named (optional: Date Named); `tower` name, events, events3 (with a `CHALLENGE` that has `events` or `events3` goals); `previous` date, pax (with `PREVIOUS_REGION`) | `{"master": {"date": "Post Date", "ao": "AO Name", …}, "sites": {…}, "roster": {…}}` |
   | `CHALLENGE` | Optional. A challenge's name, dates and goals, or a list of several: see [Set up a challenge](#set-up-a-challenge). Leave it out and the challenge sections (Challenge page, Gloom Report standings, PAX Vault progress card and table) are hidden, and the Tower Data tab isn't read. | `{"name": "Tower Challenge", "year": 2026, "posts": 150, "siteVisits": 3, "qs": 15, "qsourceQs": 1, "qsource": 20, "events": 1}` |
   | `PREVIOUS_REGION` | Optional. The Google Sheet link (or ID) of the region PAX came from, shared as Anyone with the link. A PAX's first post there becomes their F3versary and PAX Vault Joined date (if earlier than their Date Named or FNG post here). Needs `TABS` `previous` (its workout tab) and `COLUMNS` `previous` (`date`, `pax`). | `https://docs.google.com/spreadsheets/d/…/edit` |
   | `DOWNRANGE` | Optional. Turns on the Downrange page: `url` (the sheet's Apps Script web app, from `scripts/downrange.gs`), `email` (where PAX send the group photo) and `ao` (the AO name written, e.g. Downrange), and optionally `start` (no entries dated before it; until that day the form is locked with a note saying when it starts). Needs `COLUMNS` `master` `drLocation` and `drVerified`, and the Apps Script set up as in [Downrange › Turn it on](#turn-it-on). | `{"url": "https://script.google.com/macros/s/…/exec", "email": "contact@example.com", "ao": "Downrange", "start": "2027-01-01"}` |
   | `AUTO_SYNC` | Optional. `off` stops the nightly update from the original (see Staying up to date) | `off` |

   `TABS` and `COLUMNS` can only name the fields the site already reads. A missing or wrong variable doesn't stop the build: the site is published with the explanation page, and the build log lists the same problems as warnings.
4. **Settings → Pages → Source: GitHub Actions.** Add a custom domain there too if you have one; the `CNAME` file isn't used with the workflow.
5. **Actions tab → Deploy to GitHub Pages → Run workflow.** Run it again whenever you change a variable.

**Staying up to date:** forks get the original's changes through a nightly workflow (`.github/workflows/sync-fork.yml`, "Sync from the original"). It does what the **Sync fork** button does, then republishes the site with the fork's own variables. It never runs in the original repository. If a sync can't be done automatically (the original changed a workflow file, or the fork's own code edits clash), the run fails and GitHub emails the owner to click **Sync fork → Update branch** once. Turn it off with the variable `AUTO_SYNC` = `off`. If GitHub shows the workflow as disabled in the Actions tab (it can for new forks, or after 60 days without activity), click **Enable workflow**.

Variables, not secrets: the sheet has to be readable by anyone with the link for the site to load it, so none of this is private, and variables can be read back and edited in GitHub.

The Settings page shows the values the site was published with, read only.

Try a build locally: set the variables in the shell (e.g. `REGION="Rose City" ORG=FiA …`), run `python3 scripts/build.py`, then serve `_site/` (needs Python 3 with Pillow, and Node).

### Set up a challenge

`CHALLENGE` is either one challenge, `{…}`, or a list, `[{…}, {…}]`, for several at once or to keep prior years' results. Each needs a `name`, its dates and at least one goal. Everything else is optional, and a goal you leave out isn't part of the challenge.

| Key | What |
| --- | --- |
| `name` | e.g. `"Tower Challenge"`; its % is then called "Tower %" |
| `year` | Runs January 1 – December 31 of that year |
| `start`, `end` | Exact dates instead of a year, e.g. `"2027-03-01"`, `"2027-05-31"`. With no `end`, it runs to December 31 |
| `posts` | Posts needed |
| `siteVisits` | Visits needed at every challenge site |
| `siteQs` | Qs at a site that complete it *instead of* the visits, e.g. `1`: each site is done with either, in any mix. Without `siteVisits`, every site must be Q'd |
| `qs` | Qs needed |
| `qsource`, `qsourceQs` | Q-Source posts and Q-Source Qs needed (F3 only) |
| `events`, `events3` | Qualifying 1st F and 3rd F events needed |
| `tab` | The sheet tab with this challenge's events, if it isn't `TABS` `tower`. A tab per year keeps last year's events |
| `sites` | This challenge's sites, e.g. `["The Rock", "The River"]`. Without it, sites marked Challenge = Y on the Sites tab. List them for a challenge that's over, so changing the Y's doesn't change its results |

**Events tab:** `PAX Name`, then `1st F Events` followed by a column for each 1st F event, then `3rd F Events` followed by a column for each 3rd F event, with a Y for each PAX who attended. The order matters: an event counts toward the column before it. The two count columns can be a formula, a number, or blank (the Y's are then counted). For 3rd F, add `"events3": "3rd F Events"` to `COLUMNS` `tower`.

Two years together, the new one counting a site as done with 3 visits or a Q and adding a 3rd F event:

```json
[
  {"name": "Tower Challenge", "year": 2027, "posts": 150, "siteVisits": 3, "siteQs": 1, "qs": 15,
   "qsourceQs": 1, "qsource": 20, "events": 1, "events3": 1, "tab": "Tower Data 2027"},
  {"name": "Tower Challenge", "year": 2026, "posts": 150, "siteVisits": 3, "qs": 15,
   "qsourceQs": 1, "qsource": 20, "events": 1}
]
```

Challenges move by themselves: one shows as coming up before its start, on top while it runs, and under Prior challenges once it's over.

## Versioning

The project uses a version number (`MAJOR.MINOR.PATCH` in `VERSION`) plus a build number (`BUILD`) that goes up by one with every release.

| Change | Command |
| --- | --- |
| Any update (build +1 only) | `scripts/bump.sh` |
| Fix | `scripts/bump.sh patch` |
| New feature | `scripts/bump.sh minor` |
| Breaking or major redesign | `scripts/bump.sh major` |

The script updates `VERSION`, `BUILD`, the version shown on the page, and adds a heading to [`CHANGELOG.md`](CHANGELOG.md) for you to fill in. Then commit and push.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Site root: opens the Gloom Report (links with a date after `#` open the Heatmap) |
| `heatmap.html` | Heatmap page |
| `gloom-report.html`, `insights.js` | Gloom Report page (formerly Insights): KPIs, trends, workout-size histogram, AO table, leaderboards, FNG's, regulars gone quiet |
| `site-query.html`, `aoquery.js` | Site (Q)uery page: one AO's numbers |
| `tower.js` | Challenge progress, shared by the Gloom Report, PAX Vault and Challenge page |
| `downrange.html`, `downrange.js` | Downrange page: log a post, Q or Q-Source at another region |
| `scripts/downrange.gs` | The Google Sheet's Apps Script web app that writes Downrange entries |
| `challenge.html`, `challenge.js` | Challenge page: current and prior challenges, one PAX's progress and the standings |
| `pax-vault.html`, `vault.js` | PAX Vault page: one PAX's record and the leaderboards |
| `charts.css` | Shared card, chart and table styles |
| `q-source.html`, `qsource.js` | Q-Source Matrix page |
| `manifest.webmanifest` | Installable app: name, icons and start page |
| `sw.js` | Retired service worker: removes the one earlier versions installed, then itself |
| `picker.js` | Shared date picker (every page) |
| `insights.html`, `vault.html`, `aoquery.html`, `qsource.html` | Old addresses: forward to the new pages, keeping the link details |
| `settings.html`, `settings.js` | Settings page: theme colors and the settings the site was published with |
| `palette.js`, `palettes.css`, `scripts/palettes.py` | Theme colors: palette list and holiday dates, generated colours, generator |
| `site-config.js` | Empty in the repo (no defaults); the build fills it in from the repository variables |
| `config.js` | Checks the settings (what's required and missing), merges settings saved on one device; column descriptions |
| `logos/f3-sactown.png` | SacTown's logo, used through `LOGO_URL` (other regions can delete it) |
| `q-wrangler.html`, `wrangler.js` | Q Wrangler page |
| `kotter-corner.html`, `kotter.js` | Kotter Corner page |
| `f3versaries.html`, `versaries.js` | F3versaries / FiAversaries page |
| `scripts/fonts/` | Barlow Condensed (OFL), used by the build for the link-preview card |
| `.github/workflows/sync-fork.yml` | Nightly auto-sync for forks: pulls in the original's changes and republishes |
| `scripts/build.py`, `.github/workflows/pages.yml` | Builds the site from the repository variables and publishes it to GitHub Pages (see Run it for your region) |
| `data.js` | Shared data layer: sheet links, parsing, counting rules and the browser's saved copy of the last live data |
| `site.css`, `site.js` | Shared colours (light and dark), layout, page tabs, branding, footer, theme switch, ⓘ tooltips and version number |
| `VERSION`, `BUILD` | Current version and build number |
| `CHANGELOG.md` | What changed in each build |
| `scripts/bump.sh` | Bumps the version and build number |
| `favicon.ico`, `icons/` | Site icons for browser tabs, home screens and link previews (SacTown's in the repo; the build makes each region's from its logo) |
| `CNAME` | Custom domain for GitHub Pages (`stats.f3sactown.com`) |
