async function atlasFile(name, signal) {
  const response = await fetch(new URL('./data/' + name, import.meta.url), { signal });
  if (!response.ok) throw new Error('Could not read ' + name);
  return response.json();
}

export async function loadPopulationLayer(mode) {
  const catalogue = await atlasFile('novi-sad-grids.json');
  const source = catalogue[mode];
  if (!source || !['estimate', 'census'].includes(mode)) throw new Error('Unknown population layer');
  if (!source.file) {
    throw Object.assign(new Error('Census grid has not been archived.'), {code:'NO_SNAPSHOT'});
  }
  const snapshot = await atlasFile(source.file);
  if (snapshot.year !== source.year || !Array.isArray(snapshot.cells) || !snapshot.cells.length) {
    throw new Error('Invalid bundled population grid');
  }
  const statuses = mode === 'estimate' ? ['estimated', 'unavailable'] : ['published', 'confidential', 'unavailable'];
  for (const cell of snapshot.cells) {
    if (!statuses.includes(cell.status)) throw new Error('Unexpected grid source or publication status');
    const valid = mode === 'estimate' ? Number.isFinite(cell.population) : Number.isSafeInteger(cell.population);
    if (cell.status === 'estimated' || cell.status === 'published') {
      if (!valid || cell.population < 0) throw new Error('Invalid resident count');
    } else if (cell.population !== null) throw new Error('Unpublished cell contains a value');
  }
  return snapshot.cells;
}
