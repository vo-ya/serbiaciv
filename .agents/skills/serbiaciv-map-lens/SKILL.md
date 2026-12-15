---
name: serbiaciv-map-lens
description: Add or change a Serbia Civ map lens, marker layout, legend, picker, controls, City View navigation or deep links. Use for map interaction and rendering. Use the statistical or cultural workflow for the underlying records.
---

# Integrate a map lens

Follow the closest existing path through the UI. Keep the lens ID stable across the menu, saved links and restore logic.

| View | Model to trace | Integration choice |
| --- | --- | --- |
| Municipal measure | `ageing` in `dist/indicators.js` | The menu already spreads `indicatorGroups` and `municipalLenses` includes the registry. Avoid a duplicate tile. |
| Time series | `migration` in `dist/timeline.js` | Use explicit periods and consistent colour breaks. Preserve independent comparison years. |
| Illustrated collection | `brutalism` or `memorials` in `dist/museums.js` | Reuse the shared model, gallery map, filters, saves and link restoration. |
| Other point layer | `parks` or `farms` in `dist/discovery-places.js` | Reuse the renderer, marker selection and detail path where appropriate. |

## Wire the view

1. For a standalone lens, add its tile to [the menu](../../../dist/atlas-menu.js) with a supported icon and a preview in `dist/lens-preview.js`. In `dist/app.js` register `mapNotes` for a nonmunicipal lens. Startup checks `mapNotes` or `municipalLenses` when accepting `#lens=…`. A working menu tile alone can still reload as terrain.
2. Trace `switchLens`, `setLens`, `renderLensControls` and `selectPlace`. Ensure the active tile, legend, control defaults, hover text and detail panel describe the same data. Hide irrelevant controls on exit. Load optional large datasets only when needed. Follow `optionalLayer` in `dist/loading.js` for retry and redraw.
3. In [the renderer](../../../dist/map-renderer.js) check `mappedCover`, map decorations, zoom thresholds and drawing order. Project geographic coordinates through the existing camera. Place hit boxes in screen coordinates alongside the visible marks, using `markers` and `occupied`. Test overlapping points because `markerAt` examines markers in reverse order.
4. For photo clusters follow `dist/gallery-map.js`. Keep the centred record tappable when neighbours are displaced. Check label collisions, phone edges and the zoom transition between city groups and individual sites. Select a record, locate it and tap the centre to confirm the same ID reopens.
5. If searchable, add the place kind and labels in `dist/search.js`, include records in `searchablePlaces()` and ensure a selection reaches its intended lens. For City View check `dist/profiles.js`. Add translations in `dist/serbian.js` and exercise translated search, diacritics and generated Cyrillic.

## Keep links and controls consistent

Use `mapState` to serialize each active filter and remove stale keys on lens changes. Validate values during startup restore. For gallery records reuse `write` and `restore` in `dist/museums.js`. Check `viewState` for sharing and camera preservation. Keep comparison, ranking and export controls limited to supported data.

Run `node scripts/check_map_gestures.mjs` and `node scripts/check_language.mjs`. Extend `scripts/check_browser.cjs` for the new behaviour. It enumerates the picker, checks the standalone count plus registered indicators and exercises topic filters. Update affected expectations only after checking the actual list.

In the browser, enter through both the picker and a fresh shared URL. Test reload, changing lenses and returning, reset, keyboard navigation, touch pan and tap, and narrow and wide layouts. Check relevant exports, offline images and recovery if the data file is missing. Use the server and test commands in `AGENTS.md`.
