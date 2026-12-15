# Buildings and memorial sites

The two illustrated catalogues are editorial selections. Each row represents one building, ensemble or landscape. The city field groups places by town or nearby administrative centre, including sites beyond the built-up area. Use **Locate on map** for the site itself. Several frames can share a town, and the map offsets close neighbours with a line back to their coordinates.

## Brutalist Architecture

The [building catalogue](../dist/data/brutalism.json) includes 13 examples of Brutalism and three related modernist buildings. The style labels are browsing aids. Exposed concrete, deep relief and large structural forms recur across styles. Use the style filter to separate Sava Centar, the Aeronautical Museum and the rebuilt Avala Tower.

* [Belgrade’s city guide](https://www.beograd.rs/lat/zivot-u-beogradu/beogradska-riznica/a111431/Zgrade-biseri-brutalizma-u-Beogradu.html) identifies Genex, Rudo and Toblerone. [Architectuul](https://architectuul.com/architecture/hotel-zlatibor) documents Svetlana Kana Radević’s hotel in Užice. [Sava Centar](https://savacentar.rs/en/o-nama/) describes its construction phases. The visitor pages for [Niš](https://www.ni.rs/pozoriste-lutaka-nis/) and [Kragujevac](https://www.pozoristezadecu.com/) identify the theatres.
* [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Brutalist_architecture_in_Serbia) and its [building categories](https://commons.wikimedia.org/wiki/Category:Brutalist_buildings_in_Serbia) supplied additional examples, including photographs documenting the work of Veroljub Atanasijević. The record for [Aranđelovac](https://commons.wikimedia.org/?curid=75309000) uses the last year of construction in the file description. For [Jezero Hall](https://en.wikipedia.org/wiki/Jezero_Hall) the year is that of the first sporting event.
* Years identify completion, opening or a featured phase. A tilde marks an approximate date. A missing architect or year means the selection lacks a verified value. The text about building forms draws on the accompanying photographs.

## Memorial Parks

The [memorial catalogue](../dist/data/memorials.json) covers 38 memorial parks, cemeteries and public monuments linked to the Second World War. Some commemorate additional conflicts or postwar events connected to remembrance. Each entry links to a historical account. Sources include [Žabalj’s account of Crna Ćuprija](https://visitzabalj.org/spomenici/), [the Zrenjanin heritage institute’s Bagljaš history](https://www.zrenjaninheritage.com/archives/19101), [Knjaževac’s visitor guide](https://toknjazevac.org.rs/wp-content/uploads/2023/10/TOOK%20Brosura%202023%20final.pdf#page=15), the individual [Spomenik Database](https://www.spomenikdatabase.org/) profiles and [Srpski spomenici’s Adaševci record](https://srpskispomenici.rs/lat/spomenik/sremski-front/).

A year can refer to a specific monument or an expansion within a larger complex. At Šumarice it belongs to *Interrupted Flight*, at Čačalica to *The Star*, and at Kadinjača to the expanded complex. Artist and architect credits follow the featured element. Dates and designers are omitted where the references did not establish them. The theme filters are a way to explore overlapping histories. Each site appears under one theme.

## Photography, location and maintenance

* Each image is a WebP preview of the Wikimedia Commons file at `https://commons.wikimedia.org/?curid=ID`. The detail view links the original file and its licence. The [buildings](../dist/data/brutalism.json) and [memorials](../dist/data/memorials.json) list photographer credits, licences and references, including for the images in the illustrated guide. Images retain their individual terms, including ShareAlike where specified.
* Coordinates combine the linked profiles, Wikipedia, Commons geotags and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL, using the [Geofabrik Serbia extract](https://download.geofabrik.de/europe/serbia.html). They are approximate. For large parks the point can represent a central monument. A photograph may be taken from another point.
* Keep each numeric ID paired with its image at `dist/places/ID.webp`. Include the English and Serbian names and descriptions, category, city, creator when known, location and a source URL. Update the offline manifest with `npm run offline` and test with `npm test`. See also the [museum catalogue notes](museums.md).
