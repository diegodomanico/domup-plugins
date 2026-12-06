---
name: cupones-seguidores
description: Crea en la Central de vendedores los cupones que Mercado Libre no deja crear por API fuera de Brasil (nuevos seguidores, mis seguidores, fidelidad para el que vuelve, carrito abandonado y opinión con foto), con los escalones que propone el conector y una condición de apagado, y a las 48 h mide canjes y presupuesto. Usar con «creá los cupones», «cupón para seguidores», «cupón de fidelidad», «cupones del mes».
---

# Cupones de seguidores y fidelidad

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.
Por qué por Chrome: la API de cupones del vendedor está abierta solo en Brasil
(https://developers.mercadolibre.com.ar/es_ar/cupones-del-vendedor, actualizada el 13-Mar-2026).

## 1 · Qué cupones y con cuánto (conector)
1. `estrategia_cupones`: escalones por ticket promedio y cobertura. `cupones`: los vigentes, para no duplicar.
2. `recibis` sobre las publicaciones que entran: el cupón no puede dejar el recibís por debajo del ingreso objetivo
   (https://domup.app/?view=ingreso-objetivo). Si lo deja, bajá el escalón o sacá esa publicación.
3. Para cada cupón definí: tipo (nuevos seguidores, mis seguidores, fidelidad, carrito abandonado, opinión con foto, o el
   que muestre la Central), monto o porcentaje, compra mínima, tope, presupuesto, fechas y **la condición de apagado**
   (por ejemplo: «se apaga si el presupuesto se gasta en menos de 3 días o si el recibís cae debajo del piso»).
4. Tabla de propuesta y OK.

## 2 · Crear (Chrome)
Central de vendedores → Promociones / Cupones (leé el nombre en pantalla) → crear el tipo elegido. Cargá los valores,
releé el resumen de la pantalla antes de confirmar, mostrálo en el chat y guardá con el OK. Confirmá que figura en el listado.
Registrá: `piloto_captura_registrar(tipo: "cupon", ref: <id o nombre del cupón>, datos: { tipo_cupon, valor, minimo, presupuesto, desde, hasta, apagado_si })`.

## 3 · A las 48 h
`cupones` (canjes y presupuesto usado) y `comparar_periodos` de las publicaciones que entraron. Si se cumple la condición de
apagado, proponé apagarlo (con OK) y registrá el resultado.

| Cupón | Canjes | Presupuesto usado | Ventas con cupón | ¿Sigue? |
|---|---|---|---|---|
