import { describe, expect, it, vi } from 'vitest';
import { NaoEncontrado } from '../common/erros.js';
import type { Indicador } from '../referencias/referencias.service.js';
import type { LinhaReuniao, LinhaReuniaoLista, ReunioesRepositorio } from './reunioes.repositorio.js';
import { ReunioesService, formatarNomePlanta, mapearReuniaoLista } from './reunioes.service.js';

const INDICADORES = new Map<number, Indicador>([
  [1, { id: 1, nome: 'Delay', unidade: '%', meta: 8, limite_verde: 4, limite_amarelo: 8, ativo: true }],
  [4, { id: 4, nome: 'OEE', unidade: '%', meta: 85, limite_verde: 85, limite_amarelo: 75, ativo: true }],
]);

const REUNIAO: LinhaReuniao = {
  id: 10,
  planta_id: 2,
  nivel: 'N2',
  data_reuniao: '2026-10-22',
  dia_semana: 'quinta-feira',
  inicio: '2026-10-22 15:00:00',
  fim: '2026-10-22 15:45:00',
  status: 'CONCLUIDA',
  campo_timer_segundos: 1072,
  resumo_texto: 'Síntese',
  planta_nome: 'Unidade Beta',
  planta_codigo: 'PL-02',
};

type Repo = Pick<ReunioesRepositorio, keyof ReunioesRepositorio>;

function montar(sobrescrever: Partial<Repo> = {}) {
  const repo: Repo = {
    listar: vi.fn().mockResolvedValue([]),
    buscar: vi.fn().mockResolvedValue(REUNIAO),
    participantes: vi.fn().mockResolvedValue([
      { pessoa_id: 1, presente: true, papel: 'Facilitador', nome: 'Ana', email: 'a@x', cargo: 'Supervisora' },
      { pessoa_id: 2, presente: false, papel: null, nome: null, email: null, cargo: null },
    ]),
    pilares: vi.fn().mockResolvedValue([
      { pilar_id: 1, timer_segundos: 100, observacao: 'ok', descricao: 'Segurança', ordem: 1 },
      { pilar_id: 9, timer_segundos: null, observacao: null, descricao: null, ordem: null },
    ]),
    indicadores: vi.fn().mockResolvedValue([
      {
        id: 100,
        indicador_id: 4,
        periodo: '2026-10-22',
        real: 90,
        acumulado: 88,
        override_valor: '80',
        origem: 'OVERRIDE_MANUAL',
        tem_meta: true,
        meta_valor: '86',
        meta_tipo_periodo: 'MES',
      },
      {
        id: 101,
        indicador_id: 1,
        periodo: '2026-10-22',
        real: 9,
        acumulado: null,
        override_valor: null,
        origem: null,
        tem_meta: false,
        meta_valor: null,
        meta_tipo_periodo: null,
      },
      {
        id: 102,
        indicador_id: 77,
        periodo: null,
        real: null,
        acumulado: null,
        override_valor: 'inválido',
        origem: null,
        tem_meta: false,
        meta_valor: null,
        meta_tipo_periodo: null,
      },
    ]),
    planos: vi.fn().mockResolvedValue([
      {
        id: 5,
        dono_id: 1,
        dono_existe: true,
        dono_nome: 'Ana',
        dono_cargo: 'Supervisora',
        descricao: 'Trocar rolamento',
        prazo: '2026-11-01',
        status: 'EM_ANDAMENTO',
        semaforo: 'AMARELO',
        concluido: false,
      },
      {
        id: 6,
        dono_id: 999,
        dono_existe: false,
        dono_nome: null,
        dono_cargo: null,
        descricao: null,
        prazo: null,
        status: null,
        semaforo: null,
        concluido: null,
      },
      {
        id: 7,
        dono_id: 1,
        dono_existe: true,
        dono_nome: 'Ana',
        dono_cargo: 'Supervisora',
        descricao: 'Plano cancelado',
        prazo: '2026-11-01',
        status: 'CANCELADO',
        semaforo: 'VERDE',
        concluido: false,
      },
    ]),
    comentariosDosPlanos: vi
      .fn()
      .mockResolvedValue([
        { id: 1, entidade_id: 5, pessoa_id: 1, autor: 'Ana', texto: 'feito', criado_em: '2026-10-23 10:00:00' },
      ]),
    piaps: vi.fn().mockResolvedValue([
      {
        id: 50,
        criado_por: 1,
        problema: 'Vazamento',
        impacto: 'Parada',
        acao_imediata: 'Isolar',
        top3: true,
        go_and_see: null,
        suporte_solicitado: false,
        status: 'ABERTO',
        criado_em: '2026-10-22 08:15:00',
      },
    ]),
    escalonamentosDosPiaps: vi.fn().mockResolvedValue([
      {
        id: 7,
        piap_id: 50,
        nivel_origem: 'N2',
        nivel_destino: 'N3',
        campo_escalonado_id: null,
        motivo: 'x',
        criado_em: null,
      },
      {
        id: 8,
        piap_id: 50,
        nivel_origem: 'N3',
        nivel_destino: 'N4',
        campo_escalonado_id: 7,
        motivo: null,
        criado_em: null,
      },
    ]),
    comentarios: vi
      .fn()
      .mockResolvedValue([
        { id: 3, entidade_id: 10, pessoa_id: null, autor: null, texto: 'ata', criado_em: '2026-10-22 16:00:00' },
      ]),
    ...sobrescrever,
  };
  const refs = { mapaIndicadores: vi.fn().mockResolvedValue(INDICADORES) };
  return { service: new ReunioesService(repo, refs), repo, refs };
}

