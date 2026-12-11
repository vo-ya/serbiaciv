"""Rebuild 2022 RZS daily commuting counts by residence from the official workbooks."""
import json
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
SOURCE = "https://www.stat.gov.rs/en-US/vesti/20240719-dnevne-migracije"
TABLES = {
    "workers": "31441/dnevne_migracije_aktivnog_stanovnistva_koje_obavlja_zanimanje_po_polu_i_tipu_naselja.xlsx",
    "students": "31442/dnevne_migracije_u%C4%8Denika_i_studenata_po_polu_i_tipu_naselja.xlsx",
}


def totals(group):
    with ZipFile(ROOT / f"data/rzs-commuting-{group}-2022.xlsx") as workbook:
        strings = ["".join(v.itertext()) for v in ET.fromstring(workbook.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(workbook.read("xl/worksheets/sheet1.xml"))
    data = {}
    district = None
    for row in sheet.findall("s:sheetData/s:row", NS):
        values = {}
        for cell in row.findall("s:c", NS):
            value = cell.findtext("s:v", None, NS)
            if value is not None:
                col = cell.get("r").rstrip("0123456789")
                values[col] = strings[int(value)] if cell.get("t") == "s" else value
        name = " ".join(values.get("I", "").split())
        if values.get("H") != "t" or name in ("", "Urban", "Other"):
            continue
        if "oblast" in name.casefold():
            district = name
        if name == "Palilula":
            name += " (Beograd)" if "Beogradska" in district else " (Niš)"
        if name.casefold() in data:
            raise ValueError(name)
        counts = [None if values.get(c) in ("...", "…", None) else int(values[c]) for c in "CDEFG"]
        if counts[0] is not None:
            assert counts[0] == sum(counts[1:]), name
        data[name.casefold()] = counts
    return data


def main():
    profiles = json.loads((ROOT / "dist/data/municipalities.json").read_text())
    occupations = json.loads((ROOT / "dist/data/occupations.json").read_text())["areas"]
    output = {"year": 2022, "source": SOURCE, "columns": ["total", "sameMunicipality", "otherMunicipalitySameDistrict", "otherDistrict", "abroad"], "areas": {}}
    for group, table in TABLES.items():
        data = totals(group)
        national = data["republic of serbia"]
        output[group] = {"url": "https://popis2022.stat.gov.rs/media/" + table, "national": national}
        for p in profiles:
            name = p["name"] if p["name"].startswith("Palilula") else occupations[p["id"]]["sourceName"]
            output["areas"].setdefault(p["id"], {})[group] = data[" ".join(name.casefold().split())]
        leaves = [output["areas"][p["id"]][group] for p in profiles if not p["isAggregate"]]
        assert list(map(sum, zip(*leaves))) == national
    (ROOT / "dist/data/commuting.json").write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
