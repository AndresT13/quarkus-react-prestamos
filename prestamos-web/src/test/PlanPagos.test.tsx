import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PlanPagos } from '../pages/PlanPagos'
import { renderEnRouter, respuestaJson } from './helpers'

const prestamo = {
  id: 10, clienteId: 1, monto: 300000, tasaMensual: 0.02, plazoMeses: 2, estado: 'ACTIVO',
  fechaDesembolso: '2026-12-01', cuotaMensual: 154455.45, totalIntereses: 8910.9,
}
const cuota = (numero: number, estado: string) => ({
  numero, fechaVencimiento: `2027-0${numero}-01`, valorCuota: 154455.45, abonoCapital: 148455.45,
  interes: 6000, saldo: 151544.55, estado, fechaPago: estado === 'PAGADA' ? '2027-01-11' : null,
  valorMora: estado === 'PAGADA' ? 1544.55 : 0,
})
const proxima = (dias: number, mora: number) => ({
  numero: 1, fechaVencimiento: '2027-01-01', valorCuota: 154455.45, fechaCalculo: '2027-01-11',
  diasAtraso: dias, valorMora: mora, totalAPagar: 154455.45 + mora,
})
const pagoRegistrado = {
  id: 1, prestamoId: 10, cuotaNumero: 1, fechaPago: '2027-01-11', diasAtraso: 10,
  valorCuota: 154455.45, valorMora: 1544.55, valorTotal: 156000,
}

/** Simula Quarkus: antes y después del pago devuelve un estado distinto. */
function apiSimulada() {
  let pagado = false
  return vi.fn((url: string, init?: RequestInit) => {
    if (url.endsWith('/prestamos/10/pagos') && init?.method === 'POST') {
      pagado = true
      return respuestaJson(pagoRegistrado, 201)
    }
    if (url.endsWith('/prestamos/10')) return respuestaJson(prestamo)
    if (url.endsWith('/prestamos/10/cuotas')) return respuestaJson([cuota(1, pagado ? 'PAGADA' : 'PENDIENTE'), cuota(2, 'PENDIENTE')])
    if (url.endsWith('/prestamos/10/pagos')) return respuestaJson(pagado ? [pagoRegistrado] : [])
    if (url.includes('/prestamos/10/proxima-cuota')) return respuestaJson(proxima(10, 1544.55))
    return respuestaJson({ codigo: 'NO_ENCONTRADO', mensaje: 'no' }, 404)
  })
}

describe('PlanPagos', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('muestra el total con mora y registra el pago en la fecha elegida', async () => {
    const fetchMock = apiSimulada()
    vi.stubGlobal('fetch', fetchMock)

    renderEnRouter(<PlanPagos />, { ruta: '/prestamos/10', patron: '/prestamos/:id' })

    expect(await screen.findByTestId('total-a-pagar')).toHaveTextContent('156.000')
    expect(screen.getByText(/10 días de atraso/)).toBeInTheDocument()
    expect(screen.getByText('Todavía no hay pagos.')).toBeInTheDocument()

    const fecha = screen.getByLabelText('Fecha de pago')
    await userEvent.clear(fecha)
    await userEvent.type(fecha, '2027-01-11')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar pago' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Pago registrado: cuota 1')
    expect(screen.getByRole('status')).toHaveTextContent('de mora')
    expect(await screen.findByText('1 de 2 cuotas pagadas')).toBeInTheDocument()

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST') as unknown as [string, RequestInit]
    expect(post[0]).toBe('http://localhost:8080/prestamos/10/pagos')
    expect(JSON.parse(post[1].body as string)).toEqual({ fechaPago: '2027-01-11' })
    // Pide la próxima cuota para la fecha elegida
    expect(fetchMock.mock.calls.some(([u]) => String(u).endsWith('proxima-cuota?fecha=2027-01-11'))).toBe(true)
  })

  it('muestra el error de negocio que viene de PL/SQL', async () => {
    const base = apiSimulada()
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) =>
      init?.method === 'POST'
        ? respuestaJson({ codigo: 'FECHA_PAGO_INVALIDA', mensaje: 'La fecha de pago no puede ser anterior al desembolso (2026-12-01)' }, 422)
        : base(url, init),
    ))

    renderEnRouter(<PlanPagos />, { ruta: '/prestamos/10', patron: '/prestamos/:id' })
    await screen.findByTestId('total-a-pagar')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar pago' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('no puede ser anterior al desembolso')
  })

  it('no ofrece pagar un préstamo ya pagado', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.endsWith('/prestamos/10')) return respuestaJson({ ...prestamo, estado: 'PAGADO' })
      if (url.endsWith('/prestamos/10/cuotas')) return respuestaJson([cuota(1, 'PAGADA'), cuota(2, 'PAGADA')])
      return respuestaJson([pagoRegistrado])
    }))

    renderEnRouter(<PlanPagos />, { ruta: '/prestamos/10', patron: '/prestamos/:id' })

    expect(await screen.findByText(/no recibe más pagos/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar pago' })).not.toBeInTheDocument()
    expect(screen.getByText('2 de 2 cuotas pagadas')).toBeInTheDocument()
  })
})
