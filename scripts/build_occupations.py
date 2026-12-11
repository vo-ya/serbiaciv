"""Extract both-sex counts from the RZS 2022 census municipal occupations workbook.

Run from any directory with python3 scripts/build_occupations.py.
"""
import hashlib
from collections import defaultdict
import json
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

NS = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
# Column K's English cell accidentally repeats the agriculture label. Its Serbian
# heading identifies machine and plant operators, assemblers and drivers.
GROUPS = {
    'D': 'managers',
    'E': 'professionals',
    'F': 'technicians',
    'G': 'clerical',
    'H': 'services_sales',
    'I': 'agriculture',
    'J': 'craft_trades',
    'K': 'operators',
    'L': 'elementary',
    'M': 'armed_forces',
    'N': 'unknown',
}

def observation(value):
    if value == '-':  # Workbook legend, row 626: no phenomena
        return 0
    if value == '...':
        return None
    n = int(value)
    if n < 0:
        raise ValueError(value)
    return n

def extract(path):
    with ZipFile(path) as archive:
        strings = [''.join(si.itertext()) for si in ET.fromstring(archive.read('xl/sharedStrings.xml'))]
        sheet = ET.fromstring(archive.read('xl/worksheets/sheet1.xml'))
    records = []
    rows = sheet.findall('s:sheetData/s:row', NS)
    for row in rows:
        cells = {}
        for cell in row.findall('s:c', NS):
            value = cell.findtext('s:v', None, NS)
            if value is None:
                continue
            col = re.match('[A-Z]+', cell.attrib['r']).group()
            cells[col] = strings[int(value)] if cell.get('t') == 's' else value
        if cells.get('O') != 't':
            continue
        if cells['B'] != 'с':
            raise ValueError(f"Unrecognized total-sex marker on source row {row.get('r')}")
        total = observation(cells['C'])
        counts = {group: observation(cells[col]) for col, group in GROUPS.items()}
        if total is None:
            if any(value is not None for value in counts.values()):
                raise ValueError(f"Inconsistent unavailable data for {cells['P']}")
        elif any(value is None for value in counts.values()) or total != sum(counts.values()):
            raise ValueError(f"Occupations do not sum to the published total for {cells['P']}")
        records.append({'sourceRow': int(row.get('r')), 'sourceName': cells['P'].strip(),
                        'sourceNameCyrl': cells['A'].strip(), 'total': total, 'counts': counts})
    if not records or records[0]['sourceName'] != 'REPUBLIC OF SERBIA' or records[0]['total'] != 2401690:
        raise ValueError('Unexpected national total or worksheet')
    return records


ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://popis2022.stat.gov.rs/media/31451/25_ekonomski-aktivno-stanovnistvo-koje-obavlja-zanimanje-prema-grupama-zanimanja-i-polu.xlsx"
CHECKSUM = "5ac964a97ac0d8b85706d8526aaf4d9f135bcc5ad1e7d4d72e87082cc485bff0"

def build():
    workbook = ROOT / 'data/rzs-occupations-2022.xlsx'
    if hashlib.sha256(workbook.read_bytes()).hexdigest() != CHECKSUM:
        raise ValueError('Workbook has changed. Verify the headers and territory crosswalk.')
    records = extract(workbook)
    by_name = defaultdict(list)
    for row in records:
        # Whitespace and capitalization vary between the two RZS tables.
        by_name[' '.join(row['sourceName'].casefold().split())].append(row)
    profiles = json.loads((ROOT / 'dist/data/municipalities.json').read_text())
    aliases = {'Belgrade': 'Beogradska oblast (Grad Beograd)', 'Grad Novi Sad': 'Novi Sad',
               'Palilula (Beograd)': 'Palilula', 'Palilula (Niš)': 'Palilula'}
    palilula = {'Palilula (Beograd)': 47, 'Palilula (Niš)': 521}
    areas = {}
    for profile in profiles:
        name = profile['name']
        source = aliases.get(name, name)
        matches = by_name[' '.join(source.casefold().split())]
        if name in palilula:
            matches = [r for r in matches if r['sourceRow'] == palilula[name]]
        if len(matches) != 1:
            raise ValueError(f"Could not identify a single occupation record for {name}")
        row = matches[0]
        areas[profile['id']] = {k: row[k] for k in ('sourceRow', 'sourceName', 'total', 'counts')}
    if len({r['sourceRow'] for r in areas.values()}) != len(profiles):
        raise ValueError('Two profiles refer to the same source row')
    nation = records[0]
    leaves = [areas[p['id']] for p in profiles if not p['isAggregate']]
    for group, count in nation['counts'].items():
        if sum(r['counts'][group] for r in leaves) != count:
            raise ValueError(f'Local counts do not reconcile with the national {group} total')
    out = {'year': 2022, 'source': SOURCE, 'archive': 'https://web.archive.org/web/20251010145549id_/' + SOURCE,
           'sha256': CHECKSUM, 'national': {'total': nation['total'], 'counts': nation['counts']}, 'areas': areas}
    (ROOT / 'dist/data/occupations.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(f"Joined {len(areas)} RZS census occupation profiles; {len(leaves)} disjoint areas reconcile in every group.")

if __name__ == '__main__':
    build()
