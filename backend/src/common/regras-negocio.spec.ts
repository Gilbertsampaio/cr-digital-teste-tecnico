import { describe, expect, it } from 'vitest';
import {
  arredondar,
  avaliarSaudePlanta,
  niveisDoPiap,
  pontuarRiscoPlanta,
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
    expect(resolverMeta({ valor: '7,5', tipo_periodo: 'MES' }, { meta: 8 })).toEqual({
      meta: 7.5,
      tipo_periodo: 'MES',
    });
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
    expect(calcularPrioridadePiap({ ...base, top3: true, suporte_solicitado: true, impacto: 'Parada de linha' })).toBe(
      'P0_IMEDIATA',
    ); // 35 + 25 + 25
  });

  it('escalonamentos e nível alto somam pontos', () => {
    expect(calcularPrioridadePiap({ ...base, totalEscalonamentos: 3, maiorNivelAtingido: 4 })).toBe('P1_ALTA'); // 55
    expect(calcularPrioridadePiap({ ...base, totalEscalonamentos: 1, maiorNivelAtingido: 3 })).toBe('P3_ROTINA'); // 25
    expect(calcularPrioridadePiap({ ...base, totalEscalonamentos: 2, maiorNivelAtingido: 3 })).toBe('P2_MEDIA'); // 35
  });

  it('limites exatos das faixas: 80, 55 e 30 pontos', () => {
    expect(calcularPrioridadePiap({ ...base, top3: true, go_and_see: true, suporte_solicitado: true })).toBe(
      'P0_IMEDIATA',
    ); // 80
    expect(
      calcularPrioridadePiap({ ...base, top3: true, go_and_see: true, totalEscalonamentos: 1, maiorNivelAtingido: 3 }),
    ).toBe('P0_IMEDIATA'); // 80
    expect(calcularPrioridadePiap({ ...base, top3: true, go_and_see: true, impacto: 'perda' })).toBe('P1_ALTA'); // 65
    expect(calcularPrioridadePiap({ ...base, top3: true, totalEscalonamentos: 2 })).toBe('P1_ALTA'); // 55
    expect(calcularPrioridadePiap({ ...base, suporte_solicitado: true, totalEscalonamentos: 2 })).toBe('P2_MEDIA'); // 45
    expect(calcularPrioridadePiap({ ...base, go_and_see: true, totalEscalonamentos: 1 })).toBe('P2_MEDIA'); // 30
    expect(calcularPrioridadePiap({ ...base, suporte_solicitado: true })).toBe('P3_ROTINA'); // 25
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

  it('tendencia em branco cai para trend e, sem as duas, deriva do OEE', () => {
    expect(resolverTendencia({ tendencia: '   ', trend: 'QUEDA' }, 80, 80)).toBe('QUEDA');
    expect(resolverTendencia({ tendencia: '' }, 90, 80)).toBe('MELHORA');
  });

  it('limiar de 0,5 p.p. é exclusivo', () => {
    expect(resolverTendencia(null, 80.5, 80)).toBe('ESTAVEL');
    expect(resolverTendencia(null, 80.51, 80)).toBe('MELHORA');
    expect(resolverTendencia(null, 79.5, 80)).toBe('ESTAVEL');
    expect(resolverTendencia(null, 79.49, 80)).toBe('QUEDA');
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

  // Cada componente isolado sobre a planta estável (risco 0): valor exatamente no limite e logo depois
  it.each([
    ['OEE 90 (comparação <)', { mediaOee: 90 }, 0],
    ['OEE 89,99', { mediaOee: 89.99 }, 5],
    ['OEE 85', { mediaOee: 85 }, 5],
    ['OEE 84,99', { mediaOee: 84.99 }, 20],
    ['OEE 75', { mediaOee: 75 }, 20],
    ['OEE 74,99', { mediaOee: 74.99 }, 40],
    ['Delay 5 (comparação >)', { mediaDelay: 5 }, 0],
    ['Delay 5,01', { mediaDelay: 5.01 }, 10],
    ['Delay 8', { mediaDelay: 8 }, 10],
    ['Delay 8,01', { mediaDelay: 8.01 }, 20],
    ['Speed Loss 3,5', { mediaSpeedLoss: 3.5 }, 0],
    ['Speed Loss 3,51', { mediaSpeedLoss: 3.51 }, 7],
    ['Speed Loss 6', { mediaSpeedLoss: 6 }, 7],
    ['Speed Loss 6,01', { mediaSpeedLoss: 6.01 }, 15],
    ['Waste 2', { mediaWaste: 2 }, 0],
    ['Waste 2,01', { mediaWaste: 2.01 }, 8],
    ['Waste 4', { mediaWaste: 4 }, 8],
    ['Waste 4,01', { mediaWaste: 4.01 }, 15],
    ['1 vermelho', { qtdVermelhos: 1 }, 0],
    ['2 vermelhos', { qtdVermelhos: 2 }, 12],
    ['3 vermelhos', { qtdVermelhos: 3 }, 12],
    ['4 vermelhos', { qtdVermelhos: 4 }, 25],
    ['5 amarelos', { qtdAmarelos: 5 }, 0],
    ['6 amarelos', { qtdAmarelos: 6 }, 10],
    ['2 overrides', { qtdOverrides: 2 }, 0],
    ['3 overrides', { qtdOverrides: 3 }, 10],
  ])('%s soma %i pontos', (_rotulo, ajuste, pontos) => {
    expect(pontuarRiscoPlanta({ ...estavel, ...ajuste })).toBe(pontos);
  });

  it.each([
    ['7 pontos fica em N1', { mediaSpeedLoss: 3.51 }, 7, 'ESTAVEL_N1'],
    ['15 pontos exatos vai para N2', { mediaSpeedLoss: 6.01 }, 15, 'OBSERVACAO_N2'],
    ['27 pontos fica em N2', { mediaOee: 80, mediaSpeedLoss: 3.51 }, 27, 'OBSERVACAO_N2'],
    ['35 pontos exatos vai para N3', { mediaOee: 80, mediaSpeedLoss: 6.01 }, 35, 'ATENCAO_REVISAR_N3'],
    ['55 pontos fica em N3', { mediaOee: 74.99, mediaSpeedLoss: 3.51, mediaWaste: 2.01 }, 55, 'ATENCAO_REVISAR_N3'],
    ['60 pontos exatos vai para N4', { mediaOee: 74.99, mediaDelay: 8.01 }, 60, 'CRITICO_ESCALONAR_N4'],
  ])('faixa: %s', (_rotulo, ajuste, pontos, esperado) => {
    const entrada = { ...estavel, ...ajuste };
    expect(pontuarRiscoPlanta(entrada)).toBe(pontos);
    expect(avaliarSaudePlanta(entrada)).toBe(esperado);
  });
});

describe('arredondar', () => {
  it('arredonda para 2 casas por padrão', () => {
    expect(arredondar(76.8333)).toBe(76.83);
    expect(arredondar(1.005, 1)).toBe(1);
  });
});

describe('niveisDoPiap', () => {
  it('sem escalonamentos o PIAP está em N1', () => {
    expect(niveisDoPiap([])).toEqual({ maior: 1, atual: 1 });
  });

  it('destino nulo conta como N2, como no legado', () => {
    expect(niveisDoPiap([null])).toEqual({ maior: 2, atual: 2 });
  });

  it('após uma devolução, atual é o último destino e maior continua sendo o pico', () => {
    expect(niveisDoPiap(['N2', 'N4', 'N2'])).toEqual({ maior: 4, atual: 2 });
  });
});