describe('formatarNomePlanta', () => {
  it('nome (código), com reservas para campos ausentes', () => {
    expect(formatarNomePlanta(2, 'Beta', 'PL-02')).toBe('Beta (PL-02)');
    expect(formatarNomePlanta(2, 'Beta', null)).toBe('Beta (N/A)');
    expect(formatarNomePlanta(9, null, null)).toBe('Unidade #9');
  });
});

describe('mapearReuniaoLista', () => {
  const linha: LinhaReuniaoLista = {
    ...REUNIAO,
    total_participantes: 4,
    total_presentes: 3,
    total_piaps: 1,
    total_planos_abertos: 2,
  };

  it('mantém o contrato do legado e acrescenta status_tempo', () => {
    expect(mapearReuniaoLista(linha)).toEqual({
      id: 10,
      planta_id: 2,
      planta_nome: 'Unidade Beta (PL-02)',
      nivel: 'N2',
      data_reuniao: '2026-10-22',
      dia_semana: 'quinta-feira',
      inicio: '2026-10-22 15:00:00',
      fim: '2026-10-22 15:45:00',
      status: 'CONCLUIDA',
      campo_timer_segundos: 1072,
      resumo_texto: 'Síntese',
      total_participantes: 4,
      total_presentes: 3,
      total_piaps: 1,
      total_planos_abertos: 2,
      status_tempo: 'ACIMA_DO_PREVISTO',
    });
  });

  it('aplica os valores padrão do legado para nulos', () => {
    const item = mapearReuniaoLista({
      ...linha,
      nivel: null,
      status: null,
      inicio: null,
      campo_timer_segundos: null,
      resumo_texto: null,
      planta_nome: null,
      planta_codigo: null,
    });
    expect(item).toMatchObject({
      nivel: 'N1',
      status: 'ABERTA',
      inicio: '',
      campo_timer_segundos: 0,
      resumo_texto: '',
      planta_nome: 'Unidade #2',
      status_tempo: 'SEM_REGISTRO',
    });
  });
});

describe('ReunioesService.listar', () => {
  it('repassa o filtro e pagina pelo id', async () => {
    const linhas = [1, 2, 3].map((id) => ({
      ...REUNIAO,
      id,
      total_participantes: 0,
      total_presentes: 0,
      total_piaps: 0,
      total_planos_abertos: 0,
    }));
    const { service, repo } = montar({ listar: vi.fn().mockResolvedValue(linhas) });
    const filtro = { plantaId: 2, nivel: 'N2' as const, cursor: 0, limite: 2 };
    const pagina = await service.listar(filtro);
    expect(repo.listar).toHaveBeenCalledWith(filtro);
    expect(pagina.total).toBe(2);
    expect(pagina.proximo_cursor).toBe(2);
  });
});

