package com.andrest.prestamos.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/**
 * @param tasaMensual tasa mensual en decimal (0.015 = 1,5 % mensual)
 */
public record PrestamoRequest(
        @NotNull Long clienteId,
        @NotNull @DecimalMin("100000") BigDecimal monto,
        @NotNull @DecimalMin("0.0") @DecimalMax("0.05") BigDecimal tasaMensual,
        @NotNull @Min(1) @Max(120) Integer plazoMeses) {
}
