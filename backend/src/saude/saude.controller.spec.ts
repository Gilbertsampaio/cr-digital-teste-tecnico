import { describe, expect, it, vi } from 'vitest';
import { SaudeController } from './saude.controller.js';

describe('SaudeController', () => {
  it('200 e status ok com o banco respondendo', async () => {
    const res = { status: vi.fn() };
    const corpo = await new SaudeController({ verificar: vi.fn().mockResolvedValue(true) }).verificar(res);
    expect(corpo).toMatchObject({ status: 'ok', servico: 'cr-digital-api', banco: 'postgres' });
    expect(res.status).not.toHaveBeenCalled();
  });

  it('503 com o banco fora', async () => {
    const res = { status: vi.fn() };
    const corpo = await new SaudeController({ verificar: vi.fn().mockResolvedValue(false) }).verificar(res);
    expect(corpo).toMatchObject({ status: 'erro', banco: 'offline' });
    expect(res.status).toHaveBeenCalledWith(503);
  });
});
