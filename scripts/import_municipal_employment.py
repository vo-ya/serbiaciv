"""Build annual municipal employment by residence from the pinned RZS extract.

Run with Python 3 from any directory. The 2022, 2023 and 2024 columns come
from table 4.1 (Total) in the three linked municipal yearbooks. The 2025
column is the Total gender category in annual database table 24021105.
The extract uses the database's municipality labels for all years. In the
yearbooks Palilula is distinguished by its parent city, Novi Sad is the city
total and Beogradska oblast is coterminous with Grad Beograd. The 2024
English yearbook spells Aleksandrovac "Alexandrovac".
"""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
YEARS = [2022, 2023, 2024, 2025]
DATABASE = "https://data.stat.gov.rs/Home/Result/24021105?languageCode=en-US"
SOURCES = [
    "https://publikacije.stat.gov.rs/G2023/PdfE/G202313050.pdf#page=138",
    "https://publikacije.stat.gov.rs/G2024/PdfE/G202413051.pdf#page=142",
    "https://publikacije.stat.gov.rs/G2025/PdfE/G202513052.pdf#page=141",
    DATABASE,
]


def main():
    atlas = json.loads((ROOT / "dist/data/municipalities.json").read_text())
    rows = {}
    with (ROOT / "data/rzs-municipal-employment-extract.csv").open(encoding="utf-8") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != ["territory", *map(str, YEARS)]:
            raise ValueError("Unexpected RZS extract years")
        for row in reader:
            name = row["territory"]
            if name in rows:
                raise ValueError(f"Duplicate territory: {name}")
            rows[name] = [int(row[str(year)]) if row[str(year)] else None for year in YEARS]

    national = rows.pop("REPUBLIC OF SERBIA")
    unallocated = rows.pop("Neraspoređeno")
    expected = {place["sourceName"] for place in atlas}
    if set(rows) != expected:
        raise ValueError(f"Unmatched RZS territories: {sorted(set(rows) ^ expected)}")
    areas = {place["id"]: rows[place["sourceName"]] for place in atlas}
    leaves = [areas[p["id"]] for p in atlas if not p["isAggregate"]]
    for i, year in enumerate(YEARS):
        if all(series[i] is not None for series in leaves):
            difference = sum(series[i] for series in leaves) + unallocated[i] - national[i]
            # Annual means are independently rounded to whole persons.
            if abs(difference) > (len(leaves) + 2) / 2:
                raise ValueError(f"{year}: local and unallocated counts do not reconcile")

    result = {
        "years": YEARS,
        "url": DATABASE,
        "sources": dict(zip(YEARS, SOURCES)),
        "definition": "Annual average number of registered employed persons by municipality of residence, all sexes.",
        "unit": "Persons",
        "coverage": "RZS reports no observations for Kosovo. National totals include people whose residence was unallocated.",
        "national": national,
        "unallocated": unallocated,
        "areas": areas,
    }
    (ROOT / "data/rzs-municipal-employment.json").write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    print(f"Built registered employment by residence for {len(areas)} areas, {YEARS[0]}–{YEARS[-1]}.")


if __name__ == "__main__":
    main()
