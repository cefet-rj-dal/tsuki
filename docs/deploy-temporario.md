# Deploy temporário: Vercel + Render gratuito + Supabase

O frontend React fica na Vercel, a API Spring Boot/Java 21 no Render e o PostgreSQL no Supabase. O login continua usando Firebase/Google; as fotos continuam no Cloudinary. Não é necessário configurar Supabase Auth, Storage, Edge Functions ou colocar uma chave Supabase no React.

Este procedimento começa com **banco vazio**, conforme escolhido. O Docker local e seus dados permanecem separados. Os arquivos já estão preparados; a publicação depende dos projetos e das credenciais nas suas contas.

## Arquivos preparados

| Arquivo | Uso |
| --- | --- |
| `/render.yaml` na raiz do repositório | Blueprint da API no plano gratuito |
| `backend/Dockerfile` | Compila, testa e empacota a API; executa como usuário sem privilégios |
| `backend/demo/src/main/resources/application-cloud.properties` | Porta do Render, conexão Supabase, pool de 5 conexões e schema próprio |
| `frontend/vercel.json` | Build, cabeçalhos e rotas do React para permitir abrir `/signin`, `/home`, `/play` diretamente |
| `deploy/backend.env.example` | Modelo das variáveis privadas do Render |
| `deploy/frontend.env.example` | Modelo das variáveis públicas da Vercel |

Os arquivos locais `deploy/backend.env` e `deploy/frontend.env`, quando presentes, são ignorados pelo Git. Nunca envie o arquivo do backend à Vercel: variáveis `REACT_APP_*` são incorporadas ao JavaScript público. Não copie o `.env` local completo para a nuvem.

## 1. Preparar o repositório e os projetos

Envie as alterações deste deploy ao seu repositório Git. Os provedores precisam ler o commit com estes arquivos; arquivos `.env` não entram no commit. Não existe publicação automática apenas por editar os arquivos localmente.

Crie/importe o projeto na Vercel e reserve seu domínio de produção, por exemplo `https://tsuki-hanafuda.vercel.app`. Esse endereço é ilustrativo: use o domínio efetivamente atribuído ao seu projeto. Você pode configurar o projeto antes de completar seu primeiro build.

Use o domínio estável de produção nas configurações abaixo. URLs de preview diferentes precisam ser autorizadas individualmente em CORS e no Firebase; não libere `*.vercel.app` globalmente.

## 2. Criar o PostgreSQL no Supabase

1. Crie um projeto Supabase novo e guarde a **senha do banco**. Ela é diferente da senha da conta Supabase e de uma API key.
2. Escolha uma região que mantenha a latência aceitável em relação ao serviço no Render.
3. Em **Connect → Session pooler**, copie host, usuário e nome do banco. Use a porta **5432**, não o pooler de transações na porta 6543. O modo de sessão é compatível com o backend persistente e com as migrações do Flyway, inclusive em redes IPv4.
4. Monte as três variáveis para o Render, substituindo os exemplos pelos valores mostrados no painel:

```dotenv
DB_JDBC_URL=jdbc:postgresql://HOST-DO-SESSION-POOLER:5432/postgres?sslmode=require&connectTimeout=10
DB_USER=postgres.REFERENCIA_DO_PROJETO
DB_PASSWORD=SENHA_DO_BANCO
```

Não inclua usuário e senha na URL JDBC; os campos separados evitam problemas com caracteres especiais na senha. Copie o host exato do painel, sem deduzir o prefixo ou a região.

O perfil `cloud` cria automaticamente o schema **`hanafuda`**, suas tabelas e o histórico do Flyway. Ele não executa os seeds antigos, não cria a conta `admin.hanafuda@example.com` e não importa usuários/partidas locais. Não rode `schema.sql` nem cole as migrações manualmente no SQL Editor.

