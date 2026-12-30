---
name: fotos-carrusel
description: Arma carruseles de 12 fotos verticales (1125x2000 px, 9:16) y resuelve retoques pendientes («Esperando tu fábrica») en la fábrica propia del vendedor usando Google Flow en modo manual y subiendo a DomUP por URL firmada para dejar las piezas en «Para revisar». Usar cuando pidan «armá mis fotos pendientes», «carruseles esperando mi fábrica», «hacé los carruseles de fotos», «retoques pendientes de fotos» o «fotos-carrusel».
---

# Carruseles y retoques en tu fábrica propia
> **Auto-chequeo de la fábrica (una vez por conversación):**
> 1. Si el chat no tiene terminal (`claude.ai` web), salteá el doctor y el instalador y seguí en modo web. Si tiene terminal, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --json`. En una PC, si `node` no existe o es menor a 20, pedí doble clic en `instalar/instalar-fabrica.cmd` (Windows) o `instalar/instalar-fabrica.command` (Mac) dentro de la carpeta del plugin, que reinicie Claude, y no insistas.
> 2. Si el paso usa Flow: llamá a `flow_status`; y llamá a `flow_login` **solo** si falta la sesión y hay una persona en el chat (nunca en una tarea programada: si falta la sesión en una tarea programada, avisá y frená).
> 3. Llamá a `flow_estado_reportar` pasando el objeto `reporte` tal cual lo devolvió el doctor, más `conectado` y, si el vendedor tiene varias cuentas, `cust_id` (sin `cust_id` la llamada da error). Si `reporte` trae `piezas`, sumale `"flow_sesion": conectado ? "ok" : "falta"`. Si el paso no usa Flow, no abras Chrome ni reportes `conectado=false`: salteá este reporte.
> 4. Si un paso necesita una pieza que figura en `falta` o si el paso falla por una pieza, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --json` completo antes de ese paso (sin `--rapido`: ese sí instala y espera).

> **Consignas originales (fuente única):** leé `references/fotos-plan.md`, `references/fotos.md`, `references/fotos-retoque.md`, `references/nano-banana-3.md` (los 13 usos de Nano Banana 3 en `domup-flow`) y el control `references/revisor-fotos.md` antes de generar o revisar piezas.

**Control de versión (CLIPS-C84), antes de arrancar:** mirá `plugin` en la respuesta de `flow_estado_reportar`.
- `atrasada` → mostrá `plugin.mensaje` y `plugin.pasos` tal cual y seguí.
- `frenar: true` (`bloqueada`) → **no sigas**: mostrá `plugin.mensaje` y los pasos y esperá a que actualice.

**Regla de créditos y Flow (T3/C83):** esta habilidad corre en el Google Flow del vendedor (`domup-flow` en modo manual C83: `flow_create_project`, `flow_upload_image`, `flow_generate_image`, `flow_edit_image`, `flow_download_media`; o en `labs.google/flow` con Claude en Chrome si no hay sesión local). No gasta cupo ni capacidad diaria de la fábrica de DomUP. ElevenLabs no se usa para imágenes. Para ediciones puntuales por capas sobre fotos, placas o cuadros, usá también **`carrusel-editor-nb3`**.

---

## Paso 1 · Listar pedidos «Esperando tu fábrica»

1. Si no conocés el `cust_id` (o el usuario tiene varias cuentas), consultá `cuentas`.
2. Llamá `fotos_propia_listar(cust_id?)`.
   - Devuelve `carruseles` (pedidos en `pedido` o retomables en `armando`) y `retoques` (en `pedido` o `haciendo`).
   - Si ambos arreglos están vacíos, decile al vendedor que no hay pedidos pendientes y mostrale `fotos_estado(cust_id?)`.

---

## Paso 2 · Armar un carrusel de 12 fotos (`1125×2000`)

