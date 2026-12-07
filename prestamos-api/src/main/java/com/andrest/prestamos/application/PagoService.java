package com.andrest.prestamos.application;

import com.andrest.prestamos.api.dto.ProximaCuotaResponse;
import com.andrest.prestamos.domain.EstadoPrestamo;
import com.andrest.prestamos.domain.ReglaNegocioException;
import com.andrest.prestamos.infrastructure.persistence.CuotaEntity;
import com.andrest.prestamos.infrastructure.persistence.PagoEntity;
import com.andrest.prestamos.infrastructure.persistence.PagoPlsqlGateway;
import com.andrest.prestamos.infrastructure.persistence.PrestamoEntity;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.time.LocalDate;
import java.util.List;

@ApplicationScoped
public class PagoService {

    @Inject
    PrestamoService prestamoService;

    @Inject
    PagoPlsqlGateway pagos;

    /**
     * Paga la cuota pendiente más antigua. Las reglas (préstamo activo, orden de las cuotas,
     * mora, cierre del préstamo) las aplica PKG_PAGOS dentro de esta misma transacción.
     */
    @Transactional
    public PagoEntity registrar(Long prestamoId, LocalDate fechaPago) {
        LocalDate fecha = fechaPago != null ? fechaPago : LocalDate.now();
        Long pagoId = pagos.registrarPago(prestamoId, fecha);
        return PagoEntity.findById(pagoId);
    }

    public List<PagoEntity> listar(Long prestamoId) {
        prestamoService.obtener(prestamoId);
        return PagoEntity.listarPorPrestamo(prestamoId);
    }

    /** Cuánto hay que pagar en una fecha: la próxima cuota más la mora acumulada a ese día. */
    public ProximaCuotaResponse proximaCuota(Long prestamoId, LocalDate fecha) {
        PrestamoEntity prestamo = prestamoService.obtener(prestamoId);
        if (prestamo.estado != EstadoPrestamo.ACTIVO) {
            throw new ReglaNegocioException("PRESTAMO_NO_ACTIVO",
                    "El préstamo " + prestamoId + " no está activo (estado " + prestamo.estado + ")");
        }
        CuotaEntity cuota = CuotaEntity.proximaPendiente(prestamoId);
        if (cuota == null) {
            throw new ReglaNegocioException("SIN_CUOTAS_PENDIENTES",
                    "El préstamo " + prestamoId + " no tiene cuotas pendientes");
        }
        LocalDate fechaCalculo = fecha != null ? fecha : LocalDate.now();
        PagoPlsqlGateway.Mora mora = pagos.calcularMora(cuota.valorCuota, cuota.fechaVencimiento, fechaCalculo);
        return new ProximaCuotaResponse(cuota.numero, cuota.fechaVencimiento, cuota.valorCuota,
                fechaCalculo, mora.diasAtraso(), mora.valor(), cuota.valorCuota.add(mora.valor()));
    }
}
