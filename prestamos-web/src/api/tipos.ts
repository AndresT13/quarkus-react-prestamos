// Contratos de la API de Quarkus (prestamos-api)
export interface Cliente {
  id: number
  documento: string
  nombre: string
  email: string
}

export type EstadoPrestamo = 'PENDIENTE' | 'ACTIVO' | 'PAGADO' | 'ANULADO'

export interface Prestamo {
  id: number
  clienteId: number
  monto: number
  tasaMensual: number
  plazoMeses: number
  estado: EstadoPrestamo
  fechaDesembolso: string
  cuotaMensual: number
  totalIntereses: number
}

export interface Cuota {
  numero: number
  fechaVencimiento: string
  valorCuota: number
  abonoCapital: number
  interes: number
  saldo: number
}

export interface CondicionesCredito {
  monto: number
  tasaMensual: number
  plazoMeses: number
}

export interface Simulacion {
  cuotaMensual: number
  totalAPagar: number
  totalIntereses: number
}

export interface ErrorApi {
  codigo: string
  mensaje: string
  detalles?: { campo: string; mensaje: string }[]
}
