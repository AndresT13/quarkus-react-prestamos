package com.andrest.prestamos.infrastructure.persistence;

import java.sql.SQLException;
import java.util.Optional;

/**
 * Lee los errores de negocio que lanza PL/SQL con RAISE_APPLICATION_ERROR (códigos -20000 a -20999).
 * Hibernate los envuelve en varias capas de excepciones; aquí se busca el SQLException original.
 */
public final class ErroresOracle {

    private ErroresOracle() {
    }

    public record ErrorPlsql(int codigo, String mensaje) {
    }

    public static Optional<ErrorPlsql> buscar(Throwable error) {
        for (Throwable actual = error; actual != null; actual = actual.getCause()) {
            if (actual instanceof SQLException sql && sql.getErrorCode() >= 20000 && sql.getErrorCode() <= 20999) {
                return Optional.of(new ErrorPlsql(sql.getErrorCode(), limpiarMensaje(sql.getMessage())));
            }
            if (actual.getCause() == actual) {
                break;
            }
        }
        return Optional.empty();
    }

    /** "ORA-20010: El préstamo 5 no está activo\nORA-06512: at ..." -> "El préstamo 5 no está activo" */
    static String limpiarMensaje(String mensaje) {
        if (mensaje == null) {
            return "";
        }
        String primeraLinea = mensaje.lines().findFirst().orElse(mensaje);
        return primeraLinea.replaceFirst("^ORA-\\d{5}:\\s*", "").trim();
    }
}
