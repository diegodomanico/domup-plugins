---
name: mi-pagina-armar
description: Arma o mejora Mi Página (la tienda de la marca dentro de Mercado Libre) desde la Central de vendedores con Claude en Chrome. Revisa requisitos, identidad (logo, portada y textos desde la esencia de marca), carruseles destacados elegidos por ventas y etapa, menú y subpáginas para multimarca, y video ancla. Usar con «armá mi página», «mejorá mi página», «poné destacados en mi página», o antes de prender Follow Ads.
---

# Armar Mi Página

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.

## 1 · Qué dice el conector
1. `mi_marca` y `voz_marca`: logo, colores, tono, frase de la marca. Si faltan, frená y pedí que los cargue en
   https://domup.app/?view=esencia-marca.
2. `ventas_por_item` (30 días) y `ciclo_vida`: elegí hasta 3 carruseles. **Estrellas** (las que hacen el 80 %), **Crecer**
   (vienen subiendo) y una **categoría** con stock. Nunca destaques una publicación sin stock o pausada.
3. Si la cuenta vende más de una marca, armá el menú con una subpágina por marca.

## 2 · Requisitos y estado actual (Chrome)
1. Central de vendedores → Mi Página (o «Tu página», leé el nombre en pantalla). Si la pantalla dice que la cuenta no
   cumple los requisitos, copiá el texto exacto en el reporte y frená: no hay atajo.
2. Capturá cómo está hoy: portada, logo, descripción, carruseles y menú. Es el respaldo.

## 3 · Propuesta
Mostrá en una tabla hoy contra después: portada (qué imagen y de dónde sale), logo, texto de presentación (máximo lo que
permita el campo, en la voz de la marca), carruseles con sus publicaciones y el motivo, menú. Las imágenes salen de la esencia
de marca o de Studio DomUP; **no generes imágenes con datos que no estén en la marca o la ficha**. Esperá el OK.

## 4 · Aplicar, de a un bloque
Portada → logo → texto → carruseles → menú. Después de cada guardado, releé la pantalla para confirmar que quedó.
El video ancla (15 a 20 segundos) se sube solo si el vendedor lo tiene listo (por ejemplo, de la Fábrica de clips).

## 5 · Registrar
`piloto_captura_registrar(tipo: "mi_pagina", datos: { armada: true, carruseles: [ids], subpaginas: n, video: sí/no })`.

## Reporte
| Bloque | Antes | Después | Estado |
|---|---|---|---|
