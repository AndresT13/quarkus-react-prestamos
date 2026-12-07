package com.andrest.prestamos.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record SimulacionRequest(
        @NotNull @DecimalMin("100000") BigDecimal monto,
        @NotNull @DecimalMin("0.0") @DecimalMax("0.05") BigDecimal tasaMensual,
        @NotNull @Min(1) @Max(120) Integer plazoMeses) {
}
