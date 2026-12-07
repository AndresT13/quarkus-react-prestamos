import type { Cuota, Prestamo } from '../api/tipos'

export interface ProximoPago {
  prestamoId: number
  numeroCuota: number
  fecha: string
  valor: number
  vencido: boolean
}

export interface Resumen {
  prestamosActivos: number
  capitalPrestado: number
  cuotaMensualTotal: number
  proximoPago: ProximoPago | null
}

const redondear = (n: number) => Math.round(n * 100) / 100

/** Indicadores del cliente a partir de sus préstamos y los planes de pago de los activos. */
export function calcularResumen(
  prestamos: Prestamo[],
  planes: { prestamoId: number; cuotas: Cuota[] }[],
  hoy = new Date(),
): Resumen {
  const activos = prestamos.filter((p) => p.estado === 'ACTIVO')
  const fechaHoy = hoy.toISOString().slice(0, 10)

  const proximoPago =
    planes
      .flatMap(({ prestamoId, cuotas }) =>
        // La próxima a pagar es la pendiente más antigua, aunque ya esté vencida
        cuotas
          .filter((c) => c.estado === 'PENDIENTE')
          .map((c) => ({
            prestamoId,
            numeroCuota: c.numero,
            fecha: c.fechaVencimiento,
            valor: c.valorCuota,
            vencido: c.fechaVencimiento < fechaHoy,
          })),
      )
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.prestamoId - b.prestamoId)[0] ?? null

  return {
    prestamosActivos: activos.length,
    capitalPrestado: redondear(activos.reduce((s, p) => s + Number(p.monto), 0)),
    cuotaMensualTotal: redondear(activos.reduce((s, p) => s + Number(p.cuotaMensual), 0)),
    proximoPago,
  }
}
