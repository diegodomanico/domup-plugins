---
name: montaje-clip
description: Monta el clip final de MercadoLibre con el script de montaje de la fábrica DomUP (montar.py) — carátula, cortes por voz, 1,13x, subtítulos en zona segura, logo a mitad del clip, efectos HyperFrames, cierre de marca y -14 LUFS — y lo pasa por el revisor final. Usar cuando pidan «editá el clip», «montá el video», «armá el final» o como paso 6 de fabrica-clip.
---

## ⛔ Procedimiento obligatorio

> **Auto-chequeo de la fábrica (una vez por conversación):**
> 1. Si el chat no tiene terminal (`claude.ai` web), salteá el doctor y el instalador y seguí en modo web. Si tiene terminal, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --json`. En una PC, si `node` no existe o es menor a 20, pedí doble clic en `instalar/instalar-fabrica.cmd` (Windows) o `instalar/instalar-fabrica.command` (Mac) dentro de la carpeta del plugin, que reinicie Claude, y no insistas.
> 2. Si el paso usa Flow: llamá a `flow_status`; y llamá a `flow_login` **solo** si falta la sesión y hay una persona en el chat (nunca en una tarea programada: si falta la sesión en una tarea programada, avisá y frená).
> 3. Llamá a `flow_estado_reportar` pasando el objeto `reporte` tal cual lo devolvió el doctor, más `conectado` y, si el vendedor tiene varias cuentas, `cust_id` (sin `cust_id` la llamada da error). Si `reporte` trae `piezas`, sumale `"flow_sesion": conectado ? "ok" : "falta"`. Si el paso no usa Flow, no abras Chrome ni reportes `conectado=false`: salteá este reporte.
> 4. Si un paso necesita una pieza que figura en `falta` o si el paso falla por una pieza, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --json` completo antes de ese paso (sin `--rapido`: ese sí instala y espera).

- **Siempre con el kit de la fábrica y HyperFrames**: se monta con `clip_kit_montaje(cust_id?, clip_ref?, item_id?)` + `${CLAUDE_PLUGIN_ROOT}/fabrica/montaje/montar.py` (y su plantilla `build-vq.mjs` con las animaciones de HyperFrames: logo a mitad del clip, rótulos/efectos, subtítulos y cierre animado de marca, más la pista de música de la marca), nunca sin animaciones ni sin música, y nunca con un proyecto inventado de HyperFrames o Remotion.
- **Con sesión local** (Claude Code o app de escritorio con carpeta): Claude corre todo él mismo y deja el MP4 en la carpeta del clip (`entrega/<item>-<pedido>.mp4`).
- **Sin sesión local** (`claude.ai` en el navegador o el panel lateral de Chrome): el render corre en la ejecución de código de Claude y se entrega el MP4 en el chat. **Prohibido pasarle al vendedor zips o bloques de comandos.** Si falta HyperFrames o el entorno en ejecución de código y falla, no se improvisa un proyecto ni se piden zips o comandos: se le indica abrir **Claude Code** o la **app de escritorio** con su carpeta y se sigue ahí.
- **Panel lateral de Chrome**: desde el panel lateral de Chrome los archivos del chat no se descargan; si se entrega el MP4 en el chat, pedile al vendedor que lo baje desde la **app de escritorio** o desde **`claude.ai` en una pestaña**.
- **Subtítulos**: la palabra clave cambia solo de color, nunca de tamaño (si se agranda, pisa la palabra vecina).
- **Logo sin pixelar / Logo inservible / Banderas por marca (`sin_logo` / `sin_cierre`, CLIPS-C80 y CLIPS-C140)**: si `clip_kit_montaje` trae `sin_logo: true`, `marca-auto.mjs`, `caratula.py` y `montar.py` omiten el logo de la mitad y carátula (pasá `sin_logo: true` en `pedido.json` / `kit-montaje.json`); si trae `sin_cierre: true`, omití `cierre_voz` y la placa final (`montar.py` cierra al final de la última escena). Si `marca-auto.mjs` devuelve `logo_inservible: true` (`"logo de marca inservible, cargalo en Mi marca"`), seguí montando sin logo (`sin_logo: true`) sin frenar la tanda y registrá `clip_registrar_paso(paso="montaje", estado="aviso", detalle={ codigo: "logo_inservible", motivo: "logo de marca inservible, cargalo en Mi marca" })`. Cuando `sin_logo !== true` y `marca-auto.mjs` avisa `logo_chico: true`, no escales por encima de su tamaño original. Prohibido pedirle el logo al alumno si `clip_kit_montaje` o `clip_receta` ya devolvió `logo_url`.

