"""Prepare private API configuration locally without printing credentials."""
from pathlib import Path
import os
import secrets

directory = Path(__file__).resolve().parent

def read_env(path):
    return dict(
        line.split('=', 1)
        for line in path.read_text(encoding='utf-8-sig').splitlines()
        if line and not line.startswith('#') and '=' in line
    )

source = read_env(directory.parent / 'backend.env')
database = read_env(directory / 'database.env')
values = {
    'DB_PASSWORD': database['POSTGRES_PASSWORD'],
    # Independent sessions in the validation environment.
    'JWT_SECRET': secrets.token_hex(64),
    **{key: source[key] for key in (
        'GOOGLE_CLIENT_ID', 'CLOUDINARY_CLOUD_NAME',
        'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
    )},
}
destination = directory / 'api.env'
if destination.exists():
    print('api.env already exists; preserved.')
else:
    if any(not value or '\n' in value or '\r' in value for value in values.values()):
        raise ValueError('Missing or invalid configuration field')
    fd = os.open(destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as stream:
        stream.write(''.join(f'{key}={value}\n' for key, value in values.items()))
    print('api.env prepared; credentials hidden.')
