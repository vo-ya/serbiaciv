---
name: serbiaciv-data-audit
description: Review Serbia Civ data for geographic gaps, possible duplicates, missing observations, stale sources, incorrect joins and expansion opportunities. Use for diagnosis and prioritisation. Edit data only when requested.
---

# Audit atlas data

Start with the requested geography, period and type of evidence. For an audit alone leave the checkout unchanged. Use the relevant notes in `data/` and the checking scripts listed in `package.json`. Never infer that a municipality lacks a museum simply because its collection has no entry in the atlas.

## Establish coverage

From the repository root run the [read-only coverage report](scripts/coverage.mjs). With no argument it prints JSON summaries of galleries and registered statistical indicators. Pass a gallery or indicator ID for details.

```sh
node .agents/skills/serbiaciv-data-audit/scripts/coverage.mjs museums
node .agents/skills/serbiaciv-data-audit/scripts/coverage.mjs villageLoss
```

- For galleries distinguish localities from administrative areas. The report uses `area` or the parent city and groups Sopot under Belgrade, as the gallery does. Look at unresolved names and town-centre fallbacks before interpreting gaps. Site coordinates and a nearest town alone cannot establish administrative boundaries.
- For indicators the report uses the app loader and includes regional values on the areas displaying them. A full map of regional estimates still represents only regional observations. Check the source denominator and population covered. Separate a real zero, a suppressed value, an incomplete census and an undefined ratio. For non-registry datasets such as monthly tourism, inspect the relevant builder and its targeted tests.
- The report is a snapshot. It cannot establish completeness, live URL availability, licensing or freshness. If a load fails, inspect the input keys and the targeted test failure before drawing conclusions.

## Investigate leads

- Run `node scripts/check_museums.mjs` for catalogue integrity, or `node scripts/check_indicators.mjs` and `node scripts/check_profiles.mjs` for statistical coverage, ranks and sources. For offline drift use `node scripts/offline_manifest.mjs --check`, which leaves the manifest unchanged.
- Duplicate candidates compare normalized English and Serbian names within a city, or titles within a museum and creator. Inspect the actual images, file histories, collection numbers and identities. Different portraits can share a title. Different titles can describe the same object. Check close coordinates separately, including sites that share a campus and intentional `related` pairs. Preserve the IDs until identity is established.
- For freshness or external coverage requests compare the recorded reference period with the latest comparable primary release or institutional catalogue. Check geography, units, revisions and access to the source. Cite the exact table or page. Treat an unreachable page as unverified. Do not rank municipalities by the number of curated entries as a proxy for cultural activity.

## Report

Lead with findings that affect interpretation or navigation. Give the scope and denominator, observed evidence, affected IDs or paths, source links and a concrete correction or verification step. Separate confirmed defects, review candidates and worthwhile additions. If expansion was requested, prioritise verified venues, places or periods that improve coverage. State what could not be checked.
