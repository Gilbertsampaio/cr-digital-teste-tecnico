import { Navigate, Route, Routes } from 'react-router-dom';
import { EstruturaPainel } from './componentes/EstruturaPainel';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { Reunioes } from './paginas/Reunioes';

export function App() {
  return (
    <Routes>
      <Route element={<EstruturaPainel />}>
        <Route index element={<Navigate to="/reunioes" replace />} />
        <Route path="reunioes" element={<Reunioes />} />
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  );
}
