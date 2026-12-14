# Municipal extracts

These UTF-8 tables use the names in the atlas's population history, without the Grad prefix. They contain whole administrative cities and municipalities only. Blank cells mean unavailable. Run `python3 scripts/build_indicators.py` after updating a snapshot.

## Demography

* [RZS population estimates for 2025, table 6](https://publikacije.stat.gov.rs/G2026/HtmlE/G20261178.html) gives total, 0–14, 15–64, 65+, mean age and life expectancy at birth by sex. [Vital events](https://publikacije.stat.gov.rs/G2026/HtmlE/G20261177.html) gives live births, all deaths and total fertility to two decimals. Use Beogradska oblast and whole Grad rows. Net migration comes from the [2025 internal migration release](https://publikacije.stat.gov.rs/G2026/HtmlE/G20261186.html) already in population-history.json. International moves are outside this measure.
* [RZS settlement comparison, 1948–2022](https://popis2022.stat.gov.rs/media/31418/4_uporedni-pregled-broja-stanovnika-1948-2022.xlsx), [archived workbook](https://web.archive.org/web/20251010145549id_/https://popis2022.stat.gov.rs/media/31418/4_uporedni-pregled-broja-stanovnika-1948-2022.xlsx). On sheet 1 exclude summary rows and settlements marked urban (L = u), then count settlements with I (2002) positive and those where twice K (2022) is strictly below I. A dash denotes zero. Group city subdivisions under their parent. Boundaries follow the 2022 release. Census definitions differ. The atlas uses RZS's non-urban classification as the definition of village.
