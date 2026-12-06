---
name: full-puntaje
description: Lee en la Central de vendedores el puntaje de calidad de stock de Full (0 a 100 y sus métricas), el espacio asignado y la ocupación, los guarda en domup.app mes a mes y, en la ventana del 23 al 30, propone pedir espacio extra con el OK del vendedor. Usar con «leé mi puntaje de Full», «cuánto espacio tengo en Full», «pedí más espacio en Full», el 12 y el 13 (antes de la foto del 15) y el 23 de cada mes.
---

# Puntaje y espacio de Full

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.
Mercado Libre no publica por API el puntaje, el espacio asignado ni la ocupación: se leen de la Central.

## 1 · Leer (Chrome)
Central de vendedores → Full → Calidad de stock / Espacio (leé los nombres en pantalla). Copiá solo números:
- Puntaje general (0-100) y cada métrica que muestre (no a la venta, sin ventas, antigüedad, excede la proyección, ventas por
  unidad ocupada), con su puntaje parcial si aparece.
- Espacio asignado y ocupación por tamaño (pequeños, grandes u otros que muestre).

## 2 · Registrar
`piloto_captura_registrar(tipo: "full_puntaje", fecha: <hoy>, datos: { puntaje, metricas: {...} })` y
`piloto_captura_registrar(tipo: "full_espacio", fecha: <hoy>, datos: { asignado: {...}, ocupado: {...} })`.

## 3 · Qué hacer antes de la foto del 15 (si es día 12 o 13)
Con el conector: `inventario_full` («no a la venta» en 0 suma puntos), `antiguedad_full` (lo que pasa las 8 semanas) y
`full_vigilancia`. Proponé 3 acciones concretas para subir el puntaje antes del 15, ordenadas por puntos en juego.

## 4 · Espacio extra (del 23 al 30)
Si la ocupación pasa el 85 % y `reposicion_stock` muestra quiebres en camino, proponé pedir espacio extra: cuánto y para qué
tamaño. Con el OK, hacé el pedido en la Central y registrá `piloto_captura_registrar(tipo: "full_espacio", ref: "pedido_extra", datos: {...})`.

| Métrica | Mes anterior | Hoy | Meta |
|---|---|---|---|
