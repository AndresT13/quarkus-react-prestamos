package com.andrest.prestamos.infrastructure.persistence;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Pagos registrados por PKG_PAGOS.P_REGISTRAR_PAGO. Desde Java solo se leen. */
@Entity
@Table(name = "PAGO")
public class PagoEntity extends PanacheEntityBase {

    @Id
    @Column(name = "ID")
    public Long id;

    @Column(name = "PRESTAMO_ID", nullable = false)
    public Long prestamoId;

    @Column(name = "CUOTA_NUMERO", nullable = false)
    public Integer cuotaNumero;

    @Column(name = "FECHA_PAGO", nullable = false)
    public LocalDate fechaPago;

    @Column(name = "DIAS_ATRASO", nullable = false)
    public Integer diasAtraso;

    @Column(name = "VALOR_CUOTA", nullable = false)
    public BigDecimal valorCuota;

    @Column(name = "VALOR_MORA", nullable = false)
    public BigDecimal valorMora;

    @Column(name = "VALOR_TOTAL", nullable = false)
    public BigDecimal valorTotal;

    public static List<PagoEntity> listarPorPrestamo(Long prestamoId) {
        return list("prestamoId = ?1 order by cuotaNumero", prestamoId);
    }
}
