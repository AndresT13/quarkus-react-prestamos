package com.andrest.prestamos.api.dto;

import com.andrest.prestamos.infrastructure.persistence.PagoEntity;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PagoResponse(
        Long id,
        Long prestamoId,
        Integer cuotaNumero,
        LocalDate fechaPago,
        Integer diasAtraso,
        BigDecimal valorCuota,
        BigDecimal valorMora,
        BigDecimal valorTotal) {

    public static PagoResponse desde(PagoEntity p) {
        return new PagoResponse(p.id, p.prestamoId, p.cuotaNumero, p.fechaPago, p.diasAtraso,
                p.valorCuota, p.valorMora, p.valorTotal);
    }
}
