# Préstamos — Quarkus + React + Oracle PL/SQL

Aplicación fullstack para simular, desembolsar y consultar créditos. El frontend en React consume directamente la API REST de Quarkus.

```
┌──────────────────────┐   HTTP/JSON (CORS)   ┌──────────────────────┐   JDBC   ┌───────────────────┐
│    prestamos-web     │ ───────────────────▶ │    prestamos-api     │ ───────▶ │  Oracle Free 23   │
│  React + TypeScript  │                      │  Quarkus (Java 21)   │          │  PKG_PRESTAMOS    │
│  Bootstrap 5         │ ◀─────────────────── │  Hibernate Panache   │ ◀─────── │  (PL/SQL)         │
└──────────────────────┘                      └──────────────────────┘          └───────────────────┘
       :5173                                          :8080                            :1521
```

## Cómo se conectan

1. React llama a Quarkus con `fetch` desde `src/api/cliente.ts`. La URL sale de `VITE_API_URL` (por defecto `http://localhost:8080`).
2. Quarkus habilita CORS para el origen del frontend (`quarkus.http.cors.origins` en `application.properties`).
3. Los errores de Quarkus llegan en dos formatos, el de negocio `{codigo, mensaje}` y el de validación `{violations[]}`, y React los normaliza para mostrarlos igual.
4. El cálculo financiero vive en Oracle: `PKG_PRESTAMOS.F_CUOTA_MENSUAL` (simulación), `PKG_PRESTAMOS.P_GENERAR_AMORTIZACION` (plan de pagos) y `PKG_PAGOS` (pagos y mora).

| Pantalla de React | Endpoints de Quarkus que consume |
|---|---|
| Simulador | `POST /prestamos/simulacion` |
| Clientes | `GET /clientes`, `POST /clientes` |
| Detalle del cliente | `GET /clientes/{id}`, `GET /clientes/{id}/prestamos`, `GET /prestamos/{id}/cuotas`, `POST /prestamos` |
| Plan de pagos | `GET /prestamos/{id}`, `GET /prestamos/{id}/cuotas`, `GET /prestamos/{id}/proxima-cuota?fecha=`, `POST /prestamos/{id}/pagos`, `GET /prestamos/{id}/pagos` |

## Pagos de cuotas

`PKG_PAGOS.P_REGISTRAR_PAGO` (migración `V3__pagos.sql`) aplica las reglas en Oracle, dentro de la transacción de Quarkus:

- Paga siempre la **cuota pendiente más antigua**. Un cursor `FOR UPDATE` bloquea las cuotas para que dos pagos simultáneos no tomen la misma.
- Cobra **mora del 0,1 % diario** sobre el valor de la cuota por cada día después del vencimiento (`F_CALCULAR_MORA`).
- Al pagar la última cuota deja el préstamo en `PAGADO`.
- Valida con **excepciones propias** de PL/SQL que se traducen a errores HTTP:

| Código Oracle | Excepción PL/SQL | Respuesta de la API |
|---|---|---|
| -20001 | `NO_DATA_FOUND` | 404 `NO_ENCONTRADO` |
| -20010 | `e_prestamo_no_activo` | 422 `PRESTAMO_NO_ACTIVO` |
| -20011 | `e_sin_cuotas` | 422 `SIN_CUOTAS_PENDIENTES` |
| -20012 | `e_fecha_invalida` | 422 `FECHA_PAGO_INVALIDA` |

En Java, `ErroresOracle` busca el `SQLException` dentro de las excepciones de Hibernate y `PagoPlsqlGateway` lo convierte en excepciones de dominio.

`GET /prestamos/{id}/proxima-cuota?fecha=` usa las mismas funciones PL/SQL, así que el valor que React muestra antes de pagar es exactamente el que se cobra.

## Desarrollo local

Requisitos: Java 21, Maven, Node.js 22 y Docker corriendo.

**Terminal 1, API:**

```bash
cd prestamos-api
mvn quarkus:dev
```

Quarkus levanta Oracle Free en Docker (Dev Services), aplica las migraciones de Flyway y queda en http://localhost:8080. La documentación de la API está en http://localhost:8080/q/swagger-ui.

**Terminal 2, Web:**

```bash
cd prestamos-web
npm install
npm run dev
```

Abre http://localhost:5173, registra un cliente, entra a su detalle y desembolsa un préstamo.

## Todo con Docker

```bash
cd prestamos-api && mvn package -DskipTests && cd ..
docker compose up --build
```

## Pruebas

| Proyecto | Comando | Qué cubre |
|---|---|---|
| prestamos-api | `mvn verify` | Integración contra Oracle real: plan de pagos, simulación PL/SQL, pagos con y sin mora, cierre del préstamo, errores 404/409/422/400 y CORS |
| prestamos-web | `npm test` | Simulador, detalle del cliente, registro de pagos, manejo de errores y utilidades |

La CI de GitHub Actions corre ambas en cada push.
