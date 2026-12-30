# Tsuki

Ambiente para avaliação de algoritmos de inteligência artificial aplicados ao jogo de cartas Hanafuda (variante nipo-brasileira do Roppyakken — 六百間).

Desenvolvido no âmbito do TCC de Ana Carolina Sá Coelho da Silva (CEFET/RJ — DAL).

## Estrutura do repositório

- `backend/`: API Spring Boot (Java 21 / Maven) e algoritmos de IA
- `frontend/`: Aplicação web React + Nginx
- `deploy/albali/`: Configuração Docker Compose e guia de deploy no servidor Albali (`deploy/albali/GUIA-DEPLOY.md`)
- `docs/`: Documentação dos algoritmos de IA e operação Docker
- `scripts/`: Utilitários de volume e backup do banco de dados
- `docker-compose.yml`: Ambiente local de desenvolvimento

## Execução local (Docker)

1. Copie `.env.example` para `.env` e preencha as variáveis necessárias.
2. Prepare o volume do banco com `python scripts/prepare_database_volume.py`.
3. Execute `docker compose up -d`.

## Deploy no servidor Albali

Consulte [DEPLOY-ALBALI.md](DEPLOY-ALBALI.md) (operação, atualização de versões e prompt de continuação) e [deploy/albali/GUIA-DEPLOY.md](deploy/albali/GUIA-DEPLOY.md).
