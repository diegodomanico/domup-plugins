> **Consigna de la fábrica de clips de DomUP, textual.** En el plugin el PEDIDO es la salida de `clip_receta` (más `preguntas` y `opiniones`), Flow se maneja con Claude en Chrome o con el conector `domup-flow` del plugin, y las carpetas de la PC de DomUP se leen como `${CLAUDE_PLUGIN_ROOT}`. Reglas, controles, prompts y cantidades se aplican **igual, sin aflojar nada**.

---

# Nano Banana 3 · los 13 usos y cómo los aplica la fábrica DomUP

Fuente: reel de Pablo Álvarez (`maxmaxdata`), 15-Dic-2026, «Nano Banana 3 explicado fácil», 3 min, 13 casos numerados en pantalla.
Leído por Claude cuadro por cuadro (1 por segundo) el 16-Dic. Lo que dice el video es MEDIDO; la columna «En la fábrica» es la aplicación propuesta.
En el video se usa la app de Gemini, con el editor de imagen que tiene 4 modos: `Describir`, `Cambiar estilo`, `Seleccionar` y `Cambiar tamaño`.

## Adaptación verificada en `domup-flow` (`plugins/vendor/google-flow-mcp`)

- **Modos reales en Flow (`plugins/vendor/google-flow-mcp/dist/index.js` y `dist/lib.js`):** `domup-flow` no expone 4 botones UI separados como Gemini (`Describir`, `Cambiar estilo`, `Seleccionar`, `Cambiar tamaño`). En Flow se resuelven con:
  - **`Describir` y `Seleccionar` → `flow_edit_image`**: con `source_image_id`, `operation` (`editar_por_capas`, `cambiar_fondo`, `quitar_objeto`, `agregar_objeto`, `cambiar_luz`, `cambiar_angulo`, `mantener_producto`, `retocar_texto`, `fidelizar_4k`), `target_layer`, `layers: [{ name, lock?, edit? }]`, `preserve`, `resolution` (`1k`/`2k`/`4k`), `thinking_level` (`Low`/`Medium`/`High`) y prompt en inglés (`buildLayeredImagePrompt`).
  - **`Cambiar estilo` → `flow_edit_image` / `flow_generate_image`**: prompt de estilo/plano en inglés + `extra_reference_media_ids` / `reference_media_ids` y `character_ids`.
  - **`Cambiar tamaño` → parámetro `aspect`**: `"9:16" | "1:1" | "4:3" | "3:4" | "16:9"` en `flow_edit_image` / `flow_generate_image` más prompt de reencuadre.
  - **Tope de variantes (`count <= 4`):** `flow_generate_image` y `flow_edit_image` aceptan `count` de `1` a `4`. El caso #8 («8 variantes») en Flow se ejecuta en **2 llamadas de `count: 4`**.
  - **Capas separadas (casos #9 y #10):** `flow_edit_image` devuelve imágenes editadas en JPG/PNG; no exporta 4 PNGs transparentes de una sola llamada. En Flow se pide cada capa por separado o se edita directamente con `operation: "editar_por_capas"`.

## Reglas que valen para los 13

- Prompts en inglés, una generación por vez, como hoy (`model: preferido || "auto"`, `resolution: "2k"`, `allow_paid_model: false` salvo permiso explícito).
- Siempre referencias reales: fotos del producto de la publicación (`angulos/a1..a3`) y hoja del avatar aprobado (`portrait` + lámina + vista exacta del plano).
- **Regla dura · Caso 3 (juntar personas): PROHIBIDO usar con famosos, celebridades o personas reales ajenas; solo avatares aprobados del elenco y producto del vendedor (Brand Protection). Tampoco usar marcas de terceros ni el atributo BRAND del fabricante cuando es ajeno.**
- Cada pieza nueva o editada se revisa con `clip_revisar` (y controles locales en Flow) como hoy. Ninguno de estos usos saltea el revisor.

## Los 13 casos

| # | Qué muestra el video (medido) | Cómo se pide en Gemini / en `domup-flow` | En la fábrica (video) | En el carrusel de 12 fotos |
|---|---|---|---|---|
| 1 | Mejorar una foto: quitar el brillo de los anteojos, subir la resolución a 8K y hacer zoom sin perder detalle | Gemini: Modo `Describir`: «quitame el brillo de las gafas y mejorá la foto». En `domup-flow`: `flow_edit_image` (`operation: "cambiar_luz"` o `"fidelizar_4k"`, `resolution: "2k"` o `"4k"` si 0 créditos) + prompt en inglés | Limpiar reflejos y subir calidad de cuadros base antes de animar | Retoque de fotos reales del producto (reflejos, nitidez) antes de usarlas como referencia |
| 2 | Consistencia de cara: mosaico 4x4 con 16 gestos distintos y la cara intacta | Gemini: «Dame un mosaico 4x4 de esta foto con distintos gestos». En `domup-flow`: `flow_generate_image` / `flow_edit_image` con `character_ids` + `reference_media_ids` (retrato y hoja del avatar) + prompt de mosaico 4x4 | Hoja de gestos del avatar para elegir expresiones por escena | Variedad de gestos del avatar entre piezas 02-12 sin perder identidad |
| 3 | Juntar personas de varias fotos en una sola escena; si el pedido por texto se bloquea, subir las imágenes de referencia y pedir «juntanos en la misma foto» | Gemini: Subir varias referencias + «juntanos en la misma foto». En `domup-flow`: `flow_generate_image` con `reference_media_ids` (producto + placa) y `character_ids` (avatares aprobados) + prompt de composición | Componer avatar aprobado + producto + locación desde sus referencias en un solo cuadro | Escenas de uso con avatar aprobado y producto juntos. **PROHIBIDO usarlo con famosos o personas reales ajenas** |
| 4 | Estilos predefinidos: manga, anime, muñeco de plastilina, cabeza gigante, monocromo, luz de rejillas, doble exposición, y tiros de cámara (picado, contrapicado, primer plano, escena ampliada, vista de pájaro) | Gemini: Modo `Cambiar estilo`. En `domup-flow`: `flow_edit_image` (`operation: "cambiar_angulo"`) o `flow_generate_image` manteniendo `angulos/a1..a3` y prompt en inglés | Variar planos y ángulos de cámara entre escenas sin regenerar desde cero | Ángulos distintos del mismo producto (contrapicado, vista de pájaro, primer plano) |
| 5 | Los estilos también sirven para logos, diseños y productos (lata en estudio, monolito con logo en un museo) | Gemini: Cambiar estilo sobre una imagen de producto o logo. En `domup-flow`: `flow_generate_image` / `flow_edit_image` con referencias del producto y logo real del vendedor | Cierres y placas de marca con el logo del vendedor en escenas | Pieza de marca o de producto heroico con estética de campaña |
| 6 | Identidad visual guardada: Gemini guarda colores, fuentes, logos y recursos de la marca y con eso arma documentos, presentaciones, webs, miniaturas, carruseles de Instagram, diplomas, tarjetas y videos | Gemini: Guardar la identidad una vez y pedir piezas «con mi identidad». En DomUP: `marca_estado` / `clip_kit_montaje` + `lineaMarcaPromptCarrusel` | Usar SIEMPRE el kit de marca de DomUP (`marca_estado`: logo, colores, tipografía) en placas, logo y cierre | Mismas reglas de marca en las 12 piezas; nunca el atributo `BRAND` del ítem si es de terceros |
| 7 | Identifica y edita por capas: detecta hombre, buzo, logo, texto y anteojos; se cambia una capa (buzo rojo, anteojos rojos, pelo canoso, texto del buzo) sin tocar el resto | Gemini: Modo `Seleccionar`: elegir la capa y escribir el cambio. En `domup-flow`: `flow_edit_image` (`operation: "editar_por_capas"`, `target_layer`, `layers`, `preserve`, `thinking_level: "Medium"`/`"High"`) | Corregir un elemento puntual de un cuadro (color de ropa, texto, accesorio) sin regenerar la escena | Variantes de color del producto o del vestuario en una pieza ya aprobada |
| 8 | Hasta 8 imágenes a la vez: «hacé 8 imágenes distintas con variantes de mi look (ropa, pelo, gafas)» | Gemini: Un solo pedido con «8 variantes de…». En `domup-flow`: **2 llamadas de `flow_generate_image` / `flow_edit_image` con `count: 4`** (tope `4` por llamada) | Explorar 8 opciones de vestuario o escena en 2 tandas de 4 y elegir | Explorar variantes de portada B (`01b`) o de escenas antes de fijar las 12 |
| 9 | Descomponer en 4 capas: separa pelo, cabeza, buzo y fondo en imágenes separadas, una por una | Gemini: «Descomponé esta imagen en 4 capas distintas». En `domup-flow`: pedir cada capa por separado con `flow_edit_image` (`operation: "editar_por_capas"`) o aislar objeto/fondo en pasadas individuales | Separar avatar, producto, fondo y accesorios para recomponer escenas | Separar el producto del fondo para placas limpias |
| 10 | Las capas se llevan a un programa de edición (PowerPoint en el video) y encajan exacto | Descargar las capas (`flow_download_media`) y armar en el editor / montaje local (`componer_fotos.py`) | Usar capas como recortes en el montaje local (logo, producto, cierre) | Componer placas con `componer_fotos.py` usando el producto recortado |
| 11 | Variantes de una sola capa: anteojos, pelo, chaqueta; sirve para muestrarios de producto y para ver qué look favorece | Gemini: Sobre una capa: «dame variantes de las gafas». En `domup-flow`: `flow_edit_image` (`operation: "editar_por_capas"`, `target_layer`, `count: 1..4`, `preserve` del resto) | Muestrario de variantes del producto (colores, modelos) en video | Pieza «muestrario» o «lookbook» con las variantes reales de la publicación |
| 12 | Juntar capas de nuevo: subir 4 capas y pedir «juntame estas 4 capas en 1 imagen única» | Gemini: Subir capas + «juntame estas 4 capas en una imagen». En `domup-flow`: `flow_edit_image` (`source_image_id` + `extra_reference_media_ids` con las capas) o `flow_generate_image` con todas las referencias | Recomponer una escena con un fondo o una prenda cambiada | Recomponer producto + fondo + avatar con coherencia de luz |
| 13 | Cambiar tamaño: la misma pieza en 16:9, 4:3, 1:1, 3:4 y 9:16, reacomodando el diseño | Gemini: Modo `Cambiar tamaño`. En `domup-flow`: parámetro `aspect` (`"9:16"`, `"1:1"`, `"4:3"`, `"3:4"`, `"16:9"`) en `flow_edit_image` / `flow_generate_image` + prompt de reencuadre | Reencuadrar cuadros a `9:16` sin cortar al producto | Pasar piezas al `9:16` de `1125x2000` de la fábrica; versión `1:1` si una tienda o red la pide |

## Prompts base en inglés (para las skills)

1. **Mejorar:** `Remove the glare from the glasses, keep everything else identical, upscale to maximum detail.`
2. **Gestos:** `Create a 4x4 mosaic of this exact person with 16 different facial expressions and gestures, same face, same outfit, same lighting.`
3. **Componer (solo avatar aprobado + producto propio, nunca famosos):** `Put the person from image 1 holding the product from image 2 in the location from image 3, same identity, same product, natural light.`
4. **Ángulo:** `Same scene, low-angle shot` / `bird's-eye view` / `close-up` / `wide establishing shot`.
5. **Producto heroico:** `Hero product shot of this exact product with the brand logo from the reference, studio lighting, premium campaign style.`
6. **Marca:** agregar siempre la línea de marca que arma `lineaMarcaPromptCarrusel` y la paleta del kit (`marca_estado` / `clip_kit_montaje`).
7. **Capa:** `Change only the hoodie to red, keep face, hair, glasses, background and text identical.`
8. **Variantes (en `domup-flow` 2 llamadas de `count: 4`):** `Generate 4 different variations of this look, changing outfit, hairstyle and glasses, same face.`
9. **Descomponer (en `domup-flow` por capa o con `editar_por_capas`):** `Decompose this image into 4 separate layers: hair, head, clothing, background. Output each layer alone on transparent or black background.`
10. **Recortes de montaje:** combinar las capas descargadas en el montaje local (`componer_fotos.py`) respetando zona segura.
11. **Variantes de capa:** `Show 4 variations of only the selected layer, keep product shape, face and background unchanged.`
12. **Recomponer:** `Merge these 4 layers into one single coherent image with matching light and shadows.`
13. **Reencuadre:** `Recompose this design for a 9:16 vertical format, keep the product fully visible and the logo inside the safe zone.`
