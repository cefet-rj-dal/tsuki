# Migrações

- `migration/`: histórico local V1–V7, preservado para não alterar checksums existentes.
- `cloud-migration/`: baseline V7 para um banco vazio no perfil `cloud`. Cria o schema final sem os seeds fictícios ou o administrador com senha fixa.
- `shared/`: colocar aqui **todas as próximas migrações, começando por V8**. Os dois perfis incluem esta pasta.

Não use o perfil `cloud` para migrar uma instalação local existente. Ele mantém suas tabelas e seu histórico no schema `hanafuda`, enquanto a instalação local usa `public`. Não execute `schema.sql` nem os arquivos SQL manualmente antes de iniciar o Flyway. Não habilite `baseline-on-migrate` para contornar erros.
