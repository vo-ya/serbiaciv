import {esc} from './usaciv/format.js';

export const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const labels = {total: 'All guests', domestic: 'Domestic guests', foreign: 'Foreign guests'};
const number = value => Number.isFinite(value) ? value.toLocaleString('en-GB') : 'No data';

export async function loadTourism(atlas) {
  const response = await fetch('data/tourism.json');
  if (!response.ok) throw new Error('Could not load the RZS tourism series');
  const dataset = await response.json();
  for (const p of atlas.profiles || atlas.provinces) p.tourism = dataset.areas[p.id] || null;
  return dataset;
}

export function applyTourism(atlas, dataset, month, group) {
  for (const p of atlas.provinces) p.metrics.tourism = dataset.areas[p.id]?.[group]?.[month - 1] ?? null;
}

function seasonChart(series, month) {
  if (!series?.some(Number.isFinite)) return '';
  const max = Math.max(...series.filter(Number.isFinite), 1);
  const description = series.map((v, i) => `${months[i]} ${number(v)}`).join(', ');
  const bars = series.map((v, i) => {
    const x = i * 20;
    const height = Number.isFinite(v) ? Math.max(1, 34 * v / max) : 0;
    const bar = height ? `<rect x="${x + 3}" y="${35 - height}" width="13" height="${height}" fill="${i === month - 1 ? '#895520' : '#999164'}"/>` : `<path d="M${x + 5} 34 h8" stroke="#817866" stroke-dasharray="2 2"/>`;
    return `<g><title>${months[i]} · ${number(v)}</title>${bar}<text x="${x + 9}" y="46" text-anchor="middle" font-size="9" fill="#665d45">${months[i][0]}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 240 48" width="100%" height="58" role="img" aria-label="Monthly overnight stays. ${esc(description)}">${bars}</svg>`;
}

export function tourismDetails(p, dataset, month, group) {
  const area = dataset.areas[p?.region?.id ?? p?.id];
  const index = month - 1;
  const value = area?.[group]?.[index];
  const total = area?.total?.[index];
  const rows = Object.entries(labels).map(([key, label]) => `<tr><th scope="row">${label}</th><td>${number(area?.[key]?.[index])}</td></tr>`).join('');
  const details = total == null ? '<p>No municipal observation is available for this month.</p>' :
    `<table class="growth-numbers"><caption>Municipal overnight stays · ${months[index]} ${dataset.year}</caption><tbody>${rows}</tbody></table>` +
    `<p>Registered arrivals · ${number(area.arrivals[index])}</p>`;
  const resortRows = (area?.destinations || []).map(name => {
    const series = dataset.destinations[name];
    return `<tr><th scope="row">${esc(name)}</th><td>${number(series.total[index])}</td><td>${number(series.domestic[index])}</td><td>${number(series.foreign[index])}</td></tr>`;
  }).join('');
  const resorts = resortRows ? `<table class="growth-numbers"><caption>RZS tourist destinations · ${months[index]}</caption><thead><tr><th>Destination</th><th>All</th><th>Domestic</th><th>Foreign</th></tr></thead><tbody>${resortRows}</tbody></table>` : '';
  const status = group !== 'total' && value == null && total != null ? '<p>The monthly release gives no verified municipal breakdown by guest residence here.</p>' : '';
  const links = `<p class="source-links"><a href="${esc(dataset.url)}" target="_blank" rel="noreferrer">RZS municipal table</a> · <a href="${esc(dataset.mirror)}" target="_blank" rel="noreferrer">Municipal extract</a> · <a href="${esc(dataset.releases[index])}" target="_blank" rel="noreferrer">RZS ${months[index]} release (PDF)</a></p>`;
  return details + status + seasonChart(area?.[group], month) + resorts + links;
}
