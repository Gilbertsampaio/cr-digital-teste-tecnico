import { Botao } from './Botao';

interface FalhaCarregamentoProps {
  mensagem: string;
  onTentarNovamente?: () => void;
  // Aviso em uma linha acima do conteúdo, quando a tela ainda mostra os dados anteriores
  compacto?: boolean;
}

// Erro com "Tentar novamente", no lugar de um carregando infinito ou de dados velhos sem aviso
export function FalhaCarregamento({ mensagem, onTentarNovamente, compacto = false }: FalhaCarregamentoProps) {
  const tentar = onTentarNovamente && (
    <Botao variante="secundario" onClick={onTentarNovamente}>
      Tentar novamente
    </Botao>
  );
  if (compacto) {
    return (
      <div className="aviso-falha mb-4" role="alert">
        <span className="aviso-falha-icone" aria-hidden="true">
          !
        </span>
        <p className="min-w-0 flex-1 text-sm">
          <strong>Não foi possível atualizar.</strong> {mensagem} Os dados abaixo são da última consulta.
        </p>
        {tentar}
      </div>
    );
  }
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center" role="alert">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600">!</div>
      <p className="font-semibold">Não foi possível carregar</p>
      <p className="max-w-md text-sm text-suave">{mensagem}</p>
      {tentar}
    </div>
  );
}
