import type { Cliente, CondicionesCredito, Cuota, ErrorApi, Pago, Prestamo, ProximaCuota, Simulacion } from './tipos'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export class ErrorDeApi extends Error {
  readonly status: number
  readonly detalle: ErrorApi

  constructor(status: number, detalle: ErrorApi) {
    super(detalle.mensaje)
    this.status = status
    this.detalle = detalle
  }
}

/** Reporte de validación que genera Quarkus (Hibernate Validator) en un 400. */
interface ReporteViolaciones {
  title?: string
  violations: { field: string; message: string }[]
}

/**
 * Lleva cualquier error de Quarkus a un formato único:
 * - errores de negocio: { codigo, mensaje } (ManejadorErrores.java)
 * - errores de validación: { title, violations[] }
 */
export function normalizarError(status: number, cuerpo: unknown): ErrorApi {
  if (cuerpo && typeof cuerpo === 'object') {
    if ('violations' in cuerpo) {
      const reporte = cuerpo as ReporteViolaciones
      return {
        codigo: 'DATOS_INVALIDOS',
        mensaje: 'La solicitud tiene datos inválidos',
        // "crear.request.monto" -> "monto"
        detalles: reporte.violations.map((v) => ({ campo: v.field.split('.').pop() ?? v.field, mensaje: v.message })),
      }
    }
    if ('codigo' in cuerpo && 'mensaje' in cuerpo) {
      return cuerpo as ErrorApi
    }
  }
  return { codigo: `HTTP_${status}`, mensaje: 'La API de préstamos respondió con un error' }
}

async function solicitar<T>(ruta: string, init: RequestInit = {}): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`${BASE_URL}${ruta}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    })
  } catch {
    throw new ErrorDeApi(0, { codigo: 'SIN_CONEXION', mensaje: `No fue posible conectar con la API (${BASE_URL})` })
  }
  const cuerpo = await respuesta.json().catch(() => null)
  if (!respuesta.ok) {
    throw new ErrorDeApi(respuesta.status, normalizarError(respuesta.status, cuerpo))
  }
  return cuerpo as T
}

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })

/** Cliente HTTP de la API de Quarkus. */
export const api = {
  simular: (datos: CondicionesCredito) => solicitar<Simulacion>('/prestamos/simulacion', post(datos)),
  listarClientes: () => solicitar<Cliente[]>('/clientes'),
  crearCliente: (datos: Omit<Cliente, 'id'>) => solicitar<Cliente>('/clientes', post(datos)),
  obtenerCliente: (id: number) => solicitar<Cliente>(`/clientes/${id}`),
  prestamosDeCliente: (id: number) => solicitar<Prestamo[]>(`/clientes/${id}/prestamos`),
  crearPrestamo: (datos: CondicionesCredito & { clienteId: number }) => solicitar<Prestamo>('/prestamos', post(datos)),
  obtenerPrestamo: (id: number) => solicitar<Prestamo>(`/prestamos/${id}`),
  cuotas: (id: number) => solicitar<Cuota[]>(`/prestamos/${id}/cuotas`),
  proximaCuota: (id: number, fecha: string) =>
    solicitar<ProximaCuota>(`/prestamos/${id}/proxima-cuota?fecha=${encodeURIComponent(fecha)}`),
  registrarPago: (id: number, fechaPago: string) => solicitar<Pago>(`/prestamos/${id}/pagos`, post({ fechaPago })),
  pagos: (id: number) => solicitar<Pago[]>(`/prestamos/${id}/pagos`),
}
