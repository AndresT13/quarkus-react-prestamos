import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ClienteDetalle } from './pages/ClienteDetalle'
import { Clientes } from './pages/Clientes'
import { PlanPagos } from './pages/PlanPagos'
import { Simulador } from './pages/Simulador'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/simulador" element={<Simulador />} />
        <Route path="/clientes" element={<Clientes />} />
        <Route path="/clientes/:id" element={<ClienteDetalle />} />
        <Route path="/prestamos/:id" element={<PlanPagos />} />
      </Route>
      <Route path="*" element={<Navigate to="/simulador" replace />} />
    </Routes>
  )
}
