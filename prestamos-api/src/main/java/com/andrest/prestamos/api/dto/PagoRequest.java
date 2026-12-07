package com.andrest.prestamos.api.dto;

import java.time.LocalDate;

/** @param fechaPago fecha valor del pago; si no se envía, se usa la fecha de hoy */
public record PagoRequest(LocalDate fechaPago) {
}
