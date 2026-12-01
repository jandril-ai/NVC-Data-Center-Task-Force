#!/usr/bin/env python3
"""Schema smoke test for the dashboard data folder.

Fails (exit 1) if a file the page needs is missing, a required field is gone,
or a vocabulary value used in the data is unknown to manifest.vocab
(e.g. a new status group that needs a colour token).

Usage: python3 scripts/check_data.py [data_dir]
"""
import json
import sys
from pathlib import Path

REQUIRED = {
    "manifest.json": None,
    "kpi_cards.json": None,
    "good_news/feed.json": ["id", "headline", "summary", "source_url", "date_sort", "date_precision",
                            "impact_status", "category_groups", "primary_category_group", "state",
                            "in_chamber_nova", "chamber_jurisdictions", "secondary_source_urls"],
    "good_news/kpis.json": ["kpi", "value", "geography", "geography_scope", "year", "derived_or_quoted", "source_url"],
    "good_news/sources.json": ["title", "url", "publisher"],
    "policy/tracker.json": ["id", "level", "title", "summary", "status", "status_group", "affected_jurisdictions",
                            "affects_all_8", "next_action_date", "next_action_sort", "public_comment_open",
                            "primary_source_url", "secondary_source_urls", "upcoming_event_ids"],
    "policy/calendar.json": ["event_id", "date", "date_sort", "date_precision", "item_id", "body", "level",
                             "affected_jurisdictions", "status_group", "date_confidence", "link"],
    "policy/concluded.json": ["id", "level", "title", "summary", "outcome", "outcome_group", "outcome_date",
                              "last_action_date", "affected_jurisdictions", "affects_all_8", "primary_source_url"],
    "policy/sources.json": ["title", "url", "publisher"],
}
DATASETS = {
    "ds1_loudoun_dc_revenue": ["fiscal_tax_year", "status", "line_item", "value"],
    "ds2_pwc_dc_revenue": ["tax_year", "status", "real_property_usd_m", "computer_equipment_usd_m", "total_dc_revenue_usd_m"],
    "ds4_tax_rates": ["locality", "year", "rate", "value"],
    "ds5_qcew_jobs_wages": ["year", "area", "industry", "average_annual_pay_usd", "disclosure"],
    "ds7_principal_taxpayers": ["locality", "year", "rank", "taxpayer_as_listed", "assessed_value_usd_b", "classification_analyst"],
    "n1_propertytax_rollup": ["state", "jurisdiction", "year", "amount_usd", "included_in_floor"],
    "n2_qcew_518210_states": [],
}
KPI_CARD_FIELDS = ["id", "order", "headline_value", "label", "badge", "caveat", "source_url", "source_label"]
KNOWN_LEVELS = {"federal", "state", "local", "utility_grid"}          # have colour tokens in styles.css
KNOWN_STATUS = {"scheduled", "open_for_comment", "awaiting_decision", "in_committee",
                "under_review", "deferred", "adopted", "in_litigation"}  # have colour tokens in styles.css
KNOWN_OUTCOMES = {"passed", "failed", "mixed"}


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "data")
    errors, warnings = [], []

    def load(rel):
        p = root / rel
        if not p.exists():
            errors.append(f"missing file: {rel}")
            return None
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except Exception as e:  # noqa: BLE001
            errors.append(f"invalid JSON: {rel}: {e}")
            return None

    def check_records(rel, obj, fields):
        if obj is None:
            return []
        recs = obj.get("records")
        if not isinstance(recs, list):
            errors.append(f"{rel}: no 'records' array")
            return []
        for i, r in enumerate(recs):
            missing = [f for f in fields if f not in r]
            if missing:
                errors.append(f"{rel}: record {i} missing {missing}")
                break
        return recs

    data = {rel: load(rel) for rel in REQUIRED}
    recs = {rel: check_records(rel, data[rel], f) for rel, f in REQUIRED.items() if f}

    man = data["manifest.json"] or {}
    vocab = man.get("vocab", {})
    for k in ("jurisdictions", "levels", "status_groups", "category_groups"):
        if not vocab.get(k):
            errors.append(f"manifest.vocab.{k} missing or empty")
    if not man.get("generated_at"):
        errors.append("manifest.generated_at missing")

    cards = data["kpi_cards.json"] or {}
    for group in ("nova_cards", "national_context"):
        for c in cards.get(group, []) or []:
            miss = [f for f in KPI_CARD_FIELDS if f not in c]
            if miss:
                errors.append(f"kpi_cards.{group}.{c.get('id')}: missing {miss}")
    if not cards.get("nova_cards"):
        errors.append("kpi_cards.nova_cards is empty")

    for name, fields in DATASETS.items():
        rel = f"good_news/datasets/{name}.json"
        check_records(rel, load(rel), fields)

    # Optional files: must parse if present
    p = root / "policy/calendar_archive.json"
    if p.exists():
        check_records("policy/calendar_archive.json", load("policy/calendar_archive.json"), [])

    # Vocabulary consistency
    jur_ids = {j.get("id") for j in vocab.get("jurisdictions", [])}
    status_ids = {s.get("id") for s in vocab.get("status_groups", [])}
    cat_ids = {c.get("id") for c in vocab.get("category_groups", [])}
    levels = set((vocab.get("levels") or {}).keys())
    for r in recs.get("policy/tracker.json", []):
        if r.get("level") not in levels:
            errors.append(f"tracker {r.get('id')}: level '{r.get('level')}' not in manifest.vocab.levels")
        if r.get("status_group") not in status_ids:
            errors.append(f"tracker {r.get('id')}: status_group '{r.get('status_group')}' not in vocab")
        bad = set(r.get("affected_jurisdictions") or []) - jur_ids
        if bad:
            errors.append(f"tracker {r.get('id')}: unknown jurisdictions {sorted(bad)}")
    for r in recs.get("good_news/feed.json", []):
        bad = set(r.get("category_groups") or []) - cat_ids
        if bad:
            warnings.append(f"feed {r.get('id')}: category group(s) {sorted(bad)} not in vocab (shown with raw id)")
    tracker_ids = {r.get("id") for r in recs.get("policy/tracker.json", [])}
    for e in recs.get("policy/calendar.json", []):
        if e.get("item_id") not in tracker_ids:
            warnings.append(f"calendar {e.get('event_id')}: item_id {e.get('item_id')} not in tracker (row shows without link)")

    # Values that need a code/style change (new colour token)
    new_levels = levels - KNOWN_LEVELS
    if new_levels:
        warnings.append(f"new level(s) {sorted(new_levels)}: add --level-<id> colour in styles.css")
    new_status = status_ids - KNOWN_STATUS
    if new_status:
        warnings.append(f"new status group(s) {sorted(new_status)}: add --status-<id> colour in styles.css")
    new_out = {r.get("outcome_group") for r in recs.get("policy/concluded.json", [])} - KNOWN_OUTCOMES - {None}
    if new_out:
        warnings.append(f"new outcome group(s) {sorted(new_out)}: add colour in concludedCard (app.js)")

    for w in warnings:
        print("WARN ", w)
    for e in errors:
        print("ERROR", e)
    counts = {rel: len(r) for rel, r in recs.items()}
    print("rows:", ", ".join(f"{k} {v}" for k, v in counts.items()))
    if errors:
        print(f"FAILED: {len(errors)} error(s)")
        sys.exit(1)
    print(f"OK ({len(warnings)} warning(s))")


if __name__ == "__main__":
    main()
