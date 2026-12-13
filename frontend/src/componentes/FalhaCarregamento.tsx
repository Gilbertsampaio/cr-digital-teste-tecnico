import { Botao } from './Botao';

interface FalhaCarregamentoProps {
  mensagem: string;
  onTentarNovamente?: () => void;
}

// Tela de erro com "Tentar novamente", no lugar de um carregando infinito
export function FalhaCarregamento({ mensagem, onTentarNovamente }: FalhaCarregamentoProps) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center" role="alert">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600">!</div>
      <p className="font-semibold">Não foi possível carregar</p>
      <p className="max-w-md text-sm text-suave">{mensagem}</p>
      {onTentarNovamente && (
        <Botao variante="secundario" onClick={onTentarNovamente}>
          Tentar novamente
        </Botao>
      )}
    </div>
  );
}
