import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/cliente'
import type { Cliente, Prestamo } from '../api/tipos'
import { Alerta } from '../components/Alerta'
import { CamposCondiciones } from '../components/CamposCondiciones'
import { aSolicitud, condicionesIniciales } from '../utils/condiciones'
import { formatoFecha, formatoPesos, formatoPorcentaje } from '../utils/formato'
import { calcularResumen, type Resumen } from '../utils/resumen'

const colorEstado: Record<string, string> = {
  ACTIVO: 'success',
  PENDIENTE: 'warning',
  PAGADO: 'secondary',
  ANULADO: 'danger',
}

interface Datos {
  cliente: Cliente
  prestamos: Prestamo[]
  resumen: Resumen
}

/** Llama a Quarkus: cliente y préstamos en paralelo, luego el plan de pagos de cada préstamo activo. */
async function cargarDatos(clienteId: number): Promise<Datos> {
  const [cliente, prestamos] = await Promise.all([api.obtenerCliente(clienteId), api.prestamosDeCliente(clienteId)])
  const planes = await Promise.all(
    prestamos
      .filter((p) => p.estado === 'ACTIVO')
      .map(async (p) => ({ prestamoId: p.id, cuotas: await api.cuotas(p.id) })),
  )
  return { cliente, prestamos, resumen: calcularResumen(prestamos, planes) }
}

export function ClienteDetalle() {
  const { id } = useParams()
  const [datos, setDatos] = useState<Datos | null>(null)
  const [condiciones, setCondiciones] = useState(condicionesIniciales)
  const [error, setError] = useState<unknown>(null)
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    try {
      setDatos(await cargarDatos(Number(id)))
    } catch (err) {
      setError(err)
    }
  }, [id])

  useEffect(() => {
    cargar()
  }, [cargar])

  const desembolsar = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      await api.crearPrestamo({ clienteId: Number(id), ...aSolicitud(condiciones) })
      await cargar()
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  if (!datos) {
    return error ? <Alerta error={error} /> : <p className="text-body-secondary">Cargando…</p>
  }

  const { cliente, prestamos, resumen } = datos
  const { proximoPago } = resumen

  return (
    <section>
      <Link to="/clientes" className="small">← Clientes</Link>
      <h1 className="h3 mt-2 mb-1">{cliente.nombre}</h1>
      <p className="text-body-secondary">{cliente.documento} · {cliente.email}</p>
      <Alerta error={error} />

      <div className="row g-3 mb-4">
        <Indicador titulo="Préstamos activos" valor={String(resumen.prestamosActivos)} />
        <Indicador titulo="Capital prestado" valor={formatoPesos(resumen.capitalPrestado)} />
        <Indicador titulo="Cuota mensual total" valor={formatoPesos(resumen.cuotaMensualTotal)} />
        <Indicador
          titulo="Próximo pago"
          valor={proximoPago ? formatoPesos(proximoPago.valor) : '—'}
          detalle={
            proximoPago
              ? `${proximoPago.vencido ? 'Vencida desde el ' : ''}${formatoFecha(proximoPago.fecha)} · préstamo #${proximoPago.prestamoId}`
              : undefined
          }
        />
      </div>

      <h2 className="h5">Préstamos</h2>
      <div className="table-responsive mb-4">
        <table className="table align-middle">
          <thead className="table-light">
            <tr>
              <th>#</th>
              <th>Monto</th>
              <th className="d-none d-md-table-cell">Tasa</th>
              <th className="d-none d-md-table-cell">Plazo</th>
              <th>Cuota</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {prestamos.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{formatoPesos(p.monto)}</td>
                <td className="d-none d-md-table-cell">{formatoPorcentaje(p.tasaMensual)}</td>
                <td className="d-none d-md-table-cell">{p.plazoMeses} meses</td>
                <td>{formatoPesos(p.cuotaMensual)}</td>
                <td><span className={`badge text-bg-${colorEstado[p.estado]}`}>{p.estado}</span></td>
                <td className="text-end">
                  <Link className="btn btn-sm btn-outline-primary" to={`/prestamos/${p.id}`}>Plan de pagos</Link>
                </td>
              </tr>
            ))}
            {prestamos.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-body-secondary py-4">Sin préstamos</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="card-body">
          <h2 className="h6 mb-3">Desembolsar préstamo</h2>
          <form onSubmit={desembolsar}>
            <CamposCondiciones valores={condiciones} onChange={setCondiciones} />
            <button type="submit" className="btn btn-success mt-3" disabled={guardando}>
              {guardando ? 'Desembolsando…' : 'Desembolsar'}
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}

function Indicador({ titulo, valor, detalle }: { titulo: string; valor: string; detalle?: string }) {
  return (
    <div className="col-6 col-lg-3">
      <div className="card h-100">
        <div className="card-body">
          <div className="text-body-secondary small">{titulo}</div>
          <div className="fs-5 fw-semibold">{valor}</div>
          {detalle && <div className="small text-body-secondary">{detalle}</div>}
        </div>
      </div>
    </div>
  )
}
