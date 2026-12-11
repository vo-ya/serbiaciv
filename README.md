# Serbia Civ

A runnable, Civilization-inspired atlas of Serbia, built as a static website. It includes a pannable hex map, real sampled elevation, rivers, 25 cities, five lenses (terrain, elevation, cities, population, heritage), searchable places, an Explorer, city statistics and linked source notes.

## Run locally

From this directory:

```sh
npm run dev
```

Open http://127.0.0.1:4173. Node is needed only for the convenience scripts/checks; the site itself has no JavaScript dependencies. Python 3 serves the static files. You can also serve `dist/` with any static web server.

## Validate

```sh
npm run check
```

Checks cover grid indexing, elevation bounds, official city-data joins and sex-total reconciliation. Browser QA covers the map, search, lens switching and Explorer.

## Data and reproducibility

- **RZS / Republički zavod za statistiku:** all 25 city populations and sex counts come from [2022 annual-average estimates, Table 4, release G20231179](https://publikacije.stat.gov.rs/G2023/HtmlE/G20231179.html), published 3 July 2023. Values are transcribed in `data/rzs-population-2022.csv` with original row labels. They describe administrative city areas, including surrounding settlements, not urban settlement populations. Belgrade uses Beogradska oblast; Niš, Užice, Vranje and Požarevac use whole-city totals rather than component municipalities.
- The header separately uses the **final 2022 census** national total, 6,647,003, from [RZS's census release](https://stat.gov.rs/en-us/vesti/20230428-konacnirezpopisa/). An annual-average estimate and a census count are different measures.
- **Natural Earth:** public-domain 1:10m country boundaries, river geometry and seven city coordinates. Eighteen additional city centers are manually curated approximate coordinates. No Natural Earth population figures are displayed.
- **Mapzen Terrain Tiles:** Terrarium zoom 7, one pixel sample at each hex center (approximately 0.9 km raster resolution). [Dataset and attribution](https://registry.opendata.aws/terrain-tiles/), [encoding](https://github.com/tilezen/joerd/blob/master/docs/formats.md). The output stores center elevation, not a hex mean.
- **UNESCO:** three selected sites, each with a link to its property record. This is not an exhaustive heritage inventory.

`npm run data` rebuilds the atlas. It requires Python 3, Pillow and curl, plus network access to Natural Earth and terrain tiles. Downloads are cached under `.cache/`; the prepared JSON is included so running the website does not need downloads. The RZS join uses the checked-in CSV because direct RZS downloads returned HTTP 403 in this environment. It does not claim automatic updates.

The local projection approximates longitude at 79.9 km/degree and latitude at 111.2 km/degree. Hex radius is 4 km (8 km corner-to-corner). Trees, crops and buildings are illustrative art, not measured land cover or building footprints. The terrain lens classifies center elevation, not ecological biomes.

Natural Earth's de facto border representation is retained. Kosovo is shown separately with a dashed disputed boundary, without expressing a position on status. The RZS 2022 census did not cover Kosovo; no census data is assigned there.

## Relationship to USA Civ

Inspired by Andrej Karpathy's [USA Civ](https://karpathy.ai/usaciv/). The original MIT-licensed hex-grid module is reused at `dist/vendor/hex.js`, with its license retained. The atlas uses USA Civ’s painterly terrain and city tile renderers, bevelled city banners, district plaques and cards, citizen figures, workforce component, icons, and City View stylesheet. Local adapters supply Serbian elevation, municipal employment and national sector shares. Map cover is illustrative. The US-specific statistics and art assumptions are not transplanted into Serbian data.

This is a first edition. Measured land cover, finer historical boundaries and local GDP yields remain future work. Those values are not fabricated in this version.

## Hosting

Deploy `dist/` to a static host. `.openai/hosting.json` records the private Sites project. No database, API keys or server runtime are required. Google Fonts are optional; system serif and sans-serif fallbacks work without them.

## Eurostat economy advisor

The economy advisor presents national GDP, GDP per person and real GDP growth for 2022–2025, with a year selector and nominal GDP chart. The exact JSON-stat API responses are pinned in `data/eurostat-*.json`; `scripts/integrate_eurostat.py` validates dimensions and preserves observation flags. GDP/growth use `nama_10_gdp` with `B1GQ`, `RS`, and units `CP_MEUR`/`CLV_PCH_PRE`; per-capita GDP uses `nama_10_pc` and `CP_EUR_HAB`. The snapshot was retrieved 11 December 2026. Its 2024 and 2025 observations are provisional. The national GDP analogy is called “gold yield”; no economic values are assigned to cities or map cells.

## Municipalities and places

The municipality lens joins 145 geoBoundaries polygons (2017, OpenStreetMap contributors, ODbL) to RZS annual-average population and workplace employment for 2022. The Explorer includes 173 RZS profiles. Five administrative city totals overlap their constituent units. Sector shares use classified employment; the district label uses the highest location quotient among sectors with at least 5% local share and a quotient above one. See the bundled municipalities-meta.json for source tables and reconciliation.

The settlement gazetteer contains 492 Serbia-coded populated places from GeoNames cities500 (CC BY 4.0, 11 December 2026). GeoNames rank controls symbol detail. UNESCO records include 13 components of five inscribed properties and nine selected tentative locations. Industry records include source URLs, vintage and operating-status notes. These layers are distributed as standalone snapshots in dist/data/.


Selecting a city opens its municipal workforce. Each qualifying sector gets a plaque on a nearby Serbian hex. Its position is schematic and its multiplier is the local job share divided by the national share. The citizen roster groups the 19 RZS workplace industries into nine illustrated families and uses largest-remainder rounding to allocate 20 figures. Selecting a figure reveals the underlying count and share. The measured unit is a registered job by workplace in 2022. Occupations and commuting are outside this dataset.
