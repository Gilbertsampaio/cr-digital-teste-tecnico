import { Navigate, Route, Routes } from 'react-router-dom';
import { EstruturaPainel } from './componentes/EstruturaPainel';
import { Dashboard, DashboardRedirecionar } from './paginas/Dashboard';
import { Escalonamentos } from './paginas/Escalonamentos';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { Piaps } from './paginas/Piaps';
import { Reunioes } from './paginas/Reunioes';
import { ResumoReuniao } from './paginas/ResumoReuniao';

export function App() {
  return (
    <Routes>
      <Route element={<EstruturaPainel />}>
        <Route index element={<Navigate to="/reunioes" replace />} />
        <Route path="reunioes" element={<Reunioes />} />
        <Route path="reunioes/:id" element={<ResumoReuniao />} />
        <Route path="dashboard" element={<DashboardRedirecionar />} />
        <Route path="dashboard/:plantaId" element={<Dashboard />} />
        <Route path="piaps" element={<Piaps />} />
        <Route path="escalonamentos" element={<Escalonamentos />} />
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  );
}
