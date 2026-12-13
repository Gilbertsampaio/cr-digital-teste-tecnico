import { Navigate, Route, Routes } from 'react-router-dom';
import { EstruturaPainel } from './componentes/EstruturaPainel';
import { Dashboard, DashboardRedirecionar } from './paginas/Dashboard';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { ResumoReuniao } from './paginas/ResumoReuniao';
import { Reunioes } from './paginas/Reunioes';

export function App() {
  return (
    <Routes>
      <Route element={<EstruturaPainel />}>
        <Route index element={<Navigate to="/reunioes" replace />} />
        <Route path="reunioes" element={<Reunioes />} />
        <Route path="reunioes/:id" element={<ResumoReuniao />} />
        <Route path="dashboard" element={<DashboardRedirecionar />} />
        <Route path="dashboard/:plantaId" element={<Dashboard />} />
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  );
}
