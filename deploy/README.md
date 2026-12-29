# Deploy temporário do Tsuki

Endereços configurados:

- Site: https://tsuki-hanafuda.vercel.app
- API: https://tsuki-hanafuda-api.onrender.com
- Health check: https://tsuki-hanafuda-api.onrender.com/actuator/health
- Supabase: https://supabase.com/dashboard/project/ceerjvfiabxeuztvppfp
- Serviço Render: https://dashboard.render.com/web/srv-dbp7sm3bc2fs739dq12g

O repositório de deploy é o **privado** `accoelhos/Hanafuda_IC`, branch `main`, sincronizado com o código de `cefet-rj-dal-members/tcc-ana` e os ajustes de deploy. O Render usa esse remoto pessoal porque sua conexão GitHub não tinha acesso ao repositório da organização. O histórico foi preservado por atualização fast-forward.

A API está no plano gratuito do Render, com o perfil `cloud`. O PostgreSQL é o projeto separado `tsuki-hanafuda`, schema `hanafuda`, criado sem importar os dados locais. Firebase e Cloudinary continuam os mesmos.

## Atualizar a publicação

As atualizações da API estão em modo manual no Render. Depois de enviar a versão atual para a `main` de `accoelhos/Hanafuda_IC`, use **Manual Deploy → Deploy latest commit** no serviço acima.

O frontend foi publicado pela CLI da Vercel a partir de `TCC/frontend`; não foi configurada uma integração de publicação automática por Git. Neste computador, execute nessa pasta:

```powershell
npx --yes vercel@latest deploy --prod --yes --scope ana-carolinas-projects-9f959b0c
```

Em outro computador, primeiro faça login e vincule a pasta ao projeto existente:

```powershell
npx --yes vercel@latest login
npx --yes vercel@latest link --yes --project tsuki-hanafuda --scope ana-carolinas-projects-9f959b0c
```

O projeto Vercel da CLI não usa `Root Directory`, pois o upload já começa na pasta do frontend. Se futuramente configurar publicação pelo Git do repositório completo, mude esse campo para `TCC/frontend`.

As variáveis já cadastradas no painel Vercel são usadas no build de Production. Credenciais de banco, JWT e Cloudinary ficam somente no Render. Os arquivos `backend.env`, `frontend.env`, o estado local das CLIs e `.vercel` não entram no Git.

O domínio `tsuki-hanafuda.vercel.app` precisa estar em Firebase Authentication → Settings → Authorized domains para o Google funcionar. O `authDomain` continua `hanafuda-addb6.firebaseapp.com`.

Consulte o [guia completo](../docs/deploy-temporario.md) para configurar contas, promover sua conta a ADMIN e diagnosticar erros.
