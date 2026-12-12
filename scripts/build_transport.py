"""Clip Natural Earth 1:10m road and railroad archives to the atlas boundary.

Usage: python3 scripts/build_transport.py ne_10m_roads.zip ne_10m_railroads.zip
Rebuilding this snapshot requires pyshp and shapely.
"""
import argparse
import json
from pathlib import Path

import shapefile
from shapely.geometry import box, shape

DATA = Path(__file__).resolve().parents[1] / 'dist/data'


def segments(geom):
    if geom.geom_type == 'LineString' and not geom.is_empty:
        yield geom
    elif hasattr(geom, 'geoms'):
        for part in geom.geoms:
            yield from segments(part)


def clipped_routes(archive, boundary, railway):
    routes = []
    with shapefile.Reader(str(archive), encodingErrors='replace') as src:
        for feature in src.iterShapeRecords(bbox=boundary.bounds):
            props = feature.record.as_dict()
            if not railway and props['type'] in ('Ferry Route', 'Unknown'):
                continue
            lines = shape(feature.shape.__geo_interface__).intersection(boundary)
            for line in segments(lines):
                coords = [[round(x, 5), round(y, 5)] for x, y in line.simplify(.0012).coords]
                if coords[0] == coords[-1] and len(coords) == 2:
                    continue
                routes.append({'rank': props['scalerank'], 'points': coords})
    return routes


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('roads', type=Path)
    parser.add_argument('rail', type=Path)
    args = parser.parse_args()
    countries = json.loads((DATA / 'atlas.json').read_text())['countries']
    border = shape(next(c['geometry'] for c in countries if c['name'] == 'Republic of Serbia'))
    out = {'roads': clipped_routes(args.roads, border, False),
           'rail': clipped_routes(args.rail, border, True)}
    # Keep neighbouring sections of primary corridors separate so the
    # display switch does not hide the domestic network.
    context = box(17.9, 41.6, 23.8, 46.65).difference(border)
    nearby = {k: [r for r in clipped_routes(source, context, k == 'rail') if r['rank'] <= 5]
              for k, source in [('roads', args.roads), ('rail', args.rail)]}
    (DATA / 'regional-routes.json').write_text(json.dumps(nearby, separators=(',', ':')) + '\n')
    (DATA / 'transport.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
    print('Clipped', len(out['roads']), 'road and', len(out['rail']), 'rail segments.')
