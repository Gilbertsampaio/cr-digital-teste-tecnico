# Como contribuir

## Branches

| Branch | Papel |
|---|---|
| `develop` | integração contínua: todo card entra aqui por PR |
| `homolog` | homologação: recebe `develop` por PR quando um conjunto de cards está pronto |
| `main` | produção: recebe `homolog` por PR depois de homologado |

Branch de trabalho: `tipo/<numero-do-card>-descricao-curta`, criada a partir de `develop`.
Ex.: `feat/4-listagem-reunioes`, `perf/2-indices-banco`, `docs/14-decisoes`.

## Fluxo de um card

1. **Card**: cada atividade é uma issue com descrição e critérios de aceite, no quadro do GitHub Projects.
2. **Branch** a partir de `develop`.
3. **Commits pequenos** no padrão abaixo, sempre com o número do card.
4. **PR para `develop`** usando o template (`Closes #N`, como foi testado, impacto em desempenho).
5. **CI verde**: lint, tipos, testes unitários e e2e com PostgreSQL.
6. **Revisão** pelo agente [`revisor-codigo`](.claude/agents/revisor-codigo.md), publicada no PR, com cada
   achado classificado:
   - `bloqueante`: corrigido no próprio PR com `fix(review): … (#N)`;
   - `sugestão`: decidida pelo responsável do projeto; a decisão fica registrada em comentário no PR;
   - `detalhe`: aplicado ou descartado com justificativa.
7. **Merge** em `develop` com merge commit (os commits do card ficam no histórico) e o card vai para "Done".

## Padrão de commits

[Conventional Commits](https://www.conventionalcommits.org/pt-br/) em português, com o card no fim:

```
tipo(escopo): descrição no imperativo, em minúsculas (#card)
```

| Tipo | Uso |
|---|---|
| `feat` | funcionalidade nova |
| `fix` | correção de bug (`fix(review)` para ajustes pedidos na revisão) |
| `perf` | melhoria de desempenho |
| `refactor` | mudança interna sem alterar comportamento |
| `test` | testes |
| `docs` | documentação |
| `build` / `ci` | dependências, build e pipeline |
| `chore` | manutenção |

Escopos usados: `monorepo`, `banco`, `regras`, `reunioes`, `resumo`, `dashboard`, `piaps`, `escalonamentos`,
`api`, `painel`, `e2e`, `bench`, `ci`, `docs`.

Exemplos:

```
feat(reunioes): lista reuniões com agregados em consulta única (#4)
perf(banco): cria índices por reuniao_id e planta/período (#2)
test(regras): cobre limites do semáforo do OEE (#3)
fix(review): valida plantaId acima do limite de INTEGER (#9)
```

## Convenções de código

- Nomes em português (funções, variáveis, arquivos), alinhados ao domínio do CR Digital.
- Backend: um módulo Nest por funcionalidade (`controller`, `service`, `repositorio`, `spec`), arquivos em kebab-case.
  Regra de negócio fica em função pura com teste; SQL só no repositório, sempre parametrizado.
- Backend: todo parâmetro de construtor injetado usa `@Inject(Classe)` explícito. O `tsx` (usado no
  `start:dev`) e o Vitest compilam com esbuild, que não emite `design:paramtypes`; sem o `@Inject` a
  dependência chega `undefined` em desenvolvimento, mesmo funcionando no build com `tsc`.
- Painel: componentes reaproveitáveis em `src/componentes`; hooks e funções em arquivos próprios
  (`useAlgo.ts`), nunca no arquivo do componente; mapas de status em `src/status.ts`, formatações em `src/formato.ts`.
- Nunca dois arquivos na mesma pasta cujo nome só muda na caixa (`npm run verificar:nomes`).
