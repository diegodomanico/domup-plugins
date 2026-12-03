---
name: galeria-desde-clip
description: Arma con Google Flow la galería de fotos 2 a 12 y una portada alternativa de una publicación de MercadoLibre a partir del storyboard del clip, con el método de la fábrica DomUP (vistas de la hoja de personaje y las 3 fotos elegidas), y la deja lista para probar en el Laboratorio de domup.app. Usar cuando pidan «hacé las fotos desde el clip», «galería de la publicación», «portada para el laboratorio» o como paso 7 de fabrica-clip.
---

# Galería desde el clip
> **Cómo se maneja Flow.** Con el conector `domup-flow` del plugin (sesión local), igual que la fábrica: `flow_create_project`, `flow_upload_image`, `flow_generate_image` / `flow_generate_video`, `flow_download_media`. Sin sesión local, lo mismo a mano en `labs.google/flow` con Claude en Chrome.

Consignas originales: `references/fotos-plan.md`, `references/fotos.md` y el control `references/revisor-fotos.md`.

**Antes de empezar:** control de versión igual que `fabrica-clip` (`flow_estado_reportar` → `plugin`: atrasada = avisar con los pasos y seguir; `frenar: true` = no seguir hasta que actualice).

1. Reusá lo que ya está aprobado: el candado de producto, **`producto.fotos_elegidas` (las 3 fotos del candado)**, las placas y **las vistas de la hoja de cada personaje** (no solo el retrato). Así la galería es el mismo producto, la misma persona y la misma marca que el clip.
2. Plan de 11 fotos (2 a 12) con el pack de la fábrica, **con prompts en inglés**: uso real, escala con persona, detalle de material, qué trae, medidas sin números, antes/después, ambiente de cada locación. Todas en 9:16 vertical a 1125x2000 (nunca cuadradas ni 16:9), fondo y luz según la esencia, como manda `references/fotos.md`. La 01 es la portada CON el avatar (referenciando su hoja y sus vistas) y la 01b, de reserva, solo el producto.
3. Generá en el mismo proyecto de Flow (subí referencias nuevas si faltan con `flow_upload_image`), **una imagen por vez** (2 variantes por foto, modelo explícito `model: "Nano Banana 2.1"` si está disponible en tu plan), con las 3 `producto.fotos_elegidas` y las vistas de la hoja del personaje como referencia en cada una. Bajá y mirá visualmente cada foto antes de pedir la siguiente; al final elegí/validá en tanda con `clip_revisar`.
4. Componé las placas finales con `${CLAUDE_PLUGIN_ROOT}/fabrica/montaje/componer_fotos.py` (`python ${CLAUDE_PLUGIN_ROOT}/fabrica/montaje/componer_fotos.py <carpeta> <logo.png> <color_hex> <nombre_marca>`) antes de subir a Mercado Libre, y diagnosticá cada pieza con `clips_diagnosticar_fotos(item_id, imagenes=[...])` **antes** de publicar para detectar moderaciones previas.
5. **Portada B**: una alternativa de portada para medir. Antes de proponerla, `laboratorio_candidatas`: si la publicación es de catálogo oficial, tiene menos de 100 impresiones por día o más de un SKU, no se prueba. Si califica, `laboratorio_probar_portada` solo con el OK del vendedor.
6. Para cargar las fotos en la publicación: si salieron de su propio Flow, `subir-fotos-publicacion` (respaldo, hoy contra después, su OK y deshacer). Si el carrusel lo generó la fábrica de DomUP, `fotos_subir` con su OK.
7. **Regla obligatoria de trazabilidad**: al terminar la galería (o si falla/hay aviso), leé los créditos de Flow antes y después para informar `creditos_flow` reales y llamá a `clip_registrar_paso(cust_id?, clip_ref, paso="galeria", estado="ok"|"error"|"aviso", item_id, detalle={ fotos: 12, portada_b, creditos_flow, plugin_version, motivo? })` leyendo `clip_ref` de `clip-<item>/config.json` (o armando `<item>-<aaaammdd-hhmm>` si se corrió suelta). Nunca mandes llaves ni rutas locales; si falla el registro, avisá y seguí, nunca frenes el clip por eso.
