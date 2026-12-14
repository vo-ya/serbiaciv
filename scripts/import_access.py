"""Refresh the seat-to-infrastructure distances in places.csv from a Serbia OSM PBF."""
import argparse
import csv
import math

import osmium
import shapely

from build_indicators import EXTRACTS, read


def lines(path):
    roads, rail = [], []
    ways = (osmium.FileProcessor(path).with_locations()
            .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
            .with_filter(osmium.filter.KeyFilter('highway', 'railway')))
    for way in ways:
        if way.tags.get('highway') == 'motorway':
            network = roads
        elif way.tags.get('railway') == 'rail' and 'service' not in way.tags:
            network = rail
        else:
            continue
        if len(way.nodes) >= 2 and all(n.location.valid() for n in way.nodes):
            network.append([(n.lon, n.lat) for n in way.nodes])
    assert roads and rail
    return shapely.MultiLineString(roads), shapely.MultiLineString(rail)


def refresh(path):
    seats = {p['name']: (p['lon'], p['lat']) for p in read('municipal-seats') + read('atlas')['cities']}
    areas = read('population-history')['areas']
    hubs = [seats[p['name'].removeprefix('Grad ')] for p in read('municipalities')
            if p['id'] in areas and p['populationYear'] == 2022 and p['population'] >= 100000]
    assert len(hubs) == 13
    networks = (*lines(path), shapely.MultiPoint(hubs))
    target = EXTRACTS / 'places.csv'
    with target.open(encoding='utf8') as f:
        rows = list(csv.DictReader(f))
    assert len(rows) == len(seats) == 145
    for row in rows:
        x, y = seats[row['area']]
        # Local equirectangular approximation in km, centred at the seat latitude.
        scale = [111.2 * math.cos(math.radians(y)), 111.2]
        point = shapely.Point(x * scale[0], y * scale[1])
        for key, geometry in zip(('motorway', 'railway', 'hub'), networks):
            distance = point.distance(shapely.transform(geometry, lambda coords: coords * scale))
            assert math.isfinite(distance)
            row[key] = round(distance, 3)
    with target.open('w', encoding='utf8', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys(), lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pbf')
    refresh(parser.parse_args().pbf)
