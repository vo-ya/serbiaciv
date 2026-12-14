"""Build the municipal indicator snapshot from pinned public extracts, offline."""
import csv
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'dist' / 'data'
EXTRACTS = ROOT / 'data' / 'indicators'


def read(file):
    return json.loads((DATA / (file + '.json')).read_text())


def extract(file):
    with (EXTRACTS / (file + '.csv')).open(encoding='utf8') as f:
        result = {}
        for row in csv.DictReader(f):
            name = row.pop('area')
            assert name not in result, name
            result[name] = {k: json.loads(v) if v else None for k, v in row.items()}
        return result


def ratio(value, total, scale=100):
    if value is not None and total and total > 0:
        return scale * value / total


def build():
    history = read('population-history')
    population = extract('demography')
    housing = extract('housing')
    areas = {}
    index = history['migrationYears'].index(2025)
    for code, h in history['areas'].items():
        name = h['name'].removeprefix('Grad ')
        r = population.pop(name)
        r.update(housing.pop(name))
        areas[code] = r
        assert r['old'] + r['adult'] + r['young'] == r['pop']
        assert 0 <= r['halved'] <= r['villages']
        natural = r['births'] - r['deaths']
        moves = h['arrivals'][index] - h['departures'][index]
        r.update(natural=natural, moves=moves, balance=natural + moves,
                 populationBalance=ratio(natural + moves, r['pop'], 1000),
                 migrationRate=ratio(moves, r['pop'], 1000),
                 children=ratio(r['young'], r['pop']), workingAge=ratio(r['adult'], r['pop']),
                 seniors=ratio(r['old'], r['pop']), ageing=ratio(r['old'], r['young']),
                 villageLoss=ratio(r['halved'], r['villages']))
        r.update(censusPop=h['census'][2], vacancy=ratio(r['empty'], r['homes']),
                 abandoned=ratio(r['abandonedCount'], r['homes']),
                 seasonalHomes=ratio(r['seasonalCount'], r['homes']),
                 sewerage=ratio(r['sewer'], r['occupied']),
                 floorSpace=ratio(r['floor'], h['census'][2], 1),
                 historicHousing=ratio(r['historic'], r['buildings']),
                 woodHeat=ratio(r['wood'], r['heated']))
        fuels = [r[k] for k in ['coal', 'wood', 'oil', 'gas', 'electric', 'otherFuel']]
        if r['heated']:
            assert fuels.count(max(fuels)) == 1 and max(fuels) <= r['heated']
            r['heatingFuel'] = fuels.index(max(fuels))
        else:
            r['heatingFuel'] = None
    assert len(areas) == 145 and not population and not housing
    for field, total in dict(pop=6549901, young=945512, adult=4105034, old=1499355,
                             births=59483, deaths=95247, moves=0, villages=4535,
                             homes=3613352, empty=510258, abandonedCount=123584,
                             floor=205904580, buildings=2261051, sewer=1660175).items():
        assert sum(row[field] for row in areas.values()) == total, field
    return areas


if __name__ == '__main__':
    result = build()
    (DATA / 'indicators.json').write_text(json.dumps(result, ensure_ascii=False, allow_nan=False,
                                                     separators=(',', ':')) + '\n')
    print(f"Built indicators for {len(result)} mapped areas.")
