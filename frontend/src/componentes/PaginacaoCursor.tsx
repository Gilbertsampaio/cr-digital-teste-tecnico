import { Botao } from './Botao';

interface PaginacaoCursorProps {
  pagina: number;
  temAnterior: boolean;
  temProxima: boolean;
  onAnterior: () => void;
  onProxima: () => void;
  carregando?: boolean;
}

// Anterior / "Página N" / Próxima para listas paginadas por cursor (keyset) na API
export function PaginacaoCursor({
  pagina,
  temAnterior,
  temProxima,
  onAnterior,
  onProxima,
  carregando,
}: PaginacaoCursorProps) {
  if (!temAnterior && !temProxima) return null;
  return (
    <nav className="flex items-center justify-end gap-3 border-t border-borda px-5 py-3" aria-label="Paginação">
      <Botao variante="secundario" disabled={!temAnterior || carregando} onClick={onAnterior}>
        ← Anterior
      </Botao>
      <span className="text-sm text-suave">Página {pagina}</span>
      <Botao variante="secundario" disabled={!temProxima || carregando} onClick={onProxima}>
        Próxima →
      </Botao>
    </nav>
  );
}