# Montaje (el mismo script de la fábrica)

El montaje es `${CLAUDE_PLUGIN_ROOT}/fabrica/montaje/montar.py`, el mismo que corre en DomUP: no hay criterio, son reglas en código. Si falta algo para correrlo, usá la habilidad `instalar-fabrica` («instalá la fábrica de clips»).

## Entradas (en la carpeta del clip, como en la fábrica)

| Archivo | De dónde sale |
|---|---|
| `pedido.json` | `clip_receta` (lo armó `fabrica-clip`) |
| `kit-montaje.json` | salida de `clip_kit_montaje(cust_id?, clip_ref?, item_id?)` |
| `plan.json`, `paneles/manifest.json` | `storyboard-flow` (en `crudo_edicion`: vistas previas `paneles/c1.jpg..c6.jpg` extraídas del crudo para `caratula.py`) |
| `anim-plan.json`, `anim/e1.mp4 … e6.mp4` | `animacion-flow` (o tramos ya cortados en `9:16` `-an` por `clip-desde-video` Modo A `crudo_edicion` con `0` créditos Flow) |
| `voz/manifest.json` y las tomas | `voces-elevenlabs` |
| identidad de la marca (`MARCA_JSON`) | `node ${CLAUDE_PLUGIN_ROOT}/fabrica/lib/marca-auto.mjs --pedido <clip>/pedido.json --kit <clip>/kit-montaje.json --out <clip>` (usa `logo_url` y `musica_url_firmada` de `clip_kit_montaje` sin gastar ElevenLabs extra; si falta `musica_url_firmada`, genera música con `ELEVENLABS_API_KEY`) |

## Correr (ubicador de producto + montar.py + controles puros)

1. **Ubicar producto antes de montar** (evita que rótulos o subtítulos tapen el producto, usando `${CLAUDE_PLUGIN_ROOT}/fabrica/lib/ubicar-producto-puro.mjs`):
   - Corré `node ${CLAUDE_PLUGIN_ROOT}/fabrica/lib/ubicar-producto-puro.mjs cuadros <carpeta del clip>` → extrae `montaje-cajas/eN.jpg` (720×1280).
   - Mirá cada cuadro con `Read` (o en subagente localizador) y guardá `{ "1": [x0, y0, x1, y1], ... }` en `cajas-tmp.json`, luego corré `node ${CLAUDE_PLUGIN_ROOT}/fabrica/lib/ubicar-producto-puro.mjs guardar <carpeta del clip> cajas-tmp.json`.
2. **Correr `montar.py`** (HyperFrames se resuelve directo sin `shell=True`, sin generar `.ps1`):
   - En Windows: `"%USERPROFILE%\Documents\Fabrica DomUP\.venv\Scripts\python.exe" "${CLAUDE_PLUGIN_ROOT}/fabrica/montaje/montar.py" <carpeta del clip>` (o el Python de `Documentos\Fabrica DomUP\.venv\Scripts\python.exe`)
   - En Mac: `~/Documents/Fabrica\ DomUP/.venv/bin/python "${CLAUDE_PLUGIN_ROOT}/fabrica/montaje/montar.py" <carpeta del clip>` (o `python3` si tiene `cv2`, `PIL`, `numpy`)
   con las variables de `.env.local` cargadas y `MARCA_JSON` apuntando al `marca.json` que imprimió `marca-auto.mjs`. Sale `entrega/<item>-<pedido>.mp4` y `montaje/linea.json`.
