---
name: guion-viral
description: Escribe 3 guiones de 6 escenas para el clip de una publicación de MercadoLibre con el método de la fábrica DomUP, a partir de un relevamiento de videos virales (YouTube, TikTok y la biblioteca de anuncios de Meta) más las preguntas y las reseñas reales de esa publicación. Usar cuando pidan «armá el guion del clip», «buscá virales para mi producto» o como paso 1 de fabrica-clip.
---

# Guion desde virales + preguntas + reseñas

> **Auto-chequeo de la fábrica (CLIPS-C85 / C126).** En `claude.ai` web sin terminal local, salteá el doctor local y seguí en modo web. En sesión local: si falta `Documentos/Fabrica DomUP/.doctor-estado.json`, si su `plugin_version` no coincide con `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`, si `listo !== true` o si un paso falla por una pieza faltante, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs"` antes de seguir. **En la primera skill de la fábrica que uses en esta conversación** (aunque `.doctor-estado.json` ya tenga `listo: true` tras actualizar el plugin, porque el hook local no tiene sesión de DomUP), confirmá la sesión con `flow_status` (si falta sesión, abrí la ventana con `flow_login`; nunca pidas scripts) y reportá a DomUP con `flow_estado_reportar(conectado, plugin_version, piezas, cust_id?)` leyendo `version` de `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json` y `piezas` del `.doctor-estado.json`, sin llaves ni rutas con usuario.

La consigna completa de la fábrica está en `references/guiones.md` y el control en `references/revisor-sentido.md`. Leelas enteras antes de escribir. Este archivo dice cómo correrlas en la cuenta del vendedor.

## 1 · La materia prima

1. `clip_receta(item_id)` → producto (`titulo`, **`descripcion`**, `atributos_verificados`), elenco, marca y `guion_base` (objeción y decisión creativa).
   - **Uso real antes de inventar (CLIPS-C142)**: leé `producto.descripcion` y `atributos_verificados`, y anotá en `uso.md` el bloque **Modo de uso** (pasos concretos de colocación o uso, qué se retira/despega antes, partes móviles/modulares, dónde se apoya o coloca y tamaño real en mano). Si el producto se instala, arma o coloca y ni `producto.descripcion`, `atributos_verificados` ni `uso.md` (de video) explican cómo se coloca, **hacele UNA sola pregunta al vendedor** («¿Cómo se coloca o usa este producto en la práctica?») y guardá su respuesta en `pedido.json` (`"modo_uso"`) y `uso.md` antes de seguir.
2. Según el estilo del pedido (`pedido.estilo`: `"clasico"` | `"crudo_edicion"` | `"responde_preguntas"` | `"resena_negativa"`):
   - **`responde_preguntas` (CLIPS-C152 · T2):** llamá `preguntas(item_id, status="ANSWERED", limit=50)` y también `preguntas(item_id, status="UNANSWERED", limit=50)` si hace falta, agrupá con `resumirPreguntasFrecuentes` (`${CLAUDE_PLUGIN_ROOT}/fabrica/lib/estilos-video.mjs`) para elegir las **2 o 3 dudas más repetidas** y armá `guiones.json` con el molde `responde-preguntas` (`${CLAUDE_PLUGIN_ROOT}/fabrica/moldes/responde-preguntas.json`) protagonizado por el avatar de la marca mostrando las respuestas con atributos reales de la ficha. **Regla O5:** si `preguntas` vuelve vacío (`vacio: true`), **no inventes preguntas ficticias** — avisale al vendedor y ofrecele usar objeciones verificables de la categoría o cambiar de estilo.
   - **`resena_negativa` (CLIPS-C152 · T3):** llamá `opiniones(item_id, solo_negativas=true, alcance="propias")` (y si no hay propias, revisá `alcance="todas"` aclarando si son de otro vendedor del catálogo), agrupá con `resumirCriticaFrecuente` para tomar la **crítica más frecuente** y armá `guiones.json` con el molde `da-vuelta-resena` (`${CLAUDE_PLUGIN_ROOT}/fabrica/moldes/da-vuelta-resena.json`). Reglas obligatorias: **reconocer la crítica con empatía sin negar ni atacar al comprador**, explicar por qué sucede, mostrar en cámara la solución o alcance real verificado en `uso.md` y la ficha, y **no prometer nada que el producto no haga**. **Regla O5:** si no hay reseñas negativas legibles (`vacio: true`), **no inventes críticas** — avisá al vendedor y ofrecé responder preguntas frecuentes o hacer estilo clásico.
   - **`crudo_edicion` (`fuente: "video"`):** armá 3 guiones en voz en off adaptados a los 6 tramos reales de `uso.md` (sin virales).
   - **Privacidad en video público (revisor + O1):** al pasar preguntas o reseñas a `voz-comprador.md` y `guiones.json`, **parafraseá siempre**: prohibido incluir `@`, nicks, usuarios, nombres reales, teléfonos o números de compra de compradores.
   - En `clasico`, `preguntas(item_id)` de los últimos 90 días y `opiniones(item_id)` → armá `voz-comprador.md`: las 3 dudas que más se repiten, los 3 elogios que más se repiten (con cuántas veces) y las objeciones de las reseñas bajas. Si no hay preguntas, la objeción típica de la categoría va como «ASUMÍ: …».
