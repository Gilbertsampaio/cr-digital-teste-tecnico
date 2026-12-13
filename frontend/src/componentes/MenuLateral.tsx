import { IconeAnterior, IconeFechar, IconeMenu, IconeProxima } from './icones';
import { Tooltip } from './Tooltip';

// Botão do cabeçalho que abre a gaveta do menu no celular
export function BotaoMenuLateral({ aberto, onClick }: { aberto: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="painel-botao-menu"
      aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
      aria-expanded={aberto}
      onClick={onClick}
    >
      {aberto ? <IconeFechar /> : <IconeMenu />}
    </button>
  );
}

// Fundo escuro atrás da gaveta; tocar nele fecha o menu
export function FundoMenuLateral({ aberto, onClick }: { aberto: boolean; onClick: () => void }) {
  return <div className={`painel-menu-fundo${aberto ? ' painel-menu-fundo-visivel' : ''}`} onClick={onClick} />;
}

// Pé do menu no computador: recolhe para só os ícones e volta
export function BotaoRecolherMenu({ recolhido, onClick }: { recolhido: boolean; onClick: () => void }) {
  const rotulo = recolhido ? 'Expandir menu' : 'Recolher menu';
  return (
    <Tooltip texto={recolhido ? rotulo : ''} posicao="right">
      <button
        type="button"
        className="painel-recolher-menu"
        aria-label={rotulo}
        aria-expanded={!recolhido}
        onClick={onClick}
      >
        {recolhido ? <IconeProxima /> : <IconeAnterior />}
        <span>Recolher menu</span>
      </button>
    </Tooltip>
  );
}
