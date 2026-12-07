package com.andrest.prestamos.infrastructure.persistence;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Cuotas generadas por PKG_PRESTAMOS.P_GENERAR_AMORTIZACION. Desde Java solo se leen. */
@Entity
@Table(name = "CUOTA")
public class CuotaEntity extends PanacheEntityBase {

    @Id
    @Column(name = "ID")
    public Long id;

    @Column(name = "PRESTAMO_ID", nullable = false)
    public Long prestamoId;

    @Column(name = "NUMERO", nullable = false)
    public Integer numero;

    @Column(name = "FECHA_VENCIMIENTO", nullable = false)
    public LocalDate fechaVencimiento;

    @Column(name = "VALOR_CUOTA", nullable = false)
    public BigDecimal valorCuota;

    @Column(name = "ABONO_CAPITAL", nullable = false)
    public BigDecimal abonoCapital;

    @Column(name = "INTERES", nullable = false)
    public BigDecimal interes;

    @Column(name = "SALDO", nullable = false)
    public BigDecimal saldo;

    public static List<CuotaEntity> listarPorPrestamo(Long prestamoId) {
        return list("prestamoId = ?1 order by numero", prestamoId);
    }
}
