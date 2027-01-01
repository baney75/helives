"""Expand the source tables for both the HTML catalog and CSV downloads."""
import csv
import json
import sys
from pathlib import Path


def read_rows(path):
    with path.open(newline='', encoding='utf-8') as stream:
        return list(csv.DictReader(stream))


def read_collection(directory, name):
    if name == 'nde':
        rows = read_rows(directory / 'nde-research.csv')
        for entry in read_rows(directory / 'nderf.csv'):
            rows.append({
                'record_type': 'archive_account',
                'title': entry['title'],
                'source_url': 'https://www.nderf.org/Experiences/' + entry['experience_file'],
                'index_url': 'https://www.nderf.org/Archives/' + entry['archive_file'],
                'source_date': entry['source_date'],
                'source_label': 'NDE ' + entry['source_number'],
                'evidence': 'Publisher index and narrative page checked.',
                'limitations': 'Archive testimony. Clinical records and independent witnesses were not assessed.',
            })
        return rows
    if name in ('books', 'audiotracks'):
        rows = []
        for part in sorted((directory / name).glob('*.csv')):
            rows.extend(read_rows(part))
        if name == 'audiotracks':
            rows.sort(key=lambda row: row['book_id'])
        return rows
    return read_rows(directory / (name + '.csv'))


def main():
    directory = Path(sys.argv[1])
    name = sys.argv[2]
    rows = read_collection(directory, name)
    if not rows:
        raise ValueError('Missing records for ' + name)
    if len(sys.argv) == 4:
        with Path(sys.argv[3]).open('w', newline='', encoding='utf-8') as output:
            writer = csv.DictWriter(output, fieldnames=rows[0].keys(), lineterminator='\n')
            writer.writeheader()
            writer.writerows(rows)
    json.dump(rows, sys.stdout, ensure_ascii=False)


if __name__ == '__main__':
    main()
