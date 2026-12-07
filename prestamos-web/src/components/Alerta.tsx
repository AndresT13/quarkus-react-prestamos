import { ErrorDeApi } from '../api/cliente'

export function Alerta({ error }: { error: unknown }) {
  if (!error) return null
  const mensaje = error instanceof Error ? error.message : 'Ocurrió un error'
  const detalles = error instanceof ErrorDeApi ? error.detalle.detalles : undefined
  return (
    <div className="alert alert-danger" role="alert">
      {mensaje}
      {detalles && (
        <ul className="mb-0 mt-2 small">
          {detalles.map((d) => (
            <li key={d.campo}>
              <strong>{d.campo}:</strong> {d.mensaje}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
