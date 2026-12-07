package com.andrest.prestamos.infrastructure.persistence;

import com.andrest.prestamos.domain.EstadoCuota;
import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Cuotas generadas por PKG_PRESTAMOS.P_GENERAR_AMORTIZACION y pagadas por PKG_PAGOS.P_REGISTRAR_PAGO.
 * Desde Java solo se leen: toda escritura pasa por PL/SQL.
 */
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

    @Enumerated(EnumType.STRING)
    @Column(name = "ESTADO", nullable = false)
    public EstadoCuota estado;

    @Column(name = "FECHA_PAGO")
    public LocalDate fechaPago;

    @Column(name = "VALOR_MORA", nullable = false)
    public BigDecimal valorMora;

    public static List<CuotaEntity> listarPorPrestamo(Long prestamoId) {
        return list("prestamoId = ?1 order by numero", prestamoId);
    }

    /** La cuota pendiente más antigua: la que se paga a continuación. */
    public static CuotaEntity proximaPendiente(Long prestamoId) {
        return find("prestamoId = ?1 and estado = ?2 order by numero", prestamoId, EstadoCuota.PENDIENTE).firstResult();
    }
}