3. **Control puro obligatorio antes de `clip_revisar(paso="final")`**:
   - Corré `node ${CLAUDE_PLUGIN_ROOT}/fabrica/lib/controles-puros.mjs clip <carpeta del clip>` (`controlarClip` puro: verifica receta de voces, huecos ≤ 0,8 s, transcripción del audio final contra el guion, -14 ± 0,5 LUFS, duración 12–18 s en 6 escenas, D008 subtítulo vs voz y nombre de marca dicho). Si sale con código 1, corregí y re-montá antes de pasar a `clip_revisar`.

Lo que el script garantiza (y controla): carátula 0,6 s; todo a 1,13x; aire de 0,3 s entre frases; la voz de Flow nunca entra; subtítulos, rótulos, logo y placa final dentro de la zona segura del visor de ML (`9:20`: x=[88..632] = 12% + 2 px de margen libre a cada costado, y=[184..956] = 14% arriba + 4 px para X/contador y 25% abajo + 4 px para tarjeta ML); efectos HyperFrames del kit; cierre animado compacto con botones centrados; mezcla a -14 LUFS con true peak de -1,5. Si frena con «quedaría X s congelado», se acorta la frase o se anima esa escena a 6 u 8 s, como dice el mensaje.

**Sin sesión local**: el mismo script corre en la ejecución de código de Claude (con los archivos ya subidos en la sesión) y se entrega el MP4 en el chat, pidiéndole al vendedor que lo descargue desde `claude.ai` en una pestaña o desde la app de escritorio (no desde el panel lateral de Chrome, donde las tarjetas de archivo no descargan). Si en ejecución de código falla o falta HyperFrames, no se improvisa ni se piden zips o comandos: indicá pasar a Claude Code o app de escritorio con su carpeta. Nunca generes scripts `.ps1`.

## Chequeo local de audio obligatorio + Puerta (`clip_revisar` final obligatorio)

**Nunca entregues el MP4 sin pasar `controles-puros.mjs clip` y `clip_revisar(paso="final")` con `APTO`.**

1. `controles-puros.mjs clip <carpeta>` + chequeo `ffprobe` / `ffmpeg ebur128`:
   - Confirmar pista de audio completa (diferencia ≤ 0,5 s respecto al video), música en mezcla (sin silencio largo > 1,5 s) y `-14 ± 0,5 LUFS`.
