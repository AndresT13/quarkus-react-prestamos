package com.andrest.prestamos.api.dto;

import com.andrest.prestamos.domain.EstadoPrestamo;
import com.andrest.prestamos.infrastructure.persistence.PrestamoEntity;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PrestamoResponse(
        Long id,
        Long clienteId,
        BigDecimal monto,
        BigDecimal tasaMensual,
        Integer plazoMeses,
        EstadoPrestamo estado,
        LocalDate fechaDesembolso,
        BigDecimal cuotaMensual,
        BigDecimal totalIntereses) {

    public static PrestamoResponse desde(PrestamoEntity p) {
        return new PrestamoResponse(p.id, p.cliente.id, p.monto, p.tasaMensual, p.plazoMeses,
                p.estado, p.fechaDesembolso, p.cuotaMensual, p.totalIntereses);
    }
}
