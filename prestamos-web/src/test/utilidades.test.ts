import { describe, expect, it } from 'vitest'
import { normalizarError } from '../api/cliente'
import type { Prestamo } from '../api/tipos'
import { aSolicitud } from '../utils/condiciones'
import { formatoFecha, formatoPesos } from '../utils/formato'
import { calcularResumen } from '../utils/resumen'

const prestamo = (id: number, estado: Prestamo['estado'], monto: number, cuota: number): Prestamo => ({
  id, clienteId: 1, monto, tasaMensual: 0.01, plazoMeses: 12, estado,
  fechaDesembolso: '2026-11-01', cuotaMensual: cuota, totalIntereses: 0,
})

describe('utilidades', () => {
  it('convierte la tasa porcentual del formulario a decimal', () => {
    expect(aSolicitud({ monto: '500000', tasaPorcentaje: '2', plazoMeses: '6' })).toEqual({
      monto: 500000,
      tasaMensual: 0.02,
      plazoMeses: 6,
    })
  })

  it('formatea pesos y fechas', () => {
    expect(formatoPesos(1200000)).toMatch(/1\.200\.000/)
    expect(formatoFecha('2026-12-15')).toMatch(/15/)
  })

  it('calcula el resumen solo con préstamos activos y el próximo pago más cercano', () => {
    const resumen = calcularResumen(
      [prestamo(1, 'ACTIVO', 1000000, 90000.5), prestamo(2, 'ACTIVO', 500000, 45000.25), prestamo(3, 'PAGADO', 900000, 1)],
      [
        { prestamoId: 1, cuotas: [{ numero: 1, fechaVencimiento: '2026-11-30', valorCuota: 1, abonoCapital: 0, interes: 0, saldo: 0 },
                                  { numero: 2, fechaVencimiento: '2026-12-30', valorCuota: 90000.5, abonoCapital: 0, interes: 0, saldo: 0 }] },
        { prestamoId: 2, cuotas: [{ numero: 1, fechaVencimiento: '2026-12-20', valorCuota: 45000.25, abonoCapital: 0, interes: 0, saldo: 0 }] },
      ],
      new Date('2026-12-06T12:00:00Z'),
    )
    expect(resumen).toEqual({
      prestamosActivos: 2,
      capitalPrestado: 1500000,
      cuotaMensualTotal: 135000.75,
      proximoPago: { prestamoId: 2, numeroCuota: 1, fecha: '2026-12-20', valor: 45000.25 },
    })
  })

  it('normaliza los dos formatos de error de Quarkus', () => {
    expect(normalizarError(409, { codigo: 'CLIENTE_DUPLICADO', mensaje: 'Ya existe' })).toEqual({
      codigo: 'CLIENTE_DUPLICADO',
      mensaje: 'Ya existe',
    })
    expect(normalizarError(400, { violations: [{ field: 'crear.request.email', message: 'no válido' }] }).detalles).toEqual([
      { campo: 'email', mensaje: 'no válido' },
    ])
    expect(normalizarError(500, null).codigo).toBe('HTTP_500')
  })
})
