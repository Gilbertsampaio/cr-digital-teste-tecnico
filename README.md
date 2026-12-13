# CR Digital · Rotinas Industriais

Nova solução para o módulo de rotinas industriais (CR Digital), substituindo a aplicação legada em .NET 8:

- **`backend/`**: API em **NestJS + TypeScript** sobre o mesmo PostgreSQL, com os 6 endpoints do legado,
  consultas otimizadas (sem N+1, pool de conexões, índices) e testes unitários e de integração.
- **`frontend/`**: painel web em **React + Vite + Tailwind** com reuniões, resumo da reunião, painel de KPIs,
  PIAPS e trilha de escalonamentos.

As escolhas técnicas, otimizações e trade-offs estão em **[DECISOES.md](DECISOES.md)**.
O enunciado original do teste está em [docs/enunciado.md](docs/enunciado.md) e as regras de negócio em
[docs/use-cases.md](docs/use-cases.md).

## Estrutura

```
.
├── backend/            API NestJS (src/ por funcionalidade, test/ com os e2e, scripts/ de índices e benchmark)
├── frontend/           painel React (src/paginas, src/componentes, src/api)
├── legado/             aplicação de referência .NET 8 (inalterada)
├── sql/                schema.sql e dados/ do teste (inalterados) + indices.sql (novo)
├── scripts/            carga do banco: carga.sh / carga.ps1 (Docker) e carga-psql.sh (Postgres já instalado)
├── docs/               enunciado e casos de uso
├── .github/            CI (lint, testes, e2e, benchmark) e template de PR
└── .claude/agents/     agente revisor de código usado nos PRs
```

## Pré-requisitos

- Node.js 20 ou superior (testado com 22)
- PostgreSQL 16 ou superior, de um destes jeitos:
  - **Docker** (Docker Desktop no Windows/macOS): o `docker-compose.yml` sobe o banco na porta **55432**;
  - **PostgreSQL instalado na máquina** (ex.: instalador oficial no Windows): normalmente na porta **5432**, usuário `postgres`.
- .NET 8 SDK apenas se quiser rodar o legado para comparar

## 1. Banco de dados

Escolha **um** dos caminhos. O esquema (`sql/schema.sql`) e os dados (`sql/dados/`) são os do teste, sem alteração;
os índices da nova API ficam em `sql/indices.sql`.

### A) Com Docker (porta 55432)

Sobe o container `pgr-postgres`, gera e carrega os dados e aplica os índices:

```bash
./scripts/carga.sh                 # Linux / macOS / WSL
```

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\carga.ps1   # Windows (a política padrão bloqueia scripts .ps1)
```

Os padrões da API já apontam para esse banco (`localhost:55432`, `pgr_dev`/`pgr_dev_password`): não precisa de `.env`.

### B) PostgreSQL instalado na máquina, sem Docker (porta 5432)

1. Crie o banco vazio `pgr_teste` (pelo DBeaver/pgAdmin ou pelo terminal):

   ```bash
   createdb -U postgres pgr_teste
   ```

   ```bat
   :: Windows (Prompt de Comando); ajuste a versão da pasta se for diferente
   "C:\Program Files\PostgreSQL\16\bin\createdb.exe" -U postgres pgr_teste
   ```

2. Importe o arquivo único [`database.sql`](database.sql) (esquema + dados + índices, gerado com `pg_dump`).
   Prefira o `psql`: o arquivo tem cerca de 40 MB e editores gráficos ficam lentos com ele.

   ```bash
   psql -U postgres -d pgr_teste -f database.sql
   ```

   ```bat
   "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d pgr_teste -f database.sql
   ```

3. Crie `backend/.env` **só com estas linhas** (as demais variáveis ficam no padrão). Se preferir partir do
   `backend/.env.example`, copie-o e **altere** as linhas existentes em vez de acrescentar novas:

   ```
   PGR_DB_PORT=5432
   PGR_DB_USER=postgres
   PGR_DB_PASSWORD=<senha definida na instalação>
   ```

> **Atenção ao `.env`:** cada variável deve aparecer **uma vez só**: com chave repetida, vale a **última** linha, o
> que confunde quem edita só a primeira. Variáveis já definidas no ambiente do sistema têm prioridade sobre o `.env`.
> Depois de editar o `.env`, **reinicie a API** (Ctrl+C e rode de novo): ele só é lido na inicialização.

Alternativa para quem já tem `psql`, um usuário `pgr_dev` e o banco `pgr_teste` criado:
`PGHOST=localhost PGPORT=5432 ./scripts/carga-psql.sh` carrega a partir dos CSVs. Nesse caso o `.env` só precisa de
`PGR_DB_PORT=5432` (usuário e senha padrão já são `pgr_dev`/`pgr_dev_password`). Os índices podem ser reaplicados a qualquer momento com `npm run banco:indices`.

## 2. Instalar e rodar

Na raiz do projeto (o mesmo vale para Windows, no Prompt de Comando ou PowerShell):

```bash
npm run instalar     # dependências da raiz (concurrently), do backend e do frontend
npm run dev:all      # sobe a API e o painel juntos
```

- API: http://localhost:3400 (teste rápido: http://localhost:3400/health deve responder `"status":"ok"`)
- Painel: http://localhost:5173. Se a porta 5173 estiver ocupada, o Vite usa a próxima livre (5174, 5175...) e
  mostra o endereço certo no terminal. O painel encaminha `/api` e `/health` para `http://localhost:3400`; se a API
  estiver em outro endereço, copie `frontend/.env.example` para `frontend/.env` e ajuste `API_PROXY`.

