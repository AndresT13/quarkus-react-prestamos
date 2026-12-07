package com.andrest.prestamos.infrastructure.persistence;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "CLIENTE")
public class ClienteEntity extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID")
    public Long id;

    @Column(name = "DOCUMENTO", nullable = false, length = 20)
    public String documento;

    @Column(name = "NOMBRE", nullable = false, length = 120)
    public String nombre;

    @Column(name = "EMAIL", nullable = false, length = 120)
    public String email;

    public static ClienteEntity buscarPorDocumento(String documento) {
        return find("documento", documento).firstResult();
    }
}
