package com.andrest.prestamos.api;

import com.andrest.prestamos.api.dto.CuotaResponse;
import com.andrest.prestamos.api.dto.PrestamoRequest;
import com.andrest.prestamos.api.dto.PrestamoResponse;
import com.andrest.prestamos.api.dto.SimulacionRequest;
import com.andrest.prestamos.api.dto.SimulacionResponse;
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

@Path("/prestamos")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Préstamos")
public class PrestamoResource {

    @Inject
    PrestamoService prestamoService;

    @POST
    @Path("/simulacion")
    @Operation(summary = "Simula la cuota mensual (función PL/SQL F_CUOTA_MENSUAL)")
    public SimulacionResponse simular(@Valid SimulacionRequest request) {
        return prestamoService.simular(request);
    }

    @POST
    @Operation(summary = "Crea un préstamo y genera su plan de pagos (procedimiento PL/SQL)")
    public Response crear(@Valid PrestamoRequest request) {
        PrestamoResponse creado = PrestamoResponse.desde(prestamoService.crear(request));
        return Response.created(URI.create("/prestamos/" + creado.id())).entity(creado).build();
    }

    @GET
    @Path("/{id}")
    @Operation(summary = "Consulta un préstamo")
    public PrestamoResponse obtener(@PathParam("id") Long id) {
        return PrestamoResponse.desde(prestamoService.obtener(id));
    }

    @GET
    @Path("/{id}/cuotas")
    @Operation(summary = "Plan de pagos del préstamo")
    public List<CuotaResponse> cuotas(@PathParam("id") Long id) {
        return prestamoService.planDePagos(id).stream().map(CuotaResponse::desde).toList();
    }
}
