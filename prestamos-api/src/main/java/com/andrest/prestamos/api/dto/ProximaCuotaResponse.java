package com.andrest.prestamos.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ProximaCuotaResponse(
        Integer numero,
        LocalDate fechaVencimiento,
        BigDecimal valorCuota,
        LocalDate fechaCalculo,
        Integer diasAtraso,
        BigDecimal valorMora,
        BigDecimal totalAPagar) {
}
