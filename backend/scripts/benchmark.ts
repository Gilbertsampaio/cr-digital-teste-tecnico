// Benchmark de latência e número de consultas SQL por rota, comparando a API nova com o legado.
//
//   NOVA_URL=http://localhost:3400 LEGADO_URL=http://localhost:3300 npm run bench
//
// Variáveis: REQUISICOES (padrão 30 por rota), CONCORRENCIA (padrão 4), AQUECIMENTO (padrão 3),
// SAIDA_MD (arquivo opcional para gravar a tabela em Markdown, usado no resumo do CI).
// Se LEGADO_URL não for informado ou não responder, mede só a API nova.
import { writeFile } from 'node:fs/promises';

interface Alvo {
  nome: string;
  url: string;
}

interface Medicao {
  rota: string;
  alvo: string;
  ok: number;
  falhas: number;
  p50: number;
  p95: number;
  media: number;
  consultas: number | null;
}

const ROTAS = [
  '/health',
  '/api/reunioes',
  '/api/reunioes?plantaId=3&nivel=N1',
  '/api/reunioes/2/resumo',
  '/api/dashboard/1',
  '/api/piaps',
  '/api/escalonamentos',
];

const REQUISICOES = Number(process.env.REQUISICOES ?? 30);
const CONCORRENCIA = Number(process.env.CONCORRENCIA ?? 4);
const AQUECIMENTO = Number(process.env.AQUECIMENTO ?? 3);

function percentil(ordenados: number[], p: number): number {
  if (ordenados.length === 0) return Number.NaN;
  const i = Math.min(ordenados.length - 1, Math.ceil((p / 100) * ordenados.length) - 1);
  return ordenados[Math.max(0, i)]!;
}

async function chamar(url: string): Promise<{ ms: number; ok: boolean; consultas: number | null }> {
  const inicio = performance.now();
  try {
    const res = await fetch(url);
    // O /health do legado não informa consultas por requisição: a coluna sai "—"
    const corpo = (await res.json().catch(() => null)) as { consultas_sql?: number } | null;
    return { ms: performance.now() - inicio, ok: res.ok, consultas: corpo?.consultas_sql ?? null };
  } catch {
    return { ms: performance.now() - inicio, ok: false, consultas: null };
  }
}

async function medir(alvo: Alvo, rota: string): Promise<Medicao> {
  const url = alvo.url + rota;
  for (let i = 0; i < AQUECIMENTO; i++) await chamar(url);

  const tempos: number[] = [];
  let falhas = 0;
  let consultas: number | null = null;
  let restantes = REQUISICOES;
  await Promise.all(
    Array.from({ length: CONCORRENCIA }, async () => {
      while (restantes > 0) {
        restantes--;
        const r = await chamar(url);
        if (!r.ok) falhas++;
        else tempos.push(r.ms);
        consultas ??= r.consultas;
      }
    }),
  );
  tempos.sort((a, b) => a - b);
  return {
    rota,
    alvo: alvo.nome,
    ok: tempos.length,
    falhas,
    p50: percentil(tempos, 50),
    p95: percentil(tempos, 95),
    media: tempos.reduce((s, t) => s + t, 0) / (tempos.length || 1),
    consultas,
  };
}

async function disponivel(alvo: Alvo): Promise<boolean> {
  return (await chamar(`${alvo.url}/health`)).ok;
}

const fmt = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : '—');

async function principal() {
  const alvos: Alvo[] = [{ nome: 'nova', url: process.env.NOVA_URL ?? 'http://localhost:3400' }];
  if (process.env.LEGADO_URL) alvos.push({ nome: 'legado', url: process.env.LEGADO_URL });

  const ativos: Alvo[] = [];
  for (const alvo of alvos) {
    if (await disponivel(alvo)) ativos.push(alvo);
    else console.warn(`Aviso: ${alvo.nome} (${alvo.url}) não respondeu ao /health e ficou de fora.`);
  }
  if (ativos.length === 0) throw new Error('Nenhuma API disponível para medir.');

  const medicoes: Medicao[] = [];
  for (const rota of ROTAS) {
    for (const alvo of ativos) {
      const m = await medir(alvo, rota);
      medicoes.push(m);
      console.log(
        `${alvo.nome.padEnd(6)} ${rota.padEnd(38)} p50=${fmt(m.p50)}ms p95=${fmt(m.p95)}ms sql=${m.consultas ?? '—'} falhas=${m.falhas}/${REQUISICOES}`,
      );
    }
  }

  const comLegado = ativos.some((a) => a.nome === 'legado');
  const linhas = [
    `Requisições por rota: ${REQUISICOES} (concorrência ${CONCORRENCIA}, aquecimento ${AQUECIMENTO})`,
    '',
    comLegado
      ? '| Rota | SQL legado | SQL nova | p50 legado (ms) | p50 nova (ms) | p95 legado (ms) | p95 nova (ms) | Ganho p50 | Falhas legado | Falhas nova |'
      : '| Rota | SQL | p50 (ms) | p95 (ms) | média (ms) | Falhas |',
    comLegado ? '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|' : '|---|---:|---:|---:|---:|---:|',
  ];
  for (const rota of ROTAS) {
    const nova = medicoes.find((m) => m.rota === rota && m.alvo === 'nova')!;
    const legado = medicoes.find((m) => m.rota === rota && m.alvo === 'legado');
    if (comLegado && legado) {
      const ganho = legado.p50 / nova.p50;
      linhas.push(
        `| \`${rota}\` | ${legado.consultas ?? '—'} | ${nova.consultas ?? '—'} | ${fmt(legado.p50)} | ${fmt(nova.p50)} | ${fmt(legado.p95)} | ${fmt(nova.p95)} | ${Number.isFinite(ganho) ? `${ganho.toFixed(1)}×` : '—'} | ${legado.falhas} | ${nova.falhas} |`,
      );
    } else {
      linhas.push(
        `| \`${rota}\` | ${nova.consultas ?? '—'} | ${fmt(nova.p50)} | ${fmt(nova.p95)} | ${fmt(nova.media)} | ${nova.falhas} |`,
      );
    }
  }
  const tabela = linhas.join('\n');
  console.log(`\n${tabela}\n`);
  if (process.env.SAIDA_MD) await writeFile(process.env.SAIDA_MD, `${tabela}\n`, { flag: 'a' });
  // Latência só vale se a API nova respondeu tudo: qualquer falha dela reprova o benchmark (e o job do CI)
  const falhasNova = medicoes.filter((m) => m.alvo === 'nova').reduce((s, m) => s + m.falhas, 0);
  if (falhasNova > 0) {
    console.error(`A API nova falhou em ${falhasNova} requisições: os tempos acima não contam essas chamadas.`);
    process.exitCode = 1;
  }
}

await principal();
