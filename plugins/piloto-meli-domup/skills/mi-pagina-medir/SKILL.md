---
name: mi-pagina-medir
description: Lee las métricas de Mi Página en la Central de vendedores (visitas, seguidores totales y nuevos, origen de los seguidores, compradores que llegan desde Mi Página) y las guarda en domup.app para tener la línea de base y la evolución semanal. Usar con «medí mi página», «cuántos seguidores gané», «línea de base de mi página», o cada lunes.
---

# Medir Mi Página

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.

1. **Conector:** `compradores` y `compradores_recurrentes` para cruzar después; anotá la fecha de la última medición si
   `piloto_capturas(tipo: "mi_pagina_metricas")` la devuelve.
2. **Chrome:** Central de vendedores → Mi Página → métricas (o el panel de seguidores; leé el nombre en pantalla). Elegí el
   período de los últimos 7 días y, si es la primera vez, también 30 días.
3. **Leé solo números de pantalla**: visitas a Mi Página, seguidores totales, seguidores nuevos, de dónde vinieron (cupón de
   seguidores, Follow Ads, orgánico, si la pantalla lo separa), ventas o compradores atribuidos a Mi Página. Lo que la
   pantalla no muestra va vacío, no estimado.
4. **Registrar:** `piloto_captura_registrar(tipo: "mi_pagina_metricas", fecha: <hoy>, datos: { periodo_dias: 7, visitas, seguidores_total, seguidores_nuevos, origen: {...}, compradores })`.
5. **Comparar** con la medición anterior y decir en una línea qué subió y qué bajó.

| Métrica | Semana anterior | Esta semana | Cambio |
|---|---|---|---|
