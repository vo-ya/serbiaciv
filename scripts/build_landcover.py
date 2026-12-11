"""Prepare the atlas's offline WorldCover layer from the official 2021 v200 COGs.

Requires Python, NumPy, Pillow and rasterio. Run from anywhere:
    python3 scripts/build_landcover.py [--cache /path/to/source/tiles]

The first run downloads the six pinned tiles. Later runs verify and reuse them.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import urllib.request

import numpy as np
from PIL import Image
import rasterio
from rasterio.enums import Resampling
from rasterio.features import bounds, geometry_mask, rasterize
from rasterio.transform import from_origin
from rasterio.windows import Window

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "dist/data"
SOURCE = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/"
ATTRIBUTION = ("© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel "
               "data (2021) processed by ESA WorldCover consortium")
CHECKSUMS = {
    "N39E018": "221cd99d48e0066bae1df97c3221f2fa6e02fc3e38122d8aedb9726dc20915cf",
    "N39E021": "ab3f8cd2b984deb530e53100ab97ec7e4801e3a3b96ebb3bb764332bb64fcf30",
    "N42E018": "29dc9f517b44e00c705d210bd9e3d50dc90edffa69dacf19285af717576bfa0c",
    "N42E021": "abd79b6b7ded84268d43cf5fcd320e391397415c5983a677db64578efa76aa6b",
    "N45E018": "d793f4cf323d43d7b215fa4dae16d3fe72dea7511d43cff5e33f405e9562836f",
    "N45E021": "4581a97c5437058df44f36a679c2f9d2d16d95943ea57ecd7b3189f34e0330f1",
}
# Keep ESA class codes in the PNG palette indexes. Code 0 is transparent.
CLASSES = {
    10: ("Tree cover", "#59845c"), 20: ("Shrubland", "#8e9c69"),
    30: ("Grassland", "#acc780"), 40: ("Cropland", "#ddbf79"),
    50: ("Built-up", "#c48270"), 60: ("Bare or sparse vegetation", "#bab29b"),
    70: ("Snow and ice", "#e5edf0"), 80: ("Permanent water", "#659dae"),
    90: ("Herbaceous wetland", "#82ad94"), 95: ("Mangroves", "#4d867c"),
    100: ("Moss and lichen", "#b2ac8a"),
}
SOURCE_PPD = 12000  # native pixels per degree
PPD = 1200          # display pixels per degree
OVERVIEW_FACTOR = 4
TILE_SIZE = 1024


def source_tile(cache, tile):
    name = f"ESA_WorldCover_10m_2021_v200_{tile}_Map.tif"
    path = cache / name
    url = SOURCE + name
    if not path.exists():
        tmp = path.with_suffix(".part")
        urllib.request.urlretrieve(url, tmp)
        if file_digest(tmp) != CHECKSUMS[tile]:
            raise ValueError(f"Unexpected source checksum for {tile}")
        tmp.replace(path)
    elif file_digest(path) != CHECKSUMS[tile]:
        raise ValueError(f"Unexpected cached checksum for {tile}: {path}")
    return path, url


def file_digest(path):
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def target_grid(polygons):
    boxes = [bounds(g) for g in polygons]
    step = PPD // OVERVIEW_FACTOR
    west = math.floor(min(b[0] for b in boxes) * step) / step
    south = math.floor(min(b[1] for b in boxes) * step) / step
    east = math.ceil(max(b[2] for b in boxes) * step) / step
    north = math.ceil(max(b[3] for b in boxes) * step) / step
    return [west, south, east, north]


def read_region(cache, extent):
    west, south, east, north = extent
    out = np.zeros((round((north-south)*PPD), round((east-west)*PPD)), dtype=np.uint8)
    sources = []
    for tile, expected_hash in CHECKSUMS.items():
        path, url = source_tile(cache, tile)
        sources.append({"tile": tile, "url": url, "sha256": expected_hash})
        # GDAL would normally select a pre-generated coarser overview before its
        # mode pass. Disabling overviews ensures that every native pixel votes.
        with rasterio.open(path, OVERVIEW_LEVEL="NONE") as src:
            if src.crs.to_epsg() != 4326 or src.shape != (36000, 36000) or src.overviews(1):
                raise ValueError(f"Unexpected source grid in {tile}")
            b = src.bounds
            x0, y0 = max(west,b.left), min(north,b.top)
            x1, y1 = min(east,b.right), max(south,b.bottom)
            cols, rows = round((x1-x0)*PPD), round((y0-y1)*PPD)
            if min(rows, cols) <= 0:
                continue
            x, y = round((x0-west)*PPD), round((north-y0)*PPD)
            sx, sy = round((x0-b.left)*SOURCE_PPD), round((b.top-y0)*SOURCE_PPD)
            factor = SOURCE_PPD // PPD
            for start in range(0, rows, 80):
                n = min(80, rows-start)
                win = Window(sx, sy+start*factor, cols*factor, n*factor)
                out[y+start:y+start+n,x:x+cols] = src.read(
                    1, window=win, out_shape=(n, cols), resampling=Resampling.mode)
        print(f"{tile} aggregated", flush=True)
    return out, sources


def hex_shapes(atlas):
    lon0, lat0 = atlas["projection"]["origin"]
    dx, dy = atlas["projection"]["kmPerDegree"]
    grid = atlas["grid"]
    r, cols = grid["radius"], grid["cols"]
    corners = [(r*math.cos(math.radians(k*60-30)), r*math.sin(math.radians(k*60-30)))
               for k in range(6)]
    for i in range(len(atlas["cells"])):
        row, col = divmod(i,cols)
        x, y = math.sqrt(3)*r*(col+(row%2)/2), 1.5*r*row
        ring = [(lon0+(x+a)/dx,lat0-(y+b)/dy) for a,b in corners]
        yield {"type":"Polygon","coordinates":[ring+[ring[0]]]}, i


def hex_summary(atlas, image, transform):
    ids = rasterize(hex_shapes(atlas), out_shape=image.shape, transform=transform,
                    fill=-1, dtype="int16")
    count = len(atlas["cells"])
    # A geographic raster pixel's area depends on latitude. The common constants
    # cancel in shares; the exact spherical strip-area factor is proportional
    # to cos(latitude at pixel centre) for uniform angular cells.
    hist = np.zeros((count,101), dtype=np.float64)
    for y in range(0,image.shape[0],100):
        codes = image[y:y+100]
        cells = ids[y:y+100]
        valid = codes > 0
        if np.any(cells[valid] < 0):
            raise ValueError("A classified pixel lies outside the hex grid")
        lat = transform.f + (y+np.arange(len(codes))+.5)*transform.e
        weights = np.broadcast_to(np.cos(np.deg2rad(lat))[:,None], codes.shape)
        keys = cells[valid].astype(np.int32)*101+codes[valid]
        hist += np.bincount(keys,weights=weights[valid],minlength=hist.size).reshape(hist.shape)
    result = []
    for row in hist:
        if not row.any():
            result.append(None)
            continue
        shares = row*100/row.sum()
        result.append({"dominant":int(row.argmax()), "shares":{
            str(c):round(float(shares[c]),2) for c in CLASSES if shares[c]>=.005}})
    return result


def save_indexed(pixels,path):
    palette = [0]*768
    for code, (_,color) in CLASSES.items():
        palette[3*code:3*code+3] = bytes.fromhex(color[1:])
    image = Image.fromarray(pixels)
    image.putpalette(palette)
    image.save(path,transparency=0,optimize=True)


def write_tiles(image,extent):
    folder = DATA / "landcover-tiles"
    folder.mkdir(exist_ok=True)
    tiles = []
    west, _, _, north = extent
    for y in range(0,image.shape[0],TILE_SIZE):
        for x in range(0,image.shape[1],TILE_SIZE):
            pixels = image[y:y+TILE_SIZE,x:x+TILE_SIZE]
            if not pixels.any():
                continue
            h, w = pixels.shape
            path = folder / f"{x//TILE_SIZE}-{y//TILE_SIZE}.png"
            save_indexed(pixels,path)
            tiles.append({"image":str(path.relative_to(DATA)), "width":w, "height":h,
                          "bounds":[west+x/PPD,north-(y+h)/PPD,west+(x+w)/PPD,north-y/PPD]})
    return tiles


def main(cache):
    atlas = json.loads((DATA/"atlas.json").read_text())
    polygons = [c["geometry"] for c in atlas["countries"] if c["name"] in {"Republic of Serbia","Kosovo"}]
    extent = target_grid(polygons)
    transform = from_origin(extent[0],extent[3],1/PPD,1/PPD)
    cache.mkdir(exist_ok=True, parents=True)
    image, sources = read_region(cache,extent)
    inside = geometry_mask(polygons, out_shape=image.shape, transform=transform, invert=True)
    if np.any(image[inside] == 0) or set(np.unique(image[inside])) - CLASSES.keys():
        raise ValueError("Unclassified or unexpected pixels in the mapped area")
    image[~inside] = 0
    hexes = hex_summary(atlas,image,transform)
    tiles = write_tiles(image,extent)
    # Compute the overview mode excluding no-data; only a source-classified centre
    # is drawn, keeping a thin halo from spreading across the outside boundary.
    f = OVERVIEW_FACTOR
    blocks = image.reshape(image.shape[0]//f,f,image.shape[1]//f,f)
    modes = np.zeros((blocks.shape[0],blocks.shape[2]),dtype=np.uint8)
    top = np.zeros_like(modes)
    for code in CLASSES:
        votes = (blocks==code).sum(axis=(1,3),dtype=np.uint8)
        wins = votes>top
        modes[wins] = code
        top[wins] = votes[wins]
    modes[~geometry_mask(polygons,out_shape=modes.shape,
                         transform=from_origin(extent[0],extent[3],f/PPD,f/PPD),invert=True)] = 0
    overview_name = "landcover-overview.png"
    save_indexed(modes,DATA/overview_name)
    metadata = {
        "product":"ESA WorldCover", "year":2021, "version":"v200", "nativeResolutionMetres":10,
        "crs":"EPSG:4326","bounds":extent, "width":image.shape[1], "height":image.shape[0],
        "pixelDegrees":1/PPD, "noData":0, "image":overview_name, "overview":{
            "image":overview_name, "width":modes.shape[1], "height":modes.shape[0],
            "pixelDegrees":f/PPD, "bounds":extent}, "tiles":tiles,
        "classes":[{"code":c,"name":n,"color":v} for c,(n,v) in CLASSES.items()],
        "method":"Most frequent WorldCover class in each aligned block of ten by ten native source pixels. Mask matches the two Natural Earth polygons in the atlas. Hex shares are area-weighted percentages of these displayed cells inside the mapped outline.",
        "attribution":ATTRIBUTION, "license":"CC BY 4.0",
        "licenseUrl":"https://creativecommons.org/licenses/by/4.0/",
        "sourceUrl":"https://esa-worldcover.org/en/data-access",
        "doi":"https://doi.org/10.5281/zenodo.7254221", "sources":sources, "hexes":hexes,
    }
    (DATA/"landcover.json").write_text(json.dumps(metadata,ensure_ascii=False,separators=(",",":"))+"\n")
    print(f"Built {image.shape[1]}×{image.shape[0]} land cover, {len(tiles)} tiles and "
          f"{sum(bool(h) for h in hexes)} hex summaries.")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache",type=Path,default=ROOT/".cache/worldcover-2021")
    main(parser.parse_args().cache)
