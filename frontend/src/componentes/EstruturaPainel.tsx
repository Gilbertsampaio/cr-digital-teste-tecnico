import { useState, type ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { AlvoCabecalhoContexto } from './alvoCabecalho';
import { IconeEscalonamentos, IconePainel, IconePiaps, IconeReunioes } from './icones';
import { BotaoMenuLateral, BotaoRecolherMenu, FundoMenuLateral } from './MenuLateral';
import { Tooltip } from './Tooltip';
import { useCelular, useMenuLateral, useMenuRecolhido } from './useMenuLateral';

const ITENS: { destino: string; rotulo: string; icone: ReactNode }[] = [
  { destino: '/reunioes', rotulo: 'Reuniões', icone: <IconeReunioes /> },
  { destino: '/dashboard', rotulo: 'Painel de KPIs', icone: <IconePainel /> },
  { destino: '/piaps', rotulo: 'PIAPS', icone: <IconePiaps /> },
  {
    destino: '/escalonamentos',
    rotulo: 'Escalonamentos',
    icone: <IconeEscalonamentos />,
  },
];

// Estrutura do painel: menu lateral (recolhível no computador, gaveta no celular), cabeçalho fixo
// em que cada página desenha o próprio título (CabecalhoPagina) e a área de conteúdo que rola
export function EstruturaPainel() {
  const menu = useMenuLateral();
  const celular = useCelular();
  const recolher = useMenuRecolhido();
  const recolhido = recolher.recolhido && !celular;
  const [alvoCabecalho, setAlvoCabecalho] = useState<HTMLElement | null>(null);

  return (
    <div className="painel-shell">
      <aside
        className={`painel-sidebar${menu.aberto ? ' painel-sidebar-aberta' : ''}${recolhido ? ' painel-sidebar-recolhida' : ''}`}
      >
        <div className="painel-logo">
          <img className="painel-logo-simbolo" src="/favicon.svg" alt="" />
          <div className="painel-logo-texto">
            <strong>CR Digital</strong>
            <span>Rotinas industriais</span>
          </div>
        </div>
        <nav className="painel-menu" aria-label="Menu principal">
          {ITENS.map((item) => (
            <Tooltip key={item.destino} texto={recolhido ? item.rotulo : ''} posicao="right">
              <NavLink
                to={item.destino}
                className={({ isActive }) => (isActive ? 'ativo' : '')}
                aria-label={item.rotulo}
              >
                <span className="painel-menu-rotulo">
                  <span className="painel-menu-icone">{item.icone}</span>
                  <span>{item.rotulo}</span>
                </span>
              </NavLink>
            </Tooltip>
          ))}
        </nav>
        {!celular && <BotaoRecolherMenu recolhido={recolhido} onClick={recolher.alternar} />}
      </aside>
      <FundoMenuLateral aberto={menu.aberto} onClick={menu.fechar} />
      <div className="painel-coluna">
        <header className="painel-cabecalho">
          <BotaoMenuLateral aberto={menu.aberto} onClick={menu.alternar} />
          {celular ? (
            <span className="painel-cabecalho-marca">CR Digital</span>
          ) : (
            <div className="painel-cabecalho-pagina" ref={setAlvoCabecalho} />
          )}
        </header>
        <div className="painel-rolagem">
          {celular && <div className="painel-cabecalho-pagina" ref={setAlvoCabecalho} />}
          <main className="painel-conteudo">
            <AlvoCabecalhoContexto.Provider value={alvoCabecalho}>
              <Outlet />
            </AlvoCabecalhoContexto.Provider>
          </main>
        </div>
      </div>
    </div>
  );
}
