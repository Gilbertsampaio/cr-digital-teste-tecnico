#!/usr/bin/env bash
# Carga sem Docker: aplica o esquema, os dados CSV e os índices num PostgreSQL já em execução,
# usando o psql local. Usado no CI e por quem já tem um Postgres na máquina.
#   PGHOST=localhost PGPORT=55432 PGUSER=pgr_dev PGPASSWORD=pgr_dev_password PGDATABASE=pgr_teste ./scripts/carga-psql.sh
# SEM_INDICES=1 pula o sql/indices.sql (útil para medir o legado na base original).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export PGHOST="${PGHOST:-localhost}" PGPORT="${PGPORT:-${PGR_DB_PORT:-55432}}" PGUSER="${PGUSER:-pgr_dev}"
export PGPASSWORD="${PGPASSWORD:-pgr_dev_password}" PGDATABASE="${PGDATABASE:-pgr_teste}"
export PGOPTIONS="${PGOPTIONS:--c client_min_messages=warning}"
PSQL=(psql -v ON_ERROR_STOP=1 -q)

"${PSQL[@]}" < "$ROOT/sql/schema.sql"
"${PSQL[@]}" -c 'TRUNCATE TABLE comentario,escalonamento,piap,plano_acao,dashboard_snapshot,meta_indicador,indicador_valor,reuniao_pilar,reuniao_usuario,reuniao,pilar,indicador,pessoa,planta RESTART IDENTITY CASCADE;'
for spec in 'planta:id,nome,codigo,ativa' 'pessoa:id,nome,email,cargo,planta_id' 'pilar:id,descricao,ordem' \
  'indicador:id,nome,unidade,meta,limite_verde,limite_amarelo' \
  'reuniao:id,planta_id,nivel,data_reuniao,dia_semana,inicio,fim,status,campo_timer_segundos,resumo_texto' \
  'reuniao_usuario:reuniao_id,pessoa_id,presente,papel' 'reuniao_pilar:reuniao_id,pilar_id,timer_segundos,observacao' \
  'indicador_valor:id,planta_id,reuniao_id,indicador_id,periodo,real,acumulado,override_valor,origem,payload' \
  'meta_indicador:id,planta_id,indicador_id,periodo,valor,tipo_periodo' \
  'dashboard_snapshot:id,planta_id,periodo,delay,speed_loss,waste,oee,kpi_json,recalculado' \
  'plano_acao:id,reuniao_id,planta_id,dono_id,descricao,prazo,status,semaforo,concluido' \
  'piap:id,planta_id,reuniao_id,criado_por,problema,impacto,acao_imediata,top3,go_and_see,suporte_solicitado,status,criado_em' \
  'escalonamento:id,piap_id,nivel_origem,nivel_destino,campo_escalonado_id,motivo,criado_em' \
  'comentario:id,entidade_tipo,entidade_id,pessoa_id,texto,criado_em'; do
  tabela=${spec%%:*}; colunas=${spec#*:}
  "${PSQL[@]}" -c "\\copy $tabela($colunas) FROM '$ROOT/sql/dados/$tabela.csv' WITH (FORMAT csv, HEADER true, NULL '')"
done
if [ -z "${SEM_INDICES:-}" ]; then "${PSQL[@]}" < "$ROOT/sql/indices.sql"; fi
echo "Carga concluída em $PGHOST:$PGPORT/$PGDATABASE"
