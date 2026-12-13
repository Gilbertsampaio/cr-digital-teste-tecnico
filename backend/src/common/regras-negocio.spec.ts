import { describe, expect, it } from 'vitest';
import {
  arredondar,
  avaliarSaudePlanta,
  calcularPrioridadePiap,
  calcularSemaforo,
  classificarMovimento,
  classificarStatusTempo,
  converterNumeroFlexivel,
  normalizarNivel,
  ordemNivel,
  piapEncerrado,
  planoEmAberto,
  resolverMeta,
  resolverTendencia,
  tempoEsperadoPorNivel,
  valorEfetivo,
  type EntradaPrioridadePiap,
} from './regras-negocio.js';

// Limites reais da tabela indicador (sql/dados/indicador.csv)
const DELAY = { nome: 'Delay', limite_verde: 4, limite_amarelo: 8 };
const OEE = { nome: 'OEE', limite_verde: 85, limite_amarelo: 75 };

describe('converterNumeroFlexivel', () => {
  it.each([
    ['4.49', 4.49],
    ['4,49', 4.49],
    [' 10 ', 10],
    ['-2.5', -2.5],
    [7, 7],
  ])('converte %j em %d', (entrada, esperado) => {
    expect(converterNumeroFlexivel(entrada)).toBe(esperado);
  });

  it.each([null, undefined, '', '   ', 'abc', '1,234.5', '4..2', Number.NaN])('rejeita %j', (entrada) => {
    expect(converterNumeroFlexivel(entrada as string)).toBeNull();
  });
});

describe('calcularSemaforo', () => {
  it.each([
    [3.9, 'VERDE'],
    [4, 'VERDE'],
    [4.01, 'AMARELO'],
    [8, 'AMARELO'],
    [8.01, 'VERMELHO'],
  ])('Delay (menor é melhor) %d -> %s', (valor, cor) => {
    expect(calcularSemaforo(valor, DELAY)).toBe(cor);
  });

  it.each([
    [90, 'VERDE'],
    [85, 'VERDE'],
    [84.99, 'AMARELO'],
    [75, 'AMARELO'],
    [74.99, 'VERMELHO'],
  ])('OEE (maior é melhor) %d -> %s', (valor, cor) => {
    expect(calcularSemaforo(valor, OEE)).toBe(cor);
  });

  it('corrige o bug do resumo legado: OEE de 80 é AMARELO, não VERDE', () => {
    expect(calcularSemaforo(80, OEE)).toBe('AMARELO');
  });

  it('reconhece OEE sem diferenciar caixa', () => {
    expect(calcularSemaforo(80, { ...OEE, nome: 'oee' })).toBe('AMARELO');
  });

  it('trata limites nulos como zero', () => {
    expect(calcularSemaforo(1, { nome: 'Waste', limite_verde: null, limite_amarelo: null })).toBe('VERMELHO');
  });
});

describe('valorEfetivo e resolverMeta', () => {
  it('override prevalece sobre o realizado', () => {
    expect(valorEfetivo(7.05, 4.49)).toBe(4.49);
    expect(valorEfetivo(7.05, null)).toBe(7.05);
  });

  it('usa a meta do período quando numérica', () => {
    expect(resolverMeta({ valor: '7,5', tipo_periodo: 'MES' }, { meta: 8 })).toEqual({ meta: 7.5, tipo_periodo: 'MES' });
  });

  it('cai na meta do cadastro quando a do período não é numérica', () => {
    expect(resolverMeta({ valor: 'n/d', tipo_periodo: null }, { meta: 8 })).toEqual({ meta: 8, tipo_periodo: 'DIA' });
  });

  it('sem meta do período nem cadastro, meta 0 e tipo DIA', () => {
    expect(resolverMeta(undefined, undefined)).toEqual({ meta: 0, tipo_periodo: 'DIA' });
  });
});

describe('níveis hierárquicos', () => {
  it('normaliza e ordena níveis', () => {
    expect(normalizarNivel(' n3 ')).toBe('N3');
    expect(normalizarNivel('N6')).toBeNull();
    expect(normalizarNivel(null)).toBeNull();
    expect(ordemNivel('N5')).toBe(5);
    expect(ordemNivel('X')).toBe(0);
  });

  it.each([
    ['N1', 600],
    ['N2', 900],
    ['N3', 1200],
    ['N4', 1800],
    ['N5', 2400],
    [null, 900],
  ])('tempo esperado de %s é %d s', (nivel, segundos) => {
    expect(tempoEsperadoPorNivel(nivel)).toBe(segundos);
  });

  it.each([
    ['N1', 'N2', 'ESCALONAMENTO_DIRETO'],
    ['N1', 'N3', 'ESCALONAMENTO_ACELERADO'],
    ['N1', 'N5', 'ESCALONAMENTO_EMERGENCIAL'],
    ['N3', 'N3', 'REABERTURA_MESMO_NIVEL'],
    ['N4', 'N2', 'DEVOLUCAO_NIVEL_INFERIOR'],
    ['N1', null, 'INDEFINIDO'],
  ])('movimento %s -> %s é %s', (origem, destino, tipo) => {
    expect(classificarMovimento(origem, destino)).toBe(tipo);
  });
});

