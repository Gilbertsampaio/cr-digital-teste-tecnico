import { createContext } from 'react';

// A estrutura do painel guarda aqui o elemento do cabeçalho fixo; cada página desenha o próprio título nele
export const AlvoCabecalhoContexto = createContext<HTMLElement | null>(null);
