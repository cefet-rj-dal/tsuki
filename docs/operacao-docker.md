# Persistência e configuração do Docker

O PostgreSQL usa um **volume externo**, identificado por `POSTGRES_VOLUME_NAME`
no `.env` da raiz. `docker compose down -v` remove os containers e o cache de
dependências do frontend, mas preserva esse volume. O Compose exige que ele
exista antes do `up`; isso também evita criar silenciosamente um banco vazio
quando o nome estiver incorreto. Reinícios dos containers não executam novamente
migrações já registradas pelo Flyway.

## Atualizar a instalação atual sem perder dados

Execute na raiz, com o Docker ativo. **Não execute o antigo `down -v` antes
de aplicar esta configuração e identificar o volume existente.**

```sh
# Se o banco estiver rodando, faça uma cópia antes da atualização.
python scripts/backup_database.py

# Detecta o volume do container hanafuda-postgres, mesmo parado,
# e atualiza POSTGRES_VOLUME_NAME no .env quando necessário.
python scripts/prepare_database_volume.py
docker compose config --quiet
# Se o banco estava parado, suba apenas ele e faça o backup antes da API.
docker compose up -d --wait postgres
python scripts/backup_database.py
docker compose up -d
```

Se o container antigo já tiver sido removido, liste os volumes e adote
explicitamente o correto quando solicitado pelo script:

```sh
docker volume ls
python scripts/prepare_database_volume.py --adopt-volume NOME_DO_VOLUME_EXISTENTE
```

O script não remove, copia nem formata dados. Se não existir volume anterior,
prepara um novo. Dados já apagados por um `down -v` antigo só podem ser
recuperados de um backup. Preserve `DB_NAME`, `DB_USER` e `DB_PASSWORD` ao
reutilizar um banco: alterar o `.env` não altera usuários/senhas de um cluster
PostgreSQL já inicializado.

## Instalação em um servidor novo

1. Copie `.env.example` para `.env` e `frontend/.env.example` para `frontend/.env`.
2. Preencha as senhas/chaves reais. Gere `JWT_SECRET` com
   `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
3. Defina `POSTGRES_VOLUME_NAME` uma única vez, usando um nome estável.
4. Execute `python scripts/prepare_database_volume.py` e `docker compose up -d`.

No Linux, pode ser necessário usar `python3` em vez de `python`.
O `.env` da raiz é lido pelo Compose e fornecido ao backend. O antigo
`backend/demo/.env` foi consolidado nele nesta instalação. Execuções do Maven
fora do Compose precisam receber essas variáveis no ambiente do processo;
o Spring e o plugin Maven não carregam esse arquivo automaticamente.

Para acesso remoto, configure `REACT_APP_API_URL` no `frontend/.env` com a URL
da API acessível ao **navegador do usuário** e `CORS_ALLOWED_ORIGINS` na raiz com
a origem exata do site (múltiplas origens separadas por vírgula). Recrie os
containers depois de alterar variáveis. `localhost` no navegador aponta para o
computador do usuário, e não para o servidor do CEFET.

A API é publicada em loopback por padrão, para uso atrás de um proxy reverso
com HTTPS. Para acesso direto em uma rede controlada, ajuste
`API_BIND_ADDRESS=0.0.0.0` e as regras do servidor. O banco só é publicado em
loopback. A configuração atual ainda executa `npm start` e
`mvn spring-boot:run`, com fontes montados; a persistência está preparada, mas
o deploy público também deve usar builds de produção e o proxy HTTPS do CEFET.

## Reinícios e atualizações

```sh
docker compose up -d
docker compose restart
docker compose down
docker compose up -d
```

Os serviços usam `restart: unless-stopped`: voltam quando o Docker reinicia,
desde que não tenham sido parados manualmente. Depois de `down`, use `up -d`.
Configure o Docker do servidor para iniciar com o sistema operacional.
O backend aguarda o healthcheck do PostgreSQL. Hibernate apenas valida o
schema; Flyway aplica migrações pendentes, com `clean` desabilitado na aplicação
e no plugin Maven. Não altere migrações antigas já aplicadas.

Para verificar a persistência sem tocar no banco real, execute
`python scripts/check_database_persistence.py`. Ele cria um PostgreSQL isolado,
grava um registro, executa `down -v` e `up`, confere o registro e remove somente
os recursos temporários do teste. Requer Docker ativo e a imagem PostgreSQL 16.

## Backups e limites

```sh
python scripts/backup_database.py
```

O dump binário é gravado em `backups/`, fora do Git. Agende o comando e copie
os backups para outro disco/servidor. Para restaurar, crie um banco vazio
separado e teste o dump antes de qualquer substituição de produção:

```sh
docker compose cp backups/SEU_BACKUP.dump postgres:/tmp/restore.dump
docker compose exec postgres sh -c 'createdb -U "$POSTGRES_USER" hanafuda_restore'
docker compose exec postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d hanafuda_restore --exit-on-error /tmp/restore.dump'
```

Volume externo protege contra `compose down -v`, não contra remoção manual do
volume, `docker volume prune -a`, perda do disco ou exclusões por SQL.
Migrar para outro servidor exige backup/restauração; o Git não transporta dados.

## Chaves e informações públicas

Arquivos `.env` e variantes estão ignorados no Git e excluídos dos contextos de
build Docker; `.env.example` contém apenas nomes e valores não sensíveis.
Senha de banco e segredos de JWT/Cloudinary ficam no backend. As variáveis
`REACT_APP_*` são incorporadas ao JavaScript e continuam visíveis no navegador,
incluindo a configuração pública do Firebase. Nunca coloque segredos privados
nessas variáveis.

Se uma credencial real já foi publicada, movê-la não a remove do histórico:
troque-a no serviço correspondente e atualize o `.env`. Nesta alteração as
credenciais locais foram preservadas para permitir acesso ao banco existente.

Referências: [ciclo de vida dos volumes externos](https://docs.docker.com/reference/cli/docker/compose/down/)
e [carregamento do .env pelo Compose](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/).
