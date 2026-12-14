import assert from 'node:assert/strict';
import {indicators,indicatorGroups,cityBadges} from '../dist/indicators.js';
import {messages} from '../dist/serbian.js';
import {hints} from '../dist/lens-preview.js';
import {timelineLenses} from '../dist/timeline.js';

const known = new Set();
for (const row of messages.trim().split('\n')) {
  const [en, sr, ...rest] = row.split('|');
  assert.ok(en && sr && !rest.length, row);
  assert.ok(!known.has(en.toLowerCase()), 'Duplicate label: '+en);
  known.add(en.toLowerCase());
}

const load = async locale => {
  globalThis.localStorage = {getItem: () => locale};
  return import('../dist/language.js?locale='+locale);
};
const cy = await load('sr-Cyrl');
const la = await load('sr-Latn');
const en = await load('en');
assert.equal(cy.latin('Нови Сад, Љубовија, Џем, Пчиња'), 'Novi Sad, Ljubovija, Džem, Pčinja');
assert.equal(cy.cyrillic('Žiča, Čačak, Đerdap, Niš, Inđija'), 'Жича, Чачак, Ђердап, Ниш, Инђија');
assert.equal(cy.placeName('Belgrade'),'Београд');
assert.equal(la.placeName('Belgrade'),'Beograd');
assert.equal(en.placeName('Belgrade'),'Belgrade');
assert.equal(la.translate('Hide details'),'Sakrij detalje');
assert.equal(cy.translate('Net pay · RSD · 2025'),'Нето зарада · РСД · 2025');
assert.equal(cy.translate('Explore 16 census settlements'),'Истражи пописна насеља (16)');
assert.equal(cy.translate('WorldCover 2021'),'WorldCover 2021');
cy.registerPlaces([{name:'Prijepolje'}]);
assert.equal(cy.translate('Municipality · Prijepolje'),'Општина · Пријепоље');
assert.equal(cy.translate('−4.5 per 1,000 ↗'),'−4.5 на 1.000 ↗');
assert.equal(la.translate('2.12 births per woman'),'2.12 rođenja po ženi');
for(const source of [...indicatorGroups.map(([name])=>name),...cityBadges.flatMap(b=>b.slice(2)),
  ...Object.values(indicators).flatMap(m=>[m.label,m.note]),...Object.values(hints),...Object.values(timelineLenses).flatMap(m=>[m.label,m.note])]){
  assert.equal(en.translate(source),source);
  assert.notEqual(cy.translate(source),source,source);
  assert.notEqual(la.translate(source),source,source);
}
console.log('Verified Serbian transliteration, dynamic labels, lens hints and timeline text.');