1. **Tomar el pedido:** llamá `fotos_propia_tomar(cust_id?, carrusel_id)`. Pasa el carrusel a `estado: "armando"`, `origen: "propia"`.
2. **Leer contexto completo:** llamá `clip_receta(cust_id?, item_id, incluir_imagenes=true)` (y si hace falta detalle de marca o locaciones, `marca_estado` y `elenco_estado`). Usá las fotos reales de la publicación elegidas, los retratos + lámina de 8 vistas + `hoja_vestuario` del elenco aprobado, el logo y los colores/tipografía del kit. **Nunca uses un avatar sin hoja aprobada (`tiene_hoja !== true`) en las piezas de fotos** hasta que tenga su hoja.
3. **Planificar las 12 piezas (`01` a `12`)** siguiendo `references/fotos-plan.md` y `references/fotos.md`:
   - Formato obligatorio **vertical 9:16 de 1125×2000 px** en todas las piezas (también portada `01`).
   - **Portada `01` siempre en fondo blanco puro (`#FFFFFF`), solo el producto sin persona ni avatar;** la alternativa con avatar va en `01b` (Portada B del Laboratorio o posición 2 si se suma al set).
   - Prompts en inglés, una generación por vez (`model: clip_receta.modelo_imagen?.preferido || "auto"`, `resolution: "2k"`, 2 variantes si tu modelo sin costo lo permite), referenciando las fotos reales del producto y (para `01b` y `02..12` con persona) SIEMPRE el retrato + lámina (`hoja_url_firmada`) + la vista exacta de la hoja de personaje (`hoja_vistas_firmadas`) según el plano (busto/primer plano o cuerpo entero/costado/espalda) subidos con `flow_upload_image`, más `hoja_vestuario` textual en el prompt. Guardá `"modelo"` y `"resolucion"` en cada entrada de `carrusel.json`.
   - **Los 13 usos de Nano Banana 3 (`references/nano-banana-3.md`) en generación:** aplicá **caso 1** para limpiar reflejos/nitidez de `fotos_elegidas` antes de usarlas como referencia; **caso 2** para variar gestos del avatar en `02..12` manteniendo identidad; **caso 3** para juntar avatar aprobado + producto + entorno desde referencias (**PROHIBIDO con famosos o personas reales ajenas**, solo elenco aprobado y nunca marcas de terceros); **caso 4** para ángulos del producto (contrapicado, vista de pájaro, primer plano); **casos 7 y 11** para variantes de color o muestrario por capas; **caso 8** para explorar 8 opciones en **2 llamadas de `count: 4`**; **casos 9, 10 y 12** para separar o recomponer producto/fondo/avatar antes de `componer_fotos.py`; y **caso 13** para reencuadrar en `aspect: "9:16"` (`1125×2000`) manteniendo zona segura.
4. **Componer con la fábrica local:**
   - Guardá las bases descargadas (`flow_download_media`) y el archivo `carrusel.json` en tu carpeta de trabajo (`Documentos/Fabrica DomUP/clips/...` o `${CLAUDE_PLUGIN_ROOT}` como raíz de scripts).
   - Ejecutá `python "${CLAUDE_PLUGIN_ROOT}/fabrica/montaje/componer_fotos.py" <carpeta> <logo.png> <color_hex> <nombre_marca>` para generar las placas finales (`carrusel/01.jpg` a `carrusel/12.jpg`, 1125×2000 px).
5. **Revisar antes de entregar:**
   - Verificá que `carrusel/01.jpg` pase el umbral de fondo blanco puro (`python "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/verificar_fondo_blanco.py" <carpeta>/carrusel/01.jpg`: borde 5 % y 4 esquinas 8 %×8 % con >= 90 % de píxeles RGB >= 238).
   - Aplicá los criterios de `references/revisor-fotos.md`, validá con `clip_revisar` (subiendo con `clip_revisar_subir` si los archivos están locales) y corré `clips_diagnosticar_fotos(cust_id?, item_id, imagenes)` (`01` con `tipo="thumbnail"`) antes de entregar para detectar posibles moderaciones de ML.
   - Si una pieza falla el control visual (producto alterado, texto/logo fuera de lugar o mal encuadre), rehacé solo esa pieza antes de continuar.
