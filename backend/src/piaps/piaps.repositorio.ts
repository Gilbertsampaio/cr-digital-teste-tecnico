import { Inject, Injectable } from '@nestjs/common';
import { BancoService, type ExecutorSql } from '../banco/banco.service.js';
import type { LinhaComentario, LinhaEscalonamento } from '../reunioes/reunioes.repositorio.js';

export interface LinhaPiap {
  id: number;
  planta_id: number | null;
  reuniao_id: number | null;
  criado_por: number | null;
  autor_existe: boolean;
  autor_nome: string | null;
  autor_cargo: string | null;
  problema: string | null;
  impacto: string | null;
  acao_imediata: string | null;
  top3: boolean | null;
  go_and_see: boolean | null;
  suporte_solicitado: boolean | null;
  status: string | null;
  criado_em: string | null;
}

export interface FiltroPiaps {
  status?: string;
  top3?: boolean;
  plantaId?: number;
  cursor: number;
  limite: number;
}

// Três consultas por página (PIAPS + escalonamentos em lote + comentários recentes em lote),
// contra 1 + N × (3 + comentários) do legado.
@Injectable()
export class PiapsRepositorio {
  constructor(@Inject(BancoService) private readonly banco: ExecutorSql) {}

  listar(f: FiltroPiaps): Promise<LinhaPiap[]> {
    const params: unknown[] = [f.cursor, f.limite + 1]; // +1: detecta se há próxima página
    const condicoes = ['p.id > $1'];
    if (f.status !== undefined) {
      params.push(f.status);
      condicoes.push(`UPPER(p.status) = $${params.length}`);
    }
    if (f.top3 !== undefined) {
      params.push(f.top3);
      condicoes.push(`p.top3 = $${params.length}`);
    }
    if (f.plantaId !== undefined) {
      params.push(f.plantaId);
      condicoes.push(`p.planta_id = $${params.length}`);
    }
    return this.banco.query<LinhaPiap>(
      `SELECT p.id, p.planta_id, p.reuniao_id, p.criado_por,
              (pe.id IS NOT NULL) AS autor_existe, pe.nome AS autor_nome, pe.cargo AS autor_cargo,
              p.problema, p.impacto, p.acao_imediata, p.top3, p.go_and_see, p.suporte_solicitado,
              p.status, p.criado_em
         FROM piap p
         LEFT JOIN pessoa pe ON pe.id = p.criado_por
        WHERE ${condicoes.join(' AND ')}
        ORDER BY p.id
        LIMIT $2`,
      params,
    );
  }

  escalonamentos(ids: number[]): Promise<LinhaEscalonamento[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.banco.query<LinhaEscalonamento>(
      `SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em
         FROM escalonamento
        WHERE piap_id = ANY($1::bigint[])
        ORDER BY piap_id, id`,
      [ids],
    );
  }

  // LATERAL + LIMIT: para cada PIAP lê só os N comentários mais recentes, direto do índice
  // (entidade_tipo, entidade_id, criado_em DESC), sem ordenar a tabela inteira
  comentariosRecentes(ids: number[], porPiap: number): Promise<LinhaComentario[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.banco.query<LinhaComentario>(
      `SELECT c.id, c.entidade_id, c.pessoa_id, pe.nome AS autor, c.texto, c.criado_em
         FROM UNNEST($1::bigint[]) AS alvo(id)
         CROSS JOIN LATERAL (
              SELECT id, entidade_id, pessoa_id, texto, criado_em
                FROM comentario
               WHERE entidade_tipo = 'PIAP' AND entidade_id = alvo.id
               ORDER BY criado_em DESC, id DESC
               LIMIT $2) c
         LEFT JOIN pessoa pe ON pe.id = c.pessoa_id
        ORDER BY c.entidade_id, c.criado_em DESC, c.id DESC`,
      [ids, porPiap],
    );
  }
}
