import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/cliente'
import type { Cliente } from '../api/tipos'
import { Alerta } from '../components/Alerta'

const vacio = { documento: '', nombre: '', email: '' }

export function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [nuevo, setNuevo] = useState(vacio)
  const [filtro, setFiltro] = useState('')
  const [error, setError] = useState<unknown>(null)

  const cargar = useCallback(async () => {
    try {
      setClientes(await api.listarClientes())
    } catch (err) {
      setError(err)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const crear = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await api.crearCliente(nuevo)
      setNuevo(vacio)
      await cargar()
    } catch (err) {
      setError(err)
    }
  }

  const texto = filtro.trim().toLowerCase()
  const visibles = clientes.filter(
    (c) => !texto || c.nombre.toLowerCase().includes(texto) || c.documento.includes(texto),
  )

  return (
    <section>
      <h1 className="h3 mb-4">Clientes</h1>
      <Alerta error={error} />

      <div className="card mb-4">
        <div className="card-body">
          <h2 className="h6 mb-3">Registrar cliente</h2>
          <form className="row g-2" onSubmit={crear}>
            <div className="col-12 col-md-3">
              <input className="form-control" placeholder="Documento" aria-label="Documento" required
                value={nuevo.documento} onChange={(e) => setNuevo({ ...nuevo, documento: e.target.value })} />
            </div>
            <div className="col-12 col-md-4">
              <input className="form-control" placeholder="Nombre completo" aria-label="Nombre" required
                value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
            </div>
            <div className="col-12 col-md-3">
              <input className="form-control" type="email" placeholder="Correo" aria-label="Correo" required
                value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} />
            </div>
            <div className="col-12 col-md-2 d-grid">
              <button type="submit" className="btn btn-primary">Registrar</button>
            </div>
          </form>
        </div>
      </div>

      <input className="form-control mb-3" placeholder="Buscar por nombre o documento" aria-label="Buscar"
        value={filtro} onChange={(e) => setFiltro(e.target.value)} />

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead className="table-light">
            <tr>
              <th>Documento</th>
              <th>Nombre</th>
              <th className="d-none d-md-table-cell">Correo</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visibles.map((c) => (
              <tr key={c.id}>
                <td>{c.documento}</td>
                <td>{c.nombre}</td>
                <td className="d-none d-md-table-cell">{c.email}</td>
                <td className="text-end">
                  <Link className="btn btn-sm btn-outline-primary" to={`/clientes/${c.id}`}>Ver</Link>
                </td>
              </tr>
            ))}
            {visibles.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center text-body-secondary py-4">No hay clientes</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
