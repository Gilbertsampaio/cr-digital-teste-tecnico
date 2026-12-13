import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

// Mesmo corte do CSS (800px) em que o menu vira gaveta
const CONSULTA_CELULAR = '(max-width: 800px)';
const CHAVE_RECOLHIDO = 'cr-digital:menu-recolhido';

// Celular: o menu lateral vira uma gaveta aberta pelo botão do cabeçalho.
// Fecha ao trocar de página, no Esc e ao tocar fora dele
export function useMenuLateral() {
  const { pathname } = useLocation();
  // Guarda em que página a gaveta foi aberta: trocou de página, ela já conta como fechada
  const [abertoEm, setAbertoEm] = useState<string | null>(null);
  const aberto = abertoEm === pathname;

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbertoEm(null);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [aberto]);

  return {
    aberto,
    alternar: () => setAbertoEm(aberto ? null : pathname),
    fechar: () => setAbertoEm(null),
  };
}

// Celular: o título da página sai do cabeçalho fixo e rola junto com o conteúdo
export function useCelular() {
  const [celular, setCelular] = useState(() => window.matchMedia(CONSULTA_CELULAR).matches);

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_CELULAR);
    const aoMudar = () => setCelular(consulta.matches);
    consulta.addEventListener('change', aoMudar);
    return () => consulta.removeEventListener('change', aoMudar);
  }, []);

  return celular;
}

// Computador: o menu recolhido mostra só os ícones. A escolha fica salva neste navegador
export function useMenuRecolhido() {
  const [recolhido, setRecolhido] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_RECOLHIDO) === '1';
    } catch {
      return false;
    }
  });

  function alternar() {
    setRecolhido((atual) => {
      try {
        localStorage.setItem(CHAVE_RECOLHIDO, atual ? '0' : '1');
      } catch {
        // Sem armazenamento (aba anônima, bloqueio): vale só até recarregar
      }
      return !atual;
    });
  }

  return { recolhido, alternar };
}
