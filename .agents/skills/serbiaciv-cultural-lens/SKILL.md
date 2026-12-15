---
name: serbiaciv-cultural-lens
description: Create or expand Serbia Civ’s illustrated collections of museum works, architecture, memorials and other cultural sites. Use for curating real places, attribution, photographs, bilingual cards and gallery integration.
---

# Curate a cultural lens

Work from the repository root. For art and venue records read [the museum notes](../../../data/museums.md). For mapped buildings and monuments read [the site notes](../../../data/cultural-sites.md). Use the existing catalogue as the starting inventory. Keep an expansion inside its current lens unless the request calls for a new one.

## Select and verify

1. Identify the gaps by place, institution, subject or period. Search both Serbian scripts, local spellings and former names. Compare candidate images visually against existing records. Two different Commons IDs can show the same work. Keep separate views only when they explain something distinct.
2. Verify the object, its holding institution or the particular monument against institutional catalogues, heritage registers or a reliable site history. A temporary exhibition alone does not establish ownership. Distinguish the year of a featured sculpture from the inauguration of its park. Leave uncertain creators and dates absent.
3. Check the actual site on the map. Keep longitude and latitude in their named fields. Record the coordinate source and any approximation. For an outlying museum use the locality in `city`, its municipality in `area` and the venue's actual coordinates. A town-centre fallback uses `locationSource: "seat"` and needs a visible approximation notice.
4. Inspect the file page, including authorship, source, reuse terms, attribution requests and the underlying work. Prefer a different image if rights or identity remain unclear. Use the numeric Commons **file page ID** from `https://commons.wikimedia.org/?curid=ID`. Preserve existing IDs used by saved items and shared links.

## Add records

- `dist/data/museums.json` contains `venues`, `works`, `artists` and `birthplaces`. A work's `museum` matches the venue's string `id`. Look up type codes and supported date strings in `dist/art-collection.js`. Work order determines the opening image for a venue. Use descriptive titles when official ones are unavailable. Reserve `permanent` for documented displays with a catalogue link.
- For archaeological displays check `displays` in `dist/museums.js`. Describe replicas or reconstructions explicitly. For an intentional comparison such as Foremother at Lepenski Vir and in Belgrade, link both numeric `related` IDs and test both directions. An optional `heritage` name must match the landmark exactly.
- `dist/data/brutalism.json` and `dist/data/memorials.json` contain flat lists. Use `title`, `sr`, `note`, `noteSr`, `city`, `lon`, `lat`, `type` and an HTTPS `url`. List verified designers in `artist` separated by comma and space. Architecture uses `Brutalism` or `Related modernism`. Explain ambiguous classifications in the source notes.
- Write English and Serbian Latin labels. Check generated Cyrillic and search in both scripts. Keep the object's creator in `artist` and photo attribution in `credit`. Preserve the exact supported `license`, including jurisdiction. See `licenseUrl` and `scripts/check_museums.mjs`. Record sources and exceptions in the corresponding notes.

## Prepare images and verify

For the three existing catalogues, save reviewed, web-sized JPEG or PNG thumbnails outside the checkout as `ID.jpg`, `ID.jpeg` or `ID.png`, normally around 500 px wide. Add the matching records first. Run the [local preview converter](scripts/prepare-previews.mjs) with the lens ID and thumbnail directory.

```sh
node .agents/skills/serbiaciv-cultural-lens/scripts/prepare-previews.mjs museums /path/to/thumbnails
```

Review the plan, then append `--write` to create missing previews with `cwebp`. The tool skips existing images. It cannot determine whether a photograph is suitable or licensed. Keep originals and attribution evidence outside `dist`.

For a new gallery, follow the map integration workflow in `AGENTS.md`. Trace `galleryTitles`, `loadGalleries`, `collection`, `drawGalleryMap`, City View previews and search. Check lens-specific assumptions about site themes, storage keys, filters, quiz eligibility and marker grouping before reusing the gallery. Extend image validation and the converter's lens mapping if needed.

Run `node scripts/check_museums.mjs`. Reconcile changed counts with the actual additions, including exact artist, locality and style assertions and pagination in `scripts/check_browser.cjs`. Test a new link with `art=ID` or `site=ID`, a filtered gallery, a city preview and a crowded phone map. Check image credits, source links, saves and reload. Follow the repository's offline and documentation checks.
