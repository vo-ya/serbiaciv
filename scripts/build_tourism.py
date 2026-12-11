"""Build the 2025 tourism layer offline from the checked-in RZS extracts.

Municipal observations come from the ePreduzetnik republication of RZS
220205 (monthly overnight stays and arrivals by territorial code). Titles
and codes are in its municipality selector. The corresponding JSON URL is
https://epreduzetnik.rs/wp-json/ep/v1/turizam?opstina={territory_code}.
The second extract transcribes the three monthly counts in UT10, table 2,
page 3. The exact January–December publications are identified below.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
YEAR = 2025
GROUPS = ('total', 'domestic', 'foreign')
RELEASES = ('20251031', '20251057', '20251091', '20251116', '20251153', '20251182',
            '20251208', '20251249', '20251270', '20251301', '20251335', '20261006')
# RZS table 2 labels these as places. Only these city/place rows match the
# corresponding municipality's total in every month, including outlying settlements.
WHOLE_AREAS = {'Beograd': 'Grad Beograd', 'Grad Novi Sad': 'Grad Novi Sad', 'Niš': 'Grad Niš',
               **{name: name for name in ('Kruševac', 'Kragujevac', 'Subotica', 'Vršac', 'Čačak',
                                           'Pirot', 'Kladovo', 'Kuršumlija', 'Bečej')}}
# These destinations have their own reporting geography. They appear alongside
# the parent area's readings in its detail panel and never supply map values.
DESTINATIONS = {'Čajetina': ['Zlatibor'], 'Nova Varoš': ['Zlatar'], 'Sombor': ['Sombor'],
                'Sokobanja': ['Sokobanja'], 'Vrnjačka Banja': ['Vrnjačka Banja'],
                'Grad Užice': ['Mokra gora'], 'Gornji Milanovac': ['Rudnik'],
                'Medveđa': ['Sijarinska Banja'], 'Subotica': ['Banja Palić'],
                'Kuršumlija': ['Lukovska Banja'], 'Kruševac': ['Ribarska Banja'],
                'Čačak': ['Gornja Trepča'], 'Loznica': ['Banja Koviljača'],
                'Irig': ['Banja Vrdnik'], 'Aranđelovac': ['Bukovička Banja'],
                'Kanjiža': ['Banja Kanjiža'], 'Zaječar': ['Gamzigradska Banja'],
                'Grad Niš': ['Niška Banja'], 'Grad Vranje': ['Vranjska Banja']}


def input_rows(name):
    with (ROOT / 'data' / f'rzs-tourism-{name}-{YEAR}.csv').open(encoding='utf-8', newline='') as file:
        yield from csv.DictReader(file)


def blank_series(columns):
    return {column: [None] * 12 for column in columns}


def insert(series, column, row, field):
    month = int(row['month']) - 1
    value = int(row[field])
    assert 0 <= month < 12 and value >= 0 and series[column][month] is None, row
    series[column][month] = value


def main():
    profiles = json.loads((ROOT / 'dist/data/municipalities.json').read_text(encoding='utf-8'))
    ids = {p['sourceName'].casefold(): p['id'] for p in profiles}
    ids['grad beograd'] = ids['beogradska oblast']
    areas = {}
    for row in input_rows('municipal'):
        area_id = ids[row['territory'].casefold()]
        if area_id not in areas:
            areas[area_id] = {'code': row['territory_code'], **blank_series(('total', 'arrivals'))}
        area = areas[area_id]
        assert area['code'] == row['territory_code'], row
        insert(area, 'total', row, 'overnight_total')
        if row['arrivals']:
            insert(area, 'arrivals', row, 'arrivals')

    places = {}
    for row in input_rows('places'):
        place = places.setdefault(row['place'], blank_series(GROUPS))
        for group in GROUPS:
            insert(place, group, row, group)
    for name, place in places.items():
        assert all(t is not None and t == d + f for t, d, f in zip(*place.values())), name
    for name, territory in WHOLE_AREAS.items():
        area = areas[ids[territory.casefold()]]
        assert area['total'] == places[name]['total'], (name, area['code'])
        for group in ('domestic', 'foreign'):
            area[group] = places[name][group]
    resorts = {}
    for territory, names in DESTINATIONS.items():
        areas[ids[territory.casefold()]]['destinations'] = names
        for name in names:
            resorts[name] = places[name]

    national = places['REPUBLIC OF SERBIA']
    whole = [areas[p['id']] for p in profiles if not p['parentCity'] and p['id'] in areas]
    for month, total in enumerate(national['total']):
        # The mirror omits unpublished cells. Each monthly sum of published values
        # already accounts for every recorded overnight stay in the national release.
        assert sum(p['total'][month] for p in whole if p['total'][month] is not None) == total
    assert [sum(national[g]) for g in GROUPS] == [12282212, 6209307, 6072905]
    coverage = {g: [sum(p.get(g, [None] * 12)[m] is not None for p in whole) for m in range(12)] for g in GROUPS}
    data = {'year': YEAR, 'source': 'Statistical Office of the Republic of Serbia (RZS), eTourist',
            'url': 'https://data.stat.gov.rs/Home/Result/220205?languageCode=en-US',
            'mirror': 'https://epreduzetnik.rs/statistika-turizam/',
            'releases': [f'https://publikacije.stat.gov.rs/G{code[:4]}/pdfE/G{code}.pdf' for code in RELEASES],
            'unit': 'registered overnight stays', 'coverage': coverage, 'national': national,
            'areas': areas, 'destinations': resorts}
    output = ROOT / 'dist/data/tourism.json'
    output.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{len(areas)} local profiles, {len(whole)} mapped areas, {len(WHOLE_AREAS)} guest-origin series; monthly totals {coverage["total"]}')


if __name__ == '__main__':
    main()
