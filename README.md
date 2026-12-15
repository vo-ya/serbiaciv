# Serbia Civ

Serbia Civ is an interactive atlas of Serbia with 86 map lenses. Compare population, jobs and living standards across 145 cities and municipalities, or explore museum collections, Brutalist architecture and memorial parks.

[Open the atlas](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/) · [Culture collections](#explore-art-architecture-and-memorials) · [Phone controls](#try-city-view-on-your-phone) · [Illustrated guide](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/readme.html) · [Run locally](#run-locally) · [Codex skills](#codex-skills) · [Original USA Civ](https://karpathy.ai/usaciv/)

![Terrain map of Serbia with city banners, rivers and the lens selector](dist/screenshots/terrain.jpg)

## Start exploring

The atlas uses the terrain renderer and City View from Andrej Karpathy’s USA Civ to place 28 administrative cities and 117 municipal seats on an 8 km hex grid. Click a city or town to see what its residents do for work and which industries concentrate there.

The language menu beside the crest switches between English, Serbian Latin and Serbian Cyrillic. The browser remembers your choice. Some source descriptions retain their original wording.

- **Find a place.** Press `/` and type `Niš`, `Nis` or `Ниш`. Enter opens the first match. The arrow keys move through grouped results. Try `Beograd` or `Београд` for Belgrade.
- **Take a tour.** Open **Advisors → Discover Serbia**. Follow the Danube from Petrovaradin to Lepenski Vir, compare three places by occupation or industry, visit a random town or play the five-question geography quiz. The introductory tour can be skipped and replayed.
- **Customize the map.** Under **Advisors → Map display**, switch banners, population labels, municipal outlines, roads, railways, rivers, trees and peaks, or neighbouring cities and routes. The high contrast scale runs from light to dark. Grey marks unavailable values. **Hide controls** clears the map. Press Escape or use **Show controls** to return.
- **Save your view.** Open **Share** for a link, a map PNG or a City View card PNG. Links record the map centre and zoom, selected place, lens, filters and comparison divider. Use browser Back and Forward to revisit selections. **Saved places** stores named collections locally in this browser.

## Try City View on your phone

Drag the map with one finger to pan. Spread two fingers to zoom in around the point between them, or pinch them together to zoom out. Lift one finger to keep panning with the other. Drag the City View heading up for a full card or down to return to half height and then to the folded card.

1. Tap a town banner to open City View. To follow the example in the screenshot, [open Prijepolje](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#place=Prijepolje&kind=town&lens=terrain).
2. Choose **Workforce**, then **Hide details**. The card folds down to the town name, leaving its district plaques visible.
3. Tap **Show details** to resume reading Workforce, or tap the **Logistics ×1.9** plaque to see its 865 registered transport and storage jobs in 2022. The sector’s share of classified jobs was about 1.9 times the national share. Tap **×** to leave City View.

<img src="dist/screenshots/prijepolje-mobile.jpg" width="260" alt="Prijepolje on a phone with four district plaques around the town banner and the folded Show details card below">

## Find a map lens

Open **Lenses** in the lower-right dock, or press **L**. The picker groups lenses by subject. Choose a topic to narrow the list. Each tile has a miniature map and a short description. Desktop keeps Terrain and the three most recent lenses in the dock. Phones show the active lens. **Key** shows the active legend and its controls. Search in the top bar, or open **Advisors** for Economy, Explorer and the place directory. Click the overview map to recenter. [Open the lens picker](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#menu=lenses)

![Demographics and ageing selected in the lens picker beside the population balance map](dist/screenshots/lens-picker.jpg)

## Explore art, architecture and memorials

Open **Lenses → Culture & travel**. Click a frame on the map or choose **Browse collection** to filter the photographs by region, city and period. **Show on map** keeps your selection. You can also search for a title, artist, building or memorial in either Serbian script. In City View, look for the illustrated collections under **Overview**.

### Museums & Art

[Explore the museum map](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums) or [browse 575 records from 60 museums and heritage sites in 44 locations](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums&gallery=1). Zoom in to separate museums in the same city. Open a work to find its museum, Wikimedia Commons record, image credits and, where available, the artist’s biography and virtual tour.

Start at [Lepenski Vir](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums&art-museum=lepenski-vir&gallery=1) to browse 29 sculptures, ornaments and other exhibits. Open [Foremother](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums&art=98610743) and select **Compare with** to switch between the site display and the National Museum of Serbia in Belgrade. The [museum’s guide](https://www.narodnimuzej.rs/o-muzeju/izlozbeni-prostori/muzej-lepenski-vir/) explains how copies mark the places where the sculptures were found. You can also visit [Viminacium](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums&art-museum=viminacium&gallery=1), [Oplenac](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums&art-museum=oplenac&gallery=1) and the [Krajina Museum in Negotin](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums&art-museum=krajina&gallery=1).

Try [Sava Šumanović’s 22 works](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums&art-artist=Sava+%C5%A0umanovi%C4%87&gallery=1). **Map this artist** shows the four institutions in Novi Sad, Belgrade and Šid. Open [Luxembourg Park](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=museums&art=151772581) for the Šid gallery’s virtual tour. The **Art quiz** asks you to identify a painter.

The catalogue shows selected holdings. Check with the museum before travelling, since display can change. [Collection sources and image terms](data/museums.md)

![The collection browser with artwork, artist, date and city filters](dist/screenshots/museum-collection.jpg)

### Brutalist Architecture

[Browse 43 buildings and ensembles in 12 cities and towns](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=brutalism&gallery=1). Compare [Hotel Zlatibor in Užice](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=brutalism&site=27548961) with [Genex Tower in Belgrade](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=brutalism&site=52168631). Filter by architect, use or decade. The style filter separates [27 Brutalist examples](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=brutalism&art-style=Brutalism&gallery=1) from 16 related modernist works. Look for [Block 23 in New Belgrade](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=brutalism&site=156425593) or [the Faculty of Philosophy in Novi Sad](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=brutalism&site=4255199). Missing dates appear as *Undated*.

![Buildings in Belgrade, Užice, Novi Pazar, Novi Sad, Kragujevac and Aranđelovac](dist/screenshots/brutalist-architecture.jpg)

### Memorial Parks

[Open the memorial map](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=memorials) to explore 38 parks, cemeteries and monuments linked to the Second World War across 29 areas. Visit [Knjaževac Memorial Park](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=memorials&site=134682821), [Crna Ćuprija near Žabalj](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=memorials&site=91158544) or the [Šumatno Hill memorial on Zlatibor](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=memorials&site=200820463). Each entry links to a historical account. A date can refer to the featured monument within an older park. At [Kosmaj](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=memorials&site=165452295), select a designer to find other sites they worked on. **Locate on map** centres the selected photograph, including parks outside town. Lines connect nearby photographs to their mapped locations.

![The Kosmaj memorial with a historical note, designers and links to sources](dist/screenshots/memorial-kosmaj.jpg)

Use **Save work** or **Save place** to build a list in this browser. Each lens keeps its own list. To share an individual record, copy the address while it is open. The atlas download includes all three collections and their preview images. External websites and tours need an internet connection. [Building and memorial sources and image terms](data/cultural-sites.md)

## Municipal indicators

Find 58 indicators by topic in **Lenses**. Click a municipality for its inputs and sources. Open City View → Overview and expand a topic to jump from a value to its map. Use **Advisors → National rankings** or **Compare** to see how places differ. Ranks cover reporting areas only. Rebuild the [pinned municipal extracts](data/indicators/README.md) offline with `python3 scripts/build_indicators.py`.

### Demographics and ageing

[Population balance](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=populationBalance) combines births, deaths and internal moves per 1,000 residents. In 2025 Čajetina had 154 births, 198 deaths and a net gain of 385 people moving within Serbia, a balance of +341. International migration is excluded. Compare the migration rate, three age shares, average age, residents aged 65+ per 100 children under 15, fertility and life expectancy by sex. [RZS 2025](https://publikacije.stat.gov.rs/G2026/HtmlE/G20261178.html)

**Village decline** counts the share of non-urban settlements with residents in 2002 that lost more than half their population by 2022. Sremski Karlovci has no eligible village.

### Housing and infrastructure

Separate [abandoned homes](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=abandoned) from temporarily vacant and occasional-use dwellings. Compare occupied floor area per resident, residential buildings built through 1945 and public sewer connections. The 2022 census combines 1919–1945, so a strict pre-1945 cutoff is unavailable. Heating shows the leading reported fuel and wood use outside district heating in 2011. Internet access is the 2025 survey figure for each of four regions.

### Work and living standards

[Real pay growth](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=realPay) removes national inflation from the change in net salaries. Nova Varoš gained 21.5% in real terms from 2022 to 2025. Pay convergence tracks the change in local pay relative to Serbia. **Buying 50 m²** covers 49 matching areas with published urban new-build prices. Other maps show local budget receipts, active businesses, industry diversity, the top three industries’ job share and the share of residents commuting to another settlement for work.

### Education and society

Compare university education and computer literacy among residents aged 15+, household size and the share of households with one older person living alone. [School-age change](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=schoolChange) covers residents aged 7–14 in 2022 and 2023. Marriage, divorce and public network physician rates use 2023 population. Hospital beds use 2024 regional rates. The South Bačka municipal doctor counts sum to 338 fewer than the published district total.

### Resources and environment

Compare tree cover, farmland per resident, mean elevation and ruggedness with sunshine, rain, snow and fine particles. Climate and PM2.5 reflect model grid cells at municipal seats in 2025. [Renewable capacity](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=renewables) sums known ratings in 28 areas. The 2017 electricity map uses estimated generation at ten large stations in six areas. Missing plants and missing ratings stay outside the ranking.

### City indicators and travel

In **City View → Overview**, six illustrated cards show Food, Industry, Knowledge, Culture, Tourism and Connectivity. Select one to open the map, inspect its inputs and jump to **National rankings**. Rank 1 is the largest value. For [Connectivity](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=access), that means the greatest average distance to a motorway, railway and major city. The three individual maps use straight-line distances from the municipal seat.

Food uses the 2011 wheat and maize harvest per resident. Industry measures the local job share in manufacturing and mining. Knowledge averages the shares of university graduates and working professionals. Culture counts listed heritage sites of exceptional importance. Tourism shows 2025 guest nights per resident. Across the 131 areas reporting all twelve months, compare the busiest month’s average nightly guests per 100 residents with the [share of nights in the three busiest months](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=seasonality).

![Six illustrated indicators with national ranks for Prijepolje in City View](dist/screenshots/city-indicators.jpg)

## Compare maps through time

Open **Lenses → Through time** and choose a metric. Drag the slider, select a year or press **Play**. Each lens keeps the same colour breaks between years. In the key of a municipal statistics lens, select **Compare on the right** and drag the divider. Both sides pan and zoom together. Choose **Single map** to finish.

![Change in census population on the left and net monthly pay on the right](dist/screenshots/time.jpg)

| Lens | Period | Interpretation |
| --- | --- | --- |
| Census population | 2002, 2011, 2022 | Residents counted in each census, aggregated to whole cities and municipalities |
| Population change | 2002–2011, 2011–2022, 2002–2022 | Percentage change between census counts, including the effects of births, deaths and migration |
| Internal migration | 2022–2025 | Arrivals minus departures for permanent changes of residence within Serbia |
| Net monthly pay | 2022–2025 | Annual average of net monthly pay in current RSD by residence |
| Employed residents | 2022–2025 | Annual average of registered employed residents, wherever they work |

The historical series uses [RZS comparative 2002 and 2011 figures](https://publikacije.stat.gov.rs/G2014/Pdf/G20144008.pdf#page=24) on the 2011 administrative division and [2022 census totals](https://publikacije.stat.gov.rs/G2023/Pdf/G20234010.pdf#page=34). Whole-city totals avoid double-counting subdivisions. The map keeps the same simplified outlines as years change. Census definitions and boundaries can differ between releases. [Incomplete 2011 coverage](https://www.stat.gov.rs/en-us/vesti/20240222-uporedni-pregled-br-stanovnika-i-domacinstava/?a=0&s=1102) excludes Preševo and Bujanovac from that year's map and any change involving 2011. The [bundled series](dist/data/population-history.json) retains the raw counts for reconciliation and links all four migration releases.

## Inside six cities

Open **Lenses → People → Inside cities** or follow the link in City View. Select a city in the key, then click a municipality on the map or choose its name from the list.

- **Belgrade (17 municipalities) and Niš (5).** Boundary colours show average net monthly pay in 2025. Each profile includes pay and employed residents from 2022 through 2025, workplace industries, and occupations from the 2022 Census. Choose **Compare with the whole city** on a profile to open both areas in the Economy advisor. Vračar averaged 181,664 RSD a month and Niška Banja averaged 86,426 RSD. [Explore Belgrade](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=city-detail&area=Belgrade) · [Explore Niš](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=city-detail&area=Ni%C5%A1)
- **Užice, Požarevac and Vranje** each have two mapped municipalities. Compare Užice with Sevojno, Požarevac with Kostolac or Vranje with Vranjska Banja. All five cities with subdivision boundaries together cover 28 city municipalities.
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
- **Worker flows to Belgrade.** Select one of the six origins in the workplace lens to see its 2022 count. The lines connect administrative seats schematically. The public census tables give destination groups across Serbia. The six specific connections come from [RZS figures reported by N1 and reproduced by eKapija](https://ba.ekapija.com/sr/news/5648718/mirniji-zivot-i-niza-rata-za-stan-zasto-ljudi-sve-vise-biraju). Other connections may exist even where no line appears.
- **Seasonal tourism** maps monthly registered overnight stays in 2025. Total stays are available for 132–140 of 145 areas in any given month and 142 across the year. The domestic and foreign split is verified for 12 whole areas. Cards show separately published resorts such as Zlatar under their own names. The 12 monthly municipal sums reconcile to **12,282,212** national overnight stays. Municipal totals come from a republication of RZS data, cross-checked against its monthly releases. [July in Nova Varoš](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=tourism&month=7&place=Nova%20Varo%C5%A1&kind=municipality) · [RZS tourism table](https://data.stat.gov.rs/Home/Result/220205?languageCode=en-US) · [Municipal extract](https://epreduzetnik.rs/statistika-turizam/)
- **Natural wonders** gives Fruška gora, Đerdap, Tara, Kopaonik and Šar-planina individual illustrated markers. Each card links its landscape, representative coordinates, designation year and protected area to published sources. [Open Tara](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=parks&place=Tara&kind=park) · [RZS national parks table](https://publikacije.stat.gov.rs/G2025/pdf/G20252058.pdf#page=291)

![Reported worker flows to Belgrade with the Pančevo origin selected](dist/screenshots/routes.jpg)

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

Open a banner and select **Overview**. The card identifies the reporting area, its largest industry, an unusual rank and the change between censuses. Select a figure to open its ranking, or **Compare** to examine two places side by side. Neighbours share a mapped edge. Similar economies have the closest distribution of jobs across 19 industries.

![Novi Sad with four ranked indicators and comparisons with other areas](dist/screenshots/profile.jpg)

The regional trend chart sets 2022 to 100 for the selected area, its region and Serbia. Regional pay uses RZS's published values. Regional employment sums the non-overlapping mapped areas. Expand **Annual figures** to see the original units.

**Advisors → National rankings** orders whole cities and municipalities by the selected measure. Ties share a rank. Coverage varies by indicator. The annual tourism ranking includes the 131 places with all twelve months reported. Select a row to open City View.

In Sremska Mitrovica, the 2022 census counted **27,322 working residents**. Of those, **4,559 worked in service and sales** (16.7%). City View represents them with three of its 20 citizen figures. Select a figure for its count and percentage, or expand **All occupation groups** for the full breakdown. Whole figures are allocated by largest remainder, so small groups can appear only in the breakdown. [Open Sremska Mitrovica](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#place=Sremska%20Mitrovica&kind=city&lens=terrain)

![Sremska Mitrovica with district plaques around its city hex and a roster of citizen figures](dist/screenshots/city-view.jpg)

Districts use a second measure, **registered jobs by workplace**. A sector qualifies when it accounts for at least 5% of local classified jobs and exceeds its national share. A plaque marked 1.4× means that sector’s local share is 1.4 times its share across Serbia. Each plaque sits on a nearby hex for display. The census occupational groups describe working residents, including people who commute elsewhere. [Census occupations](https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US) · [Registered employment](https://publikacije.stat.gov.rs/G2023/HtmlE/G20231025.html)

## Compare municipalities

The atlas has lenses for terrain, settlements, population, the economy, agricultural resources, tourism and heritage. Choose **Population density** and select a municipality to see its population, area and residents per km². The calculation uses RZS’s 2022 annual-average population and the area of the simplified 2017 municipal polygon. Densities are approximate. [Open the density map](https://serbia-civ-atlas.resplendentcoin8.chatgpt.site/#lens=density)

![Serbian municipalities coloured by residents per square kilometre, with the five density bands and no-data key](dist/screenshots/population-density.jpg)

| In the atlas | Coverage and interpretation |
| --- | --- |
| Cities and settlements | 28 administrative cities, 117 other municipal seats, and a 492-record settlement gazetteer. Pančevo, Loznica and Prokuplje complete the original roster of 25. Serbia’s administrative register counts 29 cities including Priština/Prishtina, outside the 2022 RZS census coverage. [RZS territorial classification](https://www.stat.gov.rs/en-us/oblasti/registar-prostornih-jedinica-i-gis/administrativno-teritorijalna-podela-i-nstj-nivoi-1-2-3/) |
| Municipal statistics | 145 mapped areas and 173 searchable RZS profiles. Five whole-city profiles overlap their component municipalities. The other 168 sum to the national census occupation totals of 2,401,690 working residents, including 20,561 whose occupation was unknown. [Municipal metadata](dist/data/municipalities-meta.json) |
| Population | City banners use 2022 annual-average estimates for the administrative area, including surrounding settlements. The header gives the national census-day count, 6,647,003. [Population estimates, Table 4](https://publikacije.stat.gov.rs/G2023/HtmlE/G20231179.html) · [Final census results](https://stat.gov.rs/en-us/vesti/20230428-konacnirezpopisa/) |
| Places of industry and heritage | 129 power-plant and 19 mine or mineral-site records. Each carries its source, date or status where available. The heritage map distinguishes 13 component locations of five inscribed World Heritage properties from nine selected tentative locations. Six additional [cultural landmarks](dist/landmarks.js) have separate symbols and source links. [Industry records](dist/data/industry.json) · [Heritage records](dist/data/heritage.json) |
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

Use Node.js 20 or later. The checks validate geography, historical totals, ranks, commuter counts, translations, map gestures and the offline file inventory. After modifying files under `dist/`, run `npm run offline` to regenerate the inventory before running `npm test`.

### Browser tests

With the server running, use a second terminal for the Playwright checks. Only these checks need a browser dependency.

```sh
npm install
npx playwright install chromium
npm run check:browser
```

Alternatively, set `CHROME_CHANNEL=chrome` for an installed Chrome browser. The suite uses isolated browser contexts and exercises all lenses, the phone layout, search, Back and Forward, exports, language persistence, failed requests and an offline reload.

### Use the atlas offline

Serve the app on localhost or HTTPS. In **Advisors → Map display**, select **Download atlas** and wait for confirmation. This saves the app, maps, datasets and illustrated guide in the browser. External references still need a connection. Use **Refresh download** after a release or **Remove download** to free space. Browser storage can be cleared or evicted.

### Implementation checkpoints

The baseline before this review is `3c90992`. Use `git log --reverse --oneline 3c90992..HEAD` to see the full sequence. The following groups refer to the numbered review.

| Recommendations | Changes | Commits in implementation order |
| --- | --- | --- |
| #29 | Three additional cities | `1fce78c` |
| #02, #06, #33–38 | Search and mobile controls | `c3be049`, `024f8f6` |
| #04–05, #08–15, #28, #30 | Map presentation, split view, routes and heritage | `618bca8`, `bbea38e` |
| #16–23 | City profiles, regional trends and rankings | `badd8d5`, `8265fed`, `0aa9216`, `024f8f6` |
| #24–26 | Time series, migration and commuting | `d7931d7`, `267eda8`, `0aa9216`, `7a89101`, `347788c`, `024f8f6` |
| #03, #07, #27, #31–32 | Tours, quizzes and saved places | `9e8eaf0`, `bbea38e` |
| #01 | Serbian localization | `48e3aac`, `de5d857`, `86c629b` |
| #39–41 | Navigation, shared views and exports | `9912516`, `bbea38e`, `f2d1313` |
| #42–46 | Loading, modular rendering, tests and offline use | `f5357c9`, `06abdf5`, `e7bc2da`, `f2d1313` |
| Cultural collections | Museums, art, architecture and memorials | `ec78ac7`, `8436133`, `85f297d` |
| Guide | Screenshots and instructions | `5660df1` |
| Municipal statistics | Demographics, housing, living standards, education, resources and city indicators | `8136f2a`, `462c8d9`, `24e1bbb`, `ca8865a`, `009d1c2`, `008e12b` |

Inspect a change with `git show --stat <commit>`. To undo a self-contained change while preserving history, use `git revert <commit>` on a clean branch. Some groups share integration commits. Review those diffs before reverting, work from newest to oldest and keep imported modules with their callers. After a change, regenerate the offline inventory and run both test suites.

## Codex skills

Open this repository in Codex and use one of the prompts below. Each skill links to its workflow in [`.agents/skills/`](.agents/skills/). [AGENTS.md](AGENTS.md) covers shared conventions, tests and release checks.

| Skill | Example prompt |
| --- | --- |
| [Cultural lens](.agents/skills/serbiaciv-cultural-lens/SKILL.md) | Use `$serbiaciv-cultural-lens` to expand the Negotin collection with verified artworks, bilingual labels and credited photographs. |
| [Statistical lens](.agents/skills/serbiaciv-statistical-lens/SKILL.md) | Use `$serbiaciv-statistical-lens` to map the number of residents aged 65+ per 100 working-age residents using the existing age groups. |
| [Map lens](.agents/skills/serbiaciv-map-lens/SKILL.md) | Use `$serbiaciv-map-lens` to add a filter to the memorial map and preserve it in shared links. |
| [Data audit](.agents/skills/serbiaciv-data-audit/SKILL.md) | Use `$serbiaciv-data-audit` to identify gaps in museum coverage in southern Serbia and flag possible duplicates for review. |
| [Release](.agents/skills/serbiaciv-release/SKILL.md) | Use `$serbiaciv-release` to check the guides, browser flows and offline download before publication. |

For a new illustrated map, combine the cultural lens skill for research and records with the map lens skill for markers and controls. When requesting a release, specify whether to push to GitHub, republish the atlas on Sites, or both.

### Run the skill scripts

These examples run from the repository root with Node.js 20 or later and leave the checkout unchanged.

```sh
# List museum coverage gaps and possible duplicate records
node .agents/skills/serbiaciv-data-audit/scripts/coverage.mjs museums

# Check missing observations and zeroes for the village decline indicator
node .agents/skills/serbiaciv-data-audit/scripts/coverage.mjs villageLoss

# Check gallery links and screenshots in both guides
node .agents/skills/serbiaciv-release/scripts/check-guide.mjs

# Preview which museum images need conversion
node .agents/skills/serbiaciv-cultural-lens/scripts/prepare-previews.mjs museums /path/to/thumbnails
```

For image conversion, replace `/path/to/thumbnails` with a folder of reviewed JPEG or PNG files named by Wikimedia Commons file page ID. Add the catalogue records and credits first. After checking the plan, append `--write` to create the missing WebP previews with `cwebp`. Existing previews are skipped.

## Data and credits

- [Museum records](data/museums.md) and [architecture and memorial records](data/cultural-sites.md) include source links and image credits. Artwork and photographs retain their individual licences. The repository code licence excludes these images.
- The [indicator source notes](data/indicators/README.md) document the input tables, calculations, reference periods and coverage. Run `python3 scripts/build_indicators.py` to rebuild the municipal snapshot from the bundled files, then `npm run offline` to refresh the offline inventory.
- The municipal Economy comparison rebuilds offline from the pinned RZS releases with `python3 scripts/import_municipal_employment.py` and `python3 scripts/build_municipal_economy.py`. Employment includes people with unallocated residence in the national total. [Annual salary extracts](data/rzs-municipal-salaries.json) · [Employment extracts](data/rzs-municipal-employment-extract.csv)
- The original RZS occupation workbook is pinned in [data](data/rzs-occupations-2022.xlsx). The [occupation importer](scripts/build_occupations.py) checks its SHA-256 digest, reads the Serbian worksheet and checks the non-overlapping local totals against every national category. The workplace series covers 19 industries and keeps the source’s missing-value flags.
- To rebuild the terrain and statistical layers, run `npm run data` with Python 3, Pillow, curl and network access. Geographic downloads are cached under `.cache/`. Gazetteer, industrial and UNESCO records are distributed as prepared snapshots in [dist/data](dist/data/). The Eurostat importer reads pinned JSON-stat responses and preserves their observation flags.
- The [land-cover importer](scripts/build_landcover.py) verifies six ESA source tiles and uses their native 10 m classifications to build the offline image tiles, overview and hex shares. Rebuild with Python, NumPy, Pillow and rasterio. Run `python3 scripts/build_hillshade.py` after the land-cover build to generate shaded terrain, contours and peak locations. The relief build also needs SciPy and Pillow with WebP support. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. [WorldCover data](https://esa-worldcover.org/en/data-access) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Serbia’s constitution identifies Kosovo and Metohija as part of Serbia. Kosovo declared independence in 2008 and its international status is disputed. The solid outer line traces the area claimed by Serbia. A dashed line marks the shared boundary. Satellite coverage extends across that line. RZS 2022 census statistics retain their surveyed extent. [Serbian government](https://www.srbija.gov.rs/kosovo-metohija/en/43376) · [International Court of Justice](https://www.icj-cij.org/case/141)
- Mapzen Terrarium supplies shaded relief and hex-centre elevations. Buildings and district plaques are schematic. Natural Earth supplies the river and boundary geometry. [Mapzen tiles](https://registry.opendata.aws/terrain-tiles/) · [Natural Earth](https://www.naturalearthdata.com/)
- The [Novi Sad grid importer](scripts/build_novi_sad_estimated_grid.py) extracts full cells intersecting the city boundary from a checksum-pinned JRC raster. To archive a complete official RZS release when available, run `node scripts/snapshot_novi_sad_census.mjs`. The importer reuses an existing snapshot unless passed `--refresh`. It stops after a failed request, honours retry delays, and updates the catalogue only after writing a complete snapshot with the original confidentiality flags.
- The [municipal seat importer](scripts/build_towns.py) reads the [GeoNames Serbia extract](https://download.geonames.org/export/dump/RS.zip). It joins each RZS municipality to its corresponding administrative unit and seat. Inđija, Brus and Babušnica use unique same-name populated-place records within their units. Seat banners use whole-area RZS populations. Locations share the hex grid, and a few seats use a neighbouring hex to stay distinct at this resolution.
- The [transport importer](scripts/build_transport.py) also stores 38 road and 26 rail segments in the neighbouring region separately from the domestic network. It clips [Natural Earth roads](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/roads/) and [railways](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/railroads/) to the map boundary. Source scale rank controls the zoom at which each segment appears.
- Municipal geometry comes from geoBoundaries SRB ADM2 (2017), © OpenStreetMap contributors, ODbL 1.0. Settlement records come from GeoNames cities500, CC BY 4.0. [Municipal boundaries](dist/data/boundaries.geojson) · [GeoNames](https://www.geonames.org/)
- USA Civ supplies the hex grid, terrain and city renderer, banners, district plaques, citizen artwork, City View components and the Explorer scatter plot under the MIT license. [USA Civ](https://karpathy.ai/usaciv/) · [Bundled license](dist/usaciv/LICENSE)
