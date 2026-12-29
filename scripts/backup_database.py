"""Backup logico do banco ativo, sem senha no comando ou no log."""
from datetime import datetime, timezone
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def backup():
    target = ROOT / 'backups'
    target.mkdir(exist_ok=True)
    path = target / ('hanafuda-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') + '.dump')
    partial = path.with_suffix('.dump.partial')
    try:
        with partial.open('xb') as stream:
            subprocess.run(['docker', 'compose', 'exec', '-T', 'postgres', 'sh', '-c',
                            'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc'],
                           cwd=ROOT, stdout=stream, check=True)
        partial.rename(path)
    except (OSError, subprocess.CalledProcessError):
        partial.unlink(missing_ok=True)
        raise
    print('Backup salvo em ' + str(path))


if __name__ == '__main__':
    try:
        backup()
    except (OSError, subprocess.CalledProcessError):
        raise SystemExit('Backup nao concluido. Verifique se o Docker e o servico postgres estao ativos.')
