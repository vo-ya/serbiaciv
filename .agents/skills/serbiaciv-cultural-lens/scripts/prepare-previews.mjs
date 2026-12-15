// Run from the Serbia Civ root. Inputs are reviewed Commons thumbnails.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const destinations = new Map([
  ['museums', 'art'],
  ['brutalism', 'places'],
  ['memorials', 'places'],
]);

function main([lens, source, ...flags]) {
  const folder = destinations.get(lens);
  if (!folder || !source || flags.length > 1 || (flags.length && flags[0] !== '--write')) {
    throw new Error('Usage: node prepare-previews.mjs <museums|brutalism|memorials> <thumbnail-directory> [--write]');
  }
  const catalogue = JSON.parse(readFileSync(join('dist', 'data', lens + '.json'), 'utf8'));
  const records = lens === 'museums' ? catalogue.works : catalogue;
  const ids = new Set();
  const plan = [];
  for (const {id, license, credit} of records) {
    if (!Number.isSafeInteger(id) || id <= 0 || ids.has(id)) throw new Error('Invalid or duplicate ID ' + id);
    ids.add(id);
    const output = join('dist', folder, id + '.webp');
    if (existsSync(output)) continue;
    if (!license || (!credit?.trim() && !(lens === 'museums' && license === 'Public domain'))) {
      throw new Error('Check licence and credit for ' + id);
    }
    const inputs = ['jpg', 'jpeg', 'png'].map(ext => resolve(source, id + '.' + ext)).filter(existsSync);
    if (inputs.length !== 1) throw new Error('Expected one thumbnail for ' + id + ', found ' + inputs.length);
    plan.push({input: inputs[0], output});
  }
  for (const {input, output} of plan) console.log(input + ' -> ' + output);
  if (!flags.length) {
    console.log('Dry run. Missing previews: ' + plan.length);
    return;
  }
  for (const {input, output} of plan) {
    const result = spawnSync('cwebp', ['-quiet', '-q', '79', input, '-o', '-']);
    if (result.error) throw result.error;
    const bytes = result.stdout;
    if (result.status !== 0 || bytes.toString('ascii', 8, 12) !== 'WEBP' ||
        bytes.readUInt32LE(4) + 8 !== bytes.length) {
      throw new Error('Conversion failed for ' + input + ' ' + result.stderr);
    }
    writeFileSync(output, bytes, {flag: 'wx'});
  }
  console.log('Created previews: ' + plan.length);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
