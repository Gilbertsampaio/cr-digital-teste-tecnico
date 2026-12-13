import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { carregarConfig } from '../src/config.js';
import { configurarApp, OPCOES_APP } from '../src/configurar-app.js';

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const DATA_HORA = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

// Os testes e2e precisam do PostgreSQL carregado (scripts/carga.sh ou database.sql). Sem banco a suíte
// falha, para nunca ficar verde sem ter testado nada. Pular é opção explícita: E2E_PULAR_SEM_BANCO=1
async function verificarBanco(): Promise<string | null> {
  const { db } = carregarConfig();
  const cliente = new pg.Client({ ...db, connectionTimeoutMillis: 2000 });
  try {
    await cliente.connect();
    await cliente.query('SELECT 1 FROM reuniao LIMIT 1');
    return null;
  } catch (erro) {
    return `PostgreSQL indisponível ou sem carga em ${db.host}:${db.port}/${db.database} (${(erro as Error).message}). Rode scripts/carga.sh ou confira o backend/.env.`;
  } finally {
    await cliente.end().catch(() => undefined);
  }
}

const falhaBanco = await verificarBanco();
const pular = falhaBanco !== null && process.env.E2E_PULAR_SEM_BANCO === '1';
if (pular) console.warn(`${falhaBanco} Testes e2e pulados (E2E_PULAR_SEM_BANCO=1).`);

