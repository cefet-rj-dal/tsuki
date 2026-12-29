"""Adota o volume existente ou prepara um novo, sem copiar/apagar dados.

Execute da raiz: python scripts/prepare_database_volume.py [--adopt-volume NOME]
Requer Docker ativo. Usa apenas a biblioteca padrao.
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def docker(*args):
    result = subprocess.run(['docker', *args], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or 'Falha no Docker')
    return result.stdout.strip()


def prepare(adopt=None):
    docker('info', '--format', '{{.ServerVersion}}')
    env_path = ROOT / '.env'
    if not env_path.exists():
        raise RuntimeError('Copie .env.example para .env e preencha as credenciais primeiro.')
    config = json.loads(docker('compose', '--project-directory', str(ROOT), 'config', '--format', 'json'))
    configured = config['volumes']['postgres_data']['name']
    volumes = set(docker('volume', 'ls', '--format', '{{.Name}}').splitlines())
    containers = docker('ps', '-aq', '--filter', 'name=^/hanafuda-postgres$').splitlines()
    attached = None
    if containers:
        info = json.loads(docker('inspect', containers[0]))[0]
        mounts = [m for m in info['Mounts'] if m['Destination'] == '/var/lib/postgresql/data']
        if mounts:
            if mounts[0]['Type'] != 'volume':
                raise RuntimeError('O banco atual usa bind mount. Preserve esse caminho e migre manualmente com backup.')
            attached = mounts[0]['Name']
    if adopt and adopt not in volumes:
        raise RuntimeError('O volume informado para adocao nao existe.')
    if adopt and attached and adopt != attached:
        raise RuntimeError('O volume informado difere do usado pelo banco atual. Operacao interrompida.')
    if adopt:
        chosen = adopt
    elif attached:
        chosen = attached
    elif configured in volumes:
        chosen = configured
    else:
        candidates = docker('volume', 'ls', '--filter', 'label=com.docker.compose.volume=postgres_data',
                            '--format', '{{.Name}}').splitlines()
        if candidates:
            raise RuntimeError('Ha volumes de PostgreSQL existentes: ' + ', '.join(candidates)
                               + '. Confirme o correto com --adopt-volume NOME; nenhum volume novo foi criado.')
        chosen = configured
        docker('volume', 'create', chosen)
        print('Volume novo criado (sem dados anteriores): ' + chosen)
    if chosen != configured:
        if os.environ.get('POSTGRES_VOLUME_NAME') and os.environ['POSTGRES_VOLUME_NAME'] != chosen:
            raise RuntimeError('POSTGRES_VOLUME_NAME do shell diverge do volume atual. Corrija a variavel antes de continuar.')
        content = env_path.read_text(encoding='utf-8-sig')
        line = 'POSTGRES_VOLUME_NAME=' + chosen
        if re.search(r'^POSTGRES_VOLUME_NAME=', content, flags=re.M):
            content = re.sub(r'^POSTGRES_VOLUME_NAME=.*$', lambda _: line, content, flags=re.M)
        else:
            content += '\n' + line + '\n'
        env_path.write_text(content, encoding='utf-8')
    print('Volume externo pronto: ' + chosen)
    print('Nenhum dado foi apagado. Agora execute: docker compose up -d')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--adopt-volume')
    args = parser.parse_args()
    try:
        prepare(args.adopt_volume)
    except (RuntimeError, OSError, ValueError) as error:
        raise SystemExit(str(error))
