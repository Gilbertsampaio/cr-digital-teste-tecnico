import { describe, expect, it, vi } from 'vitest';
import { CacheTtl } from './cache-ttl.js';

describe('CacheTtl', () => {
  it('carrega uma vez, reaproveita dentro do TTL e recarrega depois', async () => {
    let agora = 0;
    const carregar = vi.fn().mockResolvedValueOnce('v1').mockResolvedValueOnce('v2');
    const cache = new CacheTtl(carregar, 1000, () => agora);
    expect(await cache.obter()).toBe('v1');
    agora = 999;
    expect(await cache.obter()).toBe('v1');
    agora = 1000;
    expect(await cache.obter()).toBe('v2');
    expect(carregar).toHaveBeenCalledTimes(2);
  });

  it('chamadas simultâneas compartilham a mesma carga (single-flight)', async () => {
    const carregar = vi.fn().mockResolvedValue([1]);
    const cache = new CacheTtl(carregar, 1000);
    await Promise.all([cache.obter(), cache.obter(), cache.obter()]);
    expect(carregar).toHaveBeenCalledTimes(1);
  });

  it('não guarda falha: a próxima chamada tenta de novo', async () => {
    const carregar = vi.fn().mockRejectedValueOnce(new Error('banco fora')).mockResolvedValueOnce('ok');
    const cache = new CacheTtl(carregar, 1000);
    await expect(cache.obter()).rejects.toThrow('banco fora');
    expect(await cache.obter()).toBe('ok');
  });

  it('invalidar força nova carga', async () => {
    const carregar = vi.fn().mockResolvedValue('x');
    const cache = new CacheTtl(carregar, 60_000);
    await cache.obter();
    cache.invalidar();
    await cache.obter();
    expect(carregar).toHaveBeenCalledTimes(2);
  });

  it('invalidar durante uma carga em andamento descarta o resultado antigo', async () => {
    let liberar: (v: string) => void = () => {};
    const carregar = vi
      .fn()
      .mockImplementationOnce(() => new Promise<string>((r) => (liberar = r)))
      .mockResolvedValueOnce('novo');
    const cache = new CacheTtl(carregar, 60_000);
    const antiga = cache.obter();
    cache.invalidar();
    liberar('antigo');
    expect(await antiga).toBe('antigo');
    expect(await cache.obter()).toBe('novo');
    expect(carregar).toHaveBeenCalledTimes(2);
  });
});
