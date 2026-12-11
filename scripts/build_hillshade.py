"""Paint the atlas's terrain from WorldCover classes and Mapzen elevations.

Requires NumPy, SciPy and Pillow with WebP support. The first run downloads
Terrarium elevation tiles. Subsequent runs reuse them from .cache/.
"""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "dist/data"
CACHE = ROOT / ".cache"
SOURCE = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium"
# Terrain plate inks. The scientific lens keeps the published atlas class palette.
INKS = {
    10: "#62815b", 20: "#94a167", 30: "#abc080", 40: "#d9b568",
    50: "#c38368", 60: "#b5a892", 70: "#eaf1ec", 80: "#488e9a",
    90: "#79a98c", 95: "#507c72", 100: "#b2a879",
}
REGIONAL_BOUNDS = [13.75, 38.9, 28.1, 49.0]


def mercator(lon, lat, zoom):
    side = 256 * 2**zoom
    return ((lon + 180) * side / 360 - .5,
            (1 - np.arcsinh(np.tan(np.deg2rad(lat))) / np.pi) * side / 2 - .5)


class TerrainHeights:
    def __init__(self, bounds, zoom):
        west, south, east, north = bounds
        left, top = mercator(west, north, zoom)
        right, bottom = mercator(east, south, zoom)
        self.x0, self.y0 = int(left // 256), int(top // 256)
        self.zoom = zoom
        xs = range(self.x0, int((right + 1) // 256) + 1)
        ys = range(self.y0, int((bottom + 1) // 256) + 1)
        self.heights = np.empty((len(ys)*256, len(xs)*256), dtype=np.float32)

        def tile(key):
            x, y = key
            path = CACHE / f"{zoom}-{x}-{y}.png"
            if not path.exists():
                part = path.with_suffix(".part")
                subprocess.run(["curl", "--fail", "--location", "--silent", "--show-error",
                                "--retry", "2", "--max-time", "30", "-o", str(part),
                                f"{SOURCE}/{zoom}/{x}/{y}.png"], check=True)
                with Image.open(part) as check:
                    check.verify()
                part.replace(path)
            with Image.open(path) as image:
                rgb = np.asarray(image.convert("RGB"), dtype=np.float32)
            return x, y, rgb[:, :, 0]*256 + rgb[:, :, 1] + rgb[:, :, 2]/256 - 32768

        with ThreadPoolExecutor(max_workers=6) as pool:
            for x, y, block in pool.map(tile, [(x, y) for y in ys for x in xs]):
                col, row = (x - self.x0)*256, (y - self.y0)*256
                self.heights[row:row+256, col:col+256] = block

    def sample(self, bounds, width, height):
        west, south, east, north = bounds
        lon = west + (np.arange(width)+.5)*(east-west)/width
        lat = north - (np.arange(height)+.5)*(north-south)/height
        x, y = mercator(lon, lat, self.zoom)
        xx, yy = np.meshgrid(x - self.x0*256, y - self.y0*256)
        z = map_coordinates(self.heights, [yy, xx], order=1, mode="nearest")
        metres_east = 111320*np.cos(np.deg2rad(lat))[:, None]*(east-west)/width
        metres_south = 111200*(north-south)/height
        return z, metres_east, metres_south


def lighting(z, metres_east, metres_south):
    # Northwest light, with separate local and regional gradients. Gentle
    # ambient shadows in concave valleys keep long ridges legible zoomed out.
    pixel = (np.mean(metres_east) + metres_south)/2
    detail = gaussian_filter(z, max(.55, 140/pixel))
    hills = gaussian_filter(detail, 900/pixel)
    broad = gaussian_filter(detail, 2400/pixel)
    def northwestern_light(surface):
        south, east = np.gradient(surface)
        directional = east/metres_east*.77 + south/metres_south*.64
        return np.tanh(directional*5.8)
    light = .52*northwestern_light(detail) + .30*northwestern_light(hills) + .18*northwestern_light(broad)
    valley = np.clip((broad-z)/360, 0, .75)
    return light, valley, detail


def contour(z, spacing, width):
    distance = abs((z + spacing/2) % spacing - spacing/2)
    return np.clip(1 - distance / np.maximum(width, .01), 0, 1)


def rgb(color):
    return tuple(bytes.fromhex(color[1:]))


def save_region():
    # Soft edges allow panning beyond the context plate at any viewport size.
    width, height = 1740, 1640
    z, mx, my = TerrainHeights(REGIONAL_BOUNDS, 7).sample(REGIONAL_BOUNDS, width, height)
    light, valley, smooth = lighting(z, mx, my)
    high = np.clip((smooth-250)/1800, 0, 1)
    paper = np.array([222, 225, 204]) + high[:, :, None]*np.array([2, -5, -4])
    ink = 28*light - 12*valley - 4*contour(smooth, 300, 25)*np.clip(smooth/400, 0, 1)
    color = paper + ink[:, :, None]*np.array([1, .91, .8])
    yy, xx = np.ogrid[0:height, 0:width]
    fade = np.minimum(np.minimum(xx, width-1-xx)/120, np.minimum(yy, height-1-yy)/100)
    alpha = np.clip(fade, 0, 1)
    # The context plate sits on the canvas background, so the edge can be
    # blended in advance. The Adriatic coastline is drawn over it by the map.
    color = np.array([220, 227, 205]) + (color-[220, 227, 205])*alpha[:, :, None]
    name = "terrain-art/regional-relief.webp"
    Image.fromarray(np.clip(color, 0, 255).astype("uint8")).save(DATA/name, quality=81, method=5)
    return {"image":name, "bounds":REGIONAL_BOUNDS, "width":width, "height":height}


def paint(cover, z, mx, my, bounds, overview):
    west, south, east, north = bounds
    h, w = cover.shape
    light, valley, smooth = lighting(z, mx, my)
    palette = np.zeros((256,3), dtype=np.float32)
    for code, color in INKS.items():
        palette[code] = rgb(color)
    color = palette[cover]
    high = np.clip((smooth-550)/1450, 0, 1)
    color += high[:, :, None]*np.array([-11, -10, 8])
    # Gradual upland colour and split light/shadow inks, like printed relief.
    lightness = np.maximum(light, 0)*76
    shade = np.maximum(-light, 0)*63 + valley*24
    color += lightness[:, :, None]*np.array([1.0, .91, .69])
    color -= shade[:, :, None]*np.array([.91, .85, .49])
    dry = cover == 40
    forest = cover == 10
    # These are periodic engraving marks clipped to the measured cover. Their
    # phase is geographic, so the ink continues across tile and zoom boundaries.
    yy = (north-(np.arange(h)+.5)*(north-south)/h)[:, None]
    xx = (west+(np.arange(w)+.5)*(east-west)/w)[None, :]
    # Broad, alternating groups of plough marks read at a country-wide zoom.
    # These strokes describe cropland; their spacing is purely illustrative.
    u, v = xx*13 + yy*6, yy*13 - xx*6
    alternate = (np.floor(u).astype(int) + np.floor(v).astype(int)) % 3 == 0
    field = np.where(alternate, np.sin(v*17), np.sin(u*21))
    field += .55*np.sin(u*1.37) + .55*np.cos(v*1.77)
    canopy = np.sin(xx*202+yy*214)*np.sin(yy*315-xx*147)
    ink = dry*(6*field if overview else 5*field) + forest*3*canopy
    color += ink[:, :, None]*np.array([1, .82, .52])
    # Real elevation contours are faint on the overview and sharper in detail.
    dy, dx = np.gradient(smooth)
    line_width = np.clip(np.hypot(dx,dy)*.8, 2.2, 24)
    upland = np.clip((smooth-200)/330, 0, 1)
    etched = contour(smooth, 200, line_width) * upland
    color -= etched[:, :, None]*np.array([14, 15, 11])
    water = cover == 80
    color[water] = palette[80]
    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[:,:,:3] = np.clip(color, 0, 255)
    rgba[:,:,3] = np.where(cover, 255, 0)
    return Image.fromarray(rgba)


def summit_symbols(z, cover, bounds):
    """Anchor illustrated mountain symbols to spaced local elevation maxima."""
    west, south, east, north = bounds
    height, width = z.shape
    smooth = gaussian_filter(z, 1.0)
    local = (smooth == maximum_filter(smooth, size=21)) & (smooth > 750)
    rise = smooth-gaussian_filter(smooth, 14)
    ys, xs = np.where(local & (rise>65) & (cover!=0) & (cover!=50) & (cover!=80))
    candidates = []
    for y, x in zip(ys, xs):
        lon = west+(x+.5)*(east-west)/width
        lat = north-(y+.5)*(north-south)/height
        candidates.append((float(smooth[y,x] + 1.7*rise[y,x]), lon, lat,
                           int(round(smooth[y,x])), int(cover[y,x])))
    candidates.sort(reverse=True)
    symbols = []
    for level, separation in enumerate([34, 19, 9]):
        for _, lon, lat, elevation, cover_code in candidates:
            if any(((p[0]-lon)*80)**2 + ((p[1]-lat)*111)**2 < separation**2 for p in symbols):
                continue
            symbols.append([round(lon,5), round(lat,5), elevation, cover_code, level])
    return sorted(symbols, key=lambda p:-p[1])


def main():
    CACHE.mkdir(exist_ok=True)
    (DATA/"terrain-art").mkdir(exist_ok=True)
    meta = json.loads((DATA/"landcover.json").read_text())
    region = save_region()
    # Pad the DEM used for local lighting so tiles share the same gradients.
    bounds = meta["bounds"]
    dem = TerrainHeights([bounds[0]-.2, bounds[1]-.2, bounds[2]+.2, bounds[3]+.2], 9)
    overview = meta["overview"]
    for item in [overview, *meta["tiles"]]:
        is_overview = item is overview
        w, h = item["width"], item["height"]
        west, south, east, north = item["bounds"]
        pad = 56 if is_overview else 150
        dx, dy = (east-west)/w, (north-south)/h
        expanded = [west-pad*dx, south-pad*dy, east+pad*dx, north+pad*dy]
        with Image.open(DATA/item["image"]) as image:
            cover = np.asarray(image)
        z, mx, my = dem.sample(expanded, w+2*pad, h+2*pad)
        art = paint(np.pad(cover, pad), z, mx, my, expanded, is_overview)
        art = art.crop((pad, pad, w+pad, h+pad))
        if is_overview:
            summits = summit_symbols(z[pad:pad+h, pad:pad+w], cover, bounds)
            # Reserve the alpha channel in the adaptive palette for the exterior.
            art.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(DATA/"terrain-shade.png", optimize=True)
        else:
            path = DATA/"terrain-art"/(Path(item["image"]).stem+".webp")
            art.save(path, quality=84, method=5)
    info = {"context":region, "colors":INKS, "tileDirectory":"terrain-art",
            "source":"https://registry.opendata.aws/terrain-tiles/", "elevationZoom":9,
            "contourIntervalMetres":200, "summits":summits, "landCover":"ESA WorldCover 2021 v200"}
    (DATA/"terrain-art.json").write_text(json.dumps(info, indent=2)+"\n")


if __name__ == "__main__":
    main()
