package com.andrest.prestamos.api;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.path.json.config.JsonPathConfig;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static io.restassured.config.JsonConfig.jsonConfig;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Pruebas de integración de punta a punta: HTTP -> Quarkus -> Oracle (Dev Services) -> PL/SQL.
 * Requieren Docker corriendo; Quarkus levanta Oracle Free y aplica las migraciones de Flyway.
 */
@QuarkusTest
class PrestamoResourceTest {

    @BeforeAll
    static void configurarDecimales() {
        // Leer los números del JSON como BigDecimal para comparar montos sin errores de float
        RestAssured.config = RestAssured.config()
                .jsonConfig(jsonConfig().numberReturnType(JsonPathConfig.NumberReturnType.BIG_DECIMAL));
    }

    private long crearCliente() {
        String documento = UUID.randomUUID().toString().substring(0, 12);
        return given()
                .contentType(ContentType.JSON)
                .body(Map.of("documento", documento, "nombre", "Cliente Prueba", "email", "prueba@correo.com"))
                .when().post("/clientes")
                .then().statusCode(201)
                .extract().jsonPath().getLong("id");
    }

    private long crearPrestamo(long clienteId, String monto, String tasa, int plazo) {
        return given()
                .contentType(ContentType.JSON)
                .body(Map.of("clienteId", clienteId, "monto", monto, "tasaMensual", tasa, "plazoMeses", plazo))
                .when().post("/prestamos")
                .then().statusCode(201)
                .body("estado", equalTo("ACTIVO"))
                .body("cuotaMensual", notNullValue())
                .extract().jsonPath().getLong("id");
    }

    @Test
    void generaPlanDePagosQueSaldaElCapital() {
        long clienteId = crearCliente();
        long prestamoId = crearPrestamo(clienteId, "1200000", "0.015", 12);

        List<Map<String, Object>> cuotas = given()
                .when().get("/prestamos/{id}/cuotas", prestamoId)
                .then().statusCode(200)
                .extract().jsonPath().getList("$");

        assertEquals(12, cuotas.size());

        BigDecimal capitalPagado = cuotas.stream()
                .map(c -> new BigDecimal(c.get("abonoCapital").toString()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, capitalPagado.compareTo(new BigDecimal("1200000")), "La suma de abonos debe ser el monto");

        BigDecimal saldoFinal = new BigDecimal(cuotas.get(11).get("saldo").toString());
        assertEquals(0, saldoFinal.compareTo(BigDecimal.ZERO), "El saldo final debe quedar en cero");
    }

    @Test
    void simulacionUsaLaFuncionPlsql() {
        // 1.200.000 a 12 meses al 1,5 % mensual -> cuota de 110.015,99 (sistema francés)
        Object cuota = given()
                .contentType(ContentType.JSON)
                .body(Map.of("monto", "1200000", "tasaMensual", "0.015", "plazoMeses", 12))
                .when().post("/prestamos/simulacion")
                .then().statusCode(200)
                .extract().jsonPath().get("cuotaMensual");

        assertEquals(0, new BigDecimal(cuota.toString()).compareTo(new BigDecimal("110015.99")));
    }

    @Test
    void rechazaClienteDuplicado() {
        Map<String, String> cliente = Map.of("documento", "DUP-" + System.nanoTime() % 100000000,
                "nombre", "Ana", "email", "ana@correo.com");

        given().contentType(ContentType.JSON).body(cliente).post("/clientes").then().statusCode(201);
        given().contentType(ContentType.JSON).body(cliente).post("/clientes")
                .then().statusCode(409)
                .body("codigo", equalTo("CLIENTE_DUPLICADO"));
    }

    @Test
    void rechazaPrestamoDeClienteInexistente() {
        given()
                .contentType(ContentType.JSON)
                .body(Map.of("clienteId", 999999, "monto", "500000", "tasaMensual", "0.02", "plazoMeses", 6))
                .when().post("/prestamos")
                .then().statusCode(404)
                .body("codigo", equalTo("NO_ENCONTRADO"));
    }

    @Test
    void limitaLosPrestamosActivosPorCliente() {
        long clienteId = crearCliente();
        for (int i = 0; i < 3; i++) {
            crearPrestamo(clienteId, "300000", "0.01", 6);
        }
        given()
                .contentType(ContentType.JSON)
                .body(Map.of("clienteId", clienteId, "monto", "300000", "tasaMensual", "0.01", "plazoMeses", 6))
                .when().post("/prestamos")
                .then().statusCode(422)
                .body("codigo", equalTo("LIMITE_PRESTAMOS"));
    }

    @Test
    void validaLosDatosDeEntrada() {
        given()
                .contentType(ContentType.JSON)
                .body(Map.of("clienteId", 1, "monto", "50", "tasaMensual", "0.9", "plazoMeses", 0))
                .when().post("/prestamos")
                .then().statusCode(400);
    }
}
