package com.andrest.prestamos.api.dto;

import com.andrest.prestamos.domain.EstadoCuota;
import com.andrest.prestamos.infrastructure.persistence.CuotaEntity;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CuotaResponse(
        Integer numero,
        LocalDate fechaVencimiento,
        BigDecimal valorCuota,
        BigDecimal abonoCapital,
        BigDecimal interes,
        BigDecimal saldo,
        EstadoCuota estado,
        LocalDate fechaPago,
        BigDecimal valorMora) {

    public static CuotaResponse desde(CuotaEntity c) {
        return new CuotaResponse(c.numero, c.fechaVencimiento, c.valorCuota, c.abonoCapital, c.interes, c.saldo,
                c.estado, c.fechaPago, c.valorMora);
    }
}
