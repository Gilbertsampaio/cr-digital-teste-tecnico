import { Inject, Injectable } from '@nestjs/common';
import { agruparPor, paginar } from '../common/paginacao.js';
import { calcularPrioridadePiap, ordemNivel, type PrioridadePiap } from '../common/regras-negocio.js';
import type { LinhaComentario, LinhaEscalonamento } from '../reunioes/reunioes.repositorio.js';
import { PiapsRepositorio, type FiltroPiaps, type LinhaPiap } from './piaps.repositorio.js';

export const COMENTARIOS_POR_PIAP = 5;

export function mapearPiap(p: LinhaPiap, escalonamentos: LinhaEscalonamento[], comentarios: LinhaComentario[]) {
  // Nível mais alto que a anomalia já alcançou (começa em N1, como no legado)
  const nivelAtual = escalonamentos.reduce((maior, e) => Math.max(maior, ordemNivel(e.nivel_destino)), 1);
  const prioridade: PrioridadePiap = calcularPrioridadePiap({
    top3: p.top3 === true,
    go_and_see: p.go_and_see === true,
    suporte_solicitado: p.suporte_solicitado === true,
    status: p.status,
    totalEscalonamentos: escalonamentos.length,
    maiorNivelAtingido: nivelAtual,
    impacto: p.impacto,
  });
  return {
    id: p.id,
    planta_id: p.planta_id ?? 0,
    reuniao_id: p.reuniao_id ?? 0,
    criado_por: p.autor_existe ? { id: p.criado_por, nome: p.autor_nome, cargo: p.autor_cargo } : null,
    problema: p.problema ?? '',
    impacto: p.impacto ?? '',
    acao_imediata: p.acao_imediata ?? '',
    top3: p.top3 === true,
    go_and_see: p.go_and_see === true,
    suporte_solicitado: p.suporte_solicitado === true,
    status: p.status ?? '',
    criado_em: p.criado_em ?? '',
    nivel_atual: `N${nivelAtual}`,
    prioridade,
    escalonamentos: escalonamentos.map((e) => ({
      id: e.id,
      nivel_origem: e.nivel_origem ?? 'N1',
      nivel_destino: e.nivel_destino ?? 'N2',
      campo_escalonado_id: e.campo_escalonado_id,
      motivo: e.motivo ?? '',
      criado_em: e.criado_em ?? '',
    })),
    comentarios: comentarios.map((c) => ({
      id: c.id,
      autor: c.autor ?? 'N/A',
      texto: c.texto,
      criado_em: c.criado_em ?? '',
    })),
  };
}

export type PiapLista = ReturnType<typeof mapearPiap>;

@Injectable()
export class PiapsService {
  constructor(@Inject(PiapsRepositorio) private readonly repo: Pick<PiapsRepositorio, keyof PiapsRepositorio>) {}

  async listar(filtro: FiltroPiaps) {
    // Corta a linha extra (indicador de próxima página) antes de buscar os relacionamentos
    const { itens: piaps, ...pagina } = paginar(await this.repo.listar(filtro), filtro.limite);
    const ids = piaps.map((p) => p.id);
    const [escalonamentos, comentarios] = await Promise.all([
      this.repo.escalonamentos(ids),
      this.repo.comentariosRecentes(ids, COMENTARIOS_POR_PIAP),
    ]);
    const escPorPiap = agruparPor(escalonamentos, (e) => e.piap_id);
    const comPorPiap = agruparPor(comentarios, (c) => c.entidade_id);
    return {
      ...pagina,
      itens: piaps.map((p) => mapearPiap(p, escPorPiap.get(p.id) ?? [], comPorPiap.get(p.id) ?? [])),
    };
  }
}
