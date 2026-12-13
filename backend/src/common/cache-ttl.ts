/**
 * Cache em memória com TTL e "single-flight" (uma única carga concorrente por chave).
 * Usado só para tabelas de referência pequenas e quase estáticas (planta, indicador),
 * que o legado consultava repetidamente dentro de loops.
 */
export class CacheTtl<T> {
  private valor: T | undefined;
  private expiraEm = 0;
  private emCarga: Promise<T> | undefined;

  constructor(
    private readonly carregar: () => Promise<T>,
    private readonly ttlMs: number,
    private readonly agora: () => number = Date.now,
  ) {}

  async obter(): Promise<T> {
    if (this.valor !== undefined && this.agora() < this.expiraEm) return this.valor;
    if (!this.emCarga) {
      this.emCarga = this.carregar()
        .then((v) => {
          this.valor = v;
          this.expiraEm = this.agora() + this.ttlMs;
          return v;
        })
        .finally(() => {
          this.emCarga = undefined;
        });
    }
    return this.emCarga;
  }

  invalidar(): void {
    this.valor = undefined;
    this.expiraEm = 0;
  }
}
