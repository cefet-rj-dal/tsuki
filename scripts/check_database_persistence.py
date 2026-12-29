"""Teste real de down -v/up em um PostgreSQL ISOLADO; requer Docker ativo.

Nao toca no banco da aplicacao. Cria e remove somente recursos com UUID proprio.
"""
import json
from pathlib import Path
import secrets
import subprocess
import tempfile
import uuid

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    result = subprocess.run(['docker', *args], cwd=ROOT, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip())
    return result.stdout.strip()


def check():
    run('info', '--format', '{{.ServerVersion}}')
    config = json.loads(run('compose', 'config', '--format', 'json'))
    if not config['volumes']['postgres_data'].get('external'):
        raise RuntimeError('postgres_data precisa ser externo.')
    resource = 'hanafuda-persistence-test-' + uuid.uuid4().hex
    service = config['services']['postgres']
    service.pop('container_name', None)
    service.pop('ports', None)
    service.pop('networks', None)
    service['restart'] = 'no'
    service['environment'] = {'POSTGRES_USER': 'persistence_test', 'POSTGRES_DB': 'persistence_test',
                              'POSTGRES_PASSWORD': secrets.token_urlsafe(32)}
    isolated = {'services': {'postgres': service},
                'volumes': {'postgres_data': {'external': True, 'name': resource}}}
    run('volume', 'create', resource)
    try:
        with tempfile.TemporaryDirectory(prefix='hanafuda-persistence-') as temp:
            path = Path(temp) / 'compose.json'
            path.write_text(json.dumps(isolated), encoding='utf-8')
            base = ['compose', '-f', str(path), '-p', resource]
            sql = ['exec', '-T', 'postgres', 'psql', '-U', 'persistence_test', '-d', 'persistence_test',
                   '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c']
            try:
                run(*base, 'up', '-d', '--wait', '--wait-timeout', '120')
                run(*base, *sql, 'CREATE TABLE persistence_probe (value text); '
                    "INSERT INTO persistence_probe VALUES ('dados-preservados');")
                run(*base, 'down', '-v')
                run('volume', 'inspect', resource)
                run(*base, 'up', '-d', '--wait', '--wait-timeout', '120')
                value = run(*base, *sql, 'SELECT value FROM persistence_probe;')
                if value != 'dados-preservados':
                    raise RuntimeError('O registro nao persistiu depois de down -v/up.')
                print('OK: volume e registro preservados depois de down -v/up.')
            finally:
                run(*base, 'down', '-v')
    finally:
        # Nome exclusivo criado por esta execucao; nunca remove o volume real.
        run('volume', 'rm', resource)


if __name__ == '__main__':
    try:
        check()
    except (RuntimeError, OSError, ValueError) as error:
        raise SystemExit(str(error))
