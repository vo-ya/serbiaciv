---
name: serbiaciv-statistical-lens
description: Add or refresh a Serbia Civ statistical indicator, from an official extract through municipal joins, derived measures, map colours, coverage and rankings. Use for changes to data or calculations. For a review alone use serbiaciv-data-audit.
---

# Build a statistical lens

Start with the [municipal extract notes](../../../data/indicators/README.md) and the closest existing metric in [the offline builder](../../../scripts/build_indicators.py) and [indicator definitions](../../../dist/indicators.js). Most new one-period municipal measures flow through that registry. For a historical series inspect `dist/timeline.js`. National Eurostat observations belong in the economy advisor. A regional estimate can appear on the map with explicit regional labelling.

## Define the observation

- Record the source URL, publisher, table or sheet and column, reference year, numerator, denominator, unit, geographic level, exclusions and retrieval details. Prefer the original statistical release. Retain the smallest reproducible input in `data/` with source notes. Keep revisions separate from older reference periods.
- Check distinctions that change the meaning. Examples include jobs by workplace versus employed residents, occupied homes versus all dwellings, and census counts versus annual-average population. Explain any difference in reference dates. Avoid assigning a national figure to individual municipalities.
- Match the area IDs in `dist/data/population-history.json`. The current universe covers 145 whole administrative cities and municipalities. Do not double count urban subdivisions alongside their parent. Preserve coverage gaps and the existing treatment of incomplete censuses. Keep published zeroes, blanks and suppressed values distinct in the source notes.

## Implement the calculation

1. For a new `data/indicators/*.csv` extract use UTF-8 and one `area` per row. Match the history name with only the leading `Grad ` removed. The reader parses nonblank cells as JSON numbers. Leave missing observations blank. Check both extra and unmatched names, including diacritics.
2. Derive fields in `build()`, retaining components needed by the detail card. Reuse `ratio(value, total, scale)` for positive denominators. Its default scale is 100. For example `ageing` is `old / young × 100`, while `seniors` uses all residents. Never round before ranking or applying colour breaks. Guard null inputs, and reconcile counts against independently published totals where available.
3. Run `python3 scripts/build_indicators.py` from the root after changing the extract or calculation. Inspect the diff in `dist/data/indicators.json`. Use `npm run data` only for a rebuild that needs its broader import chain. It can access the network and regenerate unrelated files.
4. Add a stable ID to the appropriate `group` in `dist/indicators.js`. Supply label, period, unit, ascending inclusive lower bounds, explanation, source pairs, detail fields and precision. Choose breaks from the observed distribution, use a diverging scale for meaningful sign changes and supply one more colour than breaks. Check the exact boundary values.
5. For region-level observations follow `internet`, including the `regionOf` join in `loadIndicators` and the `regional` flag. For unordered categories follow `heatingFuel`, including labels, format and `categorical`. Both flags keep these measures out of municipal rankings. Standard numeric indicators feed `municipalLenses`, the picker and profiles automatically. Only add `cityBadges` for an intentional featured card.

## Verify the result

- Add checks in `scripts/check_indicators.mjs` for an independently calculated example, a real zero or missing case when relevant, expected coverage and the unit. Partial coverage belongs in the coverage expectations. Check that every detail field exists and every numeric colour band is used.
- Run `node scripts/check_indicators.mjs` and `node scripts/check_profiles.mjs`. For time-dependent data also run `node scripts/check_timeline.mjs` and the applicable series tests. Check topic counts in `scripts/check_browser.cjs` when adding an indicator.
- Verify the actual map legend, source table, boundary colours, comparison, export and City View rank where applicable. Check a missing-data municipality and both Serbian scripts. Report source period, observed area count, exclusions and any comparability limits. Follow `AGENTS.md` for shared checks.
