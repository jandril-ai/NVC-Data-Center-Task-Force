# DATA DICTIONARY - NoVA Chamber Data Center Dashboard data package

Generated 2026-12-01T10:30:54-05:00 (America/New_York) by `tools/export_dashboard_data.py`. Do not hand-edit; re-run the exporter.

## Refreshing the dashboard (read first)

1. Open `../CHANGELOG.md` (or `data/changelog.json`) before touching anything. It merges the "Change Log" tabs of both research workbooks with drift the exporter detected automatically (field added/removed/renamed or type change, file added/removed, new or removed vocabulary values, row-count changes, KPI value changes).
2. Handle every entry with `action_needed = true` that you have not handled before. `action_details` says what to do. `manifest.json` → `changelog.open_actions_in_this_package` lists the ones that are new in this package (`first_published` = `manifest.package_version`).
3. Keep a small file in the site repo (for example `data_sync.json`) with the last `package_version` you applied and the `entry_id`s you handled, so nothing is done twice or skipped when a week is missed.
4. Replace the data files, rebuild, and run the acceptance checks in PLAN.md section 15. Entries without action (row counts, corrections, content updates) need no code change.
5. `manifest.package_version` is `YYYY.MM.DD-N` (N = export number that day); `schema_version` rises by 0.1 whenever a schema change is detected. `manifest.snapshot` is the exporter's memory for the next comparison; the page does not need it.

## Conventions

- Every dataset is published twice: `<name>.json` = `{"meta": {...}, "records": [...]}` and `<name>.csv` (UTF-8 with BOM, header row, arrays joined with ` | `, booleans `true`/`false`). The page should read the JSON; CSVs are for spreadsheets and review.
- Field names are snake_case. Dates are ISO 8601 (`YYYY-MM-DD`), or partial `YYYY-MM` / `YYYY` where the source is only that precise (see the `*_precision` fields). Times are America/New_York (ET).
- Percent KPIs are stored as fractions (0.246 = 24.6%). Money is plain US dollars unless the column or unit says millions/billions.
- Multi-value fields are JSON arrays.
- `meta.row_count` equals the number of records. `manifest.json` lists every file with its row count and the matching workbook row count.
- Excluded as internal-only: the policy workbook's teammate-tracker discrepancy tab, its teammate-tracker ID and "Notes" columns, its Source Log "Access notes", and the README tabs of both workbooks.

## Controlled vocabularies (also in `manifest.json` → `vocab`)

### Chamber NoVA jurisdictions

| id | name | short label |
|---|---|---|
| `loudoun` | Loudoun County | Loudoun |
| `prince_william` | Prince William County | Prince William |
| `fairfax_county` | Fairfax County | Fairfax County |
| `arlington` | Arlington County | Arlington |
| `alexandria` | City of Alexandria | Alexandria |
| `manassas` | City of Manassas | Manassas |
| `manassas_park` | City of Manassas Park | Manassas Park |
| `fairfax_city` | City of Fairfax | City of Fairfax |

### Levels of authority

| id | label |
|---|---|
| `federal` | Federal |
| `state` | State |
| `local` | Local |
| `utility_grid` | Utility / Grid |

### Policy status groups

| id | label | raw statuses currently mapped |
|---|---|---|
| `in_litigation` | In litigation / appealed | Appealed / in litigation |
| `open_for_comment` | Open for comment | Open for comment; Pending at FERC (comment period open) |
| `scheduled` | Hearing or vote scheduled | Draft - public hearing scheduled; Guidance on agenda; Interim in effect; hearing scheduled; Pending - Board agenda; Scheduled; Scheduled for PC; Scheduled for PC hearing |
| `awaiting_decision` | Awaiting decision | Accepted & suspended; paper hearing pending; Hearing concluded; Hearing concluded; awaiting Hearing Examiner report; Passed House (417-3); Senate cloture failed (57-43); Passed Senate with amendment (62-33) |
| `deferred` | Deferred / continued | Continued; Deferred; Deferred (indefinitely) |
| `in_committee` | In committee / pre-session | Carried over - in Senate committee; Carried over - in committee; In committee; Prefiled / referred to committee |
| `adopted` | Adopted / in effect | Adopted - implementation pending; Adopted - in effect; Approved; effective date pending; FY2027 rate in effect; FY2028 in development; In effect; In effect - deliverables pending |
| `under_review` | Under review / development | Directed - pending; Directed - rulemaking not yet started; Filed (update; no hearing); Pending (no hearing set); Pending - no final rule; Pending at FERC; Preliminary agreement - finals pending; Staff work under way; Study under way; report due; Under development; Under review; Work program - not yet authorized |

### Good-news category groups

| id | label | workbook categories |
|---|---|---|
| `tax_revenue_relief` | Tax revenue & tax relief | Tax Revenue; Tax Revenue (projected); Resident Tax Relief |
| `education_workforce` | Education & workforce | Education & Workforce |
| `community_grants` | Community grants & giving | Community Grants; Community Service; Arts & Culture; Food Security |
| `parks_land` | Parks, land & redevelopment | Land & Parks; Proffers; Brownfield Redevelopment |
| `infrastructure_public` | Infrastructure & public facilities | Infrastructure; Public Facilities; Public Safety; Public Services |
| `environment_water` | Environment & water | Environment & Water; Heat Reuse |
| `energy_utilities` | Energy & utility bills | Energy & Utilities; Energy Affordability |
| `jobs_economy` | Jobs & economy | Jobs & Economy; Jobs & Economic Impact; Economic Impact; Capital Investment; Small Business |
| `housing` | Housing | Housing |

### Calendar date confidence

`confirmed` = agenda, order or official page · `secondary` = news/trade summary of an official notice (confirm) · `calculated` = statutory/EO clock computed from an official date · `tentative` = month only or staff target.

### Good-news impact status

`Realized` = documented after-the-fact outcome · `In progress` = under way or partly delivered · `Announced` = commitment, plan or projection.

## Files

### `data/good_news/feed.json` / `.csv` (277 rows)

Positive community-impact news feed (national, 2008-present), newest first; undated items last.

Source: DataCenter_Community_Benefits_National.xlsx :: Anecdote Feed

