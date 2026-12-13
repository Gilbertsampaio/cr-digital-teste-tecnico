# Decisões técnicas

Este documento explica as escolhas feitas na nova solução do CR Digital, as otimizações aplicadas sobre a
aplicação legada e os trade-offs avaliados. O enunciado original está em [`docs/enunciado.md`](docs/enunciado.md)
e as regras de negócio em [`docs/use-cases.md`](docs/use-cases.md).

## 1. Stack

| Camada | Escolha | Por quê |
|---|---|---|
| API | **NestJS 12 + TypeScript** (Node 22) | Uma das stacks aceitas. Módulos por funcionalidade, injeção de dependência e filtros/interceptors globais dão uma estrutura previsível, a mesma que a equipe já usa em outros projetos. |
| Acesso a dados | **`pg` (node-postgres) com SQL escrito à mão** | O desafio é justamente eficiência de consultas e agregações. SQL explícito permite `LATERAL`, `COUNT … FILTER`, `DISTINCT ON`, `ROW_NUMBER`, CTE recursivo e controle total do plano. Ver trade-off 8.1. |
| Painel | **React 19 + Vite 8 + Tailwind 4 + React Router 7** | Vaga full stack: o painel consome os endpoints e mostra as jornadas do CR Digital. |
| Testes | **Vitest** (unitários e e2e com Supertest), **Testing Library** no painel | Rápido, mesma ferramenta nos dois lados, ESM nativo. |
| Qualidade | **oxlint**, **Prettier**, checagem de nomes que só mudam na caixa | Mesmo conjunto de ferramentas dos projetos de referência da equipe. |
| CI | **GitHub Actions** | Lint, tipos, testes unitários, e2e com PostgreSQL real e benchmark legado × nova API. |

## 2. Arquitetura da API

```
backend/src
├── banco/            pool pg único, contexto da requisição (AsyncLocalStorage) e contagem de consultas
├── common/           regras de negócio puras, validação de entrada, erros, paginação, cache TTL,
│                     filtro global de erros, interceptor de métricas, middleware somente-GET
├── referencias/      planta e indicador em cache (+ GET /api/plantas e /api/indicadores)
├── reunioes/         GET /api/reunioes e /api/reunioes/:id/resumo
├── dashboard/        GET /api/dashboard/:plantaId
├── piaps/            GET /api/piaps
├── escalonamentos/   GET /api/escalonamentos
└── saude/            GET /health
```

Cada funcionalidade segue **controller → service → repositório**:

- **Controller**: só lê e valida os parâmetros (`common/validacao.ts`) e chama o service.
- **Service**: monta a resposta a partir das linhas do banco aplicando as regras de `common/regras-negocio.ts`.
  Recebe o repositório pelo construtor, então nos testes unitários o banco é trocado por simulações.
- **Repositório**: só SQL. Cada método é uma consulta parametrizada, sem lógica de negócio.

As regras que no legado estavam espalhadas e duplicadas em três classes de 1.000+ linhas
(semáforo, metas, overrides, classificação de tempo, prioridade de PIAP, saúde da planta, movimento N1→N5)
viraram **funções puras e testadas** em um único arquivo.

`tempo_ms` e `consultas_sql` continuam em todas as respostas (como no legado). A contagem é feita por um
`AsyncLocalStorage` aberto por um middleware, sem passar contexto de mão em mão, e permite comparar as duas
implementações rota a rota.

## 3. Otimizações aplicadas

### 3.1 Problemas encontrados no legado

