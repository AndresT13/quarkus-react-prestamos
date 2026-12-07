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
4. El cálculo financiero vive en Oracle: `PKG_PRESTAMOS.F_CUOTA_MENSUAL` (simulación) y `PKG_PRESTAMOS.P_GENERAR_AMORTIZACION` (plan de pagos).

| Pantalla de React | Endpoints de Quarkus que consume |
|---|---|
| Simulador | `POST /prestamos/simulacion` |
| Clientes | `GET /clientes`, `POST /clientes` |
| Detalle del cliente | `GET /clientes/{id}`, `GET /clientes/{id}/prestamos`, `GET /prestamos/{id}/cuotas`, `POST /prestamos` |
| Plan de pagos | `GET /prestamos/{id}`, `GET /prestamos/{id}/cuotas` |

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
| prestamos-api | `mvn verify` | Integración contra Oracle real: plan de pagos, simulación PL/SQL, errores 404/409/422/400 y CORS |
| prestamos-web | `npm test` | Simulador, detalle del cliente, manejo de errores y utilidades |

La CI de GitHub Actions corre ambas en cada push.
