import { useState, type FormEvent } from 'react'
import { api } from '../api/cliente'
import type { Simulacion } from '../api/tipos'
import { Alerta } from '../components/Alerta'
import { CamposCondiciones } from '../components/CamposCondiciones'
import { aSolicitud, condicionesIniciales } from '../utils/condiciones'
import { formatoPesos } from '../utils/formato'

export function Simulador() {
  const [condiciones, setCondiciones] = useState(condicionesIniciales)
  const [resultado, setResultado] = useState<Simulacion | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [cargando, setCargando] = useState(false)

  const simular = async (e: FormEvent) => {
    e.preventDefault()
    setCargando(true)
    setError(null)
    try {
      setResultado(await api.simular(aSolicitud(condiciones)))
    } catch (err) {
      setResultado(null)
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  return (
    <section>
      <h1 className="h3 mb-4">Simulador de crédito</h1>
      <div className="card mb-4">
        <div className="card-body">
          <form onSubmit={simular}>
            <CamposCondiciones valores={condiciones} onChange={setCondiciones} />
            <button type="submit" className="btn btn-primary mt-3" disabled={cargando}>
              {cargando ? 'Calculando…' : 'Simular'}
            </button>
          </form>
        </div>
      </div>

      <Alerta error={error} />

      {resultado && (
        <div className="row g-3" aria-live="polite">
          <Tarjeta titulo="Cuota mensual" valor={formatoPesos(resultado.cuotaMensual)} destacada />
          <Tarjeta titulo="Total a pagar" valor={formatoPesos(resultado.totalAPagar)} />
          <Tarjeta titulo="Total intereses" valor={formatoPesos(resultado.totalIntereses)} />
        </div>
      )}
    </section>
  )
}

function Tarjeta({ titulo, valor, destacada = false }: { titulo: string; valor: string; destacada?: boolean }) {
  return (
    <div className="col-12 col-md-4">
      <div className={`card h-100 ${destacada ? 'border-primary' : ''}`}>
        <div className="card-body">
          <div className="text-body-secondary small">{titulo}</div>
          <div className={`fs-4 fw-semibold ${destacada ? 'text-primary' : ''}`} data-testid={titulo}>{valor}</div>
        </div>
      </div>
    </div>
  )
}
