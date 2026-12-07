# Prestamos API — Quarkus + Oracle + PL/SQL

API REST para simular, registrar y consultar préstamos. La lógica financiera (sistema de amortización francés) vive en un **paquete PL/SQL de Oracle** y se invoca desde **Quarkus** con JPA.

## Stack

- Java 21 · Quarkus 3 (Quarkus REST, Hibernate ORM con Panache, Hibernate Validator)
- Oracle Database Free 23 · PL/SQL (paquete, función, procedimiento con parámetro OUT)
- Flyway para versionar el esquema y el código PL/SQL
- OpenAPI / Swagger UI · Health checks
- Pruebas de integración con `@QuarkusTest`, RestAssured y Dev Services (Oracle en Docker)
- Docker, Docker Compose y CI con GitHub Actions

## Arquitectura

```
api/              Recursos REST, DTOs (records) y manejo de errores
application/      Casos de uso: ClienteService, PrestamoService
domain/           Estados y excepciones de negocio
infrastructure/
  persistence/    Entidades Panache y AmortizacionPlsqlGateway (adaptador a PL/SQL)
resources/db/migration/
  V1__esquema.sql        Tablas CLIENTE, PRESTAMO, CUOTA
  V2__pkg_prestamos.sql  Paquete PKG_PRESTAMOS
```

Flujo al crear un préstamo, en una sola transacción:

1. Valida que el cliente exista y que no supere el máximo de préstamos activos.
2. Inserta el préstamo en estado `PENDIENTE`.
3. Llama `PKG_PRESTAMOS.P_GENERAR_AMORTIZACION`, que genera las cuotas, calcula los intereses y deja el préstamo `ACTIVO`.
4. Si algo falla, se revierte todo: nunca queda un préstamo sin plan de pagos.

## Ejecutar en desarrollo

Requisitos: Java 21, Maven y Docker corriendo.

```bash
mvn quarkus:dev
```

Quarkus levanta Oracle Free en un contenedor, aplica las migraciones de Flyway y recarga el código en caliente.

- Swagger UI: http://localhost:8080/q/swagger-ui
- Health: http://localhost:8080/q/health
- Dev UI: http://localhost:8080/q/dev-ui

## Pruebas

```bash
mvn verify
```

Cubren el plan de pagos completo (el capital abonado suma el monto y el saldo final queda en cero), la función de simulación, los clientes duplicados (409), los recursos inexistentes (404), el límite de préstamos activos (422) y las validaciones de entrada (400).

## Ejecutar con Docker Compose (modo producción)

```bash
mvn package
docker compose up --build
```

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/clientes` | Registra un cliente |
| GET | `/clientes` | Lista clientes |
| GET | `/clientes/{id}` | Consulta un cliente |
| GET | `/clientes/{id}/prestamos` | Préstamos del cliente |
| POST | `/prestamos/simulacion` | Calcula la cuota con `F_CUOTA_MENSUAL` |
| POST | `/prestamos` | Crea el préstamo y su plan de pagos |
| GET | `/prestamos/{id}` | Consulta un préstamo |
| GET | `/prestamos/{id}/cuotas` | Plan de pagos |

Ejemplo:

```bash
curl -X POST localhost:8080/prestamos/simulacion \
  -H 'Content-Type: application/json' \
  -d '{"monto": 1200000, "tasaMensual": 0.015, "plazoMeses": 12}'
# {"cuotaMensual":110015.99,"totalAPagar":1320191.88,"totalIntereses":120191.88}
```

## Próximos pasos

- Frontend en React + TypeScript para simular y ver el plan de pagos.
- Registrar pagos de cuotas con un procedimiento PL/SQL que actualice el saldo.
- Compilación nativa con GraalVM: `mvn package -Dnative`.
