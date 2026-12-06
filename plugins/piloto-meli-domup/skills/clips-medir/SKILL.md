---
name: clips-medir
description: Lee en la Central de vendedores las métricas de cada clip (vistas, interacciones, retención y seguidores ganados), que Mercado Libre no expone por API, y las guarda en domup.app para que la pestaña «📊 Impacto 14d» de Clips muestre qué clip trae seguidores y cuál se ve hasta el final. Usar con «medí mis clips», «cómo les fue a mis clips», «cuántos seguidores me trajo el clip», o cada lunes.
---

# Medir mis clips

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.
Mercado Libre no publica por API las métricas de los clips (búsqueda en https://developers.mercadolibre.com.ar el 06-Dic-2026:
solo hay visitas por publicación). Se leen de la Central.

## 1 · Qué clips (conector)
`impacto_clips` y `repositorio_clips`: los clips publicados de la cuenta con su publicación (item_id) y la fecha en que se
subieron. Medí primero los que tienen entre 7 y 30 días.

## 2 · Leer (Chrome, solo lectura)
Central de vendedores → Clips (o «Videos», leé el nombre en pantalla) → el detalle o las métricas de cada clip. Copiá solo
números de pantalla, del período que muestre (si deja elegir, los últimos 7 días):
- Vistas (reproducciones).
- Interacciones (me gusta, compartidos o clics a la publicación), si las muestra.
- Retención o porcentaje visto, si lo muestra.
- Seguidores ganados con el clip, si lo muestra.
Lo que la pantalla no muestra va vacío, no estimado. Esta habilidad no cambia nada en Mercado Libre.

## 3 · Registrar en domup.app
Por cada clip: `clips_metricas_cargar(item_id, vistas, interacciones, retencion_pct, seguidores)`; la semana es la actual
salvo que la Central muestre otra. Si la herramienta no aparece en el conector, mostrá la tabla en el chat y avisá que el
registro todavía no está disponible.

## 4 · Leer lo que pasó
Con `impacto_clips`: qué clip subió la conversión contra su control y si además trae seguidores o se ve hasta el final. En una
línea por clip: seguir, cambiar el gancho de los primeros 3 segundos o probar otra portada en el Laboratorio.

| Clip (publicación) | Vistas | Retención | Seguidores | Conversión contra control |
|---|---|---|---|---|
