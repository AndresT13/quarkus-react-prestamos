package com.andrest.prestamos.domain;

/** Violación de una regla de negocio. Se traduce a HTTP 422 o 409 según el código. */
public class ReglaNegocioException extends RuntimeException {

    private final String codigo;

    public ReglaNegocioException(String codigo, String mensaje) {
        super(mensaje);
        this.codigo = codigo;
    }

    public String getCodigo() {
        return codigo;
    }
}
