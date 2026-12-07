package com.andrest.prestamos.infrastructure.persistence;

import com.andrest.prestamos.domain.EstadoPrestamo;
import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Entity
@Table(name = "PRESTAMO")
public class PrestamoEntity extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID")
    public Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "CLIENTE_ID")
    public ClienteEntity cliente;

    @Column(name = "MONTO", nullable = false, precision = 15, scale = 2)
    public BigDecimal monto;

    @Column(name = "TASA_MENSUAL", nullable = false, precision = 7, scale = 5)
    public BigDecimal tasaMensual;

    @Column(name = "PLAZO_MESES", nullable = false)
    public Integer plazoMeses;

    @Enumerated(EnumType.STRING)
    @Column(name = "ESTADO", nullable = false, length = 20)
    public EstadoPrestamo estado = EstadoPrestamo.PENDIENTE;

    @Column(name = "FECHA_DESEMBOLSO", nullable = false)
    public LocalDate fechaDesembolso;

    // Calculados por el paquete PL/SQL
    @Column(name = "CUOTA_MENSUAL", precision = 15, scale = 2)
    public BigDecimal cuotaMensual;

    @Column(name = "TOTAL_INTERESES", precision = 15, scale = 2)
    public BigDecimal totalIntereses;

    public static List<PrestamoEntity> listarPorCliente(Long clienteId) {
        return list("cliente.id = ?1 order by id", clienteId);
    }

    public static long contarActivos(Long clienteId) {
        return count("cliente.id = ?1 and estado = ?2", clienteId, EstadoPrestamo.ACTIVO);
    }
}
