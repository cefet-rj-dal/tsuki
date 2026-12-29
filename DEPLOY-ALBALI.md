# Operação e Atualização do Tsuki no Albali

Este documento resume a infraestrutura em produção no servidor **Albali**, o procedimento para publicar novas versões do código e um prompt pronto para continuar o trabalho em uma nova conversa a partir deste repositório (`C:\Git\dal\tsuki`).

---

## Prompt pronto para continuar a conversa

> Ao abrir `C:\Git\dal\tsuki` em uma nova conversa, cole o bloco abaixo (completando o que deseja alterar):

```text
Estamos trabalhando no projeto Tsuki (C:\Git\dal\tsuki, repositório oficial https://github.com/cefet-rj-dal/tsuki), que já está publicado em produção no servidor Albali:

- URL pública: https://albali.eic.cefet-rj.br/tsuki-hanafuda/
- Health check da API: https://albali.eic.cefet-rj.br/tsuki-hanafuda/api/actuator/health
- Acesso SSH: ssh -p 49186 gpca@albali.eic.cefet-rj.br
- Usuário de serviço no servidor: tsuki (em /home/tsuki/tsuki, Docker rootless com Linger=yes)
- Acesso ao usuário tsuki: sudo -iu tsuki (liberado para gpca e ana via /etc/sudoers.d/50-ana-tsuki)
- Proxy reverso: Apache (/etc/apache2/sites-available/000-default-le-ssl.conf, bloco #begin tsuki-hanafuda -> 127.0.0.1:18000)
- Backup diário: /backup/backup.sh gera /backup/postgres/tsuki.dump e /backup/tsuki-env.tgz (replicados via rsync)
- Sudo temporário para manutenção: /backup/nopasswd-on.sh (desliga sozinho em 2h) e /backup/nopasswd-off.sh (também chamado no backup.sh e reboot.sh)
- Consulte DEPLOY-ALBALI.md para os comandos exatos de deploy.

Agora preciso fazer a seguinte alteração no código e publicar a nova versão no Albali:
[DESCREVA AQUI A ALTERAÇÃO]
```

---

## Arquitetura em produção (Albali)

| Componente | Local / Detalhe |
| --- | --- |
| Repositório GitHub | `https://github.com/cefet-rj-dal/tsuki` (branch `main`) |
| Clone no servidor | `/home/tsuki/tsuki` (usuário `tsuki`, grupo `albali`) |
| Banco de dados | Container `postgres:17`, banco `tsuki`, schema `hanafuda`, volume `tsuki-albali_database` |
| Backend (API) | Spring Boot / Java 21, perfil `cloud`, `127.0.0.1:18080`, credenciais em `deploy/albali/api.env` |
| Frontend (Web) | React + Nginx, `PUBLIC_URL=/tsuki-hanafuda`, `127.0.0.1:18000` (faz proxy de `/tsuki-hanafuda/api/` para o backend) |
| Apache (host) | `/etc/apache2/sites-available/000-default-le-ssl.conf` (backup em `.bak-tsuki`), encaminhando `/tsuki-hanafuda/` → `http://127.0.0.1:18000/tsuki-hanafuda/` sem afetar o PAM de `/code/` |
| Backup diário | `/backup/backup.sh` salva `/backup/postgres/tsuki.dump` e `/backup/tsuki-env.tgz` (`chmod 600`), sincronizados para `eic.cefet-rj.br` e `sanduleak.eic.cefet-rj.br` |
| Autenticação Google | `GOOGLE_CLIENT_ID` configurado em `api.env`; domínio `albali.eic.cefet-rj.br` deve constar em *Firebase Console → `hanafuda-addb6` → Authentication → Settings → Authorized domains* |

---

## Como atualizar o código e publicar nova versão

### 1. Alterar localmente e enviar para o GitHub
```powershell
cd C:\Git\dal\tsuki
git status
git add -A
git commit -m "Descrição da alteração"
git push
```

### 2. Atualizar no servidor Albali (sem precisar de `root`)
Conecte via SSH (`ssh -p 49186 gpca@albali.eic.cefet-rj.br` ou como `ana`) e entre na conta `tsuki`:
```bash
sudo -iu tsuki
cd /home/tsuki/tsuki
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
Para acompanhar logs ou status dos containers como `tsuki`:
```bash
docker --context rootless compose \
  -f compose.database.yml -f compose.api.yml -f compose.web.yml -f compose.public.yml \
  ps

docker --context rootless compose \
  -f compose.database.yml -f compose.api.yml -f compose.web.yml -f compose.public.yml \
  logs --tail=100 backend frontend
```

---

## Sessão temporária de `sudo` para o agente (quando necessário)

Para permitir que o agente execute o deploy remoto automaticamente via SSH sem senha durante uma sessão de trabalho:
```bash
# Ativar (desliga sozinho após 2h; também é desligado no backup diário e no reboot)
ssh -t -p 49186 gpca@albali.eic.cefet-rj.br "sudo /backup/nopasswd-on.sh"

# Desativar ao terminar
ssh -t -p 49186 gpca@albali.eic.cefet-rj.br "sudo /backup/nopasswd-off.sh"
```
