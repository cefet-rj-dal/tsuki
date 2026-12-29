# Publicar o Tsuki no Albali

O sistema já está rodando na `main` e o banco do Albali está atualizado. Falta configurar o Apache como proxy reverso para publicar:

**https://albali.eic.cefet-rj.br/tsuki-hanafuda/**

O Apache encaminhará as requisições ao frontend em `127.0.0.1:18000`; o Nginx do frontend encaminha `/tsuki-hanafuda/api/` à API. Não abra as portas `18000` ou `18080` para a rede. O caminho `/code/` continuará protegido pelo login PAM do VS Code.

## 1. Aplicar CORS público na API

No servidor Albali:

```sh
cd /home/ana/tcc-ana/TCC/deploy/albali

docker --context rootless compose \
  -f compose.database.yml \
  -f compose.api.yml \
  -f compose.web.yml \
  -f compose.public.yml \
  config --quiet

docker --context rootless compose \
  -f compose.database.yml \
  -f compose.api.yml \
  -f compose.web.yml \
  -f compose.public.yml \
  up -d --no-deps backend

curl --fail --show-error http://127.0.0.1:18080/actuator/health
```

A API deve responder `{"status":"UP"}`. `--no-deps` não reinicia o banco. Não use `start_api.sh`: ele configura CORS apenas para o túnel local.

## 2. Configurar o proxy reverso no Apache

Com `sudo`, localize o VirtualHost HTTPS existente para `albali.eic.cefet-rj.br`:

```sh
sudo apachectl -S
```

Faça uma cópia do arquivo indicado e edite-o:

```sh
sudo cp -a /CAMINHO/DO/VHOST.conf /CAMINHO/DO/VHOST.conf.bak
sudoedit /CAMINHO/DO/VHOST.conf
```

Dentro do `<VirtualHost *:443>`, adicione este bloco antes de qualquer regra genérica de proxy. Preserve o VirtualHost, os certificados HTTPS e as regras PAM existentes:

```apache
    RedirectMatch 302 ^/tsuki-hanafuda$ /tsuki-hanafuda/

    ProxyPreserveHost On
    ProxyPass        "/tsuki-hanafuda/" "http://127.0.0.1:18000/tsuki-hanafuda/" connectiontimeout=5 timeout=120
    ProxyPassReverse "/tsuki-hanafuda/" "http://127.0.0.1:18000/tsuki-hanafuda/"

    <Location "/tsuki-hanafuda/">
        AuthType None
        Require all granted
        RequestHeader set X-Forwarded-Proto "https"
    </Location>
```

O prefixo `/tsuki-hanafuda/` deve aparecer nos dois lados do `ProxyPass`. A exceção pública vale somente para esse caminho; `/code/` deve continuar exigindo PAM.

Se os módulos ainda não estiverem habilitados, habilite-os:

```sh
sudo a2enmod proxy proxy_http headers
```

## 3. Validar e recarregar o Apache

```sh
sudo apachectl configtest
```

Só prossiga se aparecer `Syntax OK`:

```sh
sudo systemctl reload apache2
sudo systemctl --no-pager status apache2
```

## 4. Conferir

No Firebase Console do projeto `hanafuda-addb6`, confirme que `albali.eic.cefet-rj.br` está em **Authentication → Settings → Authorized domains**.

Abra `https://albali.eic.cefet-rj.br/tsuki-hanafuda/`, teste login e chamadas da API. Confirme também que `/code/` continua pedindo autenticação PAM.

## Reverter a configuração Apache

Se houver problema, restaure a cópia do VirtualHost:

```sh
sudo cp -a /CAMINHO/DO/VHOST.conf.bak /CAMINHO/DO/VHOST.conf
sudo apachectl configtest
sudo systemctl reload apache2
```

Referências: [Apache mod_proxy](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html), [mod_headers](https://httpd.apache.org/docs/2.4/mod/mod_headers.html) e [mod_authn_core](https://httpd.apache.org/docs/2.4/mod/mod_authn_core.html).
