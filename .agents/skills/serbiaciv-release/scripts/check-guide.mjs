// Local checks for the Markdown and HTML conventions used in the two atlas guides.
import {readFileSync, statSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const moduleUrl = name => pathToFileURL(resolve('dist', name));
const {collection, galleryTitles} = await import(moduleUrl('art-collection.js'));
const {provinceForName} = await import(moduleUrl('provinces.js'));
const read = name => JSON.parse(readFileSync('dist/data/' + name + '.json', 'utf8'));
const areas = read('municipalities');
const seats = [...read('atlas').cities, ...read('municipal-seats')];
for (const seat of seats) seat.region = provinceForName(areas, seat.name);
const galleries = new Map(Object.keys(galleryTitles).map(lens => [lens, collection(read(lens), seats, lens)]));

for (const path of ['README.md', 'dist/readme.html']) {
  let links = 0, images = 0;
  const text = readFileSync(path, 'utf8');
  const targets = path.endsWith('.md') ? /\]\(([^)\s]+)\)/g : /(?:src|href)=["']([^"']+)["']/g;
  for (const [, target] of text.matchAll(targets)) {
    const url = target.replaceAll('&amp;', '&');
    if (/^(?:\.\/)?(?:dist\/)?screenshots\//.test(url)) {
      const file = statSync(resolve(dirname(path), url));
      if (!file.isFile() || !file.size) throw new Error('Invalid screenshot ' + url);
      images++;
    }
    if (!url.includes('#')) continue;
    const params = new URLSearchParams(url.slice(url.indexOf('#') + 1));
    const gallery = galleries.get(params.get('lens'));
    const filters = {};
    for (const [key, value] of params) {
      if (key.startsWith('art-')) filters[key.slice(4)] = value;
    }
    if (!gallery && !['gallery', 'art', 'site'].some(key => params.has(key)) && !Object.keys(filters).length) continue;
    const invalid = () => { throw new Error(path + ' has an invalid gallery link ' + url); };
    if (!gallery || 'saved' in filters) invalid();
    const key = gallery.sites ? 'site' : 'art';
    if (params.has(gallery.sites ? 'art' : 'site')) invalid();
    const rows = gallery.select(filters);
    if (!rows.length || (params.has(key) && !rows.some(w => String(w.id) === params.get(key)))) invalid();
    links++;
  }
  console.log(path + ' checked ' + links + ' gallery links and ' + images + ' screenshots.');
}
