package com.andrest.prestamos.api;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.path.json.config.JsonPathConfig;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static io.restassured.config.JsonConfig.jsonConfig;
import static org.hamcrest.Matchers.equalTo;
import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Pruebas de integración del registro de pagos: HTTP -> Quarkus -> PKG_PAGOS (Oracle real con Dev Services).
 */
@QuarkusTest
class PagoResourceTest {

    @BeforeAll
    static void configurarDecimales() {
        RestAssured.config = RestAssured.config()
                .jsonConfig(jsonConfig().numberReturnType(JsonPathConfig.NumberReturnType.BIG_DECIMAL));
    }

    private static BigDecimal decimal(Object valor) {
        return new BigDecimal(valor.toString());
    }

    private long crearPrestamo(int plazoMeses) {
        long clienteId = given()
                .contentType(ContentType.JSON)
                .body(Map.of("documento", UUID.randomUUID().toString().substring(0, 12),
                        "nombre", "Cliente Pagos", "email", "pagos@correo.com"))
                .post("/clientes")
                .then().statusCode(201)
                .extract().jsonPath().getLong("id");

        return given()
                .contentType(ContentType.JSON)
                .body(Map.of("clienteId", clienteId, "monto", "900000", "tasaMensual", "0.02", "plazoMeses", plazoMeses))
                .post("/prestamos")
                .then().statusCode(201)
                .extract().jsonPath().getLong("id");
    }

    private List<Map<String, Object>> cuotas(long prestamoId) {
        return given().get("/prestamos/{id}/cuotas", prestamoId)
                .then().statusCode(200)
                .extract().jsonPath().getList("$");
    }

    private io.restassured.response.ValidatableResponse pagar(long prestamoId, LocalDate fecha) {
        return given()
                .contentType(ContentType.JSON)
                .body(Map.of("fechaPago", fecha.toString()))
                .when().post("/prestamos/{id}/pagos", prestamoId)
                .then();
    }

    @Test
    void pagoATiempoNoGeneraMora() {
        long prestamoId = crearPrestamo(3);

        pagar(prestamoId, LocalDate.now())
                .statusCode(201)
                .body("cuotaNumero", equalTo(1))
                .body("diasAtraso", equalTo(0));

        Map<String, Object> primera = cuotas(prestamoId).get(0);
        assertEquals("PAGADA", primera.get("estado"));
        assertEquals(0, decimal(primera.get("valorMora")).compareTo(BigDecimal.ZERO));
        assertEquals("PENDIENTE", cuotas(prestamoId).get(1).get("estado"));
    }

    @Test
    void pagoTardioCobraMoraDiaria() {
        long prestamoId = crearPrestamo(3);
        Map<String, Object> primera = cuotas(prestamoId).get(0);
        LocalDate vencimiento = LocalDate.parse(primera.get("fechaVencimiento").toString());
        BigDecimal valorCuota = decimal(primera.get("valorCuota"));

        // 10 días tarde: 0,1 % diario sobre el valor de la cuota
        BigDecimal moraEsperada = valorCuota.multiply(new BigDecimal("0.001")).multiply(BigDecimal.TEN)
                .setScale(2, RoundingMode.HALF_UP);

        Map<String, Object> pago = pagar(prestamoId, vencimiento.plusDays(10))
                .statusCode(201)
                .body("diasAtraso", equalTo(10))
                .extract().jsonPath().getMap("$");

        assertEquals(0, decimal(pago.get("valorMora")).compareTo(moraEsperada));
        assertEquals(0, decimal(pago.get("valorTotal")).compareTo(valorCuota.add(moraEsperada)));
    }

    @Test
    void laProximaCuotaAnticipaElMismoValorQueCobraElPago() {
        long prestamoId = crearPrestamo(3);
        LocalDate vencimiento = LocalDate.parse(cuotas(prestamoId).get(0).get("fechaVencimiento").toString());
        LocalDate fecha = vencimiento.plusDays(7);

        Object anticipado = given().queryParam("fecha", fecha.toString())
                .get("/prestamos/{id}/proxima-cuota", prestamoId)
                .then().statusCode(200)
                .body("numero", equalTo(1))
                .body("diasAtraso", equalTo(7))
                .extract().path("totalAPagar");

        Object cobrado = pagar(prestamoId, fecha).statusCode(201).extract().path("valorTotal");

        assertEquals(0, decimal(anticipado).compareTo(decimal(cobrado)));
    }

    @Test
    void pagarLaUltimaCuotaCierraElPrestamo() {
        long prestamoId = crearPrestamo(2);
        pagar(prestamoId, LocalDate.now()).statusCode(201).body("cuotaNumero", equalTo(1));
        pagar(prestamoId, LocalDate.now()).statusCode(201).body("cuotaNumero", equalTo(2));

        given().get("/prestamos/{id}", prestamoId).then().statusCode(200).body("estado", equalTo("PAGADO"));
        given().get("/prestamos/{id}/pagos", prestamoId).then().statusCode(200).body("size()", equalTo(2));

        // Un préstamo pagado ya no recibe pagos: error de negocio lanzado desde PL/SQL
        pagar(prestamoId, LocalDate.now())
                .statusCode(422)
                .body("codigo", equalTo("PRESTAMO_NO_ACTIVO"));
    }

    @Test
    void rechazaFechaAnteriorAlDesembolso() {
        long prestamoId = crearPrestamo(3);
        pagar(prestamoId, LocalDate.now().minusDays(5))
                .statusCode(422)
                .body("codigo", equalTo("FECHA_PAGO_INVALIDA"));
    }

    @Test
    void sinFechaUsaLaDeHoy() {
        long prestamoId = crearPrestamo(3);
        given()
                .contentType(ContentType.JSON)
                .body("{}")
                .when().post("/prestamos/{id}/pagos", prestamoId)
                .then().statusCode(201)
                .body("fechaPago", equalTo(LocalDate.now().toString()));
    }

    @Test
    void prestamoInexistenteDevuelve404() {
        pagar(999999, LocalDate.now())
                .statusCode(404)
                .body("codigo", equalTo("NO_ENCONTRADO"));
    }
}
