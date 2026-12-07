package com.andrest.prestamos.application;

import com.andrest.prestamos.api.dto.PrestamoRequest;
import com.andrest.prestamos.api.dto.SimulacionRequest;
import com.andrest.prestamos.api.dto.SimulacionResponse;
import com.andrest.prestamos.domain.EstadoPrestamo;
import com.andrest.prestamos.domain.RecursoNoEncontradoException;
import com.andrest.prestamos.domain.ReglaNegocioException;
import com.andrest.prestamos.infrastructure.persistence.AmortizacionPlsqlGateway;
import com.andrest.prestamos.infrastructure.persistence.ClienteEntity;
import com.andrest.prestamos.infrastructure.persistence.CuotaEntity;
import com.andrest.prestamos.infrastructure.persistence.PrestamoEntity;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@ApplicationScoped
public class PrestamoService {

    @Inject
    ClienteService clienteService;

    @Inject
    AmortizacionPlsqlGateway amortizacion;

    @ConfigProperty(name = "prestamos.max-activos-por-cliente")
    int maxActivosPorCliente;

    /**
     * Registra el préstamo y genera su plan de pagos en PL/SQL dentro de la misma transacción:
     * si el procedimiento falla, no queda un préstamo sin cuotas.
     */
    @Transactional
    public PrestamoEntity crear(PrestamoRequest request) {
        ClienteEntity cliente = clienteService.obtener(request.clienteId());

        if (PrestamoEntity.contarActivos(cliente.id) >= maxActivosPorCliente) {
            throw new ReglaNegocioException("LIMITE_PRESTAMOS",
                    "El cliente ya tiene " + maxActivosPorCliente + " préstamos activos");
        }

        PrestamoEntity prestamo = new PrestamoEntity();
        prestamo.cliente = cliente;
        prestamo.monto = request.monto();
        prestamo.tasaMensual = request.tasaMensual();
        prestamo.plazoMeses = request.plazoMeses();
        prestamo.estado = EstadoPrestamo.PENDIENTE;
        prestamo.fechaDesembolso = LocalDate.now();
        prestamo.persistAndFlush(); // el INSERT debe existir antes de llamar al procedimiento

        amortizacion.generarAmortizacion(prestamo.id);

        // El procedimiento actualizó cuota, intereses y estado directamente en la BD
        PrestamoEntity.getEntityManager().refresh(prestamo);
        return prestamo;
    }

    public PrestamoEntity obtener(Long id) {
        PrestamoEntity prestamo = PrestamoEntity.findById(id);
        if (prestamo == null) {
            throw new RecursoNoEncontradoException("Préstamo", id);
        }
        return prestamo;
    }

    public List<PrestamoEntity> listarPorCliente(Long clienteId) {
        clienteService.obtener(clienteId);
        return PrestamoEntity.listarPorCliente(clienteId);
    }

    public List<CuotaEntity> planDePagos(Long prestamoId) {
        obtener(prestamoId);
        return CuotaEntity.listarPorPrestamo(prestamoId);
    }

    public SimulacionResponse simular(SimulacionRequest request) {
        BigDecimal cuota = amortizacion.calcularCuota(request.monto(), request.tasaMensual(), request.plazoMeses());
        BigDecimal totalAPagar = cuota.multiply(BigDecimal.valueOf(request.plazoMeses()));
        return new SimulacionResponse(cuota, totalAPagar, totalAPagar.subtract(request.monto()));
    }
}
