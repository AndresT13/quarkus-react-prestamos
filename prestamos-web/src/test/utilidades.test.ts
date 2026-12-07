import { describe, expect, it } from 'vitest'
import { normalizarError } from '../api/cliente'
import type { Cuota, Prestamo } from '../api/tipos'
import { aSolicitud } from '../utils/condiciones'
import { formatoFecha, formatoPesos, hoyIso } from '../utils/formato'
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
    expect(hoyIso(new Date(2026, 11, 6, 23, 30))).toBe('2026-12-06')
  })

  it('calcula el resumen con préstamos activos y la cuota pendiente más antigua como próximo pago', () => {
    const cuota = (numero: number, fechaVencimiento: string, valorCuota: number, estado: Cuota['estado']): Cuota => ({
      numero, fechaVencimiento, valorCuota, estado, abonoCapital: 0, interes: 0, saldo: 0, fechaPago: null, valorMora: 0,
    })
    const resumen = calcularResumen(
      [prestamo(1, 'ACTIVO', 1000000, 90000.5), prestamo(2, 'ACTIVO', 500000, 45000.25), prestamo(3, 'PAGADO', 900000, 1)],
      [
        { prestamoId: 1, cuotas: [cuota(1, '2026-11-30', 90000.5, 'PAGADA'), cuota(2, '2026-12-30', 90000.5, 'PENDIENTE')] },
        { prestamoId: 2, cuotas: [cuota(1, '2026-12-20', 45000.25, 'PENDIENTE')] },
      ],
      new Date('2026-12-06T12:00:00Z'),
    )
    expect(resumen).toEqual({
      prestamosActivos: 2,
      capitalPrestado: 1500000,
      cuotaMensualTotal: 135000.75,
      proximoPago: { prestamoId: 2, numeroCuota: 1, fecha: '2026-12-20', valor: 45000.25, vencido: false },
    })
  })

  it('marca como vencido el próximo pago si su fecha ya pasó', () => {
    const resumen = calcularResumen(
      [prestamo(1, 'ACTIVO', 1000000, 90000.5)],
      [{ prestamoId: 1, cuotas: [{ numero: 1, fechaVencimiento: '2026-11-30', valorCuota: 90000.5, estado: 'PENDIENTE',
        abonoCapital: 0, interes: 0, saldo: 0, fechaPago: null, valorMora: 0 }] }],
      new Date('2026-12-06T12:00:00Z'),
    )
    expect(resumen.proximoPago).toMatchObject({ numeroCuota: 1, vencido: true })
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
