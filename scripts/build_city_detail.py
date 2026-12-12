"""Build the City View boundaries and Novi Sad census settlement points.

Install pyshp and shapely, then run:
  python3 scripts/build_city_detail.py LAU_RG_01M_2022_4326.shp.zip

The archive URL is GISCO_ARCHIVE below. Settlement counts in the input CSV
are transcribed from RZS Census 2022, Book 2 (Age and sex), Novi Sad rows.
The coordinates are settlement centres from the identified GeoNames records,
except Ledinci and Stari Ledinci, which use their distinct Wikidata P625 points.
"""
import argparse
import csv
import json
import zipfile
from collections import Counter
from pathlib import Path

import shapefile
from shapely import wkt
from shapely.geometry import Point, mapping, shape
from shapely.geometry.polygon import orient
from shapely.ops import polylabel

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist/data'
GISCO_ARCHIVE = 'https://gisco-services.ec.europa.eu/distribution/v2/lau/shp/LAU_RG_01M_2022_4326.shp.zip'
GISCO_TERMS = 'https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units'
RZS_BOOK = 'https://publikacije.stat.gov.rs/G2023/Pdf/G20234003.pdf#page=110'
PARENTS = {'Belgrade': 'Belgrade', 'Grad Niš': 'Niš', 'Grad Užice':'Užice', 'Grad Vranje':'Vranje', 'Grad Požarevac':'Požarevac'}


def city_municipalities(archive):
    with zipfile.ZipFile(archive) as bundle:
        if 'LAU_RG_01M_2022_4326.shp' not in bundle.namelist():
            raise ValueError('Use the 2022 LAU WGS84 (EPSG:4326) archive')
    # Palilula occurs in both cities. Join on parent as well as local name.
    profiles = {
        (PARENTS[p['parentCity']], p['name'].split(' (')[0]): p
        for p in json.loads((DIST / 'municipalities.json').read_text())
        if p.get('parentCity') in PARENTS
    }
    standalone = {name: parent for parent,name in profiles if parent not in ('Belgrade','Niš')}
    features = []
    with shapefile.Reader(str(archive)) as src:
        for record in src.iterRecords(fields=['CNTR_CODE', 'LAU_NAME', 'LAU_ID']):
            parent, _, name = record.LAU_NAME.partition(' - ')
            if not name and parent in standalone:
                parent, name = standalone[parent], parent
            if record.CNTR_CODE != 'RS' or parent not in PARENTS.values():
                continue
            profile = profiles.pop((parent, name))
            boundary = shape(src.shape(record.oid).__geo_interface__)
            # Round once so the exported boundary and its label use the same geometry.
            polygon = orient(wkt.loads(wkt.dumps(boundary, rounding_precision=5)))
            if not polygon.is_valid:
                raise ValueError(f'Invalid polygon for {parent} / {name}')
            point = polylabel(polygon, tolerance=0.0001)
            lon, lat = round(point.x, 5), round(point.y, 5)
            if not polygon.contains(Point(lon, lat)):
                raise ValueError(f'Label outside {parent} / {name}')
            properties = {
                'id': profile['id'], 'parent': parent, 'name': name,
                'code': record.LAU_ID, 'lon': lon, 'lat': lat,
            }
            features.append({'type': 'Feature', 'properties': properties, 'geometry': mapping(polygon)})
    counts = Counter(f['properties']['parent'] for f in features)
    if profiles or counts != {'Belgrade': 17, 'Niš': 5, 'Požarevac':2, 'Užice':2, 'Vranje':2}:
        raise ValueError(f'Incomplete LAU coverage: {counts}; unmatched profiles: {list(profiles)}')
    return {
        'type': 'FeatureCollection',
        'source': 'Eurostat GISCO, Local Administrative Units 2022, 1:1 million',
        'sourceUrl': GISCO_ARCHIVE, 'termsUrl': GISCO_TERMS,
        'attribution': '© EuroGeographics for the administrative boundaries',
        'features': sorted(features, key=lambda f: f['properties']['code']),
    }


def novi_sad_settlements():
    records = []
    with (ROOT / 'data/rzs-novi-sad-settlements-2022.csv').open(encoding='utf-8', newline='') as f:
        for row in csv.DictReader(f):
            population, male, female = (int(row[key]) for key in ('population', 'male', 'female'))
            if population != male + female:
                raise ValueError(f'Census counts disagree for {row["name"]}')
            place_id = row['locationId']
            source = 'https://www.wikidata.org/wiki/' if place_id.startswith('Q') else 'https://www.geonames.org/'
            records.append({
                'name': row['name'], 'population': population, 'male': male, 'female': female,
                'lon': float(row['lon']), 'lat': float(row['lat']), 'locationUrl': source + place_id,
            })
    totals = [sum(row[key] for row in records) for key in ('population', 'male', 'female')]
    if len(records) != 16 or len({row['name'] for row in records}) != 16 or totals != [368967, 174248, 194719]:
        raise ValueError('Settlement coverage does not match the RZS city census totals')
    return {
        'year': 2022, 'source': 'Statistical Office of the Republic of Serbia, Census 2022, Book 2: Age and sex',
        'sourceUrl': RZS_BOOK,
        'coordinateCredits': [
            {'source': 'GeoNames', 'sourceUrl': 'https://www.geonames.org/', 'license': 'CC BY 4.0',
             'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/'},
            {'source': 'Wikidata', 'sourceUrl': 'https://www.wikidata.org/', 'license': 'CC0',
             'licenseUrl': 'https://creativecommons.org/publicdomain/zero/1.0/'},
        ],
        'settlements': records,
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('lau_archive', type=Path)
    args = parser.parse_args()
    boundaries = city_municipalities(args.lau_archive)
    settlements = novi_sad_settlements()
    for filename, data in [('city-municipalities.geojson', boundaries), ('novi-sad-settlements.json', settlements)]:
        (DIST / filename).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'Built {len(boundaries["features"])} city municipalities and {len(settlements["settlements"])} settlements.')
