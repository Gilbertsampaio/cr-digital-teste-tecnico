# CR Digital · Rotinas Industriais

Reescrita do módulo de rotinas industriais (CR Digital) em **Node.js + TypeScript**, substituindo a aplicação
legada em .NET 8 sobre o mesmo PostgreSQL. O enunciado do teste está em [docs/enunciado.md](docs/enunciado.md)
e as regras de negócio em [docs/use-cases.md](docs/use-cases.md).

> Em construção: o trabalho é organizado em cards no GitHub Projects. Veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Estrutura

```
.
├── backend/   API NestJS
├── legado/    aplicação de referência .NET 8 (inalterada)
├── sql/       schema.sql e dados/ do teste
├── scripts/   carga do banco
└── docs/      enunciado e casos de uso
```

## Rodando

```bash
PGR_DB_PORT=55432 ./scripts/carga.sh   # sobe o PostgreSQL com os dados do teste
cd backend && npm ci && npm run start:dev
```
