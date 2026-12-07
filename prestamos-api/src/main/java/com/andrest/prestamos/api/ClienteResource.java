package com.andrest.prestamos.api;

import com.andrest.prestamos.api.dto.ClienteRequest;
import com.andrest.prestamos.api.dto.ClienteResponse;
import com.andrest.prestamos.api.dto.PrestamoResponse;
import com.andrest.prestamos.application.ClienteService;
import com.andrest.prestamos.application.PrestamoService;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import java.net.URI;
import java.util.List;

@Path("/clientes")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Clientes")
public class ClienteResource {

    @Inject
    ClienteService clienteService;

    @Inject
    PrestamoService prestamoService;

    @POST
    @Operation(summary = "Registra un cliente")
    public Response crear(@Valid ClienteRequest request) {
        ClienteResponse creado = ClienteResponse.desde(clienteService.crear(request));
        return Response.created(URI.create("/clientes/" + creado.id())).entity(creado).build();
    }

    @GET
    @Operation(summary = "Lista los clientes")
    public List<ClienteResponse> listar() {
        return clienteService.listar().stream().map(ClienteResponse::desde).toList();
    }

    @GET
    @Path("/{id}")
    @Operation(summary = "Consulta un cliente")
    public ClienteResponse obtener(@PathParam("id") Long id) {
        return ClienteResponse.desde(clienteService.obtener(id));
    }

    @GET
    @Path("/{id}/prestamos")
    @Operation(summary = "Lista los préstamos de un cliente")
    public List<PrestamoResponse> prestamos(@PathParam("id") Long id) {
        return prestamoService.listarPorCliente(id).stream().map(PrestamoResponse::desde).toList();
    }
}
