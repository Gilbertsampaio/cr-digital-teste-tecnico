// Formatações de exibição usadas em todas as telas (datas, durações, números)

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// "2026-10-22" -> "22/10/2026" (a API devolve datas sem fuso: nada de new Date() para não deslocar o dia)
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [ano, mes, dia] = iso.slice(0, 10).split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}

// "2026-10-22" -> "22 out"
export function formatarDataCurta(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [, mes, dia] = iso.slice(0, 10).split('-');
  const nomeMes = MESES[Number(mes) - 1];
  return dia && nomeMes ? `${Number(dia)} ${nomeMes}` : iso;
}

// "2026-10-22 15:00:00" -> "22/10/2026 15:00"
export function formatarDataHora(texto: string | null | undefined): string {
  if (!texto) return '—';
  const [data, hora] = texto.split(' ');
  return hora ? `${formatarData(data)} ${hora.slice(0, 5)}` : formatarData(data);
}

// "2026-10-22 15:00:00" -> "15:00"
export function formatarHora(texto: string | null | undefined): string {
  if (!texto) return '—';
  return texto.split(' ')[1]?.slice(0, 5) ?? '—';
}

// 1072 -> "17min 52s"; 3725 -> "1h 02min"
export function formatarDuracao(segundos: number | null | undefined): string {
  if (segundos === null || segundos === undefined || segundos <= 0) return '—';
  const h = Math.floor(segundos / 3600);
  const min = Math.floor((segundos % 3600) / 60);
  const s = Math.round(segundos % 60);
  if (h > 0) return `${h}h ${String(min).padStart(2, '0')}min`;
  if (min > 0) return s > 0 ? `${min}min ${String(s).padStart(2, '0')}s` : `${min}min`;
  return `${s}s`;
}

export function formatarNumero(valor: number | null | undefined, casas = 2): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—';
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

export function formatarPercentual(valor: number | null | undefined, casas = 1): string {
  return valor === null || valor === undefined ? '—' : `${formatarNumero(valor, casas)}%`;
}

// Parte de um todo em porcentagem inteira (ex.: presença 3 de 4 -> "75%")
export function proporcao(parte: number, todo: number): string {
  if (todo <= 0) return '—';
  return `${Math.round((parte / todo) * 100)}%`;
}

// 1 -> "1 presente"; 3 -> "3 presentes"
export function plural(quantidade: number, singular: string, pluralForma = `${singular}s`): string {
  return `${quantidade} ${quantidade === 1 ? singular : pluralForma}`;
}
