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

## Pré-requisitos

- Node.js 20 ou superior (testado com 22)
- PostgreSQL 16 ou superior, de um destes jeitos:
  - **Docker** (Docker Desktop no Windows/macOS): o `docker-compose.yml` sobe o banco na porta **55432**;
  - **PostgreSQL instalado na máquina** (ex.: instalador oficial no Windows): normalmente na porta **5432**, usuário `postgres`.
- .NET 8 SDK apenas se quiser rodar o legado para comparar

## Banco de dados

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

## Rodando a API e o painel

Na raiz do projeto (Windows: Prompt de Comando ou PowerShell):

```bash
npm run instalar      # dependências da raiz (concurrently), do backend e do frontend
npm run dev:all       # API e painel juntos (Ctrl+C para os dois)
```

- API: http://localhost:3400. Teste rápido: http://localhost:3400/health deve responder `"status":"ok"`.
- Painel: http://localhost:5173. Se a porta 5173 estiver ocupada, o Vite usa a próxima livre (5174, 5175...) e
  mostra o endereço certo no terminal.

Para subir só uma das partes: `npm run dev:backend` ou `npm run dev:frontend`. O painel encaminha `/api` e `/health`
para `http://localhost:3400`; se a API estiver em outro endereço, copie `frontend/.env.example` para `frontend/.env` e
ajuste `API_PROXY`.