describe('classificarStatusTempo', () => {
  it.each([
    ['N1', 0, 'SEM_REGISTRO'],
    ['N1', 150, 'MUITO_CURTA'],
    ['N1', 600, 'NO_PRAZO'],
    ['N1', 601, 'ACIMA_DO_PREVISTO'],
    ['N1', 900, 'ACIMA_DO_PREVISTO'],
    ['N1', 901, 'ESTOURO_CRITICO'],
    ['N5', 2000, 'NO_PRAZO'],
  ])('%s com %d s -> %s', (nivel, segundos, status) => {
    expect(classificarStatusTempo(nivel, segundos)).toBe(status);
  });
});

describe('status de PIAP e plano', () => {
  it('reconhece PIAP encerrado', () => {
    expect(piapEncerrado('concluido')).toBe(true);
    expect(piapEncerrado('RESOLVIDO')).toBe(true);
    expect(piapEncerrado('EM_TRATATIVA')).toBe(false);
    expect(piapEncerrado(null)).toBe(false);
  });

  it('plano em aberto: não concluído e não cancelado', () => {
    expect(planoEmAberto(false, 'EM_ANDAMENTO')).toBe(true);
    expect(planoEmAberto(null, null)).toBe(true);
    expect(planoEmAberto(true, 'EM_ANDAMENTO')).toBe(false);
    expect(planoEmAberto(false, 'cancelado')).toBe(false);
    expect(planoEmAberto(false, 'CONCLUIDO')).toBe(false);
  });
});

describe('calcularPrioridadePiap', () => {
  const base: EntradaPrioridadePiap = {
    top3: false,
    go_and_see: false,
    suporte_solicitado: false,
    status: 'ABERTO',
    totalEscalonamentos: 0,
    maiorNivelAtingido: 1,
    impacto: null,
  };

  it('sem marcadores é rotina', () => {
    expect(calcularPrioridadePiap(base)).toBe('P3_ROTINA');
  });

  it('top3 + suporte + parada de linha é imediata', () => {
    expect(
      calcularPrioridadePiap({ ...base, top3: true, suporte_solicitado: true, impacto: 'Parada de linha' }),
    ).toBe('P0_IMEDIATA'); // 35 + 25 + 25
  });

  it('escalonamentos e nível alto somam pontos', () => {
    expect(calcularPrioridadePiap({ ...base, totalEscalonamentos: 3, maiorNivelAtingido: 4 })).toBe('P1_ALTA'); // 55
    expect(calcularPrioridadePiap({ ...base, totalEscalonamentos: 1, maiorNivelAtingido: 3 })).toBe('P3_ROTINA'); // 25
    expect(calcularPrioridadePiap({ ...base, totalEscalonamentos: 2, maiorNivelAtingido: 3 })).toBe('P2_MEDIA'); // 35
  });

  it('impacto de perda soma 10', () => {
    expect(calcularPrioridadePiap({ ...base, go_and_see: true, impacto: 'perda de ritmo' })).toBe('P2_MEDIA'); // 30
  });

  it('PIAP encerrado tem a pontuação dividida por 4', () => {
    const critico = { ...base, top3: true, suporte_solicitado: true, impacto: 'risco de segurança' };
    expect(calcularPrioridadePiap(critico)).toBe('P0_IMEDIATA');
    expect(calcularPrioridadePiap({ ...critico, status: 'CONCLUIDO' })).toBe('P3_ROTINA'); // 85 / 4 = 21
  });
});

describe('resolverTendencia', () => {
  it('usa kpi_json.tendencia', () => {
    expect(resolverTendencia({ tendencia: 'MELHORA' }, 80, 90)).toBe('MELHORA');
  });

  it('aceita a chave em inglês trend', () => {
    expect(resolverTendencia({ trend: 'QUEDA' }, 80, 80)).toBe('QUEDA');
  });

  it('sem tendência no JSON, deriva do OEE anterior com limiar de 0,5', () => {
    expect(resolverTendencia({}, 81, 80)).toBe('MELHORA');
    expect(resolverTendencia(null, 79, 80)).toBe('QUEDA');
    expect(resolverTendencia('texto', 80.4, 80)).toBe('ESTAVEL');
    expect(resolverTendencia(undefined, 80, null)).toBe('ESTAVEL');
  });
});

describe('avaliarSaudePlanta', () => {
  const estavel = {
    mediaOee: 92,
    mediaDelay: 3,
    mediaSpeedLoss: 2,
    mediaWaste: 1,
    qtdVermelhos: 0,
    qtdAmarelos: 0,
    qtdOverrides: 0,
  };

  it('planta saudável fica em N1', () => {
    expect(avaliarSaudePlanta(estavel)).toBe('ESTAVEL_N1');
  });

  it('OEE entre 75 e 85 pede observação em N2', () => {
    expect(avaliarSaudePlanta({ ...estavel, mediaOee: 80 })).toBe('OBSERVACAO_N2'); // 20
  });

  it('acumula riscos até revisão em N3', () => {
    expect(avaliarSaudePlanta({ ...estavel, mediaOee: 80, mediaDelay: 6, qtdVermelhos: 2 })).toBe('ATENCAO_REVISAR_N3'); // 42
  });

  it('OEE baixo com muitos vermelhos escala para N4', () => {
    expect(avaliarSaudePlanta({ ...estavel, mediaOee: 70, qtdVermelhos: 4 })).toBe('CRITICO_ESCALONAR_N4'); // 65
  });
});

describe('arredondar', () => {
  it('arredonda para 2 casas por padrão', () => {
    expect(arredondar(76.8333)).toBe(76.83);
    expect(arredondar(1.005, 1)).toBe(1);
  });
});
