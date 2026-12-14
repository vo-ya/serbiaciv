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
    economy = extract('economy')
    pay = read('municipal-economy')
    salaries = {p['id']: p['net'] for p in pay['areas']}
    national = pay['national']['net']
    workplaces = {p['id']: p for p in read('municipalities')}
    employed = read('occupations')['areas']
    commuting = read('commuting')['areas']
    rates = read('economy-indicators')['series']['inflation']['records']
    inflation = math.prod(1 + obs['value']/100 for obs in rates if 2022 < obs['year'] <= 2025)
    society = extract('society')
    environment = extract('environment')
    places = extract('places')
    tourism = read('tourism')['areas']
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
        r.update(economy.pop(name))
        wages = salaries[code]
        jobs = workplaces[code]
        counts = sorted([n for n in jobs['sectors'].values() if n is not None], reverse=True)
        # Use the sum of sector counts for HHI. Published totals have rounding differences.
        concentration = sum((n/sum(counts))**2 for n in counts)
        r.update(pay22=wages[0], pay24=wages[2], pay25=wages[3],
                 inflation=(inflation-1)*100, realPay=(wages[3]/wages[0]/inflation-1)*100,
                 relative22=ratio(wages[0], national[0]), relative25=ratio(wages[3], national[3]),
                 affordability=ratio(r['price'], wages[2], 50),
                 firms=ratio(r['businesses'], r['pop'], 1000),
                 commuters22=commuting[code]['workers'][0], workers22=employed[code]['total'],
                 diversity=1/concentration, topJobs=sum(counts[:3]), classified=jobs['sectorEmployment'])
        r.update(payGap=r['relative25']-r['relative22'],
                 commuterShare=ratio(r['commuters22'], r['workers22']),
                 topThree=ratio(r['topJobs'], r['classified']))
        r.update(society.pop(name))
        r.update(graduates=ratio(r['degree'], r['over15']),
                 literacy=ratio(r['digital'], r['over15']),
                 olderAlone=ratio(r['alone'], r['households']),
                 marriages=ratio(r['married'], r['pop23'], 1000),
                 divorces=ratio(r['divorced'], r['pop23'], 1000),
                 schoolChange=ratio(r['pupils23'] - r['pupils22'], r['pupils22']),
                 physicians=ratio(r['doctors'], r['pop23'], 10000))
        r.update(environment.pop(name))
        r.update(farmland=ratio(r['farmHa'], r['pop23'], 1),
                 generation=ratio(r['outputGwh'], r['residents17'], 1000))
        assert 0 <= r['treeCover'] <= 100 and 0 <= r['rated'] <= r['plants']
        r.update(places.pop(name))
        r['cropBase'] = None if code in history['incomplete2011'] else h['census'][1]
        r['grain'] = ratio(r['wheatTonnes'] + r['maizeTonnes'], r['cropBase'], 1000)
        r['industryJobs'] = sum(jobs['sectors'][s] or 0 for s in ('B', 'C'))
        r['industrialShare'] = ratio(r['industryJobs'], r['classified'])
        r['professionalsShare'] = ratio(employed[code]['counts']['professionals'], r['workers22'])
        r['knowledge'] = (r['graduates'] + r['professionalsShare']) / 2
        r['access'] = (r['motorway'] + r['railway'] + r['hub']) / 3
        nights = tourism.get(code, {}).get('total', [])
        if len(nights) == 12 and None not in nights and sum(nights) > 0:
            days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
            daily = [value / length for value, length in zip(nights, days)]
            r.update(nights=sum(nights), peakMonth=daily.index(max(daily))+1,
                     peakGuests=ratio(max(daily), r['pop']),
                     seasonality=ratio(sum(sorted(nights)[-3:]), sum(nights)),
                     intensity=ratio(sum(nights), r['pop'], 1))
        else:
            r.update(nights=None, peakMonth=None, peakGuests=None, seasonality=None, intensity=None)
    assert not places
    assert sum(r['wheatTonnes'] for r in areas.values()) == 2076237
    assert sum(r['maizeTonnes'] for r in areas.values()) == 6479564
    assert not environment
    assert not economy and pay['years'] == [2022, 2023, 2024, 2025]
    assert not society
    for field, total in dict(degree=933340, digital=2602550, alone=348177, pupils22=516869,
                             pupils23=516267, married=31670, divorced=10175).items():
        assert sum(row[field] for row in areas.values()) == total, field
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
