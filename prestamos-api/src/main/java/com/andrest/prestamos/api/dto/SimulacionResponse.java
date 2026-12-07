package com.andrest.prestamos.api.dto;

import java.math.BigDecimal;

public record SimulacionResponse(BigDecimal cuotaMensual, BigDecimal totalAPagar, BigDecimal totalIntereses) {
}
