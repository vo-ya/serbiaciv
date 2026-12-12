# Serbia Civ

Explore Serbia through the terrain renderer and City View from Andrej Karpathy’s USA Civ. The atlas places 28 administrative cities and 117 municipal seats on an 8 km hex grid. Click a city or town to see what its residents do for work and which industries concentrate there.

[Open the atlas](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/) · [Phone controls](#try-city-view-on-your-phone) · [Illustrated guide](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/readme.html) · [Run locally](#run-locally) · [Original USA Civ](https://karpathy.ai/usaciv/)

![Terrain map of Serbia with city banners, rivers and the lens selector](dist/screenshots/terrain.jpg)

## Try City View on your phone

Drag the map with one finger to pan. Spread two fingers to zoom in around the point between them, or pinch them together to zoom out. Lift one finger to keep panning with the other.

1. Tap a town banner to open City View. To follow the example in the screenshot, [open Prijepolje](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#place=Prijepolje&kind=town&lens=terrain).
2. Choose **Workforce**, then **Hide details**. The card folds down to the town name, leaving its district plaques visible.
3. Tap **Show details** to resume reading Workforce, or tap the **Logistics ×1.9** plaque to see its 865 registered transport and storage jobs in 2022. The sector’s share of classified jobs was about 1.9 times the national share. Tap **×** to leave City View.

<img src="dist/screenshots/prijepolje-mobile.jpg" width="260" alt="Prijepolje on a phone with four district plaques around the town banner and the folded Show details card below">

## Find a map lens

Open **Lenses** in the lower-right dock, or press **L**. The picker groups all 20 lenses by subject. Each tile previews its map colours. Terrain and your three most recent lenses stay in the dock between visits. **Key** shows the active legend and its controls. Search in the top bar, or open **Advisors** for Economy, Explorer and the place directory. Click the overview map to recenter. [Open the lens picker](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#menu=lenses)

![Serbia Civ’s grouped lens picker with terrain, people, economy, workforce, resources, and culture and travel](dist/screenshots/lens-picker.jpg)

## Inside Belgrade, Niš and Novi Sad

Open **Lenses → People → Inside cities** or follow the link in City View. Select a city in the key, then click a municipality on the map or choose its name from the list.

- **Belgrade (17 municipalities) and Niš (5).** Boundary colours show average net monthly pay in 2025. Each profile includes pay and employed residents from 2022 through 2025, workplace industries, and occupations from the 2022 Census. Choose **Compare with the whole city** on a profile to open both areas in the Economy advisor. Vračar averaged 181,664 RSD a month and Niška Banja averaged 86,426 RSD. [Explore Belgrade](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=city-detail&area=Belgrade) · [Explore Niš](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=city-detail&area=Ni%C5%A1)
- **Novi Sad (16 settlements).** Markers show the 2022 census population of each settlement. The Novi Sad settlement counted 260,438 residents, within a city-wide total of 368,967. Pay and employment are available for the city as a whole. Under **Population layer**, choose **1 km² estimate · JRC 2020** to view the 794 cells bundled with the atlas. **1 km² census · RZS 2022** reads the official snapshot when one has been archived. Until then, the key explains the gap and shows the JRC estimate. Browsing the atlas makes no requests to RZS. [Open the bundled grid](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=city-detail&area=Novi+Sad&grid=estimate) · [RZS census tables](https://publikacije.stat.gov.rs/G2023/Pdf/G20234003.pdf#page=110)

The 2020 grid is a residential population model. JRC combined census inputs, including Serbia’s 2011 census, with mapped built-up land. Cells retain their original 1 km² footprints and values, including zeroes. Cells along the city boundary include people on both sides. [GHS-POP R2023A, Schiavina et al.](https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE) · [Method, Pesaresi et al.](https://doi.org/10.1080/17538947.2024.2390454) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

![Novi Sad and the Danube on the bundled population grid, with the darker cells marking larger estimated populations](dist/screenshots/novi-sad-population-grid.jpg)

![The five Niš municipalities shaded by average net monthly pay, with a municipality selector in the map key](dist/screenshots/nis-municipalities.jpg)

Novi Sad settlement centres are credited to GeoNames (CC BY 4.0) and Wikidata (CC0). Municipal outlines come from Eurostat GISCO’s 2022 boundaries at 1:1 million scale. © EuroGeographics for the administrative boundaries. [GISCO reuse terms](https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units)

## Where did pay rise while employment fell?

The **Explorer** compares all 145 mapped municipalities and whole cities for any pair of years from 2022 through 2025. Each dot is one area. Drag a rectangle across the chart to highlight those areas on the map and filter the table. Click a dot, a table row or a municipality to see the underlying figures and open its City View. You can also sort the table, change either axis, or colour the map by either growth measure. [Open the municipal Explorer](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#advisor=explorer)

Choose **Pay up, employment down** for 2022–2025 to find 65 areas. In Nova Varoš, average net monthly pay rose from 57,704 to 85,760 RSD (+48.6%), while registered employed residents fell from 3,835 to 3,752 (−2.2%). Pay is measured in current dinars and employment is by residence. The salary map groups places into fifths for each selected period. [RZS earnings](https://data.stat.gov.rs/Home/Result/2403040403?languageCode=en-US) · [RZS employment](https://data.stat.gov.rs/Home/Result/24021105?languageCode=en-US)

![The original USA Civ scatter plot, the filtered municipal ranking and the highlighted employment-growth map](dist/screenshots/growth-explorer.jpg)

## What grows around Arilje?

The **Farm resources** lens assigns an emblem to every mapped municipality using the 2023 agricultural census. For each of nine products, it calculates the municipality’s share of Serbia’s recorded area or livestock count. The largest share determines the emblem. Arilje accounted for **1,567.28 hectares of raspberries**, 8.41% of the nationwide raspberry area. Open a card to see all nine values. The marker sits at the municipal seat and the figures cover its whole territory. [Open Arilje’s raspberries](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=farms&resource=raspberries&place=Arilje&kind=farm) · [RZS agriculture census workbooks](https://popispoljoprivrede.stat.gov.rs/en-US/tabele/)

![Arilje and neighbouring raspberry-growing municipalities with the 2023 agricultural census card](dist/screenshots/arilje-raspberries.jpg)

## Commuting, tourism and national parks

- **Where people work** compares local registered jobs with registered employed residents in 2022. A card shows census counts of workers and students travelling to another settlement, with destinations grouped by municipality, district or abroad. Prijepolje recorded 3,541 workers and 2,258 students making these journeys. [Prijepolje on the map](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=workplace&place=Prijepolje&kind=municipality) · [RZS daily migrations](https://www.stat.gov.rs/en-US/vesti/20240719-dnevne-migracije)
- **Seasonal tourism** maps monthly registered overnight stays in 2025. Total stays are available for 132–140 of 145 areas in any given month and 142 across the year. The domestic and foreign split is verified for 12 whole areas. Cards show separately published resorts such as Zlatar under their own names. The 12 monthly municipal sums reconcile to **12,282,212** national overnight stays. Municipal totals come from a republication of RZS data, cross-checked against its monthly releases. [July in Nova Varoš](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=tourism&month=7&place=Nova%20Varo%C5%A1&kind=municipality) · [RZS tourism table](https://data.stat.gov.rs/Home/Result/220205?languageCode=en-US) · [Municipal extract](https://epreduzetnik.rs/statistika-turizam/)
- **Natural wonders** gives Fruška gora, Đerdap, Tara, Kopaonik and Šar-planina individual illustrated markers. Each card links its landscape, representative coordinates, designation year and protected area to published sources. [Open Tara](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=parks&place=Tara&kind=park) · [RZS national parks table](https://publikacije.stat.gov.rs/G2025/pdf/G20252058.pdf#page=291)

![July overnight stays in Nova Varoš and the separately reported guest breakdown for Zlatar](dist/screenshots/seasonal-tourism.jpg)

![Tara’s national park marker, illustrated landscape and protected area](dist/screenshots/tara-national-park.jpg)

## Zoom into a town

The national view marks all 145 city and municipal seats in the RZS reporting area. Seven additional cities in Kosovo i Metohija have Serbian map labels and open a **No data** card. Search accepts both `Priština` and `Приштина`. Labels share the available space, and the place directory lists every seat even when its map label is hidden. Search accepts spellings such as `Nova Varos` and `Pozarevac`.

Zoom toward western Serbia to see Prijepolje and Nova Varoš. Regional zoom reveals more town banners and main roads. Closer views add railway lines, smaller roads, power and mine symbols, village names and detailed terrain art. Game pieces occupy the 8 km grid. Forests, fields, built-up areas and water follow the satellite classification inside each hex. Road and rail lines follow generalized Natural Earth geometry. [Open Prijepolje](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#place=Prijepolje&kind=town&lens=terrain)

![Western Serbia at close zoom, with Prijepolje and Nova Varoš, transport routes and power stations](dist/screenshots/western-serbia.jpg)

## Inspect land cover

The Terrain view combines ESA WorldCover 2021 v200 with Mapzen elevation. Northwest lighting brings out ridges and valleys. At closer zoom, 200 m contours follow upland slopes, tree symbols sit inside forest patches, and hatching marks cropland. Illustrated mountain peaks mark measured local high points. Choose **Land cover** to see the classes directly. Each display cell represents the most common class in a block of 10 × 10 native satellite pixels, approximately 65–93 m across at these latitudes. Click a point to read its class and the area-weighted mix in the surrounding hex. The map describes 2021 conditions.

Both Prijepolje and Nova Varoš have built-up centres. Tree cover occupies 74.9% and 63.8% of their respective map hexes. [Open the two towns in Land cover](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#place=Prijepolje&kind=town&lens=landcover)

![Satellite-derived land cover around Prijepolje and Nova Varoš](dist/screenshots/land-cover.jpg)

## Explore a city

In Sremska Mitrovica, the 2022 census counted **27,322 working residents**. Of those, **4,559 worked in service and sales** (16.7%). City View represents them with three of its 20 citizen figures. Select a figure for its count and percentage, or expand **All occupation groups** for the full breakdown. Whole figures are allocated by largest remainder, so small groups can appear only in the breakdown. [Open Sremska Mitrovica](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#place=Sremska%20Mitrovica&kind=city&lens=terrain)

![Sremska Mitrovica with district plaques around its city hex and a roster of citizen figures](dist/screenshots/city-view.jpg)

Districts use a second measure, **registered jobs by workplace**. A sector qualifies when it accounts for at least 5% of local classified jobs and exceeds its national share. A plaque marked 1.4× means that sector’s local share is 1.4 times its share across Serbia. Each plaque sits on a nearby hex for display. The census occupational groups describe working residents, including people who commute elsewhere. [Census occupations](https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US) · [Registered employment](https://publikacije.stat.gov.rs/G2023/HtmlE/G20231025.html)

## Compare municipalities

The atlas has 20 lenses for terrain, settlements, population, the economy, agricultural resources, tourism and heritage. Choose **Population density** and select a municipality to see its population, area and residents per km². The calculation uses RZS’s 2022 annual-average population and the area of the simplified 2017 municipal polygon. Densities are approximate. [Open the density map](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=density)

![Serbian municipalities coloured by residents per square kilometre, with the five density bands and no-data key](dist/screenshots/population-density.jpg)

| In the atlas | Coverage and interpretation |
| --- | --- |
| Cities and settlements | 28 administrative cities, 117 other municipal seats, and a 492-record settlement gazetteer. Pančevo, Loznica and Prokuplje complete the original roster of 25. Serbia’s administrative register counts 29 cities including Priština/Prishtina, outside the 2022 RZS census coverage. [RZS territorial classification](https://www.stat.gov.rs/en-us/oblasti/registar-prostornih-jedinica-i-gis/administrativno-teritorijalna-podela-i-nstj-nivoi-1-2-3/) |
| Municipal statistics | 145 mapped areas and 173 searchable RZS profiles. Five whole-city profiles overlap their component municipalities. The other 168 sum to the national census occupation totals of 2,401,690 working residents, including 20,561 whose occupation was unknown. [Municipal metadata](dist/data/municipalities-meta.json) |
| Population | City banners use 2022 annual-average estimates for the administrative area, including surrounding settlements. The header gives the national census-day count, 6,647,003. [Population estimates, Table 4](https://publikacije.stat.gov.rs/G2023/HtmlE/G20231179.html) · [Final census results](https://stat.gov.rs/en-us/vesti/20230428-konacnirezpopisa/) |
| Places of industry and heritage | 129 power-plant and 19 mine or mineral-site records. Each carries its source, date or status where available. The heritage map distinguishes 13 component locations of five inscribed World Heritage properties from nine selected tentative locations. [Industry records](dist/data/industry.json) · [Heritage records](dist/data/heritage.json) |
| Economy advisor | Seven national series for 2022–2025 cover GDP, GDP per person, real growth, fixed investment, inflation, employment and unemployment. The advisor preserves each observation’s source flags. [Eurostat GDP](https://ec.europa.eu/eurostat/databrowser/view/nama_10_gdp/default/table?lang=en) · [GDP per capita](https://ec.europa.eu/eurostat/databrowser/view/nama_10_pc/default/table?lang=en) |

## Economy advisor

Select a year to compare all seven indicators. Select an indicator to see its definition, four-year trend, Eurostat table and release date. Employment covers residents aged 20–64. Unemployment measures the share of the labour force aged 15–74 seeking and available for work. In 2025, annual-average inflation was 4.1% and gross fixed capital formation was 22.8% of GDP (provisional). [Open the Economy advisor](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#advisor=economy) · [Eurostat indicators and filters](dist/data/economy-indicators.json)

![Serbia’s Economy advisor showing the national indicators and consumer-price inflation trend](dist/screenshots/economy.jpg)

### Compare local pay and employment

Choose **Compare municipalities**, a year and two places. RZS publishes average net and gross monthly salaries in dinars and the annual average number of registered employed residents. All three figures use municipality of residence. The table includes the published national benchmark. You can compare 173 areas or rank the 168 that do not overlap. The five whole-city totals are available individually. [Open the municipal comparison](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#advisor=economy&view=municipalities)

In 2025, average net monthly pay was 81,878 RSD in Prijepolje and 85,760 RSD in Nova Varoš. Registered employment averaged 8,863 and 3,752 residents, respectively. The selected year and places are shareable in the page address. [RZS annual earnings](https://data.stat.gov.rs/Home/Result/2403040403?languageCode=en-US) · [RZS registered employment by residence](https://data.stat.gov.rs/Home/Result/24021105?languageCode=en-US)

![Prijepolje and Nova Varoš alongside the RZS national benchmarks](dist/screenshots/municipal-economy.jpg)

## Run locally

From the repository root, start the static server with Python 3 and npm.

```sh
npm run dev
```

Open [localhost on port 4173](http://127.0.0.1:4173/). The prepared map, statistics and artwork are in `dist/`. You can serve that directory with any static web server. Running the atlas requires no API keys or data downloads.

```sh
npm run check
```

The checks cover grid geometry, official-data joins, national occupation totals, city coverage, district placement, municipal metrics and source flags.

## Data and credits

- The municipal Economy comparison rebuilds offline from the pinned RZS releases with `python3 scripts/import_municipal_employment.py` and `python3 scripts/build_municipal_economy.py`. Employment includes people with unallocated residence in the national total. [Annual salary extracts](data/rzs-municipal-salaries.json) · [Employment extracts](data/rzs-municipal-employment-extract.csv)
- The original RZS occupation workbook is pinned in [data](data/rzs-occupations-2022.xlsx). The [occupation importer](scripts/build_occupations.py) checks its SHA-256 digest, reads the Serbian worksheet and checks the non-overlapping local totals against every national category. The workplace series covers 19 industries and keeps the source’s missing-value flags.
- To rebuild the terrain and statistical layers, run `npm run data` with Python 3, Pillow, curl and network access. Geographic downloads are cached under `.cache/`. Gazetteer, industrial and UNESCO records are distributed as prepared snapshots in [dist/data](dist/data/). The Eurostat importer reads pinned JSON-stat responses and preserves their observation flags.
- The [land-cover importer](scripts/build_landcover.py) verifies six ESA source tiles and uses their native 10 m classifications to build the offline image tiles, overview and hex shares. Rebuild with Python, NumPy, Pillow and rasterio. Run `python3 scripts/build_hillshade.py` after the land-cover build to generate shaded terrain, contours and peak locations. The relief build also needs SciPy and Pillow with WebP support. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. [WorldCover data](https://esa-worldcover.org/en/data-access) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Serbia’s constitution identifies Kosovo and Metohija as part of Serbia. Kosovo declared independence in 2008 and its international status is disputed. The solid outer line traces the area claimed by Serbia. A dashed line marks the shared boundary. Satellite coverage extends across that line. RZS 2022 census statistics retain their surveyed extent. [Serbian government](https://www.srbija.gov.rs/kosovo-metohija/en/43376) · [International Court of Justice](https://www.icj-cij.org/case/141)
- Mapzen Terrarium supplies shaded relief and hex-centre elevations. Buildings and district plaques are schematic. Natural Earth supplies the river and boundary geometry. [Mapzen tiles](https://registry.opendata.aws/terrain-tiles/) · [Natural Earth](https://www.naturalearthdata.com/)
- The [Novi Sad grid importer](scripts/build_novi_sad_estimated_grid.py) extracts full cells intersecting the city boundary from a checksum-pinned JRC raster. To archive a complete official RZS release when available, run `node scripts/snapshot_novi_sad_census.mjs`. The importer reuses an existing snapshot unless passed `--refresh`. It stops after a failed request, honours retry delays, and updates the catalogue only after writing a complete snapshot with the original confidentiality flags.
- The [municipal seat importer](scripts/build_towns.py) reads the [GeoNames Serbia extract](https://download.geonames.org/export/dump/RS.zip). It joins each RZS municipality to its corresponding administrative unit and seat. Inđija, Brus and Babušnica use unique same-name populated-place records within their units. Seat banners use whole-area RZS populations. Locations share the hex grid, and a few seats use a neighbouring hex to stay distinct at this resolution.
- The [transport importer](scripts/build_transport.py) clips [Natural Earth roads](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/roads/) and [railways](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/railroads/) to the map boundary. Source scale rank controls the zoom at which each segment appears.
- Municipal geometry comes from geoBoundaries SRB ADM2 (2017), © OpenStreetMap contributors, ODbL 1.0. Settlement records come from GeoNames cities500, CC BY 4.0. [Municipal boundaries](dist/data/boundaries.geojson) · [GeoNames](https://www.geonames.org/)
- USA Civ supplies the hex grid, terrain and city renderer, banners, district plaques, citizen artwork, City View components and the Explorer scatter plot under the MIT license. [USA Civ](https://karpathy.ai/usaciv/) · [Bundled license](dist/usaciv/LICENSE)
