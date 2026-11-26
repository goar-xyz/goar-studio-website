---
name: python-data-analytics
description: Run fast local analytical pipelines on CSV, Parquet, and JSON datasets using DuckDB, Polars, schema checks, and clean charts.
license: MIT
---
# Python Polars & DuckDB Analytics

## Objective
Transform raw operational exports into trustworthy metrics, cohort tables, and reproducible reports in seconds.

## Playbook
1. **Fast Local Engine**:
   - Query Parquet/CSV/JSON directly with DuckDB SQL or lazy Polars frames (`scan_parquet` / `scan_csv`) instead of loading bloated pandas objects into RAM.
2. **Data Quality Gates**:
   - Assert row counts, null rates, primary-key uniqueness, currency units, and timezone normalization before computing rollups.
3. **Metric Clarity**:
   - Define numerators, denominators, date windows, and exclusion filters explicitly alongside every KPI so stakeholders can reproduce every number.
4. **Reproducible Outputs**:
   - Export clean summary tables (CSV/Parquet/JSON) and publication-ready charts with clear titles, units, and sample sizes.
