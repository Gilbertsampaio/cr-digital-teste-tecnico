/**
 * Regras de negócio puras do CR Digital (sem I/O). Toda regra aqui é coberta por
 * testes unitários em regras-negocio.spec.ts. Onde o comportamento difere do legado,
 * o comentário da função diz o que mudou e por quê (resumo no DECISOES.md).
 */

export const NIVEIS = ['N1', 'N2', 'N3', 'N4', 'N5'] as const;
export type Nivel = (typeof NIVEIS)[number];

export type Semaforo = 'VERDE' | 'AMARELO' | 'VERMELHO';

export interface DefinicaoIndicador {
  id: number;
  nome: string;
  unidade: string | null;
  meta: number | null;
  limite_verde: number | null;
  limite_amarelo: number | null;
}

/**
 * Converte texto numérico aceitando ponto ou vírgula decimal ("4.49" ou "4,49").
 * Corrige o legado: lá o primeiro TryParse usa InvariantCulture com NumberStyles.Any, que trata a
 * vírgula como separador de milhar, então "4,49" virava 449. Números com milhar ("1,234.5") viram null.
 */
export function converterNumeroFlexivel(texto: string | number | null | undefined): number | null {
  if (texto === null || texto === undefined) return null;
  if (typeof texto === 'number') return Number.isFinite(texto) ? texto : null;
  const limpo = texto.trim();
  if (limpo === '') return null;
  const normalizado = limpo.includes(',') && !limpo.includes('.') ? limpo.replace(',', '.') : limpo;
  if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(normalizado)) return null;
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}

/**
 * Indicadores em que "maior é melhor". Hoje apenas o OEE; os demais (Delay,
 * Speed Loss, Waste) são perdas, logo "menor é melhor".
 */
export function indicadorMaiorMelhor(nomeIndicador: string): boolean {
  return nomeIndicador.trim().toUpperCase() === 'OEE';
}

/**
 * Semáforo de um KPI a partir dos limites cadastrados em `indicador`.
 *  - Maior é melhor (OEE):  valor >= limite_verde -> VERDE; >= limite_amarelo -> AMARELO; senão VERMELHO.
 *  - Menor é melhor:        valor <= limite_verde -> VERDE; <= limite_amarelo -> AMARELO; senão VERMELHO.
 *
 * Regra única usada pelo dashboard e pelo resumo da reunião. No legado o resumo
 * tinha uma variante com a lógica do OEE invertida (valores entre 75 e 85 saíam VERDE).
 */
export function calcularSemaforo(
  valor: number,
  def: Pick<DefinicaoIndicador, 'nome' | 'limite_verde' | 'limite_amarelo'>,
): Semaforo {
  const verde = def.limite_verde ?? 0;
  const amarelo = def.limite_amarelo ?? 0;
  if (indicadorMaiorMelhor(def.nome)) {
    if (valor >= verde) return 'VERDE';
    if (valor >= amarelo) return 'AMARELO';
    return 'VERMELHO';
  }
  if (valor <= verde) return 'VERDE';
  if (valor <= amarelo) return 'AMARELO';
  return 'VERMELHO';
}

/** Override de contingência prevalece sobre o realizado quando é numérico. */
export function valorEfetivo(real: number, overrideNumerico: number | null): number {
  return overrideNumerico ?? real;
}

/**
 * Meta do período: usa `meta_indicador.valor` quando numérico; caso contrário,
 * a meta padrão do cadastro do indicador.
 */
export function resolverMeta(
  metaPeriodo: { valor: string | null; tipo_periodo: string | null } | undefined,
  def: Pick<DefinicaoIndicador, 'meta'> | undefined,
): { meta: number; tipo_periodo: string } {
  const metaPadrao = def?.meta ?? 0;
  if (!metaPeriodo) return { meta: metaPadrao, tipo_periodo: 'DIA' };
  const convertida = converterNumeroFlexivel(metaPeriodo.valor);
  const tipo = metaPeriodo.tipo_periodo && metaPeriodo.tipo_periodo.trim() !== '' ? metaPeriodo.tipo_periodo : 'DIA';
  return { meta: convertida ?? metaPadrao, tipo_periodo: tipo };
}

export function normalizarNivel(nivel: string | null | undefined): Nivel | null {
  if (!nivel) return null;
  const limpo = nivel.trim().toUpperCase();
  return (NIVEIS as readonly string[]).includes(limpo) ? (limpo as Nivel) : null;
}