| field | type | description | example |
|---|---|---|---|
| `id` | string | Stable ID (hash of normalized source URL + headline). Use as list key / URL anchor. | gn-a6c958800c |
| `date_display` | string | Date exactly as written (may be free text such as "2025 (page reviewed Nov 2026)" or "n.d. (...)"). Show this to readers. | 2026-11-21 |
| `date_iso` | string | First ISO date found in date_display: YYYY-MM-DD, YYYY-MM or YYYY; null when undated. | 2026-11-21 |
| `date_precision` | string | day \| month \| year \| undated. | day |
| `date_sort` | string | YYYY-MM-DD sort key (month/year precision padded to the 1st); null when undated (sort last). | 2026-11-21 |
| `year` | integer | Integer year or null. | 2026 |
| `headline` | string | Short factual headline written by the research team. | Elk Grove: Stream's campus on a former subdivision to pay ab… |
| `state` | string | Two-letter USPS code, or "US (multi-state)". | IL |
| `location` | string | County and city/town where the benefit lands (free text). | Cook County (Elk Grove Village) |
| `company` | string | Company, government or organization responsible. | Stream Data Centers |
| `categories` | array | Array of categories as written (first = primary). | ["Tax Revenue"] |
| `primary_category` | string | First category. | Tax Revenue |
| `category_groups` | array | Array of display-group IDs (manifest.vocab.category_groups) derived from categories. | ["tax_revenue_relief"] |
| `primary_category_group` | string | Display group of the primary category. | tax_revenue_relief |
| `impact_status` | string | Announced \| In progress \| Realized. | In progress |
| `summary` | string | 2-3 sentence professional summary. Card body text. | Elk Grove Village endorsed a Cook County tax incentive for S… |
| `source_url` | string | Primary link (the page actually opened). | https://www.dailyherald.com/2026/11/20/new-elk-grove-village… |
| `publisher` | string | Outlet/organization of source_url; company and advocacy sources are named as such. | Daily Herald |
| `secondary_source_urls` | array | Array of independent corroborating links (may be empty). | ["https://pulitzercenter.org/stories/texas-cities-and-counti… |
| `nova_flag` | string | Research flag: Y \| Adjacent \| Partial \| N. Based on the Phase 1 research area (Loudoun, Prince William, Fairfax, Culpeper, Fauquier, Stafford), NOT the Chamber 8-jurisdiction definition. Prefer in_chamber_nova on the page. | N |
| `chamber_jurisdictions` | array | Array of Chamber jurisdiction IDs (8-jurisdiction definition) detected in location by keyword (VA rows only). | ["loudoun"] |
| `in_chamber_nova` | boolean | true when the item lands in at least one of the 8 Chamber jurisdictions or is explicitly Northern-Virginia-wide. | False |
| `is_projection` | boolean | true when a category is "Tax Revenue (projected)" or impact_status is Announced. | False |

### `data/good_news/datasets/ds1_loudoun_dc_revenue.json` / `.csv` (20 rows)

Loudoun County General Fund revenue lines attributable to data centers, and denominators. Values in US$ unless noted. Budget (adopted/proposed) values are not actuals.

Source: DataCenter_Community_Benefits_National.xlsx :: DS1_Loudoun_DC_Revenue

| field | type | description | example |
|---|---|---|---|
| `fiscal_tax_year` | string | Original column: "Fiscal/Tax year" | FY2022 |
| `status` | string | Original column: "Status" | Actual |
| `line_item` | string | Original column: "Line item" | Computer equipment tax – data centers |
| `value` | integer / number / string | Original column: "Value" | 466183383 |
| `source_url` | string | Original column: "Source URL" | https://www.loudoun.gov/DocumentCenter/View/216022/General-F… |
| `location_in_source_note` | string | Original column: "Location in source / note" | FY2026 Proposed Budget, General Fund Revenue table |

### `data/good_news/datasets/ds2_pwc_dc_revenue.json` / `.csv` (13 rows)

Prince William County 2024 Data Center Revenue Report, Table 9 (data center revenue by tax year, $ millions). Source: https://www.pwcva.gov/assets/2025-06/Prince%20William%20County%202024%20Data%20Center%20Revenue%20Report.pdf . Fees column is derived (the PDF text layer for 2017-2024 fees was unreadable); report states TY2024 fees = $2.5M. Additional facts from same report: TY2024 computer equipment revenue all users $128.7M (DC $123.9M); furniture & fixtures all users $45.7M (DC $23.2M); DCs = 49% of commercial assessments and 92.4% of commercial assessment growth; 44 DC buildings; DC land 4,243 acres assessed $3.02B; turnkey DC AV $8.18B (862 MW, 5.84M sf), powered shell AV $604M (400 MW), under construction AV $1.26B (660 MW); computer equipment rate increases added $51.9M to TY2024 revenue.

Source: DataCenter_Community_Benefits_National.xlsx :: DS2_PWC_DC_Revenue

| field | type | description | example |
|---|---|---|---|
| `tax_year` | integer | Original column: "Tax year" | 2012 |
| `status` | string | Original column: "Status" | Final |
| `real_property_usd_m` | number | Original column: "Real property ($M)" | 3.5 |
| `computer_equipment_usd_m` | number | Original column: "Computer equipment ($M)" | 2.2 |
| `furniture_and_fixtures_usd_m` | number | Original column: "Furniture & fixtures ($M)" | 0.4 |
| `fees_other_usd_m_derived_total_other_columns` | number | Original column: "Fees/other ($M, derived = total − other columns)" | 0.4 |
| `total_dc_revenue_usd_m` | number | Original column: "Total DC revenue ($M)" | 6.5 |
| `realized_in_county_fiscal_year` | string | Original column: "Realized in county fiscal year" | FY2013 |

### `data/good_news/datasets/ds3_budget_denominators.json` / `.csv` (12 rows)

General fund and tax totals used as denominators for share-of-budget KPIs, plus related reserve figures.

Source: DataCenter_Community_Benefits_National.xlsx :: DS3_Budget_Denominators

| field | type | description | example |
|---|---|---|---|
| `locality` | string | Original column: "Locality" | Prince William |
| `year` | string | Original column: "Year" | FY2023 |
| `measure` | string | Original column: "Measure" | Total governmental tax revenue ($000) |
| `value` | integer / number / string | Original column: "Value" | 1327191 |
| `source_url` | string | Original column: "Source URL" | https://emma.msrb.org/P11908411.pdf |
| `location_note` | string | Original column: "Location / note" | FY2025 ACFR, Statistical Table 6 |

### `data/good_news/datasets/ds4_tax_rates.json` / `.csv` (41 rows)

Tax rate histories. Loudoun TY = calendar tax year (ACFR Table G). Prince William real property by fiscal year (ACFR Table 8); PWC computer equipment rate history from the 2024 Data Center Revenue Report. PWC raised its data center computer equipment rate sharply from 2020 onward; part of PWC revenue growth reflects these increases (see Methodology).

Source: DataCenter_Community_Benefits_National.xlsx :: DS4_Tax_Rates

| field | type | description | example |
|---|---|---|---|
| `locality` | string | Original column: "Locality" | Loudoun |
| `year` | string | Original column: "Year" | TY2016 |
| `rate` | string | Original column: "Rate" | Real property ($/100 AV) |
| `value` | number / string | Original column: "Value" | 1.145 |
| `source_url` | string | Original column: "Source URL" | https://www.loudoun.gov/DocumentCenter/View/218084/Loudoun-C… |

### `data/good_news/datasets/ds5_qcew_jobs_wages.json` / `.csv` (108 rows)

BLS Quarterly Census of Employment and Wages, annual averages. NAICS 518210 is the closest published proxy for data center operations but UNDERCOUNTS data center jobs (many hyperscaler and colocation staff are coded to other industries; contractors are excluded) and in Fairfax mostly reflects IT/hosting firms rather than data center buildings. Culpeper/Fauquier values are suppressed for confidentiality. Documentation: https://www.bls.gov/cew/downloadable-data-files.htm

Source: DataCenter_Community_Benefits_National.xlsx :: DS5_QCEW_Jobs_Wages

| field | type | description | example |
|---|---|---|---|
| `year` | integer | Original column: "Year" | 2020 |
| `area` | string | Original column: "Area" | Culpeper |
| `industry` | string | Original column: "Industry" | All industries, all ownerships (total covered) |
| `establishments_annual_avg` | integer | Original column: "Establishments (annual avg)" | 1471 |
| `employment_annual_avg` | integer | Original column: "Employment (annual avg)" | 15517 |
| `average_annual_pay_usd` | integer | Original column: "Average annual pay ($)" | 46574 |
| `disclosure` | string | Original column: "Disclosure" | Suppressed (N) |
| `source_url_bls_qcew_open_data_csv` | string | Original column: "Source URL (BLS QCEW open data CSV)" | https://data.bls.gov/cew/data/api/2020/a/area/51047.csv |

### `data/good_news/datasets/ds6_nvtc_benefitcost.json` / `.csv` (23 rows)

Inputs from the NVTC 2024 Data Center Report (Mangum Economics), benefit-cost section and economic contribution tables. Cost of services = resident DC employees × residents per employee × locally funded spending per resident (reproduced on KPIs tab). Industry-sponsored study.

Source: DataCenter_Community_Benefits_National.xlsx :: DS6_NVTC_BenefitCost

| field | type | description | example |
|---|---|---|---|
| `geography` | string | Original column: "Geography" | Loudoun |
| `input_output` | string | Original column: "Input / output" | DC employment (2022) |
| `value` | integer / number / string | Original column: "Value" | 5400 |
| `source_url` | string | Original column: "Source URL" | https://e1.nmcdn.io/assets/loudoun/wp-content/uploads/2025/0… |

### `data/good_news/datasets/ds7_principal_taxpayers.json` / `.csv` (13 rows)

Principal real property taxpayers from FY2025 ACFR statistical sections (Loudoun Table H; PWC Table 9). Classification is the analyst's identification of the owner type; owner names abbreviated.

Source: DataCenter_Community_Benefits_National.xlsx :: DS7_Principal_Taxpayers

| field | type | description | example |
|---|---|---|---|
| `locality` | string | Original column: "Locality" | Loudoun |
| `year` | integer | Original column: "Year" | 2025 |
| `rank` | integer / string | Original column: "Rank" | 1 |
| `taxpayer_as_listed` | string | Original column: "Taxpayer (as listed)" | Digital Loudoun 3 LLC (Digital Realty) |
| `assessed_value_usd_b` | number | Original column: "Assessed value ($B)" | 2.76 |
| `classification_analyst` | string | Original column: "Classification (analyst)" | Data center |
| `source_url` | string | Original column: "Source URL" | https://www.loudoun.gov/DocumentCenter/View/218084/Loudoun-C… |

### `data/good_news/datasets/ds8_census_households.json` / `.csv` (6 rows)

U.S. Census Bureau QuickFacts (ACS 2020-2024 5-year estimates; Vintage 2025 population estimates). Used for per-household KPIs.

Source: DataCenter_Community_Benefits_National.xlsx :: DS8_Census_Households

| field | type | description | example |
|---|---|---|---|
| `county` | string | Original column: "County" | Loudoun |
| `households_acs_2020_2024` | integer | Original column: "Households (ACS 2020-2024)" | 143032 |
| `population_july_1_2025_est` | integer | Original column: "Population (July 1, 2025 est.)" | 449749 |
| `median_owner_occupied_home_value_acs_2020_2024_usd` | integer | Original column: "Median owner-occupied home value (ACS 2020-2024, $)" | 743800 |
| `median_household_income_acs_2020_2024_usd` | integer | Original column: "Median household income (ACS 2020-2024, $)" | 181765 |
| `source_url` | string | Original column: "Source URL" | https://www.census.gov/quickfacts/fact/table/loudouncountyvi… |

### `data/good_news/datasets/ds9_proffers_infrastructure.json` / `.csv` (9 rows)

Developer proffers and data-center-funded infrastructure found in public sources. EXCLUDED: PW Digital Gateway (rezoning voided by courts) and STACK Bristow Campus (denied Sept 9, 2025). Items flagged "verify" rely on secondary sources.

Source: DataCenter_Community_Benefits_National.xlsx :: DS9_Proffers_Infrastructure

| field | type | description | example |
|---|---|---|---|
| `project_item` | string | Original column: "Project / item" | Belmont Innovation Campus |
| `county` | string | Original column: "County" | Loudoun |
| `date` | string | Original column: "Date" | 2024-04-10 |
| `status` | string | Original column: "Status" | Approved |
| `commitment` | string | Original column: "Commitment" | Passive open-space park with pedestrian trail network and si… |
| `value_as_reported` | string | Original column: "Value (as reported)" | Not quantified |
| `source_url` | string | Original column: "Source URL" | https://www.loudoun.gov/ArchiveCenter/ViewFile/Item/13812 |

### `data/good_news/datasets/ds10_community_investment.json` / `.csv` (19 rows)

Dollar amounts of company community investments found in anecdotes (grants, donations, cash contributions). Not exhaustive: many companies do not publish local giving totals. Infrastructure, tax payments and land value are excluded from the total. Totals on KPIs tab.

Source: DataCenter_Community_Benefits_National.xlsx :: DS10_Community_Investment

| field | type | description | example |
|---|---|---|---|
| `date` | string | Original column: "Date" | c. 2023 (undated page) |
| `company` | string | Original column: "Company" | Microsoft |
| `item` | string | Original column: "Item" | Microsoft funds STEM kits, Datacenter Academy scholarships a… |
| `county` | string | Original column: "County" | Loudoun; Prince William |
| `amount_usd` | integer | Original column: "Amount ($)" | 5000000 |
| `counted_in_total` | string | Original column: "Counted in total?" | No |
| `note` | string | Original column: "Note" | Dollar amounts not disclosed |
| `source_url` | string | Original column: "Source URL" | https://local.microsoft.com/blog/northern-virginia-community… |

### `data/good_news/datasets/ds11_environment.json` / `.csv` (11 rows)

Environmental co-benefits. Data centers also carry environmental costs (power demand, generator emissions, water use); this tab lists only documented co-benefits.

Source: DataCenter_Community_Benefits_National.xlsx :: DS11_Environment

| field | type | description | example |
|---|---|---|---|
| `geography` | string | Original column: "Geography" | Loudoun |
| `date` | string | Original column: "Date" | 2025 |
| `measure` | string | Original column: "Measure" | Reclaimed water delivered by Loudoun Water (to ~40 customers… |
| `value` | integer / string | Original column: "Value" | 750+ million gallons |
| `source_url` | string | Original column: "Source URL" | https://www.loudoun.gov/6402/Water-Considerations |

### `data/good_news/datasets/ds12_projections.json` / `.csv` (11 rows)

PROJECTIONS, not actuals. Depend on build-out timing, occupancy, equipment refresh and incentive terms. Culpeper figures are from a study commissioned by Culpeper County Economic Development.

Source: DataCenter_Community_Benefits_National.xlsx :: DS12_Projections

| field | type | description | example |
|---|---|---|---|
| `county` | string | Original column: "County" | Stafford |
| `period` | string | Original column: "Period" | FY2026 |
| `measure` | string | Original column: "Measure" | Gross DC revenue (PFM model, 5 approved campuses) |
| `value` | number | Original column: "Value" | 5.6 |
| `unit` | string | Original column: "Unit" | $M |
| `source_url` | string | Original column: "Source URL" | https://www.potomaclocal.com/2026/04/22/stafford-supervisors… |

### `data/good_news/datasets/ds13_economic_impact.json` / `.csv` (18 rows)

Economic contribution estimates (input-output models). JLARC is the independent state legislative audit agency; NVTC and company figures are industry-sponsored.

Source: DataCenter_Community_Benefits_National.xlsx :: DS13_Economic_Impact

| field | type | description | example |
|---|---|---|---|
| `geography` | string | Original column: "Geography" | Virginia |
| `year` | string | Original column: "Year" | FY2023 |
| `measure` | string | Original column: "Measure" | Jobs supported by DC industry (JLARC) |
| `value` | integer / number / string | Original column: "Value" | 74000 |
| `source_url` | string | Original column: "Source URL" | https://jlarc.virginia.gov/pdfs/reports/Rpt598-2.pdf |

### `data/good_news/datasets/n1_propertytax_rollup.json` / `.csv` (26 rows)

N1 – Bottom-up national roll-up of data center property tax (and in-lieu payments) documented from public sources – a FLOOR, not an estimate of the national total

Source: DataCenter_Community_Benefits_National.xlsx :: N1_PropertyTax_RollUp

Sheet notes (kept in `meta.notes`):

- Method: one row per jurisdiction where an opened public source reports what data centers actually paid (or a county estimate of current annual payments). Years differ (2023–2026) because each jurisdiction reports on its own cycle; amounts are not inflation-adjusted. Rows marked N are documented but excluded (payer share not separable, increment-only, or outside the 2023–2025 window). Payments in lieu of tax (Oregon SIP, Ohio school compensation) are included because they replace property tax. Not included: state sales/use tax, BPOL, income taxes, utility taxes, and all jurisdictions without a public figure — so the true national total is far higher. Focused pass (2026-11-30): added IL (DeKalb, Elk Grove, Aurora), GA (Stanton Springs PILOT), NV (Apple, Reno memo) and TX (Microsoft, one Bexar site). Elk Grove/Aurora use a 3-year average because the source reports only a 2022–2024 total. Projected, anticipated, contracted-future and verbal all-tax estimates (Storey, Fayette, Columbia) are listed but excluded (N).

Summary rows (in `meta.summary_rows`; formulas evaluated by the exporter; not part of `records`):

- FLOOR TOTAL (rows marked Y): amount_usd = 1,203,574,194
- of which Virginia (rows marked Y): amount_usd = 1,066,418,945
- Jurisdictions included (count): amount_usd = 18
- PwC modeled US property taxes attributable to the DC industry, 2024 (N4): amount_usd = 24,900,000,000
- Documented floor as share of PwC modeled total: amount_usd = 0.048336

| field | type | description | example |
|---|---|---|---|
| `state` | string | Original column: "State" | VA |
| `jurisdiction` | string | Original column: "Jurisdiction" | Loudoun County |
| `payer_s` | string | Original column: "Payer(s)" | All data centers |
| `year` | string | Original column: "Year" | FY2025 (actual) |
| `measure` | string | Original column: "Measure" | Computer-equipment (business personal property) tax on data … |
| `amount_usd` | integer | Original column: "Amount (US$)" | 699818945 |
| `included_in_floor` | string | Original column: "Included in floor?" | Y |
| `type` | string | Original column: "Type" | Property tax – equipment |
| `source_url` | string | Original column: "Source URL" | https://www.loudoun.gov/DocumentCenter/View/219184/General-F… |
| `note` | string | Original column: "Note" | v1 DS1. Excludes DC real property, which Loudoun first shows… |

### `data/good_news/datasets/n2_qcew_518210_states.json` / `.csv` (54 rows)

N2 – BLS QCEW NAICS 518210 (computing infrastructure, data processing, web hosting), private ownership, annual averages by state – a proxy that both includes non-data-center firms and misses DC staff coded elsewhere

Source: DataCenter_Community_Benefits_National.xlsx :: N2_QCEW_518210_States

Sheet notes (kept in `meta.notes`):

- US all-industry private average annual pay 2024 (BLS QCEW US000, own 5, industry 10): $75,850 — source https://data.bls.gov/cew/data/api/2024/a/area/US000.csv

| field | type | description | example |
|---|---|---|---|
| `state` | string | Original column: "State" | US |
| `area_fips` | string | Original column: "Area FIPS" | US000 |
| `establishments_2019` | integer | Original column: "Establishments 2019" | 26390 |
| `employment_2019` | integer | Original column: "Employment 2019" | 344059 |
| `avg_annual_pay_2019_usd` | integer | Original column: "Avg annual pay 2019 ($)" | 129861 |
| `establishments_2024` | integer | Original column: "Establishments 2024" | 55256 |
| `employment_2024` | integer | Original column: "Employment 2024" | 483804 |
| `avg_annual_pay_2024_usd` | integer | Original column: "Avg annual pay 2024 ($)" | 194800 |
| `employment_change_2019_to_2024` | number | Original column: "Employment change 2019→2024" | 0.4061658029582136 |
| `disclosure_2019_2024` | string | Original column: "Disclosure (2019/2024)" | / |
| `source_url_2024` | string | Original column: "Source URL (2024)" | https://data.bls.gov/cew/data/api/2024/a/industry/518210.csv |
| `source_url_2019` | string | Original column: "Source URL (2019)" | https://data.bls.gov/cew/data/api/2019/a/industry/518210.csv |

### `data/good_news/datasets/n3_pwc_dcc_states_2024.json` / `.csv` (51 rows)

N3 – PwC for the Data Center Coalition (May 2026), state results for 2024 (modeled with IMPLAN; includes indirect and induced effects)

Source: DataCenter_Community_Benefits_National.xlsx :: N3_PwC_DCC_States_2024

Summary rows (in `meta.summary_rows`; formulas evaluated by the exporter; not part of `records`):

- Total: direct_dc_jobs_2024_with_spillover_table_a_2a = 1,005,080, total_jobs_supported_2024_a_2a = 5,495,100, total_labor_income_2024_usd_m_a_2a = 525,326, state_taxes_2024_usd_m_without_spillover_a_4 = 37,857, local_taxes_2024_usd_m_without_spillover_a_4 = 24,880, state_local_taxes_2024_usd_m_without_spillover = 62,737, state_local_taxes_2024_usd_m_with_spillover = 84,209

| field | type | description | example |
|---|---|---|---|
| `state` | string | Original column: "State" | California |
| `direct_dc_jobs_2024_with_spillover_table_a_2a` | integer | Original column: "Direct DC jobs 2024 (with spillover table A-2a)" | 145820 |
| `total_jobs_supported_2024_a_2a` | integer | Original column: "Total jobs supported 2024 (A-2a)" | 818160 |
| `total_labor_income_2024_usd_m_a_2a` | integer | Original column: "Total labor income 2024 ($M, A-2a)" | 104514 |
| `state_taxes_2024_usd_m_without_spillover_a_4` | integer | Original column: "State taxes 2024 ($M, without spillover, A-4)" | 9752 |
| `local_taxes_2024_usd_m_without_spillover_a_4` | integer | Original column: "Local taxes 2024 ($M, without spillover, A-4)" | 4367 |
| `state_local_taxes_2024_usd_m_without_spillover` | integer | Original column: "State + local taxes 2024 ($M, without spillover)" | 14119 |
| `state_local_taxes_2024_usd_m_with_spillover` | integer | Original column: "State + local taxes 2024 ($M, with spillover)" | 18317 |
| `source_url` | string | Original column: "Source URL" | https://www.coresite.com/hubfs/-website-documents/reports/Da… |

### `data/good_news/datasets/n4_quoted_national_studies.json` / `.csv` (24 rows)

N4 – Quoted national and state figures from published studies (labeled by author / sponsor)

Source: DataCenter_Community_Benefits_National.xlsx :: N4_Quoted_National_Studies

| field | type | description | example |
|---|---|---|---|
| `geography` | string | Original column: "Geography" | United States |
| `year` | string | Original column: "Year" | 2024 |
| `measure` | string | Original column: "Measure" | Total jobs supported by the data center industry (direct+ind… |
| `value` | integer / number / string | Original column: "Value" | 5495100 |
| `unit` | string | Original column: "Unit" | jobs |
| `study_table` | string | Original column: "Study / table" | PwC for Data Center Coalition (2026), Table E-1 / A-2a |
| `source_url` | string | Original column: "Source URL" | https://www.coresite.com/hubfs/-website-documents/reports/Da… |

### `data/good_news/datasets/n5_community_investment_nat.json` / `.csv` (61 rows)

N5 – National inventory of company community investments with a published dollar amount (outside the NoVA DS10 inventory); company-reported unless noted

Source: DataCenter_Community_Benefits_National.xlsx :: N5_Community_Investment_Nat

Summary rows (in `meta.summary_rows`; formulas evaluated by the exporter; not part of `records`):

- Grants, donations & scholarships – total: amount_usd = 100,878,458
- Energy bill assistance / affordability – total: amount_usd = 238,500,000
- Public infrastructure – total: amount_usd = 1,227,500,000
- Housing – total: amount_usd = 5,000,000
- Meta direct funding to schools & nonprofits, 17 US sites – total: amount_usd = 74,400,000

| field | type | description | example |
|---|---|---|---|
| `state` | string | Original column: "State" | OR |
| `place` | string | Original column: "Place" | Crook County (Prineville) |
| `company` | string | Original column: "Company" | Meta |
| `period` | string | Original column: "Period" | since 2011 (cumulative, as of Sep 2026) |
| `bucket` | string | Original column: "Bucket" | Grants, donations & scholarships |
| `item` | string | Original column: "Item" | Grants & donations (cumulative) |
| `amount_usd` | integer | Original column: "Amount (US$)" | 5700000 |
| `source_url` | string | Original column: "Source URL" | https://datacenters.atmeta.com/wp-content/uploads/2026/09/Me… |
| `note` | string | Original column: "Note" | "Direct funding to schools and nonprofits" (floor; "+" value… |

### `data/good_news/datasets/n6_capital_investment.json` / `.csv` (39 rows)

N6 – Company-reported capital investment in data center states and sites (not audited; Google state totals may include non-data-center investment)

Source: DataCenter_Community_Benefits_National.xlsx :: N6_Capital_Investment

Summary rows (in `meta.summary_rows`; formulas evaluated by the exporter; not part of `records`):

- Total – Realized (cumulative): amount_usd = 146,320,000,000
- Total – all rows (realized + in progress + announced): amount_usd = 328,508,000,000

| field | type | description | example |
|---|---|---|---|
| `state` | string | Original column: "State" | IA |
| `company` | string | Original column: "Company" | Google |
| `measure` | string | Original column: "Measure" | Cumulative investment in state since 2007 |
| `amount_usd` | integer | Original column: "Amount (US$)" | 20000000000 |
| `status` | string | Original column: "Status" | Realized (cumulative) |
| `source_url` | string | Original column: "Source URL" | https://datacenters.google/locations/iowa/ |

### `data/good_news/datasets/n7_rest_of_virginia.json` / `.csv` (17 rows)

N7 – Rest-of-Virginia data (outside the Phase 1 NoVA counties)

Source: DataCenter_Community_Benefits_National.xlsx :: N7_Rest_of_Virginia

| field | type | description | example |
|---|---|---|---|
| `locality` | string | Original column: "Locality" | Henrico |
| `year` | string | Original column: "Year" | 2024 |
| `measure` | string | Original column: "Measure" | Affordable Housing Trust Fund seeded entirely from data cent… |
| `value` | integer / number / string | Original column: "Value" | 60000000 |
| `unit` | string | Original column: "Unit" | US$ |
| `derived_quoted` | string | Original column: "Derived / Quoted" | Quoted |
| `source_url` | string | Original column: "Source URL" | https://pharva.com/henrico-to-dedicate-data-center-revenue-t… |

### `data/good_news/datasets/n8_tax_base_effects.json` / `.csv` (21 rows)

N8 – Before/after tax-rate and tax-base observations in data center communities

Source: DataCenter_Community_Benefits_National.xlsx :: N8_Tax_Base_Effects

| field | type | description | example |
|---|---|---|---|
| `state` | string | Original column: "State" | WA |
| `jurisdiction` | string | Original column: "Jurisdiction" | City of Quincy |
| `measure` | string | Original column: "Measure" | City levy rate per $1,000 AV |
| `year` | string | Original column: "Year" | 2006 |
| `value` | integer / number / string | Original column: "Value" | 3.12 |
| `source_url` | string | Original column: "Source URL" | https://www.dor.wa.gov/sites/default/files/2025-10/DataCente… |

### `data/good_news/datasets/n9_local_outcomes_focus.json` / `.csv` (32 rows)

N9 – Local outcome datasets added in the focused pass (2026-11-30). Values copied from the linked public sources; formulas derive KPIs.

Source: DataCenter_Community_Benefits_National.xlsx :: N9_Local_Outcomes_Focus

| field | type | description | example |
|---|---|---|---|
| `section_id` | string | Section letter (A-F) | A |
| `section` | string | Section title (place, measure, source) | A. DeKalb, IL – property taxes paid by Meta to local taxing … |
| `row` | integer | Row in the N9 tab | 5 |
| `label` | string | Line label (year, taxing body, measure) | 2022 |
| `value` | number | Value (formulas evaluated by the exporter) | 3847513 |
| `formula` | string | Original Excel formula when derived | =SUM(B5:B8) |
| `source_url` | string | Source link | https://www.cityofdekalb.com/1620/Meta-Tax-Impact |
| `note` | string | Non-URL text from the source column | City page total: 76,754,261 |
| `is_derived` | boolean | true when computed | False |

### `data/good_news/kpis.json` / `.csv` (81 rows)

All KPIs (NoVA block, then national block), each labeled Derived (computed from a dataset in this package) or Quoted.

Source: DataCenter_Community_Benefits_National.xlsx :: KPIs

| field | type | description | example |
|---|---|---|---|
| `kpi_key` | string | Stable key = slug(KPI + geography + year). Referenced by config/kpi_cards.json. | data_center_computer_equipment_tax_revenue_loudoun_fy2025_ac… |
| `row` | integer | Row number in the KPIs tab (changes if rows are inserted; not a key). | 2 |
| `section` | string | nova (Northern Virginia block) \| national (Phase 2 block). | nova |
| `kpi` | string | KPI label as written. | Data center computer-equipment tax revenue |
| `value` | number | Numeric value, or null when the cell is text. Percent units are FRACTIONS (0.246 = 24.6%). | 699818945 |
| `value_raw` | string | Cell value as text (keeps values such as "750+ million"). | 699818945 |
| `unit` | string | Unit as written (US$, %, jobs, multiple (x), $ per $100 AV ...). Often carries the comparison in parentheses. | US$ |
| `value_display` | string | Suggested display string (best effort; curated cards override it). | $699.8M |
| `geography` | string | Geography as written. | Loudoun |
| `geography_scope` | string | chamber_nova (only Chamber-NoVA places) \| nova_adjacent (Culpeper/Fauquier/Stafford alone or mixed in: outside the Chamber definition) \| virginia (statewide or mixes other VA localities) \| other_state \| national. | chamber_nova |
| `year` | string | Year / period as written (FY, TY, ranges). | FY2025 (actual) |
| `derived_or_quoted` | string | Label as written (Derived, Quoted, Derived (estimate), Quoted (projection) ...). | Quoted |
| `label_type` | string | derived \| quoted. | quoted |
| `is_estimate` | boolean | true when label or KPI says ESTIMATE / illustrative. | False |
| `is_projection` | boolean | true when label or KPI says PROJECTION. | False |
| `derivation` | string | Formula / tab reference (methodology text; fine for a tooltip). | DS1_Loudoun_DC_Revenue row FY2025 |
| `dataset_refs` | array | Array of dataset IDs referenced in derivation: good_news/datasets/<id>.json, or "feed" = good_news/feed.json. | ["ds1_loudoun_dc_revenue"] |
| `source_url` | string | Source link, or null when the KPI is computed from a dataset in this package. | https://www.loudoun.gov/DocumentCenter/View/219184/General-F… |
| `source_ref` | string | Text of the Source URL cell when it is not a URL (e.g., "see N1_PropertyTax_RollUp"). | see N1_PropertyTax_RollUp |

### `data/good_news/sources.json` / `.csv` (255 rows)

Good-news source log (every source used).

Source: DataCenter_Community_Benefits_National.xlsx :: Source Log

| field | type | description | example |
|---|---|---|---|
| `title` | string | Source title | Prince William County 2024 Data Center Revenue Report |
| `url` | string | Link | https://www.pwcva.gov/assets/2025-06/Prince%20William%20Coun… |
| `publisher` | string | Publisher | Prince William County |
| `accessed` | string | Date accessed (ISO) | 2026-11-20 |

### `data/policy/concluded.json` / `.csv` (26 rows)

Items concluded in roughly the last 6 months (context), newest first by recency_date (later of outcome_date / last_action_date).

Source: NoVA_DC_Policy_Tracker.xlsx :: Recently Concluded (internal columns removed)

| field | type | description | example |
|---|---|---|---|
| `id` | string | Permanent item ID (-C## suffix = concluded-only item). | NOVA-ST-C01 |
| `level` | string | federal \| state \| local \| utility_grid. | state |
| `level_label` | string | Display label. | State |
| `body` | string | Jurisdiction / body. | Virginia General Assembly - House Rules |
| `affected_text` | string | As written. | All 8 NoVA jurisdictions |
| `affected_jurisdictions` | array | Array of Chamber jurisdiction IDs. | ["loudoun", "prince_william", "fairfax_county", "arlington",… |
| `affects_all_8` | boolean | Region-wide flag. | True |
| `affected_outside_scope` | array | Non-Chamber localities mentioned. |  |
| `item_type` | string | Item type. | Bill |
| `reference_number` | string | Bill / docket / file number. | HB1515 |
| `title` | string | Title. | Local approval of data centers; temporary moratorium (Shin) |
| `outcome` | string | Outcome as written (Failed, Adopted, Approved, Took effect ...). | Failed |
| `outcome_group` | string | passed \| failed \| mixed (normalized). | failed |
| `outcome_date` | string | ISO date of the outcome (record date). | 2026-11-17 |
| `last_action_date` | string | ISO date of a later order/filing that changed the item after the outcome, or null (added 2026-12-01). | 2026-07-29 |
| `recency_date` | string | Later of outcome_date and last_action_date; records are sorted on it, newest first. | 2026-11-17 |
| `vote_tally` | string | Vote / tally text. | Left in committee |
| `summary` | string | Neutral short summary. | Would have barred local final approvals for new data centers… |
| `potential_impact` | string | Restrictive \| Supportive \| Mixed \| Neutral. | Restrictive |
| `impact_note` | string | Neutral note. | Moratorium did not advance. |
| `primary_source_url` | string | Primary link. | https://lis.virginia.gov/bill-details/20271/HB1515 |
| `secondary_source_urls` | array | Array of secondary links. | ["https://loudouncounty.openvirginia.org/meetings/9d6f41dd-d… |
| `last_verified` | string | ISO date. | 2026-11-30 |

### `data/policy/tracker.json` / `.csv` (64 rows)

Active data center legislation / regulation / utility actions affecting the 8 NoVA jurisdictions, sorted by next action date (no-date items last).

Source: NoVA_DC_Policy_Tracker.xlsx :: Tracker (internal columns removed)

| field | type | description | example |
|---|---|---|---|
| `id` | string | Permanent item ID (NOVA-FED/ST/UG/LOC-xxx-###). | NOVA-LOC-LDN-001 |
| `level` | string | federal \| state \| local \| utility_grid. | local |
| `level_label` | string | Federal \| State \| Local \| Utility / Grid. | Local |
| `body` | string | Jurisdiction / body acting (free text). | Loudoun County Board of Supervisors |
| `affected_text` | string | Affected NoVA jurisdictions as written. | Loudoun |
| `affected_jurisdictions` | array | Array of Chamber jurisdiction IDs (manifest.vocab.jurisdictions). Region-wide items list all 8. | ["loudoun"] |
| `affects_all_8` | boolean | true when the item applies region-wide (all 8 jurisdictions). | False |
| `affected_outside_scope` | array | Array of non-Chamber localities mentioned (e.g., Fauquier). Informational only. | ["Fauquier"] |
| `item_type` | string | Bill, Docket, ZOAM, Rezoning ... (free text). | Comp plan amendment + ZOAM |
| `reference_number` | string | Bill / docket / file number. | CPAM-2025-0001 / ZOAM-2025-0002 (Phase 2) |
| `title` | string | Item title. | Data Center Standards and Locations - Phase 2 |
| `summary` | string | Neutral short summary. | Phase 2 of Loudoun's data center rules would set where data … |
| `potential_impact` | string | Restrictive \| Supportive \| Mixed \| Neutral (analyst classification; see PLAN open decision before showing publicly). | Restrictive |
| `impact_note` | string | One-line neutral note explaining potential_impact. | Likely narrows locations and tightens standards. |
| `date_introduced` | string | Date introduced/filed as written (ISO full or partial, "various", or null). | 2025 |
| `status` | string | Current status as written (show this text on the card). | Under development |
| `status_group` | string | Normalized status for filters/badges (manifest.vocab.status_groups). | under_review |
| `status_label` | string | Display label of status_group. | Under review / development |
| `status_date` | string | ISO date (full or partial) of the current status. | 2026-12-01 |
| `next_action` | string | Next expected step (free text). | Board update + Resolution of Intent to Amend (item 14.e) |
| `next_action_date` | string | ISO date (YYYY-MM-DD, or partial) or null = no date set. | 2026-12-01 |
| `next_action_date_precision` | string | day \| month \| year \| null. | day |
| `next_action_sort` | string | YYYY-MM-DD sort key (month-only = last day of month); null when no date. | 2026-12-01 |
| `next_action_body` | string | Body expected to act next. | Loudoun Board of Supervisors (business meeting, 4:00 PM) |
| `public_comment_text` | string | Public comment opportunity as written. | Y - ongoing written comment; PC public hearing Feb 2027 (dat… |
| `public_comment_open` | boolean | true when the text starts with "Y" (an opportunity exists or will exist). | True |
| `primary_source_url` | string | Primary source link. | https://www.loudoun.gov/6222 |
| `secondary_source_urls` | array | Array of secondary links (may be empty). | ["https://pub-loudoun.escribemeetings.com/FileStream.ashx?Do… |
| `last_verified` | string | ISO date the row was last verified. | 2026-11-30 |
| `upcoming_event_ids` | array | Array of calendar event_ids (policy/calendar) linked to this item, ascending. | ["ev-53244d607a", "ev-b200ca5700", "ev-a60118f2f4"] |

### `data/policy/calendar.json` / `.csv` (36 rows)

Upcoming dated actions (hearings, votes, comment deadlines, effective dates), ascending. The weekly routine moves past rows to calendar_archive; the page must still split past/upcoming at runtime.

Source: NoVA_DC_Policy_Tracker.xlsx :: Upcoming Calendar

| field | type | description | example |
|---|---|---|---|
| `event_id` | string | Stable ID = hash(date + item_id + event_type) (the workbook de-duplication key). | ev-53244d607a |
| `date` | string | ISO date (YYYY-MM-DD) or YYYY-MM for month-only (TBD) events. | 2026-12-01 |
| `date_display` | string | Date as written (e.g., "2027-03 (TBD)"). | 2026-12-01 |
| `date_precision` | string | day \| month. | day |
| `date_sort` | string | YYYY-MM-DD; month-only events sort on the last day of the month. | 2026-12-01 |
| `time_et` | string | Time as written, America/New_York (e.g., "4:00 PM") or null. | 4:00 PM |
| `time_24` | string | HH:MM 24-hour or null. | 16:00 |
| `start_iso` | string | ISO 8601 datetime with ET offset when date and time are known (use for "add to calendar"), else null. | 2026-12-01T16:00:00-05:00 |
| `body` | string | Body meeting / acting. | Loudoun Board of Supervisors (business meeting) |
| `item_id` | string | Tracker ID this event belongs to (join to policy/tracker.id). | NOVA-LOC-LDN-001 |
| `item` | string | Item short name. | Phase 2 Data Center Standards |
| `event_type` | string | Public hearing, Board vote, Comment deadline ... | Board update / resolution |
| `whats_expected` | string | What is expected at the event. | Phase 2 update and Resolution of Intent to Amend (item 14.e) |
| `link` | string | Source link (agenda, order, notice). | https://pub-loudoun.escribemeetings.com/FileStream.ashx?Docu… |
| `date_confidence` | string | confirmed \| secondary \| calculated \| tentative (normalized). | confirmed |
| `date_confidence_detail` | string | Date confidence as written (e.g., "Confirmed (agenda)"). | Confirmed (agenda) |
| `last_verified` | string | ISO date last verified. | 2026-12-01 |
| `level` | string | Level of the linked tracker item (for filtering). | local |
| `affected_jurisdictions` | array | Affected jurisdictions of the linked tracker item (for filtering). | ["loudoun"] |
| `status_group` | string | status_group of the linked tracker item (for filtering). | under_review |

### `data/policy/calendar_archive.json` / `.csv` (0 rows)

Past calendar events moved out of the Upcoming Calendar by the weekly routine (newest first).

Source: NoVA_DC_Policy_Tracker.xlsx :: Calendar Archive

| field | type | description | example |
|---|---|---|---|
| `event_id` | empty | Stable ID = hash(date + item_id + event_type) (the workbook de-duplication key). |  |
| `date` | empty | ISO date (YYYY-MM-DD) or YYYY-MM for month-only (TBD) events. |  |
| `date_display` | empty | Date as written (e.g., "2027-03 (TBD)"). |  |
| `date_precision` | empty | day \| month. |  |
| `date_sort` | empty | YYYY-MM-DD; month-only events sort on the last day of the month. |  |
| `time_et` | empty | Time as written, America/New_York (e.g., "4:00 PM") or null. |  |
| `time_24` | empty | HH:MM 24-hour or null. |  |
| `start_iso` | empty | ISO 8601 datetime with ET offset when date and time are known (use for "add to calendar"), else null. |  |
| `body` | empty | Body meeting / acting. |  |
| `item_id` | empty | Tracker ID this event belongs to (join to policy/tracker.id). |  |
| `item` | empty | Item short name. |  |
| `event_type` | empty | Public hearing, Board vote, Comment deadline ... |  |
| `whats_expected` | empty | What is expected at the event. |  |
| `link` | empty | Source link (agenda, order, notice). |  |
| `date_confidence` | empty | confirmed \| secondary \| calculated \| tentative (normalized). |  |
| `date_confidence_detail` | empty | Date confidence as written (e.g., "Confirmed (agenda)"). |  |
| `last_verified` | empty | ISO date last verified. |  |
| `level` | empty | Level of the linked tracker item (for filtering). |  |
| `affected_jurisdictions` | empty | Affected jurisdictions of the linked tracker item (for filtering). |  |
| `status_group` | empty | status_group of the linked tracker item (for filtering). |  |

### `data/policy/sources.json` / `.csv` (96 rows)

Policy source log (internal access notes removed).

Source: NoVA_DC_Policy_Tracker.xlsx :: Source Log

| field | type | description | example |
|---|---|---|---|
| `title` | string | Source (site or document) | annandaletoday.com |
| `url` | string | Link | https://annandaletoday.com/fairfax-county-staff-recommends-a… |
| `type` | string | Primary \| Secondary \| Primary (copy) | Secondary |
| `publisher` | string | Publisher | annandaletoday.com |
| `used_for_ids` | array | Array of tracker/concluded IDs this source supports | ["NOVA-LOC-FFX-001"] |
| `accessed` | string | ISO date accessed | 2026-11-30 |

### `data/changelog.json` / `.csv` (11 rows)

Combined change log (both modules + package), newest first. Read before refreshing the dashboard; handle action_needed entries.

Source: Change Log tabs of both workbooks + auto-detected drift

| field | type | description | example |
|---|---|---|---|
| `entry_id` | string | Unique ID: CL-YYYYMMDD-<GN\|PL\|PK>[A]## (A = auto-detected). | CL-20261201-PL05 |
| `date` | string | ISO date of the change (America/New_York). | 2026-12-01 |
| `module` | string | good_news \| policy \| package. | policy |
| `dataset` | string | File(s) affected, e.g. good_news/feed, policy/concluded, kpi_cards.json. | workbook process (update_policy_tracker.py) |
| `change_type` | string | Baseline \| Schema change - field added/renamed/removed/type change/file added/file removed \| New category/status value \| Removed category/status value \| Data correction \| Methodology change \| Notable content update \| KPI value change. | Methodology change |
| `description` | string | What changed. | Weekly policy update script now keeps/prunes Recently Conclu… |
| `action_needed` | boolean | true when the dashboard code/config may need a change (read action_details). | False |
| `action_details` | string | What the dashboard should do (or why nothing is needed). | Recently concluded cards: when last_action_date is present a… |
| `entered_by` | string | Person/bot, or "export_dashboard_data.py (auto)". | Goodie (research bot) |
| `origin` | string | manual \| auto. | manual |
| `source_workbook` | string | Workbook whose Change Log tab holds the row. | NoVA_DC_Policy_Tracker.xlsx |
| `first_published` | string | package_version in which this entry first appeared in data/changelog.json. Entries with first_published = manifest.package_version are new in this package. | 2026.12.01-1 |

### `data/kpi_cards.json`

Curated KPI cards for the page, built from `config/kpi_cards.json` with the live KPI record merged in under `kpi`. Card fields: `id`, `order`, `group` (nova_cards | national_context), `headline_value` (display string), `label`, `context` (one-line subtext), `geography`, `period`, `badge` (Derived | Quoted), `caveat` (tooltip text), `source_url`, `source_label`, `secondary_source_url`, `dataset_refs`, `chart` (optional chart ID from PLAN.md), `expected_value` (the workbook value the display text was written for; the exporter warns if it changes), `kpi_key`, `supporting_kpi_keys`.

### `data/manifest.json`

package_version (YYYY.MM.DD-N), previous_package_version, released_at / generated timestamp, schema_version and previous_schema_version, source workbook paths and modified times, `changelog` summary (entry count, new entries, new action-needed entries, auto-detected entries), file list with row counts and workbook row counts, vocabularies (incl. change-log change types), data-quality warnings, and `snapshot` (per-file fields/types/row counts, vocab values and KPI values used for drift detection on the next export).

### `CHANGELOG.md` (package root)

Human-readable rendering of `data/changelog.json`: action-needed entries first, then all entries grouped by date, newest first.

### `data/source_workbooks/`

A copy of the good-news workbook (teammate-tracker names replaced in README text) and a PUBLIC copy of the policy workbook (internal discrepancy tab, teammate-tracker ID / Notes / Access notes columns and related README text removed). Reference only; do not deploy them to the public site.

