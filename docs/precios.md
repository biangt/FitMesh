# Precios de los planes (USD por mes)

| Plan | Alumnos | Precio | Por alumno | Cupo extra (por mes) |
|---|---|---|---|---|
| Básico | 30 | USD 20 | 0,67 | USD 1,00 |
| Medio | 80 | USD 45 | 0,56 | USD 0,75 |
| Grande | 150 | USD 75 | 0,50 | USD 0,60 |

## Criterio
- **Descuento por volumen:** la tarifa por alumno baja de plan en plan (0,67 → 0,56 → 0,50), así crecer sale proporcionalmente más barato.
- **Cupo extra más caro que un alumno del plan:** 1,50× en Básico, 1,34× en Medio, 1,20× en Grande. Los extras sirven para picos o acuerdos temporales; si se necesita más cupo de forma permanente, conviene subir de plan.
- **Punto de cruce:** Básico + extras iguala al Medio con 25 extras; Medio + extras iguala al Grande con 40 extras. El panel del superadmin avisa cuando una agrupación llega a ese punto.
- **Monto acordado:** al cargar cupos extra se puede escribir un monto distinto (USD por mes) para ese bloque. Si se deja vacío se usa cantidad × tarifa del plan.

## Cómo se calcula el total
`Total por mes = precio del plan + extras vigentes hoy`. En el resumen del superadmin solo suman las agrupaciones que no están suspendidas.

## Dónde cambiar los valores
Están en la base (`planes_suscripcion.precio` y `precio_cupo_extra`). La migración `006_precios_usd.sql` y el seed (`db/seeds/run.js`) cargan los valores de la tabla de arriba: para probar otros precios, editá esos dos archivos y reiniciá la base, o actualizá las filas directamente.
