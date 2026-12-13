import type { ReactNode } from 'react';

interface CardSecaoProps {
  titulo: ReactNode;
  descricao?: ReactNode;
  // Botões ou selos à direita do título
  acoes?: ReactNode;
  children: ReactNode;
  // Sem preenchimento no conteúdo (tabelas encostadas na borda do card)
  semPadding?: boolean;
}

// Card branco do painel com título (h3), ações à direita e descrição abaixo
export function CardSecao({ titulo, descricao, acoes, children, semPadding = false }: CardSecaoProps) {
  return (
    <section className={`card card-secao${semPadding ? ' card-secao-sem-padding' : ''}`}>
      <div className="card-secao-topo">
        <div className="card-cabecalho-acoes">
          <h3>{titulo}</h3>
          {acoes}
        </div>
        {descricao && <p className="descricao-card">{descricao}</p>}
      </div>
      <div className="card-secao-conteudo">{children}</div>
    </section>
  );
}
