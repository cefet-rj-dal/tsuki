# Operação e Atualização do Tsuki no Albali

Este documento resume a arquitetura em produção e o procedimento para publicar novas versões do código do projeto Tsuki.

> Detalhes sensíveis de infraestrutura (porta SSH, contas de sistema, regras de `sudo` e caminhos internos de backup) devem ser mantidos fora do repositório Git.

---

## Arquitetura em produção

| Componente | Detalhe |
| --- | --- |
| Repositório GitHub | `https://github.com/cefet-rj-dal/tsuki` (branch `main`) |
| Execução | Docker rootless sob usuário de serviço dedicado |
| Banco de dados | Container `postgres:17`, banco `tsuki`, schema `hanafuda`, volume dedicado |
| Backend (API) | Spring Boot / Java 21, perfil `cloud`, `127.0.0.1:18080`, credenciais em `deploy/albali/api.env` (`chmod 600`) |
| Frontend (Web) | React + Nginx, `PUBLIC_URL=/tsuki-hanafuda`, `127.0.0.1:18000` (faz proxy de `/tsuki-hanafuda/api/` para o backend) |
| Proxy reverso | Apache HTTPS encaminhando `/tsuki-hanafuda/` → `http://127.0.0.1:18000/tsuki-hanafuda/` |
| Autenticação Google | `GOOGLE_CLIENT_ID` configurado em `api.env`; domínio público autorizado no Firebase Console |

---

## Como atualizar o código e publicar nova versão

### 1. Alterar localmente e enviar para o GitHub
```powershell
git status
git add -A
git commit -m "Descrição da alteração"
git push
```

### 2. Atualizar no servidor (como usuário de serviço)
Conecte via SSH ao servidor, assuma a conta de serviço e atualize o clone:
```bash
cd <DIRETORIO_DO_CLONE>
git pull
cd deploy/albali
```

Execute apenas o rebuild necessário (o banco `postgres` e o Apache não são afetados):

- **Somente frontend:**
  ```bash
  docker --context rootless compose \
    -f compose.database.yml -f compose.api.yml -f compose.web.yml -f compose.public.yml \
    up -d --build --no-deps frontend
  ```
- **Somente backend** (o `Dockerfile` já compila e executa os testes Maven):
  ```bash
  docker --context rootless compose \
    -f compose.database.yml -f compose.api.yml -f compose.web.yml -f compose.public.yml \
    up -d --build --no-deps backend
  ```
- **Frontend e backend:**
  ```bash
  docker --context rootless compose \
    -f compose.database.yml -f compose.api.yml -f compose.web.yml -f compose.public.yml \
    up -d --build backend frontend
  ```

> **Atenção a migrações SQL (Flyway):** em `deploy/albali/compose.api.yml`, `SPRING_FLYWAY_ENABLED` está definido como `'false'`. Se uma nova versão adicionar migrações SQL (`V9__...` em `db/shared`), faça um backup manual do banco antes e altere `SPRING_FLYWAY_ENABLED` para `'true'` antes de subir o backend.

### 3. Validar no ar
```bash
curl -s https://albali.eic.cefet-rj.br/tsuki-hanafuda/api/actuator/health
# Esperado: {"status":"UP"}
```
Para acompanhar logs ou status dos containers:
```bash
docker --context rootless compose \
  -f compose.database.yml -f compose.api.yml -f compose.web.yml -f compose.public.yml \
  ps

docker --context rootless compose \
  -f compose.database.yml -f compose.api.yml -f compose.web.yml -f compose.public.yml \
  logs --tail=100 backend frontend
```
