// Read the local snapshot from the repo root. A missing record is a research lead.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const moduleUrl = name => pathToFileURL(resolve('dist', name));
const {galleryTitles} = await import(moduleUrl('art-collection.js'));
const {indicators, loadIndicators} = await import(moduleUrl('indicators.js'));
const {provinceForName} = await import(moduleUrl('provinces.js'));
const {normalize} = await import(moduleUrl('search.js'));
const read = name => JSON.parse(readFileSync('dist/data/' + name + '.json', 'utf8'));
const areas = Object.entries(read('population-history').areas)
  .map(([id, row]) => ({id, name: row.name, metrics: {}}));

function duplicateCandidates(rows, scope) {
  const groups = new Map();
  for (const row of rows) {
    for (const label of [row.title || row.name, row.sr].filter(Boolean)) {
      const key = scope(row) + '/' + normalize(label);
      if (!groups.has(key)) groups.set(key, new Set());
      groups.get(key).add(row.id);
    }
  }
  const matches = [...groups.values()].filter(ids => ids.size > 1);
  return [...new Set(matches.map(ids => JSON.stringify([...ids])))].map(s => JSON.parse(s));
}

function catalogue(lens, detail) {
  const source = read(lens);
  const places = source.venues || source;
  const rows = source.works || source;
  const covered = new Set();
  const unmatched = [];
  for (const place of places) {
    // The gallery resolves localities through their administrative area.
    const name = place.area || (place.city === 'Sopot' ? 'Belgrade' : place.city);
    const area = provinceForName(areas, name);
    if (area) covered.add(area.id);
    else unmatched.push({id: place.id, name});
  }
  const summary = {
    records: rows.length, venuesOrSites: places.length,
    localities: new Set(places.map(p => p.city)).size, representedAreas: covered.size,
    unmatched, townCentreFallbacks: places.filter(p => p.locationSource === 'seat').map(p => p.id)
  };
  if (detail) {
    summary.unrepresentedAreas = areas.filter(a => !covered.has(a.id)).map(a => a.name);
    summary.possibleDuplicatePlaces = duplicateCandidates(places, p => normalize(p.city));
    if (source.works) {
      summary.possibleDuplicateWorks = duplicateCandidates(rows,
        w => w.museum + '/' + normalize(w.artist || ''));
    }
  }
  return summary;
}

async function statistics(ids, detail) {
  // Reuse the app loader so regional estimates are joined exactly as on the map.
  const snapshot = read('indicators');
  const atlas = {provinces: areas};
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => {
      if (url !== 'data/indicators.json') throw new Error('Unexpected dataset ' + url);
      return Response.json(snapshot);
    };
    await loadIndicators(atlas);
  } finally {
    globalThis.fetch = originalFetch;
  }
  if (atlas.missing?.length) throw new Error('Incomplete indicator snapshot. Check the area IDs.');
  return Object.fromEntries(ids.map(id => {
    const metric = indicators[id];
    const missing = areas.filter(a => !Number.isFinite(a.metrics[id]));
    const result = {
      period: metric.year, unit: metric.unit,
      geography: metric.regional ? 'regional values shown across areas' : 'municipal',
      populatedAreas: areas.length - missing.length,
      zeroes: areas.filter(a => a.metrics[id] === 0).length
    };
    if (detail) {
      result.missingAreas = missing.map(a => a.name);
      result.sources = metric.sources;
    }
    return [id, result];
  }));
}

const [id, ...rest] = process.argv.slice(2);
if (rest.length || (id && !Object.hasOwn(galleryTitles, id) && !Object.hasOwn(indicators, id))) {
  console.error('Usage: node coverage.mjs [gallery-ID or indicator-ID]');
  process.exitCode = 1;
} else {
  const report = {totalAreas: areas.length};
  for (const lens of Object.keys(galleryTitles)) {
    if (!id || lens === id) report[lens] = catalogue(lens, Boolean(id));
  }
  if (!id || Object.hasOwn(indicators, id)) {
    report.indicators = await statistics(id ? [id] : Object.keys(indicators), Boolean(id));
  }
  console.log(JSON.stringify(report, null, 2));
}
