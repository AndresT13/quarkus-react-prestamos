import type { Condiciones } from '../utils/condiciones'

interface Props {
  valores: Condiciones
  onChange: (valores: Condiciones) => void
}

export function CamposCondiciones({ valores, onChange }: Props) {
  const cambiar = (campo: keyof Condiciones) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...valores, [campo]: e.target.value })

  return (
    <div className="row g-3">
      <div className="col-12 col-md-4">
        <label htmlFor="monto" className="form-label">Monto (COP)</label>
        <input id="monto" type="number" className="form-control" min={100000} step={50000} required
          value={valores.monto} onChange={cambiar('monto')} />
      </div>
      <div className="col-6 col-md-4">
        <label htmlFor="tasa" className="form-label">Tasa mensual (%)</label>
        <input id="tasa" type="number" className="form-control" min={0} max={5} step={0.01} required
          value={valores.tasaPorcentaje} onChange={cambiar('tasaPorcentaje')} />
      </div>
      <div className="col-6 col-md-4">
        <label htmlFor="plazo" className="form-label">Plazo (meses)</label>
        <input id="plazo" type="number" className="form-control" min={1} max={120} required
          value={valores.plazoMeses} onChange={cambiar('plazoMeses')} />
      </div>
    </div>
  )
}
