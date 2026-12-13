-- Índices de apoio às consultas da nova API (idempotente: pode rodar quantas vezes quiser).
-- O esquema legado só tinha chaves primárias: toda busca por reuniao_id, piap_id, planta_id etc.
-- era uma varredura sequencial da tabela inteira.

-- Listagem de reuniões com filtros (keyset por id)
CREATE INDEX IF NOT EXISTS ix_reuniao_planta_nivel_id ON reuniao (planta_id, nivel, id);
CREATE INDEX IF NOT EXISTS ix_reuniao_nivel_id        ON reuniao (nivel, id);

-- Agregados e blocos do resumo por reunião
-- (reuniao_usuario e reuniao_pilar já são cobertos pela PK (reuniao_id, ...))
CREATE INDEX IF NOT EXISTS ix_piap_reuniao            ON piap (reuniao_id);
CREATE INDEX IF NOT EXISTS ix_plano_acao_reuniao      ON plano_acao (reuniao_id);
CREATE INDEX IF NOT EXISTS ix_indicador_valor_reuniao ON indicador_valor (reuniao_id);

-- Dashboard: últimos snapshots da planta, medições e metas do período
CREATE INDEX IF NOT EXISTS ix_snapshot_planta_periodo        ON dashboard_snapshot (planta_id, periodo DESC, id DESC);
CREATE INDEX IF NOT EXISTS ix_indicador_valor_planta_periodo ON indicador_valor (planta_id, periodo, id);
CREATE INDEX IF NOT EXISTS ix_meta_planta_periodo_indicador  ON meta_indicador (planta_id, periodo, indicador_id, id);

-- PIAPS: filtro por planta. Status não tem índice: cada status cobre 20% a 35% da tabela e o
-- planejador prefere a varredura pela chave primária (conferido com EXPLAIN na revisão do card #2).
CREATE INDEX IF NOT EXISTS ix_piap_planta_id ON piap (planta_id, id);

-- Escalonamentos por PIAP (cadeia) e filtros de nível
CREATE INDEX IF NOT EXISTS ix_escalonamento_piap        ON escalonamento (piap_id, id);
CREATE INDEX IF NOT EXISTS ix_escalonamento_origem_id   ON escalonamento (nivel_origem, id);
CREATE INDEX IF NOT EXISTS ix_escalonamento_destino_id  ON escalonamento (nivel_destino, id);

-- Comentários polimórficos (REUNIAO / PLANO / PIAP), já na ordem dos "mais recentes"
CREATE INDEX IF NOT EXISTS ix_comentario_entidade ON comentario (entidade_tipo, entidade_id, criado_em DESC, id DESC);

-- Atualiza as estatísticas do planejador nas tabelas consultadas
ANALYZE reuniao, reuniao_usuario, reuniao_pilar, piap, plano_acao, indicador_valor, meta_indicador,
        dashboard_snapshot, escalonamento, comentario, pessoa, planta, pilar, indicador;