| Problema no legado | Efeito | Solução na nova API |
|---|---|---|
| `Pooling=false` e uma conexão nova por consulta | Cada consulta paga TCP + autenticação no Postgres; sob carga, esgota conexões | Pool único (`pg.Pool`, `max` configurável) com `statement_timeout` |
| Consultas dentro de laços (N+1) | Dezenas de idas ao banco por requisição (tabela 3.2) | Agregados no próprio SQL (`LATERAL`, `COUNT … FILTER`) ou carga em lote (`= ANY($1)`) |
| SQL montado por concatenação de strings | Risco de SQL injection e planos não reaproveitados | 100% parametrizado (`$1`, `$2`…) |
| Esquema só com chaves primárias | Toda busca por `reuniao_id`, `piap_id`, `planta_id`, `entidade_id` é varredura sequencial | `sql/indices.sql` (seção 4) |
| Planta e indicador consultados repetidamente | Mesma linha buscada várias vezes por requisição | Cache em memória com TTL e carga única concorrente |
| Consultas e caches estáticos que só alimentam variáveis em memória nunca devolvidas ao cliente (termômetro, trilhas, alertas, contagem de PIAPS abertos no dashboard) | Trabalho e consultas sem efeito na resposta; vazamento de memória em dicionários estáticos | Removidos. As regras com valor de negócio foram expostas como campos novos (seção 5.1) |
| Listagens com limite fixo e sem paginação | Impossível ver além dos 12/15 primeiros itens | Paginação por chave (`limit` + `cursor`, com `proximo_cursor`) |

### 3.2 Consultas por requisição

Contagem do legado obtida lendo o código (teto, ou o caso da reunião 2 no resumo) e medida no CI com a base do
teste. Na nova API o número é **fixo**, não depende do tamanho da página nem da quantidade de filhos de cada
registro.

| Rota | Legado (página padrão, lendo o código) | Legado medido no CI | Nova API |
|---|---|---:|---:|
| `GET /api/reunioes` | 1 + 12 × 5 = **61** | 61 | **1** |
| `GET /api/reunioes/:id/resumo` | 9 + participantes + pilares + 2 × indicadores + 2 × planos + PIAPS + autores de comentário (≈ **31** na reunião 2) | 31 | **9** (1 + 8 em paralelo; +1 quando o cache de indicadores expira, a cada 5 min) |
| `GET /api/dashboard/:plantaId` | 3 + 10 × (1 + 8 metas) + 3 = até **96** | 96 | **3** (+ até 2 quando expiram os caches de planta e indicador) |
| `GET /api/piaps` | 1 + 12 × (3 + até 5 autores) = até **97** | 45 | **3** |
| `GET /api/escalonamentos` | 1 + 15 × (1 a 5) = até **76** | 20 | **1** |

### 3.3 Como cada rota ficou

- **Reuniões**: um CTE resolve a página (`id > $cursor ORDER BY id LIMIT $n`, pelo índice) e só então três
  `LEFT JOIN LATERAL` calculam presença, PIAPS e planos em aberto para as N reuniões da página.
- **Resumo**: a reunião é buscada primeiro (404 rápido, sem disparar o resto). Os 8 blocos (presença, pilares,
  indicadores com meta via `LATERAL … LIMIT 1`, planos com dono, comentários dos planos, PIAPS, escalonamentos,
  comentários) são independentes e rodam em paralelo no pool, cada um por índice em `reuniao_id`.
- **Dashboard**: snapshots (`ORDER BY periodo DESC, id DESC LIMIT n`, índice composto), depois medições de
  todos os períodos de uma vez (`ROW_NUMBER() OVER (PARTITION BY periodo)` limitando 8 por dia) e metas de todos
  os períodos (`DISTINCT ON (indicador_id, periodo)`), as duas em paralelo.
- **PIAPS**: página com autor (`JOIN`), escalonamentos de todos os PIAPS da página em lote e os 5 comentários
  mais recentes de cada um com `UNNEST($ids) CROSS JOIN LATERAL (… ORDER BY criado_em DESC LIMIT 5)`, que lê
  direto do índice `(entidade_tipo, entidade_id, criado_em DESC)`.
- **Escalonamentos**: uma consulta com a página, o elo anterior (`campo_escalonado_id`, self-join pela PK),
  o resumo do PIAP e a profundidade da cadeia por CTE recursivo limitado à página.

