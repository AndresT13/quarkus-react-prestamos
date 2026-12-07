package com.andrest.prestamos.api;

import com.andrest.prestamos.api.dto.ErrorResponse;
import com.andrest.prestamos.domain.RecursoNoEncontradoException;
import com.andrest.prestamos.domain.ReglaNegocioException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.jboss.resteasy.reactive.server.ServerExceptionMapper;

/** Traduce las excepciones de dominio a respuestas HTTP con un cuerpo uniforme. */
public class ManejadorErrores {

    @ServerExceptionMapper
    public Response noEncontrado(RecursoNoEncontradoException e) {
        return error(404, "NO_ENCONTRADO", e.getMessage());
    }

    @ServerExceptionMapper
    public Response reglaNegocio(ReglaNegocioException e) {
        int status = "CLIENTE_DUPLICADO".equals(e.getCodigo()) ? 409 : 422;
        return error(status, e.getCodigo(), e.getMessage());
    }

    private static Response error(int status, String codigo, String mensaje) {
        return Response.status(status)
                .type(MediaType.APPLICATION_JSON)
                .entity(new ErrorResponse(codigo, mensaje))
                .build();
    }
}
