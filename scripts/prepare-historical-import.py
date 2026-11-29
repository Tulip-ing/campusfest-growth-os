"""Prepare an atomic private CSV import for the Supabase CLI. Runs no remote commands."""
import argparse
import csv
import re
from pathlib import Path

TABLES = (
    'read_me', 'field_guide', 'event', 'targets', 'campaigns', 'people',
    'daily_marketing', 'interest_engagement', 'registrations',
    'registration_history', 'check_ins',
)
ROOT = Path(__file__).resolve().parents[1]


def quote(value):
    if value == '':
        return 'NULL'
    return "'" + value.replace("'", "''") + "'"


def prepare(csv_dir, destination):
    # Keep raw SQL outside the repository, including ignored directories.
    if destination.resolve().is_relative_to(ROOT):
        raise ValueError('Choose a private output path outside the repository.')
    verification = (ROOT / 'supabase/verify/verify_historical.sql').read_text(encoding='utf-8-sig')
    with destination.open('x', encoding='utf-8', newline='\n') as sql:
        sql.write('''begin;
set local standard_conforming_strings = on;
lock table hist.people in access exclusive mode;
do $$ begin
  if exists (select from hist.people) then raise exception 'Historical rows already exist'; end if;
end $$;
''')
        for table in TABLES:
            with (csv_dir / (table + '.csv')).open(newline='', encoding='utf-8-sig') as source:
                reader = csv.reader(source)
                columns = next(reader)
                if not all(re.fullmatch(r'[a-z][a-z0-9_]*', col) for col in columns):
                    raise ValueError(f'Unexpected column in {table}')
                rows = [row for row in reader if row]
                if any(len(row) != len(columns) or any('\0' in value for value in row) for row in rows):
                    raise ValueError(f'Invalid CSV row in {table}')
                for start in range(0, len(rows), 500):
                    block = rows[start:start + 500]
                    sql.write(f"-- campusfest-verified-import-batch\ninsert into hist.{table} ({','.join(columns)}) values\n")
                    sql.write(',\n'.join('(' + ','.join(map(quote, row)) + ')' for row in block))
                    sql.write(';\n')
        sql.write('-- campusfest-verified-import-batch\ncreate temporary table import_verification as\n' + verification)
        sql.write('''
do $$ begin
  if exists (select from import_verification where result <> 'PASS') then
    raise exception 'Historical verification failed';
  end if;
end $$;
commit;
''')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv_dir', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    prepare(args.csv_dir, args.destination)
    print('Prepared private import SQL.')
