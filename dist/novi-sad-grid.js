// RZS GeoCensus (PS22), Indicator 1: Number of population, Grids, 1 km².
// https://geocensus.stat.gov.rs/?popis=PS22&jezik=3
// https://web.archive.org/web/20250902224516id_/https://geocensus.stat.gov.rs/js/metadata.js
// https://web.archive.org/web/20250902121056id_/https://geocensus.stat.gov.rs/js/funkcije.js
const queryUrl = 'https://gis.stat.gov.rs/server/rest/services/Hosted/Indikatori_Popis_stanovistva_grid_4/FeatureServer/0/query';
const languageAndIndicator = 'idjezik = 3 AND idindikator = 1';

async function query(parameters, signal) {
  const response = await fetch(queryUrl, {
    method: 'POST',
    body: new URLSearchParams({ f: 'json', where: languageAndIndicator, ...parameters }),
    signal,
  });
  if (!response.ok) throw new Error(`RZS GeoCensus returned HTTP ${response.status}.`);
  const result = await response.json();
  if (result.error) throw new Error('RZS GeoCensus could not complete the grid query.');
  return result;
}

async function cityRings(signal) {
  const response = await fetch(new URL('./data/boundaries.geojson', import.meta.url), { signal });
  if (!response.ok) throw new Error('The Novi Sad city boundary is unavailable.');
  const boundaries = await response.json();
  const city = boundaries.features.find(feature => feature.properties.shapeName === 'Novi Sad City');
  if (city?.geometry.type !== 'Polygon') throw new Error('The Novi Sad city boundary is unavailable.');
  // ArcGIS exterior rings are clockwise, interior rings counterclockwise.
  return city.geometry.coordinates.map((ring, index) => {
    const signedArea = ring.slice(1).reduce((sum, point, i) =>
      sum + ring[i][0] * point[1] - point[0] * ring[i][1], 0);
    return (signedArea < 0) === (index === 0) ? ring : [...ring].reverse();
  });
}

function readCell({ attributes, geometry }) {
  const ringIsValid = ring => Array.isArray(ring) && ring.length >= 4 &&
    ring.every(point => Array.isArray(point) && point.length >= 2 &&
      Number.isFinite(point[0]) && Number.isFinite(point[1]) &&
      Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90) &&
    ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1];
  if (!Array.isArray(geometry?.rings) || !geometry.rings.length || !geometry.rings.every(ringIsValid)) {
    throw new Error('RZS returned invalid grid cell geometry.');
  }
  if (!attributes || Number(attributes.idjezik) !== 3 || Number(attributes.idindikator) !== 1 ||
      attributes.grd_id == null || !String(attributes.grd_id).trim() ||
      !Object.hasOwn(attributes, 'idstatuspoverljivosti') || !Object.hasOwn(attributes, 'vrednost')) {
    throw new Error('RZS returned an unexpected population record.');
  }
  const cell = { id: String(attributes.grd_id), rings: geometry.rings, population: null, status: 'unavailable' };
  if (attributes.idstatuspoverljivosti === 'C') {
    cell.status = 'confidential';
  } else if (attributes.idstatuspoverljivosti === 'F' && attributes.vrednost != null) {
    const value = attributes.vrednost;
    if ((typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value))) ||
        !Number.isSafeInteger(Number(value)) || Number(value) < 0) {
      throw new Error('RZS returned an invalid resident count.');
    }
    cell.population = Number(value);
    cell.status = 'published';
  }
  return cell;
}

/**
 * Request complete 2022 RZS census cells intersecting the atlas's Novi Sad City boundary.
 * Returns [{ id, rings, population, status }]. Rings are WGS84 [longitude, latitude];
 * counts apply to the full 1 km² cell, including any part outside the city boundary.
 * Only published counts are numeric (zero included); confidential/unavailable counts are null.
 * Rejects on service, schema or completeness errors; no partial grid is returned.
 */
export async function loadNoviSadGrid({ signal } = {}) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(cancel, 25000);
  try {
    const rings = await cityRings(controller.signal);
    const index = await query({
      geometry: JSON.stringify({ rings, spatialReference: { wkid: 4326 } }),
      geometryType: 'esriGeometryPolygon', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
      returnIdsOnly: 'true',
    }, controller.signal);
    const ids = index.objectIds;
    const oid = index.objectIdFieldName;
    if (!oid || !Array.isArray(ids) || !ids.length || !ids.every(Number.isSafeInteger) ||
        new Set(ids).size !== ids.length || ids.length > 2500) {
      throw new Error('RZS did not return a complete local grid index.');
    }
    const cells = [];
    // Get the complete spatial selection even when a server record limit is in effect.
    for (let i = 0; i < ids.length; i += 100) {
      const selected = ids.slice(i, i + 100);
      const page = await query({
        objectIds: selected.join(','), returnGeometry: 'true', outSR: '4326',
        outFields: [oid, 'grd_id', 'idindikator', 'idjezik', 'idstatuspoverljivosti', 'vrednost'].join(','),
      }, controller.signal);
      if (page.geometryType !== 'esriGeometryPolygon' ||
          (page.spatialReference?.latestWkid ?? page.spatialReference?.wkid) !== 4326 ||
          page.exceededTransferLimit || !Array.isArray(page.features) || page.features.length !== selected.length) {
        throw new Error('RZS returned an incomplete or unexpected grid page.');
      }
      const expected = new Set(selected);
      for (const feature of page.features) {
        if (!expected.delete(feature.attributes?.[oid])) throw new Error('Unexpected grid record from RZS.');
        cells.push(readCell(feature));
      }
    }
    if (new Set(cells.map(cell => cell.id)).size !== cells.length) throw new Error('RZS returned duplicate grid cells.');
    return cells;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
  }
}
