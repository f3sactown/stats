# Project rules

## Sheet columns

Use only these columns from the F3 SacTown Data Google Sheet. Ignore every other tab and column.

| Tab | Columns |
| --- | --- |
| Roster | F3 Name, Date Joined, Region, Date Named |
| Master Data | Post Date, AO Name, PAX Name, FNG, Post, Q, QSource (header "QSource"), Q QSource, DR Location, DR Verified |
| Sites | AO Name, Day, City, Q Source, Q Source Only, Retired, Challenge |
| Tower Data, and any tab a challenge names with `"tab"` | PAX Name, 1st F Events and the 1st F event columns (e.g. Gloom Beach Classic, Tahoe Triple Crown, Half Marathon), 3rd F Events and the 3rd F event columns, Y = attended |
| Previous region's sheet (`PREVIOUS_REGION` variable), its workout tab | Post Date, PAX Name |

Don't read, store in a snapshot, or display anything else from the sheet. There are no defaults in the code: the tab and column names come from the `TABS` / `COLUMNS` repository variables (`scripts/build.py`), which only let people name the header each of these fields maps to, not add new fields. Tower Data and Sites › Challenge were added for the Tower Challenge (PAX Vault); 3rd F Events and a tab per challenge were added for the 2027 challenge. Roster › Date Named and the previous region's sheet were added for F3versaries and the PAX Vault's Joined date. Master Data › DR Location and DR Verified were added for the Downrange page (`DOWNRANGE` variable); that page is the only thing that writes to the sheet, through the sheet's Apps Script web app (`scripts/downrange.gs`), and only into Post Date, AO Name, PAX Name, Post, Q, QSource, Q QSource and DR Location.

## Workflow

- After making changes: bump the version with `scripts/bump.sh` (fill in the CHANGELOG entry), commit, push, open a PR to `main`, and merge it.