Mantenha `hanafuda` fora de **Exposed schemas**. Como a aplicação só usa JDBC, desative a **Data API** nas configurações do Supabase, caso ela esteja habilitada. A autenticação e a autorização dos dados continuam na API Spring, sem acesso direto do navegador às tabelas. [Conexões PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres) e [proteção da Data API](https://supabase.com/docs/guides/api/securing-your-api).

## 3. Publicar a API no Render

No Render, use **New → Blueprint**, selecione o repositório e mantenha o arquivo **`render.yaml` na raiz**. O arquivo usa `plan: free` e não cria um banco no Render. Confira o plano exibido antes de criar o serviço.

Preencha as variáveis solicitadas:

| Variável | Valor |
| --- | --- |
| `DB_JDBC_URL`, `DB_USER`, `DB_PASSWORD` | Conexão do Session pooler do novo Supabase |
| `CORS_ALLOWED_ORIGINS` | Domínio HTTPS estável da Vercel, sem `/` final. Mais de uma origem: separar por vírgulas |
| `GOOGLE_CLIENT_ID` | Copiar de `TCC/.env`; cliente web usado pelo Firebase |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Copiar de `TCC/.env` |

O Blueprint define `SPRING_PROFILES_ACTIVE=cloud`, limita o pool e configura a JVM para uma instância pequena. Ele gera um `JWT_SECRET` aleatório; mantenha a mesma chave nos próximos deploys para preservar a validade dos tokens existentes. Não substitua por uma senha curta.

Se optar por criar um **Web Service** manualmente, use runtime Docker, plano Free, Dockerfile `TCC/backend/Dockerfile`, build context `TCC/backend`, sem Root Directory adicional e health check `/actuator/health`. Importe `deploy/backend.env` depois de preencher os campos faltantes. O Render fornece `PORT`; a API escuta essa porta em `0.0.0.0`.

Após o build, abra `https://SUA-API.onrender.com/actuator/health`. O resultado esperado é HTTP 200 com `{"status":"UP"}`. O health check inclui a conexão ao banco, mas não publica detalhes internos. Copie a URL final da API para a etapa seguinte. [Blueprints](https://render.com/docs/blueprint-spec) e [health checks](https://render.com/docs/health-checks).

## 4. Publicar o React na Vercel

Use as configurações:

| Campo | Valor |
| --- | --- |
| Root Directory | `TCC/frontend` |
| Framework Preset | Create React App |
| Node.js | `22.x` (também definido em `package.json`) |
| Install Command | `npm ci` |
| Build Command | `CI=false npm run build:deploy` |
| Output Directory | `build` |

O `vercel.json` fornece os comandos e o fallback das rotas. O `CI=false` permite os avisos de lint que já existem no projeto; erros reais de compilação continuam interrompendo o build. O validador executado antes do build exige API HTTPS pública e a configuração Firebase obrigatória.

Em **Settings → Environment Variables**, configure para **Production**:

```dotenv
REACT_APP_API_URL=https://SUA-API.onrender.com
REACT_APP_FIREBASE_API_KEY=valor_do_frontend_env_local
REACT_APP_FIREBASE_AUTH_DOMAIN=valor_do_frontend_env_local
REACT_APP_FIREBASE_PROJECT_ID=valor_do_frontend_env_local
REACT_APP_FIREBASE_STORAGE_BUCKET=valor_do_frontend_env_local
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=valor_do_frontend_env_local
REACT_APP_FIREBASE_APP_ID=valor_do_frontend_env_local
REACT_APP_FIREBASE_MEASUREMENT_ID=valor_do_frontend_env_local
```

O Firebase é o mesmo que já funciona localmente (`hanafuda-addb6`). Preencha a URL real da API no arquivo local `deploy/frontend.env` antes de importá-lo. Não coloque `localhost`, `/auth` ou `/api` ao final: as chamadas já acrescentam seus caminhos.

As variáveis React são lidas **durante o build**. Depois de alterar qualquer uma na Vercel, faça novo deploy. Se ativar previews, configure suas variáveis e domínios explicitamente. [Create React App na Vercel](https://vercel.com/docs/frameworks/frontend/create-react-app).

## 5. Autorizar o domínio no Firebase

No Firebase do projeto `hanafuda-addb6`, mantenha Google habilitado em **Authentication → Sign-in method**. Em **Authentication → Settings → Authorized domains**, adicione o domínio de produção da Vercel, por exemplo `tsuki-hanafuda.vercel.app`, sem `https://` nem caminho. Preserve `localhost` para desenvolvimento.

O `authDomain` do React continua `hanafuda-addb6.firebaseapp.com`. Não o substitua pelo domínio da Vercel. Se a Browser key tiver restrições de referenciador HTTP no Google Cloud, inclua também `https://SEU-DOMINIO.vercel.app/*`. Se o cliente OAuth estiver em modo de teste, verifique se os usuários necessários estão na lista de teste. [Login Google com Firebase](https://firebase.google.com/docs/auth/web/google-signin).

## 6. Dar acesso de administradora à sua conta

O banco novo começa sem administrador. Entre normalmente pelo site publicado para criar sua conta. Depois execute no **SQL Editor do Supabase**, usando o seu e-mail exato:

```sql
UPDATE hanafuda.users
SET role = 'ADMIN', version = COALESCE(version, 0) + 1
WHERE email = 'SEU_EMAIL_REAL'
RETURNING user_id, email, role;
```

Confirme que retornou exatamente sua conta. Saia e entre novamente para atualizar o papel mostrado no frontend. Não crie uma conta com senha padrão para o painel.

## 7. Conferir o deploy

- API `/actuator/health` retorna `UP`.
- Abrir `/signin` e atualizar a página não resulta em 404 da Vercel.
- Cadastro por e-mail e login Google funcionam.
- Em Supabase → Table Editor, selecione o schema `hanafuda` e confira a criação do usuário.
- Iniciar uma partida, salvar e consultar o histórico funciona.
- Alterar foto de perfil continua enviando ao Cloudinary.
- Usuário comum recebe HTTP 403 nos endpoints `/admin/*`.
- Após dar o papel ADMIN à sua conta, o painel abre normalmente.

## Testes locais reproduzíveis

Na raiz do repositório, com Docker ativo:

```sh
node --test TCC/frontend/scripts/validate-deploy-env.test.cjs
docker build -t tsuki-hanafuda-api:deploy-check -f TCC/backend/Dockerfile TCC/backend
python TCC/scripts/check_cloud_deploy.py
```

O build da API executa os testes Maven. O script cria seus próprios containers e rede temporários, roda o perfil cloud com limite de 512 MiB, verifica migração em banco novo com `public` já ocupado, privacidade do schema, CORS, cadastro/login, autorização, criação de partida e persistência após reinício. Também compara as colunas finais com o histórico local V1–V7 e remove os recursos temporários ao terminar. Ele não usa `.env` real nem o banco local. O teste não substitui a verificação do OAuth e do Cloudinary reais ou da conectividade externa do Supabase.

## Limites e diagnóstico

No Render gratuito a API dorme após 15 minutos sem tráfego e costuma levar cerca de um minuto para iniciar de novo. A primeira chamada pode demorar; aguarde o health check antes de uma demonstração. IA e simulações podem ser mais lentas na instância gratuita. Não grave arquivos na instância: fotos ficam no Cloudinary e dados no Supabase. [Limites do Render gratuito](https://render.com/docs/free).

| Sintoma | Conferir |
| --- | --- |
| Build acusa variável ausente | Environment Variables da Vercel e ambiente Production |
| `auth/unauthorized-domain` | Domínio final em Authorized domains do Firebase |
| `Falha ao validar token Google` | `GOOGLE_CLIENT_ID` do Render deve ser o cliente web usado pelo Firebase |
| Erro CORS | Domínio final, protocolo HTTPS e ausência de `/` final em `CORS_ALLOWED_ORIGINS` |
| Erro de conexão/IPv6 no banco | Session pooler, host exato, porta 5432, usuário com referência do projeto, senha do banco e SSL |
| Flyway encontra schema não vazio sem histórico | Confirmar perfil `cloud` e schema `hanafuda`; não habilitar baseline para esconder o problema |
| Vercel funciona, mas login/partidas falham | API acordada, URL pública correta no build e logs do Render |
| 404 ao atualizar `/home` | Root Directory correto e `vercel.json` incluído no commit |

## Voltar ao servidor do CEFET

O ambiente Docker local continua usando o perfil padrão, o volume existente e o schema `public`. Não ative `cloud` sobre esse banco. Para uma instalação nova no CEFET que deva receber os dados da nuvem, use o mesmo perfil/schema do deploy temporário e planeje um backup/restore apenas do schema `hanafuda`; não restaure os schemas internos do Supabase. Não misture os históricos Flyway `public` e `hanafuda`.

As próximas mudanças de schema devem ir em `db/shared`, a partir de `V8`, para manter os dois ambientes alinhados. Veja [organização das migrações](../backend/demo/src/main/resources/db/README.md).
