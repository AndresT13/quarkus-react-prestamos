package com.andrest.prestamos.api;

import com.andrest.prestamos.api.dto.CuotaResponse;
import com.andrest.prestamos.api.dto.PagoRequest;
import com.andrest.prestamos.api.dto.PagoResponse;
import com.andrest.prestamos.api.dto.ProximaCuotaResponse;
import com.andrest.prestamos.api.dto.PrestamoRequest;
import com.andrest.prestamos.api.dto.PrestamoResponse;
import com.andrest.prestamos.api.dto.SimulacionRequest;
import com.andrest.prestamos.api.dto.SimulacionResponse;
import com.andrest.prestamos.application.PagoService;
import com.andrest.prestamos.application.PrestamoService;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;

@Path("/prestamos")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Préstamos")
public class PrestamoResource {

    @Inject
    PrestamoService prestamoService;

    @Inject
    PagoService pagoService;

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

    @GET
    @Path("/{id}/proxima-cuota")
    @Operation(summary = "Próxima cuota a pagar con la mora calculada a una fecha (por defecto hoy)")
    public ProximaCuotaResponse proximaCuota(@PathParam("id") Long id, @QueryParam("fecha") LocalDate fecha) {
        return pagoService.proximaCuota(id, fecha);
    }

    @POST
    @Path("/{id}/pagos")
    @Operation(summary = "Paga la cuota pendiente más antigua (procedimiento PL/SQL PKG_PAGOS.P_REGISTRAR_PAGO)")
    public Response registrarPago(@PathParam("id") Long id, PagoRequest request) {
        LocalDate fechaPago = request != null ? request.fechaPago() : null;
        PagoResponse pago = PagoResponse.desde(pagoService.registrar(id, fechaPago));
        return Response.created(URI.create("/prestamos/" + id + "/pagos/" + pago.id())).entity(pago).build();
    }

    @GET
    @Path("/{id}/pagos")
    @Operation(summary = "Historial de pagos del préstamo")
    public List<PagoResponse> pagos(@PathParam("id") Long id) {
        return pagoService.listar(id).stream().map(PagoResponse::desde).toList();
    }
}
