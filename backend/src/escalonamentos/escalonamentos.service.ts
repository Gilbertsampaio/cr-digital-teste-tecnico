import { Inject, Injectable } from '@nestjs/common';
import { paginar } from '../common/paginacao.js';
import { classificarMovimento } from '../common/regras-negocio.js';
import {
  EscalonamentosRepositorio,
  type FiltroEscalonamentos,
  type LinhaTrilha,
} from './escalonamentos.repositorio.js';

export function mapearTrilha(e: LinhaTrilha) {
  return {
    id: e.id,
    piap_id: e.piap_id,
    nivel_origem: e.nivel_origem ?? '',
    nivel_destino: e.nivel_destino ?? '',
    tipo_movimento: classificarMovimento(e.nivel_origem, e.nivel_destino),
    campo_escalonado_id: e.campo_escalonado_id,
    escalonamento_anterior:
      e.anterior_id !== null
        ? { id: e.anterior_id, nivel_origem: e.anterior_nivel_origem, nivel_destino: e.anterior_nivel_destino }
        : null,
    profundidade_cadeia: e.profundidade ?? 1,
    motivo: e.motivo ?? '',
    criado_em: e.criado_em ?? '',
    piap_resumo: e.piap_existe
      ? { problema: e.piap_problema, status: e.piap_status, planta_id: e.piap_planta_id ?? 0 }
      : null,
  };
}

export type ItemTrilha = ReturnType<typeof mapearTrilha>;

@Injectable()
export class EscalonamentosService {
  constructor(
    @Inject(EscalonamentosRepositorio)
    private readonly repo: Pick<EscalonamentosRepositorio, keyof EscalonamentosRepositorio>,
  ) {}

  async listar(filtro: FiltroEscalonamentos) {
    const linhas = await this.repo.listar(filtro);
    return paginar(linhas.map(mapearTrilha), filtro.limite);
  }
}
