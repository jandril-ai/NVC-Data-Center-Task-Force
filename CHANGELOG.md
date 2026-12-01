# CHANGELOG - NoVA Chamber data center dashboard data package

Package version **2026.12.01-1** · generated 2026-12-01 10:30 ET from the "Change Log" tabs of both research workbooks plus auto-detected drift. Newest first. Generated file; do not edit (add entries with `tools/add_changelog_entry.py`).

**Claude Code: read this first on every refresh.** Handle every entry marked **ACTION NEEDED** that you have not handled before (track handled `entry_id`s, see PLAN.md "Refreshing the dashboard"). Entries marked *new* first appeared in this package.

## Action needed (2 total; 2 new in this package)

- *new* · **CL-20261201-PL04** (2026-12-01, policy, `policy/concluded`): Schema change - field added. Recently concluded cards: when last_action_date is present and differs from outcome_date, show "Last action: {last_action_date}" under the outcome date. Keep the export order (later of the two dates, newest first) instead of re-sorting on outcome_date.
- *new* · **CL-20261201-PK02** (2026-12-01, package, `changelog.json; CHANGELOG.md; manifest.json`): Schema change - file added. On every refresh read CHANGELOG.md (or data/changelog.json) first and handle entries with action_needed = true (see PLAN.md, "Refreshing the dashboard"). Optional: show a small "What changed" note sourced from changelog entries with module good_news/policy and change_type Notable content update.

## All entries


### 2026-12-01

- **CL-20261201-PL05** · policy · `workbook process (update_policy_tracker.py)` · Methodology change · *new*  
  Weekly policy update script now keeps/prunes Recently Concluded rows (183-day window) and sorts them by the later of Outcome date and Last action date.  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-PL04** · policy · `policy/concluded` · Schema change - field added · **ACTION NEEDED** · *new*  
  New optional field last_action_date (ISO date or null) on policy/concluded, from new workbook column "Last action date" in Recently Concluded. Used when a later order/filing changed an item after its outcome (record) date.  
  *Dashboard:* Recently concluded cards: when last_action_date is present and differs from outcome_date, show "Last action: {last_action_date}" under the outcome date. Keep the export order (later of the two dates, newest first) instead of re-sorting on outcome_date.  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-PL03** · policy · `policy/concluded (NOVA-LOC-PWC-C05)` · Data correction · *new*  
  PW Digital Gateway litigation dates split: outcome_date changed 2026-07-29 -> 2026-03-31 (Court of Appeals of Virginia opinion = record date); new last_action_date 2026-07-29 (later order cited in the county status report). Summary rewritten to give both dates.  
  *Dashboard:* None required; item re-sorts automatically (concluded is sorted by the later of last_action_date and outcome_date).  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-PL02** · policy · `policy/concluded (NOVA-ST-C11)` · Data correction · *new*  
  Removed an internal teammate-tracker cross-reference (a parenthetical name) from the NOVA-ST-C11 short summary. New text: "Enacted 2026 legislation on rates and large-load cost allocation and energy assistance pilots."  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-PL01** · policy · `policy/* (all policy files)` · Baseline · *new*  
  Baseline for dashboard package 1.x, policy module: tracker 64 active items, calendar 36 upcoming events, concluded 26, sources 96, calendar_archive 0. Field lists and filter vocabularies as documented in DATA_DICTIONARY.md on 2026-12-01.  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-PK03** · package · `source_workbooks/DataCenter_Community_Benefits_National.xlsx` · Data correction · *new*  
  The good-news workbook copy in data/source_workbooks/ is now sanitized like the policy copy: internal teammate-tracker names in README text are replaced with a generic reference. Data tabs are unchanged.  
  *Dashboard:* None; source_workbooks/ is reference only and is not deployed.  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-PK02** · package · `changelog.json; CHANGELOG.md; manifest.json` · Schema change - file added · **ACTION NEEDED** · *new*  
  Added the change log: data/changelog.json/.csv (both modules, newest first) and CHANGELOG.md at package root, generated from new "Change Log" tabs in both workbooks. manifest.json gains package_version, previous_package_version, released_at and a snapshot block (fields, field types, vocabularies, row counts, KPI values) that the exporter compares on each run to auto-log drift.  
  *Dashboard:* On every refresh read CHANGELOG.md (or data/changelog.json) first and handle entries with action_needed = true (see PLAN.md, "Refreshing the dashboard"). Optional: show a small "What changed" note sourced from changelog entries with module good_news/policy and change_type Notable content update.  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-PK01** · package · `kpi_cards.json; manifest.json; data/*` · Baseline · *new*  
  Baseline package release: 8 Northern Virginia KPI cards + 4 national context cards (config/kpi_cards.json), static JSON/CSV exports, manifest.json with vocabularies. First version delivered to Claude Code.  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-GN03** · good_news · `good_news/feed (categories)` · Removed category/status value · *new*  
  Normalized 19 feed rows (20 nonstandard labels) to the standard category list. Retired raw labels: "Tax Revenue (projected)" (14 rows -> Tax Revenue; all are Announced/In progress, so is_projection and impact_status still flag them), "Energy Affordability" -> Energy & Utilities, "Community Service" -> Community Grants, "Arts & Culture" -> Community Grants, "Jobs & Economic Impact" -> Jobs & Economy, "Public Services" dropped from one row already tagged Tax Revenue (its category_groups lose infrastructure_public). category_groups for all other rows unchanged.  
  *Dashboard:* None if filters use category_groups (as PLAN.md specifies). If any code lists raw categories, remove the six retired labels.  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-GN02** · good_news · `good_news/sources` · Data correction · *new*  
  Removed two malformed Source Log rows (workbook rows 166-167: "Meta - 5700000.0" with note text in the URL cell, "Amazon - 150000" with no URL). Their real sources (Meta Prineville/Sarpy PDFs, About Amazon news page) were already in the log. Export row count unchanged at 255 (they were previously dropped by the exporter). Cell hyperlinks in the Source Log URL column were re-aligned to their URL text after the row deletion (no URL values changed).  
  <sub>Goodie (research bot) (manual)</sub>
- **CL-20261201-GN01** · good_news · `good_news/* (all good-news files)` · Baseline · *new*  
  Baseline for dashboard package 1.x, good-news module: feed 277 stories (27 states + multi-state, 2008-2026), KPIs 81, 23 dataset files (DS1-DS13, N1-N9), sources 255. Field lists and vocabularies as documented in DATA_DICTIONARY.md on 2026-12-01.  
  <sub>Goodie (research bot) (manual)</sub>