describe('ReunioesService.resumo', () => {
  it('404 quando a reunião não existe, sem consultar os blocos', async () => {
    const { service, repo, refs } = montar({ buscar: vi.fn().mockResolvedValue(undefined) });
    await expect(service.resumo(999)).rejects.toBeInstanceOf(NaoEncontrado);
    const blocos = [
      'participantes',
      'pilares',
      'indicadores',
      'planos',
      'comentariosDosPlanos',
      'piaps',
      'escalonamentosDosPiaps',
      'comentarios',
    ] as const;
    for (const bloco of blocos) expect(repo[bloco]).not.toHaveBeenCalled();
    expect(refs.mapaIndicadores).not.toHaveBeenCalled();
  });

  it('monta todos os blocos da síntese', async () => {
    const { service, repo } = montar();
    const r = await service.resumo(10);

    expect(repo.indicadores).toHaveBeenCalledWith(10, 2);
    expect(r.reuniao).toMatchObject({
      id: 10,
      planta: { nome: 'Unidade Beta', codigo: 'PL-02' },
      status_tempo: 'ACIMA_DO_PREVISTO',
    });
    expect(r.presenca).toEqual({ total: 2, presentes: 1, ausentes: 1 });
    expect(r.participantes[1]).toEqual({
      pessoa_id: 2,
      nome: 'Desconhecido',
      email: null,
      cargo: null,
      presente: false,
      papel: 'PARTICIPANTE',
    });
    expect(r.tempo_total_pilares_segundos).toBe(100);
    expect(r.pilares[1]).toEqual({ pilar_id: 9, descricao: 'Pilar', ordem: 0, timer_segundos: 0, observacao: '' });
  });

  it('indicadores: override prevalece, meta do período e semáforo pela regra única', async () => {
    const { service } = montar();
    const [oee, delay, desconhecido] = (await service.resumo(10)).indicadores;

    expect(oee).toMatchObject({
      nome: 'OEE',
      real: 90,
      override_valor: 80,
      valor_efetivo: 80,
      meta: 86,
      tipo_periodo: 'MES',
      semaforo: 'AMARELO', // no legado este caso saía VERDE (bug do OEE no resumo)
    });
    expect(delay).toMatchObject({
      nome: 'Delay',
      valor_efetivo: 9,
      meta: 8,
      tipo_periodo: 'DIA',
      origem: 'SISTEMA',
      semaforo: 'VERMELHO',
    });
    expect(desconhecido).toMatchObject({
      nome: 'KPI',
      unidade: '%',
      override_valor: null,
      valor_efetivo: 0,
      semaforo: 'VERDE',
    });
  });

  it('planos com dono e comentários; dono inexistente vira null', async () => {
    const { service } = montar();
    const [plano, semDono] = (await service.resumo(10)).planos_acao;
    expect(plano?.dono).toEqual({ id: 1, nome: 'Ana', cargo: 'Supervisora' });
    expect(plano?.comentarios).toEqual([{ id: 1, autor: 'Ana', texto: 'feito', criado_em: '2026-10-23 10:00:00' }]);
    expect(semDono).toMatchObject({ dono: null, concluido: false, comentarios: [], descricao: '' });
  });

  it('em_aberto segue a regra da listagem: cancelado com concluido = false não conta', async () => {
    const { service } = montar();
    const planos = (await service.resumo(10)).planos_acao;
    expect(planos.map((p) => [p.id, p.em_aberto])).toEqual([
      [5, true],
      [6, true],
      [7, false],
    ]);
  });

  it('PIAPS com a cadeia de escalonamentos e comentários da reunião', async () => {
    const { service } = montar();
    const r = await service.resumo(10);
    expect(r.piaps[0]).toMatchObject({ id: 50, top3: true, go_and_see: false });
    expect(r.piaps[0]?.escalonamentos.map((e) => `${e.nivel_origem}->${e.nivel_destino}`)).toEqual([
      'N2->N3',
      'N3->N4',
    ]);
    expect(r.piaps[0]?.escalonamentos[1]?.campo_escalonado_id).toBe(7);
    expect(r.comentarios).toEqual([{ id: 3, autor: 'N/A', texto: 'ata', criado_em: '2026-10-22 16:00:00' }]);
  });

  it('propaga falha do banco (vira 500 no filtro global)', async () => {
    const { service } = montar({ pilares: vi.fn().mockRejectedValue(new Error('timeout')) });
    await expect(service.resumo(10)).rejects.toThrow('timeout');
  });
});
