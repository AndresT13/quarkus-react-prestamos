export interface Condiciones {
  monto: string
  tasaPorcentaje: string
  plazoMeses: string
}

export const condicionesIniciales: Condiciones = { monto: '1200000', tasaPorcentaje: '1.5', plazoMeses: '12' }

/** Convierte el formulario (tasa en %) al contrato de la API (tasa decimal). */
export function aSolicitud(c: Condiciones) {
  return {
    monto: Number(c.monto),
    tasaMensual: Number(c.tasaPorcentaje) / 100,
    plazoMeses: Number(c.plazoMeses),
  }
}
