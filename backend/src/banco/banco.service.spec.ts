import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BancoService } from './banco.service.js';
import { estadoProcesso } from './estado-processo.js';

function servico(query: ReturnType<typeof vi.fn>) {
  return new BancoService({ query } as never);
}

describe('BancoService', () => {
  afterEach(() => {
    estadoProcesso.consultasAcumuladas = 0;
    vi.restoreAllMocks();
  });

  it('verificar é true quando o SELECT 1 responde', async () => {
    expect(await servico(vi.fn().mockResolvedValue({ rows: [{ ok: 1 }] })).verificar()).toBe(true);
  });

  it('verificar é false e registra o motivo quando o banco não responde', async () => {
    const aviso = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    expect(await servico(vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED'))).verificar()).toBe(false);
    expect(aviso).toHaveBeenCalledWith('Banco indisponível: connect ECONNREFUSED');
  });

  it('cada consulta soma no contador acumulado do processo', async () => {
    const banco = servico(vi.fn().mockResolvedValue({ rows: [] }));
    await banco.query('SELECT 1');
    await banco.query('SELECT 2');
    expect(estadoProcesso.consultasAcumuladas).toBe(2);
  });
});
