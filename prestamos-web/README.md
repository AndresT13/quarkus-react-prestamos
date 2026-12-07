# prestamos-web — React + TypeScript

Frontend de la plataforma de préstamos. Consume directamente la API de Quarkus (`prestamos-api`).

## Pantallas

- **Simulador**: monto, tasa mensual y plazo; muestra cuota, total a pagar e intereses.
- **Clientes**: registro, búsqueda y listado.
- **Detalle del cliente**: indicadores (préstamos activos, capital, cuota total, próximo pago), tabla de préstamos y, formulario de desembolso.
- **Plan de pagos**: tabla de amortización cuota por cuota.

Diseño responsivo con Bootstrap 5: menú colapsable, grillas que se reorganizan y columnas que se ocultan en móvil.

## Stack

React 19 · TypeScript · Vite · React Router · Bootstrap 5 · Vitest · Testing Library · Docker (Nginx) · GitHub Actions

## Ejecutar

```bash
npm install
cp .env.example .env   # VITE_API_URL, por defecto http://localhost:8080
npm run dev            # http://localhost:5173
```

## Pruebas

```bash
npm test
```

Cubren el simulador (petición enviada a Quarkus, formato en pesos, errores de validación y API caída), el detalle del cliente (combinación de llamadas y 404) y las utilidades de resumen, formato y normalización de errores.

## Estructura

```
src/
  api/          Cliente HTTP de la API de Quarkus y tipos
  components/   Layout, ruta protegida, alertas, campos reutilizables
  pages/        Simulador, Clientes, ClienteDetalle, PlanPagos
  utils/        Formato de pesos/fechas y conversión de condiciones
  test/         Pruebas con Vitest y Testing Library
```
