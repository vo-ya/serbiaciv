"""Join RZS annual earnings and registered employment by municipality of residence.

The salary snapshot transcribes Table 4 of the four linked December releases.
Its two columns are the RSD amounts for I–XII (Jan–Dec), gross and net.
Rerun offline with python3 scripts/build_municipal_economy.py.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
YEARS = [2022, 2023, 2024, 2025]


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def earnings(year, name, releases):
    records = releases[str(year)]["records"]
    # The English releases changed this city label in 2025.
    if name == "Grad Novi Sad" and name not in records:
        name = "City Novi Sad"
    return records[name]


def series(name, releases, employment):
    rows = [earnings(year, name, releases) for year in YEARS]
    assert all(row["gross"] >= row["net"] > 0 for row in rows), name
    assert len(employment) == len(YEARS), name
    assert all(n is None or (type(n) is int and n >= 0) for n in employment), name
    return {key: [row[key] for row in rows] for key in ("net", "gross")} | {"employed": employment}


def main():
    profiles = read("dist/data/municipalities.json")
    releases = read("data/rzs-municipal-salaries.json")["years"]
    employment = read("data/rzs-municipal-employment.json")
    assert employment["years"] == YEARS
    assert set(employment["areas"]) == {p["id"] for p in profiles}
    result = {
        "years": YEARS,
        "salarySources": {year: releases[str(year)]["url"] for year in YEARS},
        "employmentSources": employment["sources"],
        "national": series("REPUBLIC OF SERBIA", releases, employment["national"]),
        "areas": [],
    }
    for p in profiles:
        result["areas"].append({
            "id": p["id"], "name": p["name"].removeprefix("Grad "),
            "parent": p["parentCity"], "level": p["level"], "aggregate": p["isAggregate"],
            **series(p["sourceName"], releases, employment["areas"][p["id"]]),
        })
    target = ROOT / "dist/data/municipal-economy.json"
    target.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Joined salary and employment observations for {len(profiles)} areas, {YEARS[0]}–{YEARS[-1]}.")


if __name__ == "__main__":
    main()
