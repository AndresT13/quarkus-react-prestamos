import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { ClienteDetalle } from '../pages/ClienteDetalle'
import { renderEnRouter, respuestaJson } from './helpers'

const prestamos = [
  { id: 10, clienteId: 1, monto: 1200000, tasaMensual: 0.015, plazoMeses: 12, estado: 'ACTIVO', fechaDesembolso: '2026-11-15', cuotaMensual: 110015.99, totalIntereses: 120191.88 },
  { id: 12, clienteId: 1, monto: 300000, tasaMensual: 0.01, plazoMeses: 3, estado: 'PAGADO', fechaDesembolso: '2025-01-10', cuotaMensual: 102006.69, totalIntereses: 6020.07 },
]

describe('ClienteDetalle', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('combina cliente, préstamos y cuotas de Quarkus', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.endsWith('/clientes/1')) return respuestaJson({ id: 1, documento: '1020304050', nombre: 'Ana Gómez', email: 'ana@correo.com' })
      if (url.endsWith('/clientes/1/prestamos')) return respuestaJson(prestamos)
      if (url.endsWith('/prestamos/10/cuotas'))
        return respuestaJson([{ numero: 1, fechaVencimiento: '2099-01-15', valorCuota: 110015.99, abonoCapital: 92015.99, interes: 18000, saldo: 1107984.01, estado: 'PENDIENTE', fechaPago: null, valorMora: 0 }])
      return respuestaJson({ codigo: 'NO_ENCONTRADO', mensaje: 'no' }, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderEnRouter(<ClienteDetalle />, { ruta: '/clientes/1', patron: '/clientes/:id' })

    expect(await screen.findByRole('heading', { name: 'Ana Gómez' })).toBeInTheDocument()
    expect(screen.getAllByText('ACTIVO')).toHaveLength(1)
    expect(screen.getByText('PAGADO')).toBeInTheDocument()
    // Solo pide el plan de pagos del préstamo activo
    const urls = fetchMock.mock.calls.map(([u]) => u)
    expect(urls).toContain('http://localhost:8080/prestamos/10/cuotas')
    expect(urls).not.toContain('http://localhost:8080/prestamos/12/cuotas')
  })

  it('muestra el 404 de Quarkus cuando el cliente no existe', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuestaJson({ codigo: 'NO_ENCONTRADO', mensaje: 'Cliente no encontrado: 77' }, 404)))

    renderEnRouter(<ClienteDetalle />, { ruta: '/clientes/77', patron: '/clientes/:id' })

    expect(await screen.findByRole('alert')).toHaveTextContent('Cliente no encontrado: 77')
  })
})
