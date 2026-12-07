import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/cliente'
import type { Cuota, Prestamo } from '../api/tipos'
import { Alerta } from '../components/Alerta'
import { formatoFecha, formatoPesos, formatoPorcentaje } from '../utils/formato'

export function PlanPagos() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [prestamo, setPrestamo] = useState<Prestamo | null>(null)
  const [cuotas, setCuotas] = useState<Cuota[]>([])
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    Promise.all([api.obtenerPrestamo(Number(id)), api.cuotas(Number(id))])
      .then(([p, c]) => {
        setPrestamo(p)
        setCuotas(c)
      })
      .catch(setError)
  }, [id])

  if (error) return <Alerta error={error} />
  if (!prestamo) return <p className="text-body-secondary">Cargando…</p>

  return (
    <section>
      <button className="btn btn-link px-0 small" onClick={() => navigate(-1)}>← Volver</button>
      <h1 className="h3 mt-2">Plan de pagos · préstamo #{prestamo.id}</h1>
      <p className="text-body-secondary">
        {formatoPesos(prestamo.monto)} · {formatoPorcentaje(prestamo.tasaMensual)} mensual · {prestamo.plazoMeses} meses ·
        intereses totales {formatoPesos(prestamo.totalIntereses)}
      </p>

      <div className="table-responsive">
        <table className="table table-sm table-striped align-middle text-end">
          <thead className="table-light">
            <tr>
              <th className="text-start">Cuota</th>
              <th className="text-start">Vence</th>
              <th>Valor</th>
              <th className="d-none d-sm-table-cell">Capital</th>
              <th className="d-none d-sm-table-cell">Interés</th>
              <th>Saldo</th>
            </tr>
          </thead>
          <tbody>
            {cuotas.map((c) => (
              <tr key={c.numero}>
                <td className="text-start">{c.numero}</td>
                <td className="text-start">{formatoFecha(c.fechaVencimiento)}</td>
                <td>{formatoPesos(c.valorCuota)}</td>
                <td className="d-none d-sm-table-cell">{formatoPesos(c.abonoCapital)}</td>
                <td className="d-none d-sm-table-cell">{formatoPesos(c.interes)}</td>
                <td>{formatoPesos(c.saldo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
