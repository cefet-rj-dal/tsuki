"""Teste local do deploy cloud com containers descartaveis; nao usa o banco do TCC.

Execute depois de construir a imagem tsuki-hanafuda-api:deploy-check.
Nao valida conectividade real com Supabase, OAuth ou upload ao Cloudinary.
"""
import json
from pathlib import Path
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid


def docker(*args, input_text=None, check=True):
    result = subprocess.run(['docker', *args], input=input_text, text=True,
                            capture_output=True, check=False)
    if check and result.returncode:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip())
    return result.stdout.strip()


def main():
    suffix = uuid.uuid4().hex[:10]
    network = 'tsuki-check-' + suffix
    database = network + '-db'
    api = network + '-api'
    origin = 'https://tsuki-check.vercel.app'
    image = 'tsuki-hanafuda-api:deploy-check'
    docker('image', 'inspect', image)
    try:
        docker('network', 'create', network)
        docker('run', '-d', '--name', database, '--network', network,
               '-e', 'POSTGRES_PASSWORD=local-disposable-check', 'postgres:16-alpine')
        for _ in range(60):
            ready = docker('exec', database, 'pg_isready', '-U', 'postgres', check=False)
            if 'accepting connections' in ready:
                break
            time.sleep(1)
        else:
            raise RuntimeError('PostgreSQL de teste nao iniciou.')

        def sql(query):
            return docker('exec', '-i', database, 'psql', '-U', 'postgres', '-d', 'postgres',
                          '-v', 'ON_ERROR_STOP=1', '-At', input_text=query)

        # Simula um public nao vazio e papeis de cliente existentes no Supabase.
        sql('CREATE TABLE public.platform_owned (id integer); CREATE ROLE anon; CREATE ROLE authenticated;')
        docker('run', '-d', '--name', api, '--network', network, '--memory', '512m',
               '-p', '127.0.0.1::8080',
               '-e', 'SPRING_PROFILES_ACTIVE=cloud',
               '-e', f'DB_JDBC_URL=jdbc:postgresql://{database}:5432/postgres',
               '-e', 'DB_USER=postgres', '-e', 'DB_PASSWORD=local-disposable-check',
               '-e', 'JWT_SECRET=local-disposable-check-key-with-more-than-32-characters',
               '-e', 'CORS_ALLOWED_ORIGINS=' + origin,
               '-e', 'GOOGLE_CLIENT_ID=check.apps.googleusercontent.com',
               '-e', 'CLOUDINARY_CLOUD_NAME=check', '-e', 'CLOUDINARY_API_KEY=check',
               '-e', 'CLOUDINARY_API_SECRET=check',
               '-e', 'JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=65 -XX:InitialRAMPercentage=20 -XX:+ExitOnOutOfMemoryError -XX:ActiveProcessorCount=2 -XX:CICompilerCount=2 -XX:+UseSerialGC',
               image)
        port = docker('port', api, '8080/tcp').rsplit(':', 1)[1]
        base = 'http://127.0.0.1:' + port

        def request(path, method='GET', data=None, headers=None):
            req = urllib.request.Request(base + path, data=data, method=method, headers=headers or {})
            try:
                response = urllib.request.urlopen(req, timeout=10)
            except urllib.error.HTTPError as error:
                response = error
            with response:
                body = response.read().decode()
                return response.status, response.headers, body

        def wait_healthy():
            nonlocal base
            # O Docker pode atribuir outra porta efemera ao reiniciar o container.
            base = 'http://127.0.0.1:' + docker('port', api, '8080/tcp').rsplit(':', 1)[1]
            for _ in range(120):
                try:
                    status, _, body = request('/actuator/health')
                    if status == 200 and json.loads(body) == {'status': 'UP'}:
                        return
                except (OSError, ValueError):
                    pass
                if docker('inspect', '--format', '{{.State.Running}}', api) != 'true':
                    raise RuntimeError('API de teste encerrou antes do health check.')
                time.sleep(2)
            raise RuntimeError('Health check nao ficou pronto em 240 segundos.')

        wait_healthy()
        assert sql('SELECT count(*) FROM hanafuda.users;') == '0', 'Banco cloud deve iniciar sem usuarios.'
        assert sql("SELECT to_regclass('public.users') IS NULL;") == 't'
        assert sql("SELECT has_schema_privilege('anon', 'hanafuda', 'USAGE');") == 'f'
        assert sql("SELECT has_schema_privilege('authenticated', 'hanafuda', 'USAGE');") == 'f'
        print('OK: cloud inicia com 512 MiB, health publico e schema privado sem seeds.', flush=True)

        status, headers, _ = request('/actuator/health', headers={'Origin': origin})
        assert status == 200 and headers.get('Access-Control-Allow-Origin') == origin
        status, headers, _ = request('/actuator/health', 'OPTIONS', headers={
            'Origin': origin, 'Access-Control-Request-Method': 'GET',
            'Access-Control-Request-Headers': 'authorization',
        })
        assert status == 200 and headers.get('Access-Control-Allow-Origin') == origin
        status, headers, _ = request('/actuator/health', headers={'Origin': 'https://unknown.example.com'})
        assert status == 403 and not headers.get('Access-Control-Allow-Origin')
        print('OK: navegador autorizado pode verificar saude da API; outras origens sao recusadas.', flush=True)

        status, headers, _ = request('/auth/login', 'OPTIONS', headers={
            'Origin': origin, 'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'content-type,authorization',
        })
        assert status == 200 and headers.get('Access-Control-Allow-Origin') == origin
        status, headers, _ = request('/auth/login', 'OPTIONS', headers={
            'Origin': 'https://unknown.example.com', 'Access-Control-Request-Method': 'POST',
        })
        assert status == 403 and not headers.get('Access-Control-Allow-Origin')
        assert request('/auth/me')[0] in (401, 403)
        print('OK: CORS aceita o frontend configurado e recusa outra origem.', flush=True)

        email = 'deploy-check@example.com'
        password = uuid.uuid4().hex
        form = urllib.parse.urlencode({'userName': 'DeployCheck', 'email': email, 'password': password}).encode()
        status, _, body = request('/auth/register', 'POST', form,
                                  {'Content-Type': 'application/x-www-form-urlencoded'})
        assert status == 200, 'Cadastro falhou: HTTP ' + str(status)
        token = json.loads(body)['token']
        auth = {'Authorization': 'Bearer ' + token}
        assert request('/auth/me', headers=auth)[0] == 200
        assert request('/admin/overview', headers=auth)[0] == 403
        status, _, body = request('/auth/login', 'POST', json.dumps({'email': email, 'password': password}).encode(),
                                  {'Content-Type': 'application/json'})
        assert status == 200 and json.loads(body)['token']
        for login_email, login_password in [('missing@example.com', password), (email, 'wrong-password')]:
            status, _, _ = request('/auth/login', 'POST', json.dumps({'email': login_email, 'password': login_password}).encode(),
                                   {'Content-Type': 'application/json'})
            assert status == 401, 'Credenciais invalidas devem retornar 401, nao erro interno.'
        status, _, _ = request('/auth/login', 'POST', json.dumps({'email': '  ' + email.upper() + '  ', 'password': password}).encode(),
                               {'Content-Type': 'application/json'})
        assert status == 200, 'Login deve aceitar email com maiusculas e espacos externos.'
        status, _, _ = request('/auth/register', 'POST', form, {'Content-Type': 'application/x-www-form-urlencoded'})
        assert status == 400 and sql('SELECT count(*) FROM hanafuda.users;') == '1'
        assert request('/auth/google', 'POST', b'{"idToken":"invalid-token"}', {'Content-Type': 'application/json'})[0] == 400
        status, _, body = request('/match/start?algorithmType=RandomPlayer', 'POST', headers=auth)
        assert status == 200, 'Inicio de partida falhou: HTTP ' + str(status)
        match_id = json.loads(body)['matchId']
        assert request(f'/match/{match_id}/state', headers=auth)[0] == 200
        print('OK: cadastro, login, autorizacao e criacao/leitura de partida.', flush=True)

        # Confere que o baseline cloud preserva as colunas do historico V1-V7 local.
        migrations = Path(__file__).resolve().parents[1] / 'backend/demo/src/main/resources/db/migration'
        for migration in sorted(migrations.glob('V*.sql')):
            sql(migration.read_text(encoding='utf-8-sig'))
        differences = sql("""
            WITH cloud AS (
                SELECT table_name, column_name, data_type, character_maximum_length, is_nullable
                FROM information_schema.columns WHERE table_schema = 'hanafuda' AND table_name <> 'flyway_schema_history'
            ), legacy AS (
                SELECT table_name, column_name, data_type, character_maximum_length, is_nullable
                FROM information_schema.columns WHERE table_schema = 'public' AND table_name <> 'platform_owned'
            ) SELECT count(*) FROM ((TABLE cloud EXCEPT TABLE legacy) UNION ALL (TABLE legacy EXCEPT TABLE cloud)) diff;
        """)
        assert differences == '0', 'Schema cloud diverge das colunas do banco local.'
        docker('restart', api)
        wait_healthy()
        assert request('/auth/me', headers=auth)[0] == 200
        assert request(f'/match/{match_id}/state', headers=auth)[0] == 200
        assert sql('SELECT count(*) FROM hanafuda.users;') == '1'
        assert sql('SELECT count(*) FROM hanafuda.flyway_schema_history WHERE success AND version IS NOT NULL;') == '1'
        print('OK: colunas equivalentes ao banco local; reinicio preserva conta/partida sem repetir migracao.', flush=True)
    except Exception:
        print(docker('logs', '--tail', '60', api, check=False), flush=True)
        raise
    finally:
        docker('rm', '-f', '-v', api, database, check=False)
        docker('network', 'rm', network, check=False)


if __name__ == '__main__':
    main()
