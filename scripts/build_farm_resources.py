"""Build the agricultural lens from five pinned RZS 2023 census workbooks.

Run python3 scripts/build_farm_resources.py to rebuild offline. Source links
and Internet Archive capture dates accompany each table in the output.
"""

import hashlib
import json
from pathlib import Path
import re
from xml.etree import ElementTree as ET
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "rzs-agriculture-2023"
DIST = ROOT / "dist" / "data"
BASE = "https://popispoljoprivrede.stat.gov.rs/media/"
BOOKS = {
    "cereals": ("2.3", "31149/tabela-23_eng.xlsx", "20250528022700",
                "9cf3aee4a77eaa5265a323f918bfbbe18ab309a8580f06743d5a1d68eff085c9"),
    "orchards": ("2.7", "31153/tabela-27_eng.xlsx", "20250528022709",
                 "dbe06aa093fa9dcb3544faf7ec3808f5808e1e053f2c28a6edc8d7019b56eae6"),
    "fruit": ("2.8", "31154/tabela-28_eng.xlsx", "20250528022711",
              "9e189c2f360133efe6b6a4bdcc383395c49e7427ba703e7c646ee419f994e80a"),
    "livestock": ("4.1", "31115/table-41_number-of-livestock_eng.xlsx", "20250528022714",
                  "9337a1fec2bfde90bfb6dbd1e10a564846650429cb0d21b39e939fadd286181a"),
    "hives": ("4.2", "31118/table-42_number_of_bee_hives_eng.xlsx", "20250528022716",
              "388b3d39e9b5c4de51f682558825cba492de3535bfa3308586df9f6e660f58e3"),
}
FIELDS = {
    "wheat": ("cereals", "D"), "maize": ("cereals", "I"), "vineyards": ("orchards", "G"),
    "raspberries": ("fruit", "P"), "apples": ("fruit", "D"), "plums": ("fruit", "K"),
    "cattle": ("livestock", "B"), "sheep": ("livestock", "F"), "hives": ("hives", "B"),
}


def read_book(key, digest):
    path = SOURCE / (key + ".xlsx")
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unrecognized source workbook: {key}")
    with ZipFile(path) as archive:
        strings = ["".join(entry.itertext()) for entry in ET.fromstring(archive.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))
    rows = {}
    for row in sheet.findall(".//{*}sheetData/{*}row"):
        if int(row.get("r")) < 4:
            continue
        fields = {}
        for cell in row.findall("{*}c"):
            raw = cell.findtext("{*}v")
            if raw is not None:
                value = strings[int(raw)] if cell.get("t") == "s" else raw
                fields[re.match(r"[A-Z]+", cell.get("r")).group()] = value.strip()
        name = fields.get("A")
        if name and "B" in fields:
            if name in rows:
                raise ValueError(f"Duplicate area in {key}: {name}")
            rows[name] = fields
    return rows


def values(books, name=None):
    result = {}
    for resource, (book, column) in FIELDS.items():
        national_name = "REPUBLIC OF SERBIA" if book in {"livestock", "hives"} else "REPUBLIKA SRBIJA"
        observation = books[book][name or national_name][column]
        # Preserve the census distinction between a dash (no phenomenon) and
        # unpublished figures. All mapped areas have a positive signature.
        if observation == "-":
            n = 0
        elif observation in {"...", "..", "…", ""}:
            n = None
        elif book in {"livestock", "hives"}:
            n = int(observation)
        else:
            n = round(float(observation), 2)
        result[resource] = n
    return result


def build():
    books = {key: read_book(key, spec[3]) for key, spec in BOOKS.items()}
    national = values(books)
    aliases = {"Belgrade": "Beogradska oblast (Grad Beograd)", "Grad Novi Sad": "Novi Sad"}
    profiles = json.loads((DIST / "municipalities.json").read_text())
    areas = []
    for profile in profiles:
        if profile["level"] == "city-municipality":
            continue
        name = profile["name"]
        obs = values(books, aliases.get(name, name))
        signature = max(obs, key=lambda k: (obs[k] or 0) / national[k])
        areas.append({"id": profile["id"], "municipality": name.removeprefix("Grad "),
                      "signature": signature, "values": obs})
    if len({a["id"] for a in areas}) != 145:
        raise ValueError("Expected the 145 non-overlapping municipal and city areas")
    for k, total in national.items():
        # Independently rounded hectares can differ from their national total.
        error = abs(sum(a["values"][k] or 0 for a in areas) - total)
        tolerance = 0 if FIELDS[k][0] in {"livestock", "hives"} else len(areas) * 0.005 + 0.01
        if error > tolerance:
            raise ValueError(f"{k}: municipal and national data differ by {error}")
    sources = {k: {"table": n, "url": BASE + path, "archive": f"https://web.archive.org/web/{stamp}id_/{BASE}{path}"}
               for k, (n, path, stamp, _) in BOOKS.items()}
    result = {"year": 2023, "national": national, "sources": sources, "areas": areas}
    (DIST / "farm-resources.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Built {len(areas)} farm resource records from RZS Census of Agriculture 2023.")


if __name__ == "__main__":
    build()
