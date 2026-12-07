package com.andrest.prestamos.infrastructure.persistence;

import com.andrest.prestamos.domain.RecursoNoEncontradoException;
import com.andrest.prestamos.domain.ReglaNegocioException;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.ParameterMode;
import jakarta.persistence.PersistenceException;
import jakarta.persistence.StoredProcedureQuery;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Adaptador hacia el paquete PL/SQL PKG_PAGOS. */
@ApplicationScoped
public class PagoPlsqlGateway {

    @Inject
    EntityManager em;

    public record Mora(int diasAtraso, BigDecimal valor) {
    }

    /** Llama PKG_PAGOS.P_REGISTRAR_PAGO y devuelve el id del pago creado. */
    public Long registrarPago(Long prestamoId, LocalDate fechaPago) {
        try {
            StoredProcedureQuery query = em.createStoredProcedureQuery("PKG_PAGOS.P_REGISTRAR_PAGO");
            query.registerStoredProcedureParameter(1, Long.class, ParameterMode.IN);
            query.registerStoredProcedureParameter(2, LocalDate.class, ParameterMode.IN);
            query.registerStoredProcedureParameter(3, Long.class, ParameterMode.OUT);
            query.setParameter(1, prestamoId);
            query.setParameter(2, fechaPago);
            query.execute();
            return ((Number) query.getOutputParameterValue(3)).longValue();
        } catch (PersistenceException e) {
            throw traducir(e, prestamoId);
        }
    }

    /** Días de atraso y mora a una fecha, con las mismas funciones que usa el procedimiento. */
    public Mora calcularMora(BigDecimal valorCuota, LocalDate vencimiento, LocalDate fechaPago) {
        Object[] fila = (Object[]) em.createNativeQuery("""
                        SELECT pkg_pagos.f_dias_atraso(:vencimiento, :fecha),
                               pkg_pagos.f_calcular_mora(:valor, :vencimiento, :fecha)
                          FROM dual""")
                .setParameter("vencimiento", vencimiento)
                .setParameter("fecha", fechaPago)
                .setParameter("valor", valorCuota)
                .getSingleResult();
        return new Mora(((Number) fila[0]).intValue(), new BigDecimal(fila[1].toString()));
    }

    /** Convierte los RAISE_APPLICATION_ERROR del paquete en excepciones de dominio. */
    private RuntimeException traducir(PersistenceException e, Long prestamoId) {
        return ErroresOracle.buscar(e)
                .<RuntimeException>map(error -> switch (error.codigo()) {
                    case 20001 -> new RecursoNoEncontradoException("Préstamo", prestamoId);
                    case 20010 -> new ReglaNegocioException("PRESTAMO_NO_ACTIVO", error.mensaje());
                    case 20011 -> new ReglaNegocioException("SIN_CUOTAS_PENDIENTES", error.mensaje());
                    case 20012 -> new ReglaNegocioException("FECHA_PAGO_INVALIDA", error.mensaje());
                    default -> new ReglaNegocioException("ERROR_PLSQL", error.mensaje());
                })
                .orElse(e);
    }
}
