# Data Centers in Northern Virginia: dashboard

A static web page for the Northern Virginia Chamber with two modules:

- **Good News**: 8 Northern Virginia KPI cards + 4 national ones, trend charts, a table of every figure, and a filterable feed of community-impact stories (Northern Virginia first, all U.S. on a toggle).
- **Policy Watch**: every active federal, state, local and utility/grid action affecting data centers in the Chamber's 8 jurisdictions, with upcoming hearings, votes and deadlines, and a "Recently concluded" tab.

No build step and no backend. Plain HTML, CSS and JavaScript read the weekly JSON export in `data/` when the page loads, so **a data update never needs a code change or a redeploy of the page code**.

```
index.html          page shell (static text: headings, methodology copy)
styles.css          all styling; NVC colours and fonts are tokens at the top (:root)
site.config.js      settings and text tokens (the only file the Chamber should need to edit)
app.js              data loading, tabs, filters, stories, policy timeline, calendar
charts.js           the 6 charts (plain SVG/HTML, no chart library) + shared helpers
data/               weekly export from the research workbooks (do not edit by hand)
data_sync.json      which changelog "ACTION NEEDED" entries the code already handles
scripts/check_data.py   schema smoke test (run in CI before every publish)
scripts/update_data.py  drop in a new weekly package zip
embed-snippet.html  iframe + auto-height snippet for the Chamber's CMS
.github/workflows/deploy.yml  check data, then publish to GitHub Pages
```

## How the page stays current (no work for the Chamber)

1. The site lives in a GitHub repository and is served by **GitHub Pages** (free, HTTPS).
2. The Chamber embeds it **once** (see below). From then on, their page shows whatever is in the repo.
3. Each Monday, after the research export runs:
   ```bash
   python3 scripts/update_data.py /path/to/NoVA_Chamber_DC_Dashboard_Package.zip
   git add -A && git commit -m "Data update" && git push
   ```
4. The GitHub Action runs `scripts/check_data.py`. If the export is broken, the publish stops and the live site keeps last week's data. Otherwise the site is live within a minute or two.

`update_data.py` also reads the package's `CHANGELOG.md`. If an entry says **ACTION NEEDED** (e.g. a new field or a new status group) and it isn't recorded in `data_sync.json`, the script stops and prints what to change. Make the change, then re-run with `--handled <entry_id>`.

Step 3 can be automated later (e.g. the research box pushes the new `data/` folder to the repo with a deploy key), so nobody has to run it by hand.

## Embedding on the Chamber site

Live site: https://jandril-ai.github.io/NVC-Data-Center-Task-Force/

Paste `embed-snippet.html` into an HTML block in the Chamber's CMS (the address is already filled in). The page:

- hides its own big header in `?embed=1` mode (the tabs stay);
- posts its height to the parent so the iframe grows and shrinks with the content;
- can open on one module: `?view=goodnews` or `?view=policy` (so the two modules can sit on separate Chamber pages).

Or point a subdomain (e.g. `datacenters.nvcbusiness.org`) at the GitHub Pages site and link to it.

## Settings (`site.config.js`)

| Setting | Default | What it does |
|---|---|---|
| `DATA_BASE_URL` | `"data"` | Where the JSON export lives. Change it to host the data elsewhere (that host must allow CORS). |
| `SHOW_POTENTIAL_IMPACT` | `false` | Shows the analyst's "Restrictive / Supportive / Mixed / Neutral" label on policy items. Off, so the tracker stays neutral. |
| `DEFAULT_FEED_REGION` | `"nova"` | Stories open on Northern Virginia (`"nova"`) or all U.S. (`"all"`). |
| `STALE_AFTER_DAYS` | `14` | Adds "weekly update pending" next to "Data last updated" if the export is older than this. |
| Text tokens | | `PAGE_TITLE`, `INTRO_COPY`, `FEED_HEADING`, `POLICY_HEADING`, `CONTACT_EMAIL`, `LEGAL_NOTICE`, `TASK_FORCE_CREDIT`, `CHAMBER_NAME`, `CHAMBER_URL`, `SOCIAL`. Empty ones are not shown. |

## Branding

Follows the **NVC Brand Guidelines 2026**. Colours live at the top of `styles.css`:
navy `#1a2067`, blue `#046490`, silver `#c4cdd3`, with accents cyan `#00c8c8`, gold `#b8860b` and burgundy `#800020`; body text `#45464a`.
Cyan and gold are used only for rules, shapes and badges with dark text, because they are too light for text on white.
Fonts: Montserrat (headings) and Open Sans (text), from Google Fonts.
Level and status badge colours are tokens too (`--level-*`, `--status-*`). Every badge also shows its text, so meaning never depends on colour alone.

The logo files are in `assets/`: `nvc-logo-knockout.png` (white, for the navy header and footer) and `nvc-logo.png` (full colour, used when printing).
Footer social links come from `SOCIAL` in `site.config.js`.
Times are shown with lowercase am/pm ("4:00 pm ET"), per the guidelines.

## Shareable links

Filters are kept in the URL, so a filtered view can be shared:
`?region=all&state=TX&cat=education_workforce` (stories) · `?view=policy&jur=loudoun&level=local&comment=1` (policy) · `#item-NOVA-LOC-LDN-001` (one policy item).

## Running locally

```bash
python3 -m http.server 8000
```
Then open http://localhost:8000. (Opening `index.html` directly from disk won't load the data; browsers block that.)

## Checks

```bash
python3 scripts/check_data.py data
```
Validates required files and fields, and flags vocabulary values that need a new colour token.
