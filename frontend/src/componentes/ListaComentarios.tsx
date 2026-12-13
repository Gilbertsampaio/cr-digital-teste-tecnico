import type { Comentario } from '../api/tipos';
import { formatarDataHora } from '../formato';

interface ListaComentariosProps {
  comentarios: Comentario[];
  // Versão menor, dentro de uma célula de tabela
  compacta?: boolean;
}

// Comentários com autor e data (reunião, plano de ação e PIAP)
export function ListaComentarios({ comentarios, compacta = false }: ListaComentariosProps) {
  return (
    <ul className={compacta ? 'mt-2 space-y-1 border-l-2 border-borda pl-3 text-xs' : 'space-y-3 text-sm'}>
      {comentarios.map((c) => (
        <li key={c.id}>
          <span className="font-medium">{c.autor}</span>
          <span className="text-suave"> · {formatarDataHora(c.criado_em)}</span>
          <p className={compacta ? 'text-suave' : 'mt-0.5'}>{c.texto}</p>
        </li>
      ))}
    </ul>
  );
}
