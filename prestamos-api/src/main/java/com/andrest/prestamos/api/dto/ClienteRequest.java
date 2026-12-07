package com.andrest.prestamos.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClienteRequest(
        @NotBlank @Size(max = 20) String documento,
        @NotBlank @Size(max = 120) String nombre,
        @NotBlank @Email @Size(max = 120) String email) {
}
