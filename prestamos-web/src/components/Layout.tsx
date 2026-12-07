import { NavLink, Outlet } from 'react-router-dom'

export function Layout() {
  return (
    <>
      <nav className="navbar navbar-expand-md navbar-dark bg-primary">
        <div className="container">
          <span className="navbar-brand fw-semibold">Préstamos</span>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#menu"
            aria-label="Abrir menú"
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="menu">
            <ul className="navbar-nav me-auto">
              <li className="nav-item">
                <NavLink className="nav-link" to="/simulador">Simulador</NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/clientes">Clientes</NavLink>
              </li>
            </ul>
            <span className="navbar-text small">React + Quarkus + Oracle</span>
          </div>
        </div>
      </nav>
      <main className="container py-4">
        <Outlet />
      </main>
    </>
  )
}
