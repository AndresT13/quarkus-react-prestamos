import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Simulador } from '../pages/Simulador'
import { renderEnRouter, respuestaJson } from './helpers'

describe('Simulador', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('llama a Quarkus con la tasa en decimal y muestra la cuota en pesos', async () => {
    const fetchMock = vi.fn(() => respuestaJson({ cuotaMensual: 110015.99, totalAPagar: 1320191.88, totalIntereses: 120191.88 }))
    vi.stubGlobal('fetch', fetchMock)

    renderEnRouter(<Simulador />)
    await userEvent.click(screen.getByRole('button', { name: 'Simular' }))

    expect(await screen.findByTestId('Cuota mensual')).toHaveTextContent('110.016')
    expect(screen.getByTestId('Total intereses')).toHaveTextContent('120.192')

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://localhost:8080/prestamos/simulacion')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ monto: 1200000, tasaMensual: 0.015, plazoMeses: 12 })
  })

  it('muestra las violaciones de validación que devuelve Quarkus', async () => {
    vi.stubGlobal('fetch', vi.fn(() =>
      respuestaJson({
        title: 'Constraint Violation',
        status: 400,
        violations: [{ field: 'simular.request.monto', message: 'debe ser mayor que o igual a 100000' }],
      }, 400),
    ))

    renderEnRouter(<Simulador />)
    await userEvent.click(screen.getByRole('button', { name: 'Simular' }))

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('La solicitud tiene datos inválidos')
    expect(alerta).toHaveTextContent('monto: debe ser mayor que o igual a 100000')
  })

  it('avisa cuando la API no está levantada', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))

    renderEnRouter(<Simulador />)
    await userEvent.click(screen.getByRole('button', { name: 'Simular' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No fue posible conectar con la API')
  })
})
