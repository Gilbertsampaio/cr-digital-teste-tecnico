import { afterEach, describe, expect, it, vi } from 'vitest';
import { estadoProcesso } from '../banco/estado-processo.js';
import { SaudeController } from './saude.controller.js';

describe('SaudeController', () => {
  afterEach(() => {
    estadoProcesso.consultasAcumuladas = 0;
    estadoProcesso.ultimaRequisicaoEm = null;
  });

  it('200 e status ok com o banco respondendo, com os contadores do legado', async () => {
    estadoProcesso.registrarRequisicao(new Date('2026-12-13T10:00:00Z'));
    estadoProcesso.registrarConsulta();
    estadoProcesso.registrarConsulta();
    const res = { status: vi.fn() };
    const corpo = await new SaudeController({ verificar: vi.fn().mockResolvedValue(true) }).verificar(res);
    expect(corpo).toMatchObject({
      status: 'ok',
      servico: 'cr-digital-api',
      banco: 'postgres',
      ultimaRequisicaoEm: '2026-12-13T10:00:00.000Z',
      consultasAcumuladas: 2,
    });
    expect(corpo.uptime_s).toBeGreaterThanOrEqual(0);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('503 com o banco fora', async () => {
    const res = { status: vi.fn() };
    const corpo = await new SaudeController({ verificar: vi.fn().mockResolvedValue(false) }).verificar(res);
    expect(corpo).toMatchObject({ status: 'erro', banco: 'offline', ultimaRequisicaoEm: null, consultasAcumuladas: 0 });
    expect(res.status).toHaveBeenCalledWith(503);
  });
});
