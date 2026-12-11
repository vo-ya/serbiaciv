"""Build additional annual Serbia indicators from pinned Eurostat JSON-stat responses.

Run without arguments to rebuild offline. Use --refresh to fetch the same filtered
national observations again. Changes in definitions are checked before saving.
"""
import argparse
from datetime import date
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / 'data' / 'eurostat-indicators-2022-2025.json'
OUTPUT = ROOT / 'dist' / 'data' / 'economy-indicators.json'
YEARS = list(range(2022, 2026))

INDICATORS = {
    'inflation': {
        'code': 'prc_hicp_ainr',
        'label': 'Consumer price inflation',
        'description': 'Percentage change in the annual average all-items Harmonised Index of Consumer Prices compared with the previous year.',
        'filters': {'unit': 'RCH_A_AVG', 'coicop18': 'TOTAL'},
    },
    'employment': {
        'code': 'lfsi_emp_a',
        'label': 'Employment rate',
        'description': 'Employed residents aged 20–64 as a percentage of all residents aged 20–64. Annual Labour Force Survey, both sexes.',
        'filters': {'unit': 'PC_POP', 'age': 'Y20-64', 'sex': 'T', 'indic_em': 'EMP_LFS'},
    },
    'unemployment': {
        'code': 'une_rt_a',
        'label': 'Unemployment rate',
        'description': 'Unemployed people aged 15–74 as a percentage of the labour force aged 15–74. Annual Labour Force Survey, both sexes.',
        'filters': {'unit': 'PC_ACT', 'age': 'Y15-74', 'sex': 'T'},
    },
    'investment': {
        'code': 'nama_10_gdp',
        'label': 'Fixed investment',
        'description': 'Gross fixed capital formation as a percentage of GDP. This measures acquisitions less disposals of fixed assets in the national accounts.',
        'filters': {'unit': 'PC_GDP', 'na_item': 'P51G'},
    },
}


def filters(indicator):
    return {'freq': 'A', 'geo': 'RS', **indicator['filters']}


def api_url(indicator):
    query = urlencode({'lang': 'EN', **filters(indicator),
                       'sinceTimePeriod': YEARS[0], 'untilTimePeriod': YEARS[-1]})
    return f"https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{indicator['code']}?{query}"


def status_label(flag, labels):
    if flag in labels:
        return labels[flag]
    return ', '.join(labels.get(code, code) for code in flag.split())


def build_series(indicator, dataset):
    code = indicator['code']
    if dataset['extension']['id'].lower() != code or dataset['source'] != 'ESTAT':
        raise ValueError(f'{code}: unexpected source')
    expected = filters(indicator)
    dimensions = dataset['dimension']
    if set(dataset['id']) != set(expected) | {'time'}:
        raise ValueError(f'{code}: unexpected dimensions')
    for dim, value in expected.items():
        if dimensions[dim]['category']['index'] != {value: 0}:
            raise ValueError(f'{code}: expected {dim}={value}')

    # All non-time dimensions are singletons. The time category's index therefore
    # gives the flat JSON-stat cell index even if Eurostat reorders dimensions.
    time = dimensions['time']['category']['index']
    labels = dataset['extension'].get('status', {}).get('label', {})
    records = []
    for year in YEARS:
        index = str(time[str(year)]) if str(year) in time else None
        value = dataset['value'].get(index)
        flag = dataset.get('status', {}).get(index, '')
        records.append({'year': year, 'value': value, 'flag': flag, 'status': status_label(flag, labels)})
    if all(record['value'] is None for record in records):
        raise ValueError(f'{code}: all years are missing')

    return {
        'code': code, 'label': indicator['label'], 'description': indicator['description'],
        'unit': '%', 'filters': expected, 'updated': dataset['updated'],
        'url': f'https://ec.europa.eu/eurostat/databrowser/view/{code}/default/table?lang=en',
        'api': api_url(indicator), 'records': records,
    }


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', help='request new Eurostat responses')
    args = parser.parse_args()
    if args.refresh:
        datasets = {}
        for key, indicator in INDICATORS.items():
            with urlopen(api_url(indicator), timeout=60) as response:
                datasets[key] = json.load(response)
        snapshot = {'retrieved': date.today().isoformat(), 'datasets': datasets}
    else:
        snapshot = json.loads(SNAPSHOT.read_text(encoding='utf-8'))

    series = {key: build_series(indicator, snapshot['datasets'][key])
              for key, indicator in INDICATORS.items()}
    if args.refresh:
        write_json(SNAPSHOT, snapshot)
    write_json(OUTPUT, {'source': 'Eurostat', 'retrieved': snapshot['retrieved'],
                        'years': YEARS, 'series': series})
    print(f'Prepared {len(series)} Eurostat indicators for {YEARS[0]}–{YEARS[-1]}.')


if __name__ == '__main__':
    main()