3. `guion_video(item_id, avatar)` → el storyboard base y el bloque maestro de la fábrica, para tener el mismo punto de partida.

## 2 · El relevamiento de virales (con Claude en Chrome; omitir en `crudo_edicion` / `responde_preguntas` / `resena_negativa` si ya hay base propia)

Buscá con 2 o 3 frases que describan el producto como lo buscaría un comprador (sin marca). En una pestaña nueva por fuente:

| Fuente | Dónde | Métrica que se copia tal cual |
|---|---|---|
| YouTube (cortos) | `https://www.youtube.com/results?search_query=<frase>&sp=EgIYAQ%253D%253D` | vistas |
| TikTok | `https://www.tiktok.com/search/video?q=<frase>` (los «me gusta» se ven con sesión iniciada) | me gusta |
| Meta | `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=<AR\|CL\|MX\|CO\|UY>&media_type=video&q=<frase>&search_type=keyword_unordered` | «En circulación desde»: cuanto más tiempo al aire, mejor le funciona al anunciante |

Leé las páginas con `get_page_text` o `read_page`. Anotá en `virales-crudo.json` url, título, fuente y métrica **exactamente como figuran**. No inventes urls ni números. El método original, con los selectores exactos, está en `${CLAUDE_PLUGIN_ROOT}/fabrica/lib/virales.mjs`.

## 3 · Los 3 guiones

Seguí `references/guiones.md` al pie de la letra: 6 a 12 virales elegidos con su **molde** (gancho, beats, recurso, sirve_para), 3 guiones de **exactamente 6 escenas** de 2 a 3 s, de 5 a 7 palabras cada una, cada uno sobre un molde distinto (biblioteca de la casa en `${CLAUDE_PLUGIN_ROOT}/fabrica/moldes/` o el molde de un viral), triple gancho, lo que se nombra se ve, al menos 2 lugares, **al menos 2 atributos diferenciales de la ficha integrados en el conflicto o remate** (prohibido achicar o desvalorizar el producto), texto actuado, una misión por video, variedad de elenco y **cierre concreto en `"cierre"` (acción o beneficio en ≤ 8 palabras; sin lema por defecto)**. Uno solo va como recomendado, con su porqué en una línea.
- **Chicos en elenco (`nina`/`nino`) y regla `ep09`**: nunca saques a un chico del elenco; en escenas donde comparte cuadro con un adulto no pongas contacto físico ni pase de objetos (ej. *"Laura apoya la mochila en el sillón y Sofía se acerca a mirar"* en vez de *"Laura le da la mochila a Sofía en la mano"*). Prohibido generar scripts `.ps1`.

## 4 · La puerta (controles puros + subagente revisor de sentido)

1. Corré el control puro de la fábrica: `node ${CLAUDE_PLUGIN_ROOT}/fabrica/lib/controles-puros.mjs guiones <carpeta del clip>` (ejecuta `arreglarGuionesSolos`, `escenasDe` y `controlarGuionesForma` exactos de la fábrica). Si devuelve fallas, corregilas hasta que imprima `✓ guiones OK`.
2. Corré `references/revisor-sentido.md` en un **subagente separado** (nunca un `claude -p` anidado) con `guiones.json`, `pedido.json`, `uso.md` y `voz-comprador.md` como contexto, y reescribí lo que marque antes de mostrar los 3 guiones. Mostralos como 3 fichas cortas (título, gancho visual/verbal/texto, las 6 escenas en una línea cada una, su `"cierre"` concreto, personajes, molde y el viral que lo inspira con su métrica). Si `marca.cierre` viene cargado en `clip_receta` y `marca.sin_cierre !== true`, **ofrecé UNA sola vez como opción** cerrar con la frase fija de la marca (`marca.cierre`) en lugar del cierre concreto de acción/beneficio — nunca la impongas por defecto: guardá en `pedido.json` `"cierre_elegido": "esencia"` solo si el vendedor la elige, o `"guion"` si prefiere el cierre concreto del guion. Además, llamá `clip_esperar_ok(cust_id?, clip_ref, paso="guion", item_id, titulo="Elegí 1 de los 3 guiones", resumen_pendiente="<título del recomendado + resumen>", opciones=[{ id:"g1", titulo, hook, escenas, cierre, recomendado, por_que }, ...], payload={ guiones })` para que el vendedor pueda elegir desde el celular en `domup.app/clips`. Si retoma desde otra sesión, levantá su elección con `clip_decidir(clip_ref, levantar=true)`. El vendedor elige uno: es su primera de 3 decisiones.

Guardá `virales.json`, `voz-comprador.md` y `guiones.json` en la carpeta del clip.

**Regla obligatoria de trazabilidad**: apenas el vendedor elija el guion (o si falla/hay aviso en el paso), llamá a `clip_registrar_paso(cust_id?, clip_ref, paso="guion", estado="ok"|"error"|"aviso", item_id, detalle={ estilo: "<clasico|crudo_edicion|responde_preguntas|resena_negativa>", guion: "<texto completo del guion elegido, sin datos personales>", molde, plugin_version, motivo? })` usando el `clip_ref` de `clip-<item>/config.json` (si no existe, crealo ahí como `<item>-<aaaammdd-hhmm>`). Nunca mandes llaves ni rutas locales; si falla el registro, avisá y seguí, nunca frenes el clip por eso.
