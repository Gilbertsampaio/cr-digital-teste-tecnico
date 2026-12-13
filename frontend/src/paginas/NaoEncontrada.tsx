import { Link } from 'react-router-dom';

export function NaoEncontrada() {
  return (
    <div className="card px-6 py-16 text-center">
      <p className="text-4xl font-semibold text-suave">404</p>
      <p className="mt-2 font-medium">Página não encontrada</p>
      <Link to="/reunioes" className="mt-4 inline-block text-primaria hover:underline">
        Ir para as reuniões
      </Link>
    </div>
  );
}