export function ordemNivel(nivel: string | null | undefined): number {
  const n = normalizarNivel(nivel);
  return n ? Number(n.slice(1)) : 0;
}

/**
 * Níveis de um PIAP a partir dos destinos dos seus escalonamentos em ordem de id.
 * Destino nulo conta como N2 (padrão do legado). `maior` é o nível mais alto já alcançado (pesa na
 * prioridade); `atual` é o destino do último escalonamento (pode ser menor após uma devolução).
 * Sem escalonamentos, o PIAP está em N1.
 */
export function niveisDoPiap(destinos: (string | null)[]): { maior: number; atual: number } {
  const ordens = destinos.map((d) => ordemNivel(d ?? 'N2'));
  return { maior: Math.max(1, ...ordens), atual: ordens.at(-1) ?? 1 };
}

/** Tempo previsto (segundos) do ritual por nível hierárquico. */
export function tempoEsperadoPorNivel(nivel: string | null | undefined): number {
  switch (normalizarNivel(nivel)) {
    case 'N1':
      return 600;
    case 'N2':
      return 900;
    case 'N3':
      return 1200;
    case 'N4':
      return 1800;
    case 'N5':
      return 2400;
    default:
      return 900;
  }
}

export type StatusTempo = 'NO_PRAZO' | 'ACIMA_DO_PREVISTO' | 'ESTOURO_CRITICO' | 'MUITO_CURTA' | 'SEM_REGISTRO';

/**
 * Aderência do cronômetro da reunião ao tempo previsto do nível.
 * Sem cronômetro (nulo ou <= 0) é SEM_REGISTRO; o legado classificava como NO_PRAZO, o que
 * dizia "no prazo" para uma reunião que nem marcou o tempo.
 */
export function classificarStatusTempo(nivel: string | null | undefined, timerSegundos: number): StatusTempo {
  if (!timerSegundos || timerSegundos <= 0) return 'SEM_REGISTRO';
  const meta = tempoEsperadoPorNivel(nivel);
  if (timerSegundos > meta + 300) return 'ESTOURO_CRITICO';
  if (timerSegundos > meta) return 'ACIMA_DO_PREVISTO';
  if (timerSegundos < meta / 3) return 'MUITO_CURTA';
  return 'NO_PRAZO';
}

export type TipoMovimento =
  | 'ESCALONAMENTO_DIRETO'
  | 'ESCALONAMENTO_ACELERADO'
  | 'ESCALONAMENTO_EMERGENCIAL'
  | 'REABERTURA_MESMO_NIVEL'
  | 'DEVOLUCAO_NIVEL_INFERIOR'
  | 'INDEFINIDO';

/** Classifica o salto hierárquico de um escalonamento (N1 -> N5). */
export function classificarMovimento(origem: string | null, destino: string | null): TipoMovimento {
  const o = ordemNivel(origem);
  const d = ordemNivel(destino);
  if (o === 0 || d === 0) return 'INDEFINIDO';
  if (d === o) return 'REABERTURA_MESMO_NIVEL';
  if (d < o) return 'DEVOLUCAO_NIVEL_INFERIOR';
  const salto = d - o;
  if (salto === 1) return 'ESCALONAMENTO_DIRETO';
  if (salto === 2) return 'ESCALONAMENTO_ACELERADO';
  return 'ESCALONAMENTO_EMERGENCIAL';
}

const STATUS_ENCERRADOS = new Set(['FECHADO', 'CONCLUIDO', 'RESOLVIDO']);

export function piapEncerrado(status: string | null | undefined): boolean {
  return STATUS_ENCERRADOS.has((status ?? '').trim().toUpperCase());
}

/** Plano de ação em aberto: não concluído e status diferente de CONCLUIDO/CANCELADO. */
export function planoEmAberto(concluido: boolean | null, status: string | null): boolean {
  if (concluido) return false;
  const s = (status ?? '').trim().toUpperCase();
  return s !== 'CONCLUIDO' && s !== 'CANCELADO';
}

export type PrioridadePiap = 'P0_IMEDIATA' | 'P1_ALTA' | 'P2_MEDIA' | 'P3_ROTINA';

export interface EntradaPrioridadePiap {
  top3: boolean;
  go_and_see: boolean;
  suporte_solicitado: boolean;
  status: string | null;
  totalEscalonamentos: number;
  maiorNivelAtingido: number;
  impacto: string | null;
}

