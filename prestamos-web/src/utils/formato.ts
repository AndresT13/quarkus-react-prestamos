const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const porcentaje = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 2 })
const fecha = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const formatoPesos = (valor: number) => pesos.format(valor)
export const formatoPorcentaje = (tasa: number) => porcentaje.format(tasa)
export const formatoFecha = (iso: string) => fecha.format(new Date(`${iso}T00:00:00Z`))

/** Fecha de hoy en formato ISO (YYYY-MM-DD) según la zona horaria local, para inputs type="date". */
export function hoyIso(ahora = new Date()): string {
  const local = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
