"""Join municipal seats to the Serbian GeoNames country extract (RS.zip)."""
import argparse
from collections import defaultdict
import csv
import io
import json
from pathlib import Path
import re
import unicodedata
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "dist/data"


def key(name):
    return "".join(c for c in unicodedata.normalize("NFD", name.lower().replace("đ", "dj"))
                   if c.isascii() and c.isalpha())


def build(archive):
    with ZipFile(archive) as z, z.open("RS.txt") as raw:
        rows = list(csv.reader(io.TextIOWrapper(raw, encoding="utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE))
    admin = {key(re.sub(r"^(Opština |Grad |Municipality of )", "", r[1])): r[12]
             for r in rows if r[7] == "ADM3"}
    places = defaultdict(list)
    for r in rows:
        if r[6] == "P":
            places[r[12]].append(r)
    towns = []
    for region in json.loads((DATA / "municipalities.json").read_text()):
        if region["level"] != "municipality":
            continue
        name = region["name"]
        local = places[admin[key(name)]]
        seats = [r for r in local if r[7] in {"PPLA3", "PPLA2", "PPLA", "PPLC"}]
        # Three seats have only a populated-place feature. Use the unique same-name
        # point inside the matching ADM3 unit, never a population rank or a centroid.
        candidates = seats or [r for r in local if r[7] == "PPL" and key(r[1]) == key(name)]
        if len(candidates) != 1:
            raise ValueError(f"{name}: expected one seat, found {[r[1] for r in candidates]}")
        row = candidates[0]
        towns.append(dict(name=name, regionId=region["id"], id=row[0], gazetteerName=row[1],
                          featureCode=row[7], lat=float(row[4]), lon=float(row[5])))
    return sorted(towns, key=lambda t: t["name"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", help="RS.zip from https://download.geonames.org/export/dump/")
    towns = build(parser.parse_args().archive)
    (DATA / "municipal-seats.json").write_text(json.dumps(towns, ensure_ascii=False, indent=2) + "\n")
    print(f"Matched {len(towns)} municipal seats.")
