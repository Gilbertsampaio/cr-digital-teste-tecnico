import { Inject, Injectable } from '@nestjs/common';
import { classificarStatusTempo, type StatusTempo } from '../common/regras-negocio.js';
import { paginar, type Pagina } from '../common/paginacao.js';
import { ReunioesRepositorio, type FiltroReunioes, type LinhaReuniaoLista } from './reunioes.repositorio.js';

export interface ReuniaoListaItem {
  id: number;
  planta_id: number;
  planta_nome: string;
  nivel: string;
  data_reuniao: string;
  dia_semana: string;
  inicio: string;
  fim: string;
  status: string;
  campo_timer_segundos: number;
  resumo_texto: string;
  total_participantes: number;
  total_presentes: number;
  total_piaps: number;
  total_planos_abertos: number;
  status_tempo: StatusTempo;
}

export function formatarNomePlanta(plantaId: number, nome: string | null, codigo: string | null): string {
  if (nome === null && codigo === null) return `Unidade #${plantaId}`;
  return `${nome ?? 'Planta'} (${codigo ?? 'N/A'})`;
}

export function mapearReuniaoLista(r: LinhaReuniaoLista): ReuniaoListaItem {
  const plantaId = r.planta_id ?? 0;
  const nivel = r.nivel ?? 'N1';
  const timer = r.campo_timer_segundos ?? 0;
  return {
    id: r.id,
    planta_id: plantaId,
    planta_nome: formatarNomePlanta(plantaId, r.planta_nome, r.planta_codigo),
    nivel,
    data_reuniao: r.data_reuniao ?? '',
    dia_semana: r.dia_semana ?? '',
    inicio: r.inicio ?? '',
    fim: r.fim ?? '',
    status: r.status ?? 'ABERTA',
    campo_timer_segundos: timer,
    resumo_texto: r.resumo_texto ?? '',
    total_participantes: r.total_participantes,
    total_presentes: r.total_presentes,
    total_piaps: r.total_piaps,
    total_planos_abertos: r.total_planos_abertos,
    status_tempo: classificarStatusTempo(nivel, timer),
  };
}

// O repositório entra pelo construtor: nos testes unitários é trocado por uma simulação
@Injectable()
export class ReunioesService {
  constructor(@Inject(ReunioesRepositorio) private readonly repo: Pick<ReunioesRepositorio, 'listar'>) {}

  async listar(filtro: FiltroReunioes): Promise<Pagina<ReuniaoListaItem>> {
    const linhas = await this.repo.listar(filtro);
    return paginar(linhas.map(mapearReuniaoLista), filtro.limite);
  }
}