6. **Subir por URL firmada y entregar a «Para revisar»:**
   - Pedí las 12 URLs firmadas con `fotos_propia_subir_urls(cust_id?, carrusel_id, extension="jpg")`.
   - Subí cada pieza (`01` a `12`) por HTTP PUT binario con `Content-Type` exacto (`image/jpeg`) a su `upload_url` (sin token ni llaves).
   - Entregá llamando `fotos_propia_entregar(cust_id?, carrusel_id, piezas=[{ n: "01", path, titular }, ...])`.
   - Si tras dos reintentos no se puede resolver y el armado falla sin salida, llamá `fotos_propia_entregar(cust_id?, carrusel_id, error="<motivo corto sin rutas ni secretos>")`.

---

## Paso 3 · Resolver un retoque pendiente

1. **Tomar el retoque:** llamá `fotos_propia_retoque_tomar(cust_id?, retoque_id)`.
   - Pasa a `estado: "haciendo"` y devuelve `n`, `pedido`, `path_anterior` y `url_anterior` (link firmado válido 1 hora del bucket privado `fotos-carruseles`).
2. **Bajar la base desde `url_anterior`:** descargá la imagen previa usando **siempre** `url_anterior` firmada. Nunca intentes abrir carpetas locales de otra PC.
3. **Aplicar `references/fotos-retoque.md`, `references/nano-banana-3.md` y edición por capas de Nano Banana 3 (`carrusel-editor-nb3`):**
   - Subí `url_anterior` (o archivo bajado) junto a las fotos reales del producto a Flow (`flow_upload_image`), aplicá **`flow_edit_image`** con edición por capas (fuente: Pablo Álvarez `maxmaxdata`, 15-Dic, `instagram.com/reel/Dg_2riZxT94`) y las técnicas de `references/nano-banana-3.md` —**caso 1** (limpiar brillos/nitidez), **casos 7 y 11** (`operation: "editar_por_capas"`, `target_layer`, `layers` y `preserve` separando **producto**, **avatar**, **fondo** y **accesorios** para editar o variar una sola capa), **casos 9 y 12** (aislar o recomponer capas con coherencia de luz) y **caso 13** (reencuadre con `aspect: "9:16"` dentro de zona segura)— pasando `angulos/a1..a3` y vistas del avatar, pasá por `componer_fotos.py` si lleva placa (`1125×2000 px`) y verificá visualmente contra `references/revisor-fotos.md`. Prohibido usar famosos o marcas ajenas.
4. **Subir y entregar:**
   - Pedí la URL firmada con `fotos_propia_subir_urls(cust_id?, carrusel_id, retoque_id, extension="jpg")`.
   - Subí la imagen corregida por HTTP PUT binario y llamá `fotos_propia_retoque_entregar(cust_id?, retoque_id, path_nuevo)`.
   - Si falla de forma irrecuperable, llamá `fotos_propia_retoque_entregar(cust_id?, retoque_id, error="<motivo corto>")`.

---

## Paso 4 · Publicar en Mercado Libre y trazabilidad

- Entregar deja el carrusel en **`para_revisar`** (o actualiza la pieza del retoque). Publicar en Mercado Libre sigue siendo un paso separado que el vendedor confirma desde `domup.app → Publicaciones → Imágenes en lote` o con `fotos_subir` (exige `puede_publicar_ml`).
- **Trazabilidad obligatoria:** al terminar (o si falla/hay aviso), leé los créditos de Flow y llamá `clip_registrar_paso(cust_id?, clip_ref="<item>-<aaaammdd-hhmm>", paso="galeria", estado="ok"|"error"|"aviso", item_id, detalle={ carrusel_id?, retoque_id?, creditos_flow, plugin_version, motivo? })` sin llaves ni rutas locales con nombre de usuario. Si `flow_generate_image`, `flow_edit_image` o `flow_doctor` responde «no encuentro el modo manual», corré `flow_doctor` (0 créditos), registralo en el acto con `estado="error"`, `flow_build` y `detalle={ codigo: "flow_modo_manual", motivo: "Flow cambió la pantalla: no encuentro el modo manual", herramienta: "flow_generate_image", plugin_version, flow_build }`, y actualizá `flow_estado_reportar(..., entorno, piezas={ ...piezas_doctor, flow_manual: "error" })`.