describe.skipIf(pular)('API CR Digital (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    if (falhaBanco) throw new Error(falhaBanco);
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configurarApp(modulo.createNestApplication({ ...OPCOES_APP, logger: false }));
    await app.init();
    // Aquece o cache de referências para que a contagem de consultas seja a de regime
    await http().get('/api/plantas');
    await http().get('/api/indicadores');
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('GET /health', () => {
    it('200 com o banco no ar', async () => {
      const res = await http().get('/health').expect(200);
      expect(res.body).toMatchObject({ status: 'ok', servico: 'cr-digital-api', banco: 'postgres' });
      // Campos mantidos do legado
      expect(res.body.consultasAcumuladas).toBeGreaterThan(0);
      expect(new Date(res.body.ultimaRequisicaoEm).getTime()).not.toBeNaN();
    });
  });

  describe('GET /api/reunioes', () => {
    it('lista com agregados em uma única consulta', async () => {
      const res = await http().get('/api/reunioes').expect(200);
      expect(res.body.consultas_sql).toBe(1);
      expect(res.body.total).toBe(12);
      expect(res.body.proximo_cursor).toBe(12);
      expect(res.body.itens[0]).toEqual(
        expect.objectContaining({
          id: 1,
          planta_nome: expect.stringMatching(/\(PL-\d{2}\)$/),
          nivel: expect.stringMatching(/^N[1-5]$/),
          data_reuniao: expect.stringMatching(DATA),
          inicio: expect.stringMatching(DATA_HORA),
          total_participantes: expect.any(Number),
          total_presentes: expect.any(Number),
          total_piaps: expect.any(Number),
          total_planos_abertos: expect.any(Number),
        }),
      );
    });

    it('a contagem de consultas não cresce com o tamanho da página', async () => {
      const res = await http().get('/api/reunioes?limit=100').expect(200);
      expect(res.body.total).toBe(100);
      expect(res.body.consultas_sql).toBe(1);
    });

    it('aplica filtros e pagina por cursor sem repetir itens', async () => {
      const p1 = await http().get('/api/reunioes?plantaId=3&nivel=n1&limit=5').expect(200);
      expect(p1.body.itens.length).toBeGreaterThan(0);
      expect(
        p1.body.itens.every((r: { planta_id: number; nivel: string }) => r.planta_id === 3 && r.nivel === 'N1'),
      ).toBe(true);
      const p2 = await http()
        .get(`/api/reunioes?plantaId=3&nivel=N1&limit=5&cursor=${p1.body.proximo_cursor}`)
        .expect(200);
      const ids1 = p1.body.itens.map((r: { id: number }) => r.id);
      const ids2 = p2.body.itens.map((r: { id: number }) => r.id);
      expect(ids2.length).toBeGreaterThan(0);
      expect(Math.min(...ids2)).toBeGreaterThan(Math.max(...ids1));
    });

    it.each([
      ['plantaId=abc', 'plantaId inválido'],
      ['nivel=N9', 'nivel inválido'],
      ['turno=madrugada', 'turno inválido'],
      ['limit=0', 'limit inválido'],
      ['plantaId=1&plantaId=2', 'plantaId inválido'],
    ])('400 para %s', async (qs, erro) => {
      const res = await http().get(`/api/reunioes?${qs}`).expect(400);
      expect(res.body.erro).toBe(erro);
    });
  });

  describe('GET /api/reunioes/:id/resumo', () => {
    it('síntese completa da reunião', async () => {
      const res = await http().get('/api/reunioes/2/resumo').expect(200);
      const r = res.body;
      expect(r.reuniao).toMatchObject({
        id: 2,
        planta: { codigo: expect.any(String) },
        data_reuniao: expect.stringMatching(DATA),
        inicio: expect.stringMatching(DATA_HORA),
        fim: expect.stringMatching(DATA_HORA),
      });
      expect(r.participantes.length).toBe(r.presenca.total);
      const ordens = r.pilares.map((p: { ordem: number }) => p.ordem);
      expect(ordens).toEqual([...ordens].sort((a: number, b: number) => a - b));
      expect(r.tempo_total_pilares_segundos).toBe(
        r.pilares.reduce((s: number, p: { timer_segundos: number }) => s + p.timer_segundos, 0),
      );
      expect(r.indicadores.length).toBeGreaterThan(0);
      for (const i of r.indicadores) {
        expect(i).toEqual(
          expect.objectContaining({
            meta: expect.any(Number),
            semaforo: expect.stringMatching(/^(VERDE|AMARELO|VERMELHO)$/),
          }),
        );
      }
      // em_aberto bate com total_planos_abertos da listagem (reunião 9: um plano cancelado, nenhum aberto)
      const lista = await http().get('/api/reunioes?limit=10').expect(200);
      const nove = await http().get('/api/reunioes/9/resumo').expect(200);
      expect(nove.body.planos_acao.filter((p: { em_aberto: boolean }) => p.em_aberto).length).toBe(
        lista.body.itens.find((i: { id: number }) => i.id === 9).total_planos_abertos,
      );
      expect(r.planos_acao[0]).toMatchObject({
        prazo: expect.stringMatching(DATA),
        dono: { nome: expect.any(String) },
      });
      expect(r.piaps[0]).toMatchObject({ criado_em: expect.stringMatching(DATA_HORA) });
      expect(r.comentarios[0]).toMatchObject({ criado_em: expect.stringMatching(DATA_HORA) });
      // reunião + 8 blocos em paralelo, independentemente do número de participantes/planos/PIAPS
      expect(r.consultas_sql).toBe(9);
    });

    it('404 para reunião inexistente', async () => {
      const res = await http().get('/api/reunioes/99999999/resumo').expect(404);
      expect(res.body).toEqual({ erro: 'Reunião não encontrada' });
    });

    it('400 para id inválido', async () => {
      const res = await http().get('/api/reunioes/abc/resumo').expect(400);
      expect(res.body).toEqual({ erro: 'ID de reunião inválido', valor_recebido: 'abc' });
    });
  });

  describe('GET /api/dashboard/:plantaId', () => {
    it('snapshots com KPIs em número fixo de consultas', async () => {
      const res = await http().get('/api/dashboard/1').expect(200);
      expect(res.body.planta).toMatchObject({ id: 1, codigo: 'PL-01' });
      expect(res.body.snapshots).toHaveLength(10);
      expect(res.body.consultas_sql).toBe(3);
      const periodos = res.body.snapshots.map((s: { periodo: string }) => s.periodo);
      for (const periodo of periodos) expect(periodo).toMatch(DATA);
      expect(periodos).toEqual([...periodos].sort().reverse());
      expect(res.body.resumo.saude_operacional).toMatch(/_N[1-4]$/);
      for (const s of res.body.snapshots) expect(s.kpis.length).toBeLessThanOrEqual(8);
    });

    it('respeita a janela de dias', async () => {
      const res = await http().get('/api/dashboard/2?dias=30').expect(200);
      expect(res.body.snapshots).toHaveLength(30);
      expect(res.body.consultas_sql).toBe(3);
    });

    it('404 para planta inexistente e 400 para parâmetros inválidos', async () => {
      expect((await http().get('/api/dashboard/999').expect(404)).body).toEqual({ erro: 'Planta não encontrada' });
      expect((await http().get('/api/dashboard/x').expect(400)).body).toEqual({
        erro: 'ID de planta inválido',
        valor_recebido: 'x',
      });
      expect((await http().get('/api/dashboard/1?dias=31').expect(400)).body).toEqual({
        erro: 'dias inválido',
        minimo: 1,
        maximo: 30,
      });
    });
  });

  describe('GET /api/piaps', () => {
    it('PIAPS com autor, escalonamentos e até 5 comentários, em 3 consultas', async () => {
      const res = await http().get('/api/piaps?limit=50').expect(200);
      expect(res.body.total).toBe(50);
      expect(res.body.consultas_sql).toBe(3);
      expect(res.body.itens[0]).toMatchObject({
        criado_em: expect.stringMatching(DATA_HORA),
        criado_por: { nome: expect.any(String) },
        escalonamentos: [expect.objectContaining({ criado_em: expect.stringMatching(DATA_HORA) })],
      });
      for (const p of res.body.itens) {
        expect(p.comentarios.length).toBeLessThanOrEqual(5);
        expect(p.prioridade).toMatch(/^P[0-3]_/);
        const datas = p.comentarios.map((c: { criado_em: string }) => c.criado_em);
        expect(datas).toEqual([...datas].sort().reverse());
      }
    });

    it('filtra por status e top3', async () => {
      const res = await http().get('/api/piaps?status=em_analise&top3=true').expect(200);
      expect(res.body.itens.length).toBeGreaterThan(0);
      for (const p of res.body.itens) expect(p).toMatchObject({ status: 'EM_ANALISE', top3: true });
    });

    it('400 para status com caracteres inválidos', async () => {
      const res = await http().get("/api/piaps?status=ABERTO'--").expect(400);
      expect(res.body).toEqual({ erro: 'Filtro de status inválido' });
    });
  });

  describe('GET /api/escalonamentos', () => {
    it('trilha com elo anterior e resumo do PIAP em uma consulta', async () => {
      const res = await http().get('/api/escalonamentos?limit=100').expect(200);
      expect(res.body.consultas_sql).toBe(1);
      expect(res.body.itens[0].criado_em).toMatch(DATA_HORA);
      const encadeado = res.body.itens.find(
        (e: { campo_escalonado_id: number | null }) => e.campo_escalonado_id !== null,
      );
      expect(encadeado.escalonamento_anterior.id).toBe(encadeado.campo_escalonado_id);
      expect(encadeado.escalonamento_anterior.nivel_destino).toBe(encadeado.nivel_origem);
      expect(encadeado.profundidade_cadeia).toBeGreaterThanOrEqual(2);
    });

    it('calcula a profundidade de uma cadeia real de 4 elos (PIAP 12)', async () => {
      const res = await http().get('/api/escalonamentos?piapId=12').expect(200);
      const cadeia = res.body.itens.map(
        (e: { id: number; profundidade_cadeia: number; escalonamento_anterior: { id: number } | null }) => [
          e.id,
          e.profundidade_cadeia,
          e.escalonamento_anterior?.id ?? null,
        ],
      );
      expect(cadeia).toEqual([
        [18, 1, null],
        [19, 2, 18],
        [20, 3, 19],
        [21, 4, 20],
      ]);
    });

    it('filtra por nível de origem e destino', async () => {
      const res = await http().get('/api/escalonamentos?nivelOrigem=N3&nivelDestino=N4').expect(200);
      expect(res.body.itens.length).toBeGreaterThan(0);
      for (const e of res.body.itens) expect(e).toMatchObject({ nivel_origem: 'N3', nivel_destino: 'N4' });
    });

    it('400 para nível inválido', async () => {
      const res = await http().get('/api/escalonamentos?nivelOrigem=N0').expect(400);
      expect(res.body.erro).toBe('nivelOrigem inválido');
    });
  });

  describe('comportamentos transversais', () => {
    it('404 em formato padrão para rota inexistente', async () => {
      const res = await http().get('/api/nao-existe').expect(404);
      expect(res.body).toEqual({ erro: 'Rota não encontrada', caminho: '/api/nao-existe' });
    });

    it('405 para escrita, mesmo com corpo inválido', async () => {
      const res = await http().post('/api/reunioes').expect(405);
      expect(res.body).toEqual({ erro: 'Método não permitido', metodo_recebido: 'POST' });
      expect(res.headers.allow).toBe('GET, HEAD, OPTIONS');
      await http().put('/api/reunioes').set('content-type', 'application/json').send('{x').expect(405);
    });

    it('HEAD e o preflight do CORS passam (o legado respondia 405)', async () => {
      await http().head('/api/plantas').expect(200);
      const preflight = await http()
        .options('/api/plantas')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'GET')
        .expect(204);
      expect(preflight.headers['access-control-allow-methods']).toBe('GET,HEAD,OPTIONS');
    });

    it('lista plantas e indicadores do cache', async () => {
      const plantas = await http().get('/api/plantas').expect(200);
      expect(plantas.body.total).toBe(12);
      expect(plantas.body.consultas_sql).toBe(0);
      expect(plantas.body.itens[0]).toEqual({ id: 1, nome: expect.any(String), codigo: 'PL-01', ativa: true });
      const indicadores = await http().get('/api/indicadores').expect(200);
      expect(indicadores.body.itens[0]).toMatchObject({
        meta: expect.any(Number),
        limite_verde: expect.any(Number),
        limite_amarelo: expect.any(Number),
      });
      expect(indicadores.body.itens.map((i: { nome: string }) => i.nome)).toEqual([
        'Delay',
        'Speed Loss',
        'Waste',
        'OEE',
      ]);
    });
  });
});
