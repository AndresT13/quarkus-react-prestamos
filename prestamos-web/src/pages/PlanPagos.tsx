import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/cliente'
import type { Cuota, Pago, Prestamo, ProximaCuota } from '../api/tipos'
import { Alerta } from '../components/Alerta'
import { formatoFecha, formatoPesos, formatoPorcentaje, hoyIso } from '../utils/formato'

interface Datos {
  prestamo: Prestamo
  cuotas: Cuota[]
  pagos: Pago[]
}

export function PlanPagos() {
  const { id } = useParams()
  const prestamoId = Number(id)
  const navigate = useNavigate()
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [confirmacion, setConfirmacion] = useState<Pago | null>(null)

  const cargar = useCallback(async () => {
    try {
      const [prestamo, cuotas, pagos] = await Promise.all([
        api.obtenerPrestamo(prestamoId),
        api.cuotas(prestamoId),
        api.pagos(prestamoId),
      ])
      setDatos({ prestamo, cuotas, pagos })
    } catch (err) {
      setError(err)
    }
  }, [prestamoId])

  useEffect(() => {
    cargar()
  }, [cargar])

  const alPagar = async (pago: Pago) => {
    setConfirmacion(pago)
    await cargar()
  }

  if (!datos) return error ? <Alerta error={error} /> : <p className="text-body-secondary">Cargando…</p>

  const { prestamo, cuotas, pagos } = datos
  const pagadas = cuotas.filter((c) => c.estado === 'PAGADA').length

  return (
    <section>
      <button className="btn btn-link px-0 small" onClick={() => navigate(-1)}>← Volver</button>
      <h1 className="h3 mt-2">Plan de pagos · préstamo #{prestamo.id}</h1>
      <p className="text-body-secondary">
        {formatoPesos(prestamo.monto)} · {formatoPorcentaje(prestamo.tasaMensual)} mensual · {prestamo.plazoMeses} meses ·
        intereses totales {formatoPesos(prestamo.totalIntereses)}
      </p>

      <div className="mb-3">
        <div className="d-flex justify-content-between small mb-1">
          <span>{pagadas} de {cuotas.length} cuotas pagadas</span>
          <span>{prestamo.estado}</span>
        </div>
        <div className="progress" role="progressbar" aria-label="Avance de pago"
          aria-valuenow={pagadas} aria-valuemin={0} aria-valuemax={cuotas.length}>
          <div className="progress-bar bg-success" style={{ width: `${(pagadas / Math.max(cuotas.length, 1)) * 100}%` }} />
        </div>
      </div>

      {confirmacion && (
        <div className="alert alert-success" role="status">
          Pago registrado: cuota {confirmacion.cuotaNumero} por {formatoPesos(confirmacion.valorTotal)}
          {confirmacion.valorMora > 0 && ` (incluye ${formatoPesos(confirmacion.valorMora)} de mora)`}.
        </div>
      )}

      {prestamo.estado === 'ACTIVO' ? (
        <RegistrarPago prestamoId={prestamo.id} onPagado={alPagar} />
      ) : (
        <div className="alert alert-secondary">Este préstamo está {prestamo.estado.toLowerCase()}; no recibe más pagos.</div>
      )}

      <h2 className="h5 mt-4">Cuotas</h2>
      <div className="table-responsive">
        <table className="table table-sm align-middle text-end">
          <thead className="table-light">
            <tr>
              <th className="text-start">Cuota</th>
              <th className="text-start">Vence</th>
              <th>Valor</th>
              <th className="d-none d-md-table-cell">Capital</th>
              <th className="d-none d-md-table-cell">Interés</th>
              <th className="d-none d-sm-table-cell">Saldo</th>
              <th className="text-center">Estado</th>
            </tr>
          </thead>
          <tbody>
            {cuotas.map((c) => (
              <tr key={c.numero} className={c.estado === 'PAGADA' ? 'text-body-secondary' : undefined}>
                <td className="text-start">{c.numero}</td>
                <td className="text-start">{formatoFecha(c.fechaVencimiento)}</td>
                <td>{formatoPesos(c.valorCuota)}</td>
                <td className="d-none d-md-table-cell">{formatoPesos(c.abonoCapital)}</td>
                <td className="d-none d-md-table-cell">{formatoPesos(c.interes)}</td>
                <td className="d-none d-sm-table-cell">{formatoPesos(c.saldo)}</td>
                <td className="text-center">
                  <span className={`badge text-bg-${c.estado === 'PAGADA' ? 'success' : 'light'}`}>{c.estado}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="h5 mt-4">Pagos registrados</h2>
      {pagos.length === 0 ? (
        <p className="text-body-secondary">Todavía no hay pagos.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-sm align-middle text-end">
            <thead className="table-light">
              <tr>
                <th className="text-start">Cuota</th>
                <th className="text-start">Fecha</th>
                <th>Días de atraso</th>
                <th>Mora</th>
                <th>Total pagado</th>
              </tr>
            </thead>
            <tbody>
              {pagos.map((p) => (
                <tr key={p.id}>
                  <td className="text-start">{p.cuotaNumero}</td>
                  <td className="text-start">{formatoFecha(p.fechaPago)}</td>
                  <td>{p.diasAtraso}</td>
                  <td className={p.valorMora > 0 ? 'text-danger' : undefined}>{formatoPesos(p.valorMora)}</td>
                  <td>{formatoPesos(p.valorTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

interface PropsRegistrar {
  prestamoId: number
  onPagado: (pago: Pago) => Promise<void>
}

/** Muestra cuánto se paga en la fecha elegida (consulta a Quarkus/PL-SQL) y registra el pago. */
function RegistrarPago({ prestamoId, onPagado }: PropsRegistrar) {
  const [fecha, setFecha] = useState(hoyIso)
  const [proxima, setProxima] = useState<ProximaCuota | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [enviando, setEnviando] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true
    api
      .proximaCuota(prestamoId, fecha)
      .then((p) => {
        if (vigente) {
          setProxima(p)
          setError(null)
        }
      })
      .catch((err) => vigente && setError(err))
    return () => {
      vigente = false
    }
  }, [prestamoId, fecha, version])

  const pagar = async (e: FormEvent) => {
    e.preventDefault()
    setEnviando(true)
    setError(null)
    try {
      const pago = await api.registrarPago(prestamoId, fecha)
      await onPagado(pago)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="card">
      <div className="card-body">
        <h2 className="h6 mb-3">Registrar pago</h2>
        <Alerta error={error} />
        <form className="row g-3 align-items-end" onSubmit={pagar}>
          <div className="col-12 col-md-3">
            <label htmlFor="fechaPago" className="form-label">Fecha de pago</label>
            <input id="fechaPago" type="date" className="form-control" required
              value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          {proxima && (
            <div className="col-12 col-md-6" aria-live="polite">
              <div className="small text-body-secondary">
                Cuota {proxima.numero} · vence {formatoFecha(proxima.fechaVencimiento)}
                {proxima.diasAtraso > 0 && <span className="text-danger"> · {proxima.diasAtraso} días de atraso</span>}
              </div>
              <div className="fs-5 fw-semibold" data-testid="total-a-pagar">{formatoPesos(proxima.totalAPagar)}</div>
              {proxima.valorMora > 0 && (
                <div className="small text-danger">Incluye {formatoPesos(proxima.valorMora)} de mora</div>
              )}
            </div>
          )}
          <div className="col-12 col-md-3 d-grid">
            <button type="submit" className="btn btn-success" disabled={enviando || !proxima}>
              {enviando ? 'Registrando…' : 'Registrar pago'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
