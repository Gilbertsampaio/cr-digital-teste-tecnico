// Indicadores de carregamento: spinner, sobreposição e esqueleto de tela

export function Spinner({ tamanho = 20 }: { tamanho?: number }) {
  return (
    <svg className="girando" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CarregandoSobreposto() {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 text-primaria" role="status">
      <Spinner tamanho={28} />
      <span className="sr-only">Carregando…</span>
    </div>
  );
}

// Esqueleto da tela enquanto os primeiros dados chegam
export function CarregandoPagina() {
  return (
    <div className="space-y-4" role="status" aria-label="Carregando">
      <div className="esqueleto h-8 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="esqueleto h-24" />
        ))}
      </div>
      <div className="esqueleto h-72" />
    </div>
  );
}