## 4. Índices

O arquivo [`sql/indices.sql`](sql/indices.sql) é idempotente (`CREATE INDEX IF NOT EXISTS`) e roda no fim dos
scripts de carga (`scripts/carga.sh`, `scripts/carga.ps1`, `scripts/carga-psql.sh`) ou com `npm run banco:indices`.

| Índice | Atende |
|---|---|
| `reuniao (planta_id, nivel, id)`, `reuniao (nivel, id)` | filtros da listagem com paginação por id |
| `piap (reuniao_id)`, `plano_acao (reuniao_id)`, `indicador_valor (reuniao_id)` | agregados da listagem e blocos do resumo |
| `dashboard_snapshot (planta_id, periodo DESC, id DESC)` | últimos snapshots da planta, já na ordem |
| `indicador_valor (planta_id, periodo, id)`, `meta_indicador (planta_id, periodo, indicador_id, id)` | medições e metas do dashboard |
| `piap (planta_id, id)` | filtro de PIAPS por planta (status ficou sem índice: baixa seletividade, o planejador não usava) |
| `escalonamento (piap_id, id)`, `(nivel_origem, id)`, `(nivel_destino, id)` | cadeia por PIAP e filtros de nível |
| `comentario (entidade_tipo, entidade_id, criado_em DESC, id DESC)` | comentários polimórficos, já na ordem dos mais recentes |

`reuniao_usuario` e `reuniao_pilar` já são cobertos pelas chaves primárias `(reuniao_id, …)`.

Medição local da nova API (60 requisições por rota, concorrência 4, PostgreSQL 16 local, base do teste):

| Rota | Consultas | p50 sem índices | p50 com índices |
|---|---:|---:|---:|
| `/api/reunioes` | 1 | 18,3 ms | 4,3 ms |
| `/api/reunioes?plantaId=3&nivel=N1` | 1 | 19,7 ms | 5,8 ms |
| `/api/reunioes/2/resumo` | 9 | 16,4 ms | 10,7 ms |
| `/api/dashboard/1` | 3 | 13,2 ms | 5,7 ms |
| `/api/piaps` | 3 | 24,3 ms | 5,3 ms |
| `/api/escalonamentos` | 1 | 3,4 ms | 3,0 ms |

A comparação direta com o legado (que exige o .NET 8) roda no job **Benchmark legado x nova API** do CI, em
duas fases: na base original (sem os índices novos) e com os índices aplicados, para separar o ganho do código
do ganho dos índices. O resultado sai no resumo da execução no GitHub Actions.

