package com.andrest.prestamos.application;

import com.andrest.prestamos.api.dto.ClienteRequest;
import com.andrest.prestamos.domain.RecursoNoEncontradoException;
import com.andrest.prestamos.domain.ReglaNegocioException;
import com.andrest.prestamos.infrastructure.persistence.ClienteEntity;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;

import java.util.List;

@ApplicationScoped
public class ClienteService {

    @Transactional
    public ClienteEntity crear(ClienteRequest request) {
        if (ClienteEntity.buscarPorDocumento(request.documento()) != null) {
            throw new ReglaNegocioException("CLIENTE_DUPLICADO",
                    "Ya existe un cliente con documento " + request.documento());
        }
        ClienteEntity cliente = new ClienteEntity();
        cliente.documento = request.documento();
        cliente.nombre = request.nombre();
        cliente.email = request.email();
        cliente.persist();
        return cliente;
    }

    public ClienteEntity obtener(Long id) {
        ClienteEntity cliente = ClienteEntity.findById(id);
        if (cliente == null) {
            throw new RecursoNoEncontradoException("Cliente", id);
        }
        return cliente;
    }

    public List<ClienteEntity> listar() {
        return ClienteEntity.listAll();
    }
}