/** Pontuação de prioridade operacional do PIAP (regra herdada do legado). */
export function calcularPrioridadePiap(e: EntradaPrioridadePiap): PrioridadePiap {
  let score = 0;
  if (e.top3) score += 35;
  if (e.go_and_see) score += 20;
  if (e.suporte_solicitado) score += 25;

  if (e.totalEscalonamentos >= 3) score += 30;
  else if (e.totalEscalonamentos === 2) score += 20;
  else if (e.totalEscalonamentos === 1) score += 10;

  if (e.maiorNivelAtingido >= 4) score += 25;
  else if (e.maiorNivelAtingido === 3) score += 15;

  const impacto = (e.impacto ?? '').toUpperCase();
  if (/PARADA|SEGURAN|CRITIC/.test(impacto)) score += 25;
  else if (/VELOCIDADE|PERDA|QUALIDADE/.test(impacto)) score += 10;

  if (piapEncerrado(e.status)) score = Math.trunc(score / 4);

  if (score >= 80) return 'P0_IMEDIATA';
  if (score >= 55) return 'P1_ALTA';
  if (score >= 30) return 'P2_MEDIA';
  return 'P3_ROTINA';
}

export type Tendencia = 'MELHORA' | 'ESTAVEL' | 'QUEDA' | string;

/**
 * Tendência do snapshot: usa `kpi_json.tendencia` ou, se ausente ou em branco, `trend`.
 * Sem nenhuma das duas, deriva comparando o OEE com `oeeAnterior`, que é o OEE do snapshot
 * cronologicamente anterior (período mais antigo), com limiar de 0,5 p.p.
 * Diferenças do legado: ele só derivava quando o kpi_json não era um JSON válido (devolvia ESTAVEL
 * para um objeto sem tendência) e comparava com o snapshot seguinte na ordem DESC, isto é, o mais recente.
 */
export function resolverTendencia(kpiJson: unknown, oeeAtual: number, oeeAnterior: number | null): Tendencia {
  if (kpiJson && typeof kpiJson === 'object' && !Array.isArray(kpiJson)) {
    const obj = kpiJson as Record<string, unknown>;
    for (const chave of ['tendencia', 'trend']) {
      const v = obj[chave];
      if (typeof v === 'string' && v.trim() !== '') return v;
    }
  }
  if (oeeAnterior === null) return 'ESTAVEL';
  if (oeeAtual > oeeAnterior + 0.5) return 'MELHORA';
  if (oeeAtual < oeeAnterior - 0.5) return 'QUEDA';
  return 'ESTAVEL';
}

export type SaudeOperacional = 'CRITICO_ESCALONAR_N4' | 'ATENCAO_REVISAR_N3' | 'OBSERVACAO_N2' | 'ESTAVEL_N1';

export interface EntradaSaudePlanta {
  mediaOee: number;
  mediaDelay: number;
  mediaSpeedLoss: number;
  mediaWaste: number;
  qtdVermelhos: number;
  qtdAmarelos: number;
  qtdOverrides: number;
}

/** Pontuação de risco da planta (mesmos limites e pesos do legado). */
export function pontuarRiscoPlanta(e: EntradaSaudePlanta): number {
  let risco = 0;
  if (e.mediaOee < 75) risco += 40;
  else if (e.mediaOee < 85) risco += 20;
  else if (e.mediaOee < 90) risco += 5;

  if (e.mediaDelay > 8) risco += 20;
  else if (e.mediaDelay > 5) risco += 10;

  if (e.mediaSpeedLoss > 6) risco += 15;
  else if (e.mediaSpeedLoss > 3.5) risco += 7;

  if (e.mediaWaste > 4) risco += 15;
  else if (e.mediaWaste > 2) risco += 8;

  if (e.qtdVermelhos >= 4) risco += 25;
  else if (e.qtdVermelhos >= 2) risco += 12;

  if (e.qtdAmarelos >= 6) risco += 10;
  if (e.qtdOverrides >= 3) risco += 10;
  return risco;
}

/** Classificação de saúde da planta para cascateamento hierárquico (regra herdada do legado). */
export function avaliarSaudePlanta(e: EntradaSaudePlanta): SaudeOperacional {
  const risco = pontuarRiscoPlanta(e);
  if (risco >= 60) return 'CRITICO_ESCALONAR_N4';
  if (risco >= 35) return 'ATENCAO_REVISAR_N3';
  if (risco >= 15) return 'OBSERVACAO_N2';
  return 'ESTAVEL_N1';
}

export function arredondar(valor: number, casas = 2): number {
  const f = 10 ** casas;
  return Math.round(valor * f) / f;
}
