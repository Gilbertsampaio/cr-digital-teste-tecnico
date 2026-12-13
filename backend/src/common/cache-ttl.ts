/**
 * Cache em memória com TTL e "single-flight" (uma única carga concorrente por chave).
 * Usado só para tabelas de referência pequenas e quase estáticas (planta, indicador),
 * que o legado consultava repetidamente dentro de loops.
 */
export class CacheTtl<T> {
  private valor: T | undefined;
  private expiraEm = 0;
  private emCarga: Promise<T> | undefined;
  // Incrementada a cada invalidar(): uma carga iniciada antes da invalidação não grava o resultado
  private geracao = 0;

  constructor(
    private readonly carregar: () => Promise<T>,
    private readonly ttlMs: number,
    private readonly agora: () => number = Date.now,
  ) {}

  async obter(): Promise<T> {
    if (this.valor !== undefined && this.agora() < this.expiraEm) return this.valor;
    if (!this.emCarga) {
      const geracao = this.geracao;
      const carga = this.carregar()
        .then((v) => {
          if (geracao === this.geracao) {
            this.valor = v;
            this.expiraEm = this.agora() + this.ttlMs;
          }
          return v;
        })
        .finally(() => {
          if (this.emCarga === carga) this.emCarga = undefined;
        });
      this.emCarga = carga;
    }
    return this.emCarga;
  }

  invalidar(): void {
    this.geracao++;
    this.emCarga = undefined;
    this.valor = undefined;
    this.expiraEm = 0;
  }
}