Resultado da [execução 49177994422](https://github.com/Gilbertsampaio/cr-digital-teste-tecnico/actions/runs/49177994422)
(30 requisições por rota, concorrência 4, runner `ubuntu-latest`, PostgreSQL 16 como serviço; nenhuma falha nas duas
APIs). Os tempos do runner são mais altos que os locais, mas a proporção é o que importa:

| Rota | SQL legado → nova | Sem índices: legado / nova | Legado ÷ nova (sem índices) | Com índices: legado / nova | Legado ÷ nova (com índices) |
|---|---:|---:|---:|---:|---:|
| `/api/reunioes` | 61 → 1 | 705 / 33 ms | 21× | 675 / 4,0 ms | 169× |
| `/api/reunioes?plantaId=3&nivel=N1` | 61 → 1 | 726 / 33 ms | 22× | 693 / 3,9 ms | 178× |
| `/api/reunioes/2/resumo` | 31 → 9 | 364 / 91 ms | 4,0× | 462 / 9,9 ms | 47× |
| `/api/dashboard/1` | 96 → 3 | 1.221 / 17 ms | 71× | 1.376 / 5,8 ms | 239× |
| `/api/piaps` | 45 → 3 | 635 / 35 ms | 18× | 577 / 4,9 ms | 117× |
| `/api/escalonamentos` | 20 → 1 | 230 / 3,4 ms | 68× | 235 / 4,4 ms | 54× |

Sem os índices, a nova API já fica entre 4× e 71× mais rápida só pela troca do N+1 por consultas agregadas; com
eles, entre 47× e 239×. O p50 do legado oscila entre -9% e +27% de uma fase para a outra, sem direção consistente
(ruído do runner): o custo dele é o número de idas ao banco, com `Pooling=false`, e não a falta de índice.

## 5. Contrato da API

### 5.1 O que foi mantido e o que foi acrescentado

Os nomes e formatos dos campos do legado foram mantidos (snake_case, datas `yyyy-MM-dd`, timestamps
`yyyy-MM-dd HH:mm:ss`, `tempo_ms`, `consultas_sql`, `total`, `itens`), assim como os valores padrão para nulos
(ex.: `nivel` "N1", `status` "ABERTA", `nome` "Desconhecido"). Tudo que é novo é **aditivo**:

| Rota | Campos novos |
|---|---|
| listas paginadas (reuniões, PIAPS, escalonamentos) | `proximo_cursor`; parâmetros `limit` (1–100) e `cursor` |
| `/api/reunioes` | `status_tempo` (aderência do cronômetro ao tempo previsto do nível) |
| `/api/reunioes/:id/resumo` | `presenca` (totais), `reuniao.status_tempo`, `meta` e `tipo_periodo` nos indicadores (pedidos no caso de uso 3.6 e ausentes no legado), `criado_em` nos escalonamentos, `id` e `autor` nos comentários dos planos, `em_aberto` nos planos (mesma regra de `total_planos_abertos`: cancelado não conta) |
| `/api/dashboard/:plantaId` | `resumo` com médias, contagem de semáforos, overrides e `saude_operacional` |
| `/api/piaps` | `nivel_atual` (destino do último escalonamento; a prioridade usa o maior nível já alcançado), `prioridade`; filtro `plantaId` |
| `/api/escalonamentos` | `tipo_movimento`, `profundidade_cadeia`; filtro `piapId` |
| novas | `GET /api/plantas`, `GET /api/indicadores` (apoio ao painel) |

### 5.2 Correções de comportamento (bugs do legado)

| Legado | Nova API |
|---|---|
| Semáforo do OEE no **resumo** com a lógica invertida: OEE entre 75 e 85 saía **VERDE** (o dashboard calculava certo) | Regra única para as duas rotas: OEE ≥ 85 verde, ≥ 75 amarelo, abaixo vermelho |
| Override "4,49" lido como **449**: `double.TryParse` com `NumberStyles.Any` e cultura invariante trata a vírgula como separador de milhar | Aceita vírgula ou ponto decimal; texto não numérico é ignorado |
| Medições do dashboard com `LIMIT 8` **sem `ORDER BY`** (resultado não determinístico) | Até 8 por período, ordenadas por id |
| Comentários recentes do PIAP só por `criado_em DESC LIMIT 5` (empates sem ordem definida) | Desempate por id, usando o índice `ix_comentario_entidade` |
| Profundidade da cadeia de escalonamentos limitada a 5 e sem proteção contra ciclo | Segue a cadeia até a origem (salvaguarda de 10 elos) e para se encontrar um ciclo |
| Meta do período com `LIMIT 1` **sem `ORDER BY`**: 10.568 combinações planta/indicador/dia têm mais de uma linha de meta e, em 9.100, o `tipo_periodo` diverge (o valor é o mesmo), então o legado devolvia um `tipo_periodo` aleatório | Vale a linha de menor id, no dashboard e no resumo |
| Diagnóstico da planta (só em log) somava semáforos e overrides por snapshot, repetindo as medições de snapshots do mesmo dia | `resumo` do dashboard conta cada medição uma vez (ex.: planta 8, 30 dias: 65 medições, não 233) |
| Tendência derivada comparava com o snapshot **seguinte** (lista em ordem decrescente) | Compara com o snapshot cronologicamente anterior |
| Tendência só era derivada quando o `kpi_json` era inválido; objeto sem `tendencia` saía sempre ESTAVEL | Deriva pelo OEE sempre que `tendencia`/`trend` faltam ou estão em branco |
| Reunião sem cronômetro classificada como NO_PRAZO | `SEM_REGISTRO` (não afirma "no prazo" sem tempo marcado) |
| Parâmetros inválidos ignorados em silêncio (`dias=99`, `turno=X`, `top3=talvez`) | 400 com mensagem e valores aceitos |
| Erro 500 devolvia `ex.Message` ao cliente | 500 genérico; detalhe só no log |
| `/health` com banco fora devolvia 500, com o `detalhe` da exceção | 503, o código que orquestradores esperam para "indisponível"; o motivo vai só para o log |
| `/health` com `servico: "cr-digital-legado"` | `servico: "cr-digital-api"`. `ultimaRequisicaoEm` e `consultasAcumuladas` continuam (contadores por instância) e entra `uptime_s` |
| Qualquer método diferente de GET recebia 405, inclusive HEAD e OPTIONS | HEAD e OPTIONS passam (sondas e preflight do CORS); os demais seguem com 405 e `Allow: GET, HEAD, OPTIONS`, sem ler o corpo |
| `plantaId` acima do limite de `INTEGER` gerava erro do banco (500) | 400 na validação |
| `plantaId=0` aceito (lista vazia) | 400: ids começam em 1 |

## 6. Testes

| Suíte | Onde | Quantidade | Cobre |
|---|---|---:|---|
| Unitários backend | `backend/src/**/*.spec.ts` | 200 | regras de negócio (limites exatos de cada faixa), validação, paginação, cache, filtro de erros, interceptor, middleware, montagem da aplicação (405 sem ler o corpo), montagem de cada service com repositório simulado, casos de erro |
| Integração (e2e) | `backend/test/app.e2e-spec.ts` | 26 | aplicação Nest real + PostgreSQL carregado: contratos (inclusive o formato das datas), filtros, paginação, corpo dos 400/404/405, HEAD e preflight do CORS e **número de consultas por rota** (garante que um N+1 não volte) |
| Painel | `frontend/src/**/*.test.ts(x)` | 22 | formatações, cliente HTTP (erros e API fora do ar), selos de status, paginação por cursor (inclusive ao voltar aos filtros anteriores), escala do gráfico, filtro numérico |

## 7. Painel web

- Layout no mesmo padrão visual dos painéis internos que já usamos: menu lateral em card (recolhível para só os
  ícones, gaveta no celular), título de cada tela no cabeçalho fixo, cards brancos sobre fundo cinza-claro e o verde
  da marca. Links e números usam um verde mais escuro para passar no contraste de 4.5:1.
- Telas: **Reuniões** (filtros por planta, nível e turno), **Resumo da reunião**, **Painel de KPIs** por planta,
  **PIAPS** (triagem com prioridade e detalhes) e **Trilha de escalonamentos**.
- Componentes reaproveitáveis em `frontend/src/componentes` (`Tabela`, `Selo`/`SeloStatus`, `Indicador`,
  `CardSecao`, `Filtro`, `PaginacaoCursor`, `GraficoLinha`…) e hooks (`useCarregarDados` com cancelamento por
  `AbortController`, `useFiltrosUrl`, `usePaginacaoCursor`).
- Filtros ficam na URL: recarregar a página ou compartilhar o link mantém a busca.
- Status sempre com **ícone + rótulo**, nunca só a cor (acessível para daltonismo e impressão).
- Acessível pelo teclado: detalhes do PIAP, seleção de snapshot e motivo do escalonamento têm botão ou foco próprio.
- Se uma atualização falha com dados na tela, um aviso com "Tentar novamente" diz que os dados são da última consulta.
- O rodapé de cada tela mostra o tempo de resposta e o número de consultas SQL que a API informou.

## 8. Trade-offs avaliados

1. **ORM (Prisma/TypeORM) × SQL à mão.** Um ORM daria tipos gerados e migrações, mas as consultas centrais
   (`LATERAL`, `FILTER`, `DISTINCT ON`, janelas, CTE recursivo) iriam para `$queryRaw` de qualquer forma, e o
   esquema legado não tem FKs completas nem convenções que um ORM espera. Escolhi `pg` com repositórios
   pequenos e tipados por interface. Custo: os tipos das linhas são declarados à mão; os testes e2e protegem
   contra divergência.
2. **Resumo em 1 consulta (JSON agregado) × 9 consultas em paralelo.** Um único SQL com `json_agg` reduziria
   idas ao banco, mas misturaria a montagem da resposta no SQL e ficaria difícil de testar. Com 8 consultas
   independentes por índice em paralelo, a latência é a da mais lenta (≈ 10 ms) e a montagem fica em
   TypeScript testável. Custo: uma requisição ocupa até 8 conexões por alguns milissegundos (o pool enfileira).
3. **Paginação por chave × `OFFSET`.** `OFFSET` fica mais caro a cada página; o cursor por `id` usa o índice e
   tem custo constante. Custo: não há "ir para a página 37" nem total geral; o painel navega com
   anterior/próxima. Um total, se necessário, seria uma contagem separada e cacheada.
4. **Cache de referências em memória (TTL de 5 min).** Planta e indicador quase não mudam. Custo: uma alteração
   no cadastro demora até o TTL para aparecer, e cada instância tem seu cache. Com várias instâncias ou cadastro
   editável, a troca seria por invalidação por evento ou Redis.
5. **Sem cache de respostas nem views materializadas.** As rotas já respondem em poucos milissegundos com os
   índices; cache de resposta traria problema de invalidação (reprocessamento histórico, overrides) sem ganho
   proporcional. Para volume muito maior, o dashboard seria o primeiro candidato a uma tabela de agregados
   atualizada no fechamento do período.
6. **Remoção dos efeitos colaterais em memória do legado.** Termômetros, trilhas e alertas em dicionários
   estáticos não chegavam ao cliente e cresciam sem limite. As regras com valor (prioridade, saúde, tipo de
   movimento, status de tempo) foram mantidas e expostas na resposta.
7. **Contrato mantido × "melhorado".** Mantive nomes e formatos para que um consumidor do legado continue
   funcionando; mudanças de comportamento estão listadas na seção 5.2.

## 9. Uso de IA e revisão de código

O uso de IA é permitido no teste e foi usado no desenvolvimento. Para manter o controle sobre o que entra:

- Cada atividade é um card (issue) com critérios de aceite, implementado em branch própria com commits no
  padrão `tipo(escopo): descrição (#card)` e PR para `develop`.
- Todo PR passa pelo agente revisor do projeto ([`.claude/agents/revisor-codigo.md`](.claude/agents/revisor-codigo.md)),
  separado de quem escreveu o código, com um checklist próprio (SQL parametrizado, N+1, índices, contrato,
  erros, testes, convenções). A revisão fica publicada no PR.
- Bloqueantes objetivos são corrigidos em commits `fix(review): …`; o que é escolha de projeto é decidido pelo
  responsável, e a decisão fica registrada no PR antes do merge.
- O CI (lint, tipos, testes unitários e e2e com PostgreSQL) precisa passar em todo PR.

O fluxo completo está em [`CONTRIBUTING.md`](CONTRIBUTING.md).

## 10. Próximos passos

- Observabilidade: log estruturado com id de requisição e métricas Prometheus (latência e consultas por rota).
- Autenticação e escopo por planta/nível (hoje a API é aberta, como o legado).
- Rotas de escrita (abrir PIAP, escalonar, lançar override com justificativa) com auditoria do valor original.
- Agregados pré-calculados por período para o cascateamento N1 → N5 em volumes maiores.