2. **Cuadros para el revisor**: achicá a 1080 px de lado largo con ffmpeg (carátula + 1 fotograma por escena + cierre), subí con `clip_revisar_subir(cantidad=N, clip_ref?, item_id?, paso="final")` (`curl --fail-with-body`) o pasá URL pública `https` / base64 a `clip_revisar`. Sin terminal (`claude.ai` en el navegador): pedile al vendedor que arrastre los archivos al chat. Nunca pegues URL firmadas en el chat.
3. Llamá `clip_revisar(item_id, paso="final", imagenes=[carátula + 1 fotograma por escena + cierre], elenco=[nombres o slots de los personajes del guion en pedido.json], candado_producto=<si existe en producto.md/pedido.json>, lo_corregido=<si re-revisás, qué ajustaste desde la pasada anterior>, notas="audio_ok=<true|false>; dur_video=<s>; dur_audio=<s>; lufs=<I>; musica_en_mezcla=<true|false>; silencios_largos=<N>; logo_px=<WxH>", clip_ref=...)`. Pasá siempre `elenco` con los personajes que actúan en el clip (o dejalo vacío si ya quedó en el guion aprobado con `clip_ref`, sin inventar un filtro por notas), `candado_producto` para proteger textos/diseños originales del envase, y `lo_corregido` al re-revisar cambios puntuales. El revisor final audita todo el montaje en la primera pasada y rechaza como **bloqueante** solo elementos del montaje: carátula/cierre cortados o fuera de zona segura, subtítulos o rótulos sobre caras/producto/logo, texto prohibido, audio cortado, falta de música, logo pixelado o falta de animaciones/efectos HyperFrames (en la 1ª pasada o en cuadros modificados; desde la 2ª pasada, cualquier observación nueva en un cuadro sin cambios —incluidos efectos o falta de animaciones HyperFrames que no estaban en la 1ª pasada ni fueron tocados en `lo_corregido`— baja automáticamente a `menor` con `nueva_en_cuadro_sin_cambios: true`, y solo audio/música/LUFS de las notas siguen como bloqueante global; nunca reabre vestuario/anteojos/envase ya aprobados ni marca bloqueante por sincronía imposible de medir en fotos fijas). Si el vendedor aprueba una observación puntual (ej. packaging propio visible), llamá `clip_aprobar_observacion(cust_id?, clip_ref, observacion, paso="final", cuadro?, categoria?)` y esa observación queda guardada y no vuelve a bloquear ese clip. Tras 2 pasadas NO APTO (`ofrecer_cierre_vendedor: true` en la 3ª), ofrecele al vendedor aprobar las observaciones aceptables para cerrar con su decisión (`clip_aprobar_observacion` o `clip_esperar_ok` paso `"revision_final"`); con 3 pasadas previas, la 4ª aprueba con observaciones menores. Con NO APTO se corrige lo puntual del montaje y se re-revisa indicando `lo_corregido`.
4. Si dejás el resumen final (carátula + cuadros clave del MP4) para OK del vendedor desde el celular antes de subir a ML, llamá `clip_esperar_ok(cust_id?, clip_ref, paso="montaje", item_id, titulo="Aprobar clip montado", resumen_pendiente="Duración, subtítulos y cierre listos para subir a ML", imagenes=[...], payload={ duracion_s, lufs, archivo_final })` y levantá su respuesta con `clip_decidir(clip_ref, levantar=true)`.

**Regla obligatoria de trazabilidad**: al terminar el montaje (o si falla/hay aviso), llamá a `clip_registrar_paso(cust_id?, clip_ref, paso="montaje", estado="ok"|"error"|"aviso", item_id, detalle={ estilo, duracion_s, lufs, archivo_final, plugin_version, motivo? })` usando el `clip_ref` y `estilo` (`"clasico"|"crudo_edicion"|"responde_preguntas"|"resena_negativa"`) de `clip-<item>/config.json`, y al entregar el MP4 final aprobado llamá a `clip_registrar_paso(cust_id?, clip_ref, paso="entregado", estado="ok", item_id, detalle={ estilo, duracion_s, lufs, archivo_final, creditos_flow, caracteres_elevenlabs, plugin_version })`. **Importante**: `archivo_final` debe ser SOLO el nombre de archivo o una ruta relativa a la carpeta del clip (ej. `"entrega/<item>-<pedido>.mp4"`), NUNCA una ruta absoluta (`C:\Users\...`, `/Users/...`, `/home/...`), porque el servidor la rechaza. Si falla el registro, avisá y seguí, nunca frenes el clip por eso.

## Siguiente paso sugerido al aprobar el clip final (CLIPS-C151)

Apenas el clip final queda aprobado y entregado (`paso="entregado"`), **ofrecele al vendedor armar las 12 fotos desde este video** («¿Querés **armar las 12 fotos desde este video** para la publicación, con el mismo avatar, el mismo entorno y la misma estética del clip?»):
- Si dice que sí, pasá directo a **`galeria-desde-clip`** reusando `clip-<item>/` (`pedido.json`, `producto.md`, `medidas.md`, `plan.json`, `elenco`, `angulos/` y placas de locación) sin regenerar el candado ni pedir el setup de nuevo.
- Si quiere retocar alguna foto puntual del carrusel, placa o cuadro, resolvelo con **`carrusel-editor-nb3`** (`flow_edit_image` con edición por capas).
