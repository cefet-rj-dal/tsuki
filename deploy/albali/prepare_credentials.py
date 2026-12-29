"""Run on the trusted local machine; never prints credential values."""
from pathlib import Path
from urllib.parse import urlsplit
import secrets
import os

directory = Path(__file__).resolve().parent
source = directory.parent / 'backend.env'
values = dict(
    line.split('=', 1) for line in source.read_text(encoding='utf-8-sig').splitlines()
    if line and not line.startswith('#') and '=' in line
)
url = urlsplit(values['DB_JDBC_URL'].removeprefix('jdbc:'))
files = {
    'source.env': {
        'PGHOST': url.hostname,
        'PGPORT': str(url.port or 5432),
        'PGDATABASE': url.path.lstrip('/'),
        'PGUSER': values['DB_USER'],
        'PGPASSWORD': values['DB_PASSWORD'],
        'PGSSLMODE': 'require',
        'PGCONNECT_TIMEOUT': '15',
    },
    'database.env': {
        'POSTGRES_DB': 'tsuki',
        'POSTGRES_USER': 'tsuki',
        'POSTGRES_PASSWORD': secrets.token_hex(32),
    },
}
for name, entries in files.items():
    destination = directory / name
    if destination.exists():
        print(f'{name}: existing file preserved')
        continue
    if any(not value or '\n' in value or '\r' in value for value in entries.values()):
        raise ValueError('Invalid or missing credential field')
    fd = os.open(destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as stream:
        stream.write(''.join(f'{key}={value}\n' for key, value in entries.items()))
    print(f'{name}: prepared (values hidden)')