Para parar, Ctrl+C no terminal. Para rodar cada parte separadamente:

```bash
# API
cd backend
npm run start:dev           # desenvolvimento, com recarga
npm run build && npm start  # produção

# Painel (em outro terminal)
cd frontend
npm run dev                 # o Vite encaminha /api para a API em localhost:3400
npm run build && npm run preview
```

### Variáveis de ambiente da API

| Variável | Padrão |
|---|---|
| `PORT` / `HOST` | `3400` / `0.0.0.0` |
| `PGR_DB_HOST` / `PGR_DB_PORT` | `localhost` / `55432` (use `5432` no caminho B) |
| `PGR_DB_NAME` / `PGR_DB_USER` / `PGR_DB_PASSWORD` | `pgr_teste` / `pgr_dev` / `pgr_dev_password` (no caminho B: `postgres` e a sua senha) |
| `PGR_DB_POOL_MAX` | `10` |
| `PGR_DB_STATEMENT_TIMEOUT_MS` | `10000` |
| `CACHE_REFERENCIA_TTL_MS` | `300000` |
| `LOG_LEVEL` | `info` |

A API nova usa a porta 3400 por padrão para poder rodar ao lado do legado (3300) e ser comparada com ele.

## 3. Testes

```bash
npm test             # unitários do backend (200) e do painel (22)
npm run test:e2e     # integração do backend contra o PostgreSQL carregado (26)
npm run lint && npm run typecheck
```

Com cobertura: `npm run test:cov --prefix backend`. Os testes e2e leem o `backend/.env`, como a API, e **falham** se
o banco não estiver disponível (para nunca ficarem verdes sem testar nada). Para pular de propósito:
`E2E_PULAR_SEM_BANCO=1 npm run test:e2e`.

## 4. Endpoints

| Rota | Parâmetros | Descrição |
|---|---|---|
| `GET /health` | | Status do serviço e do banco (200 ou 503) |
| `GET /api/reunioes` | `plantaId`, `nivel` (N1–N5), `turno` (A/B/C), `limit`, `cursor` | Reuniões com presença, PIAPS e planos em aberto |
| `GET /api/reunioes/:id/resumo` | | Síntese completa da reunião (404 se não existir) |
| `GET /api/dashboard/:plantaId` | `dias` (1–30, padrão 10) | Snapshots dos 4 KPIs com metas, overrides, semáforo e saúde da planta |
| `GET /api/piaps` | `status`, `top3`, `plantaId`, `limit`, `cursor` | Anomalias com autor, escalonamentos e comentários recentes |
| `GET /api/escalonamentos` | `nivelOrigem`, `nivelDestino`, `piapId`, `limit`, `cursor` | Trilha N1 → N5 com o elo anterior e o resumo do PIAP |
| `GET /api/plantas`, `GET /api/indicadores` | | Cadastros de apoio ao painel |

Toda resposta de sucesso traz `tempo_ms` e `consultas_sql`, como no legado. Listas trazem `total` e `itens`; as
paginadas (reuniões, PIAPS, escalonamentos) trazem também `proximo_cursor` (use como `cursor` para a próxima página). Erros seguem o formato `{ "erro": "mensagem" }`.

```bash
curl localhost:3400/health
curl "localhost:3400/api/reunioes?plantaId=3&nivel=N1&limit=5"
curl localhost:3400/api/reunioes/2/resumo
curl "localhost:3400/api/dashboard/1?dias=30"
curl "localhost:3400/api/piaps?status=EM_ANALISE&top3=true"
curl "localhost:3400/api/escalonamentos?nivelOrigem=N3"
```

## 5. Benchmark

Com a API nova (e, opcionalmente, o legado) no ar:

```bash
NOVA_URL=http://localhost:3400 LEGADO_URL=http://localhost:3300 npm run bench
```

A tabela mostra p50/p95, consultas SQL e falhas por rota; se a API nova falhar em alguma chamada, o comando termina
com erro. Para medir a base original, sem os índices novos, carregue com `SEM_INDICES=1 ./scripts/carga-psql.sh` e
depois aplique `npm run banco:indices`. O job **Benchmark legado x nova API** do CI faz as duas medições
automaticamente e publica a tabela no resumo da execução.

## 6. Fluxo de trabalho

Cards no GitHub Projects, uma branch e um PR por card para `develop`, commits padronizados e revisão por um
agente revisor antes do merge. Promoção `develop → homolog → main`. Detalhes em [CONTRIBUTING.md](CONTRIBUTING.md).
