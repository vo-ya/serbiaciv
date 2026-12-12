"""Extract Novi Sad's native 1 km GHS-POP 2020 cells. Requires rasterio and shapely.

Download the archive at TILE_URL, then run from any directory:
    python3 scripts/build_novi_sad_estimated_grid.py /path/to/R4_C20.zip

The archive is SHA-256 pinned. All intersecting cells keep their full resolution
and their original floating-point population estimate, including boundary cells.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
from zipfile import ZipFile

import rasterio
from rasterio.io import MemoryFile
from rasterio.warp import transform, transform_geom
from shapely.geometry import box, shape

ROOT = Path(__file__).resolve().parents[1]
TILE = 'GHS_POP_E2020_GLOBE_R2023A_54009_1000_V1_0_R4_C20'
TILE_URL = ('https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_POP_GLOBE_R2023A/'
            'GHS_POP_E2020_GLOBE_R2023A_54009_1000/V1-0/tiles/' + TILE + '.zip')
ARCHIVE_SHA256 = '6b1cba5bc1a92f6dc02ee48e988c059600e22e86722f15d2db9fcba05b69d876'
CRS = 'ESRI:54009'


def subset_grid(src, boundary):
    if (src.crs.to_authority() != ('ESRI', '54009') or src.res != (1000, 1000)
            or src.count != 1 or src.dtypes != ('float64',) or src.nodata != -200):
        raise ValueError('Unexpected GHS-POP raster metadata')
    city = shape(transform_geom('EPSG:4326', src.crs, boundary))
    if not city.is_valid or not box(*src.bounds).covers(city):
        raise ValueError('Invalid municipal boundary or incomplete tile coverage')

    left, bottom, right, top = city.bounds
    row_start, col_start = src.index(left, top)
    row_end, col_end = src.index(right, bottom)
    counts = src.read(1, window=((row_start, row_end+1), (col_start, col_end+1)), masked=True)
    cells = []
    for row in range(row_start, row_end+1):
        for col in range(col_start, col_end+1):
            west, north = src.transform * (col, row)
            east, south = src.transform * (col+1, row+1)
            if not city.intersects(box(west, south, east, north)):
                continue
            value = counts[row-row_start, col-col_start]
            population = None if counts.mask[row-row_start, col-col_start] else float(value)
            if population is not None and (not math.isfinite(population) or population < 0):
                raise ValueError(f'Unexpected population in source cell {row}, {col}')
            lons, lats = transform(src.crs, 'EPSG:4326',
                                   [west, east, east, west, west],
                                   [south, south, north, north, south])
            ring = [[round(x, 7), round(y, 7)] for x, y in zip(lons, lats)]
            cells.append({'id': f'GHS-POP-2020-R4-C20-r{row}-c{col}',
                          'rings': [ring], 'population': population,
                          'status': 'unavailable' if population is None else 'estimated'})
    return cells


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path, help=TILE_URL)
    parser.add_argument('--boundary', type=Path, default=ROOT/'dist/data/boundaries.geojson')
    parser.add_argument('--output', type=Path, default=ROOT/'dist/data/novi-sad-estimated-grid.json')
    args = parser.parse_args()
    if hashlib.sha256(args.archive.read_bytes()).hexdigest() != ARCHIVE_SHA256:
        raise ValueError('GHS-POP source archive checksum mismatch')
    boundaries = json.loads(args.boundary.read_text())
    city, = [f for f in boundaries['features'] if f['properties']['shapeName'] == 'Novi Sad City']
    with ZipFile(args.archive) as archive, MemoryFile(archive.read(TILE+'.tif')) as tile, tile.open() as src:
        cells = subset_grid(src, city['geometry'])
    output = {
        'source': 'European Commission, Joint Research Centre · GHS-POP R2023A',
        'year': 2020,
        'sourceUrl': 'https://data.jrc.ec.europa.eu/dataset/2ff68a52-5b5b-4a22-8f40-c41da8332cfe',
        'citation': 'Schiavina, Freire, Carioli & MacManus. GHS-POP R2023A, European Commission, Joint Research Centre.',
        'method': 'Residential population disaggregated to built-up areas. Full native cells intersecting the atlas boundary are selected; only display coordinates are reprojected.',
        'methodUrl': 'https://doi.org/10.1080/17538947.2024.2390454',
        'license': '© European Union · CC BY 4.0',
        'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
        'tileUrl': TILE_URL,
        'sha256': ARCHIVE_SHA256,
        'crs': CRS,
        'units': 'estimated residents per 1 km²',
        'cells': cells,
    }
    args.output.write_text(json.dumps(output, ensure_ascii=False, allow_nan=False, separators=(',', ':'))+'\n', encoding='utf-8')
    print(f'Wrote {len(cells)} GHS-POP cells to {args.output}')


if __name__ == '__main__':
    main()
