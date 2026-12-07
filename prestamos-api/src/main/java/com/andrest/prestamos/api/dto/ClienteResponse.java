package com.andrest.prestamos.api.dto;

import com.andrest.prestamos.infrastructure.persistence.ClienteEntity;

public record ClienteResponse(Long id, String documento, String nombre, String email) {

    public static ClienteResponse desde(ClienteEntity c) {
        return new ClienteResponse(c.id, c.documento, c.nombre, c.email);
    }
}
