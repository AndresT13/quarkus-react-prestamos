package com.andrest.prestamos.infrastructure.persistence;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.ParameterMode;
import jakarta.persistence.StoredProcedureQuery;

import java.math.BigDecimal;

/**
 * Adaptador hacia la lógica financiera que vive en Oracle (paquete PKG_PRESTAMOS).
 * Muestra las dos formas de invocar PL/SQL desde JPA: procedimiento con parámetro OUT y función.
 */
@ApplicationScoped
public class AmortizacionPlsqlGateway {

    @Inject
    EntityManager em;

    /** Llama PKG_PRESTAMOS.P_GENERAR_AMORTIZACION y devuelve el total de intereses. */
    public BigDecimal generarAmortizacion(Long prestamoId) {
        StoredProcedureQuery query = em.createStoredProcedureQuery("PKG_PRESTAMOS.P_GENERAR_AMORTIZACION");
        query.registerStoredProcedureParameter(1, Long.class, ParameterMode.IN);
        query.registerStoredProcedureParameter(2, BigDecimal.class, ParameterMode.OUT);
        query.setParameter(1, prestamoId);
        query.execute();
        return (BigDecimal) query.getOutputParameterValue(2);
    }

    /** Llama la función PKG_PRESTAMOS.F_CUOTA_MENSUAL. */
    public BigDecimal calcularCuota(BigDecimal monto, BigDecimal tasaMensual, int plazoMeses) {
        Object resultado = em.createNativeQuery(
                        "SELECT pkg_prestamos.f_cuota_mensual(:monto, :tasa, :plazo) FROM dual")
                .setParameter("monto", monto)
                .setParameter("tasa", tasaMensual)
                .setParameter("plazo", plazoMeses)
                .getSingleResult();
        return new BigDecimal(resultado.toString());
    }
}
