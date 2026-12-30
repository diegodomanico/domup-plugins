---
name: clip-desde-video
description: Arma un clip de MercadoLibre a partir de un video crudo del producto que el vendedor grabó en su compu o celular (extrae 1 cuadro cada 0,5 s descartando el sonido, arma hojas de contacto numeradas, limpia las 5 mejores fotos en su Google Flow, escribe uso.md y 3 guiones, y sigue con storyboard-flow hasta el montaje final). Usar cuando el vendedor pasa un archivo de video MP4/MOV y pide «armame el clip desde este video», «sacá el producto de este video» o «clip desde mi video».
---

# Clip desde tu video crudo (edición directa o híbrido)

> **Auto-chequeo de la fábrica (una vez por conversación):**
> 1. Si el chat no tiene terminal (`claude.ai` web), salteá el doctor y el instalador y seguí en modo web. Si tiene terminal, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --json`. En una PC, si `node` no existe o es menor a 20, pedí doble clic en `instalar/instalar-fabrica.cmd` (Windows) o `instalar/instalar-fabrica.command` (Mac) dentro de la carpeta del plugin, que reinicie Claude, y no insistas.
> 2. Si el paso usa Flow: llamá a `flow_status`; y llamá a `flow_login` **solo** si falta la sesión y hay una persona en el chat (nunca en una tarea programada: si falta la sesión en una tarea programada, avisá y frená).
> 3. Llamá a `flow_estado_reportar` pasando el objeto `reporte` tal cual lo devolvió el doctor, más `conectado` y, si el vendedor tiene varias cuentas, `cust_id` (sin `cust_id` la llamada da error). Si `reporte` trae `piezas`, sumale `"flow_sesion": conectado ? "ok" : "falta"`. Si el paso no usa Flow, no abras Chrome ni reportes `conectado=false`: salteá este reporte.
> 4. Si un paso necesita una pieza que figura en `falta` o si el paso falla por una pieza, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --json` completo antes de ese paso (sin `--rapido`: ese sí instala y espera).

Ofrecele al vendedor **2 formas** de trabajar su video crudo MP4/MOV apenas pasa la validación:
- **Modo A · «Crudo + edición directa» (`estilo: "crudo_edicion"`, 0 créditos en Flow — CLIPS-C152):** toma el video crudo real del vendedor (por ejemplo el producto girando en un plato), lo corta en 6 tramos verticales `9:16` (`720x1280`, sin audio original `-an`) cuidando la zona segura de ML (`x=12%..88%`, `y=14%..75%`), y lo monta directo con **logo** (de `clip_kit_montaje` o `sin_logo`), **cierre** (concreto o `sin_cierre`), **voz en off** (con la cuenta propia de ElevenLabs del vendedor) y **subtítulos** usando la misma tubería de **`montaje-clip`** (`montar.py` + HyperFrames + `-14 LUFS`).
- **Modo B · «Extraer producto y re-animar con elenco» (híbrido clásico):** descarta el sonido, extrae 5 fotos limpias en Flow como `angulos/a1..a3` y anima escenas nuevas con `storyboard-flow` y `animacion-flow`.

**Antes de empezar:** control de versión igual que `fabrica-clip` (`flow_estado_reportar` → `plugin`: atrasada = avisar con los pasos y seguir; `frenar: true` = no seguir hasta que actualice).

## Paso 1 · Receta, modalidad y validación del video (5 a 60 s)

1. Si todavía no existe `clip-<item>/config.json` con `clip_ref`, armá `"clip_ref": "<item>-<aaaammdd-hhmm>"` y guardalo en `clip-<item>/config.json` (si ya existe, leelo sin generar otro). Llamá `clip_receta(item_id, cust_id, clip_ref)` para traer la ficha verificada, marca, elenco y locaciones (si falta el setup para animar con elenco, en Modo A igual alcanza si tenés marca/logo/cierre/voz; si falta todo, guiá a completarlo). Guardá `clip-<item>/pedido.json` con `"fuente": "video"` y el `"estilo"` elegido (`"crudo_edicion"` para Modo A o `"clasico"` para Modo B).
2. Validá el archivo de video local con `ffprobe` (sin audio, duración entre 5 y 60 s):
   ```bash
   ffprobe -v error -show_entries stream=codec_type,width,height -show_entries format=duration -of json "<video>"
   ```
   - Si no tiene pista de video o no abre → avisá en palabras llanas y pedí otro MP4/MOV.
   - Si dura `< 5 s` o `> 60 s` → avisá en palabras llanas y pedí uno de 15 a 30 s.
3. Preguntale al vendedor en una línea (si no lo aclaró ya): **«¿Querés montar directo tu video crudo con logo, cierre, voz en off y subtítulos (0 créditos en Flow), o extraer el producto y animarlo con el elenco de tu marca?»**

## Modo A · Crudo + edición directa (`estilo: "crudo_edicion"`)

Si eligió edición directa sobre su propio crudo (no gasta créditos de Google Flow):

1. Armá `uso.md` mirando las hojas de contacto (`ffmpeg -y -loglevel error -i "<video>" -an -vf "fps=2,scale=1080:-2:flags=lanczos" clip-<item>/cuadros-video/frame_%03d.png`) para describir qué se ve hacer con el producto en cada tramo real (sin inventar).
2. Calculá los 6 tramos (`12..18 s` en total) y el recorte vertical `9:16` (`720x1280`, `-an`, manteniendo zonas seguras `x=[88..632]`, `y=[184..956]`) usando `planificarCortesCrudo` en `${CLAUDE_PLUGIN_ROOT}/fabrica/lib/estilos-video.mjs`, y generá `clip-<item>/anim/e1.mp4` … `e6.mp4` (y una vista previa JPEG por escena en `clip-<item>/paneles/c1.jpg..c6.jpg` para la carátula y `montaje/caratula.py`).
   ```bash
   # Ejemplo por tramo i (con inicio_s, dur_s y vf devueltos por planificarCortesCrudo):
   ffmpeg -y -loglevel error -ss <inicio_s> -t <dur_s> -i "<video>" -an -vf "<vf>" -c:v libx264 -crf 17 -pix_fmt yuv420p clip-<item>/anim/e<N>.mp4
   ```
3. Confirmá con el vendedor las 4 piezas del montaje en un solo mensaje: **logo** (usa el de `clip_kit_montaje`, o `sin_logo: true`), **cierre** (cierre concreto o lema fijo si aplica, o `sin_cierre: true`), **voz en off** (de `voces` en `clip_receta`, generada con la cuenta propia de ElevenLabs del vendedor) y **subtítulos** (activados en zona segura).
4. Escribí `guiones.json` (3 opciones en off sobre los 6 tramos reales, validando con `node ${CLAUDE_PLUGIN_ROOT}/fabrica/lib/controles-puros.mjs guiones clip-<item>`) y el revisor de sentido (`revisor-sentido.md`), que el vendedor elija 1, generá las tomas en off en `voces-elevenlabs`, montá con **`montaje-clip`** (`montar.py` + `controles-puros.mjs clip` + `clip_revisar(paso="final")`), y registrá `"estilo": "crudo_edicion"` en `clip_registrar_paso` (`desde_video`, `guion`, `montaje`, `entregado`).

## Modo B · Extraer producto y re-animar con elenco (Paso 2 en adelante)

## Paso 2 · Cuadros cada 0,5 s y hojas de contacto numeradas

Extraé 1 cuadro cada 0,5 s descartando el audio (`-an`), y armá hojas de contacto numeradas 5×4 **antes** de mirar cuadros sueltos:

```bash
mkdir -p clip-<item>/cuadros-video clip-<item>/hojas-contacto clip-<item>/producto-video clip-<item>/angulos
ffmpeg -y -loglevel error -i "<video>" -an -vf "fps=2,scale=1080:-2:flags=lanczos" clip-<item>/cuadros-video/frame_%03d.png
```

Armá las hojas de contacto numeradas (`#001 (0.0s)`, `#002 (0.5s)`…) en `clip-<item>/hojas-contacto/hoja_01.png`, etc., miralas primero y abrí en tamaño completo solo los cuadros candidatos.

## Paso 3 · 5 fotos limpias en tu Flow y `uso.md`

Seguí `references/extraer-producto.md`:
1. Elegí los 5 mejores cuadros del producto (`frente`, `costado`, `detalle`, `en_uso`, `lejano`) y descartá los que muestren otra cosa. Si el producto no se distingue claramente, frená y avisale al vendedor en palabras llanas.
2. Escribí `clip-<item>/uso.md` con los pasos concretos que se ven hacer con el producto en el video (sin inventar).
3. En tu Google Flow (conector `domup-flow` o Claude en Chrome, **modo manual, imagen**), pasá cada cuadro elegido como edición con el prompt exacto:
   `same exact product, isolated on a clean neutral background, no hands, no other objects, no text`
4. Guardá las fotos limpias en `clip-<item>/producto-video/v1.png` ... `v5.png`.
5. Mostráselas al vendedor para que confirme cuáles van (`va / no va`; tiene que dejar al menos 1). Copiá las 3 mejores confirmadas a `clip-<item>/angulos/a1.jpg`, `a2.jpg`, `a3.jpg` (completá con fotos reales de ML si quedaron menos de 3) y anteponé todas a `fotos_de_referencia` sin borrar las de la publicación.

## Paso 4 · 3 guiones desde `uso.md` y puerta de parada 2

1. Escribí 3 guiones de **6 escenas** usando `uso.md`, la ficha verificada, `voz-comprador.md` y todas las reglas de `guion-viral` (`references/revisor-sentido.md`), con el elenco de la marca.
2. Pasalos por el revisor de sentido y mostráselos al vendedor junto con las fotos limpias confirmadas para que elija 1 de los 3 guiones.

## Paso 5 · Seguir con la fábrica

Al confirmar las fotos limpias y el guion elegido (o al dejar listos los 6 tramos de Modo A, o si el video falla la validación), registrá con `clip_registrar_paso(cust_id?, clip_ref, paso="desde_video", estado="ok"|"error", item_id, detalle={ estilo: "<crudo_edicion|clasico>", duracion_s, fotos_confirmadas, guion: "<texto del guion elegido, sin datos personales>", plugin_version, motivo? })`. Si `flow_edit_image` / `flow_generate_image` en Modo B responde «no encuentro el modo manual», corré `flow_doctor` (0 créditos), registralo en el acto con `estado="error"`, `flow_build` y `detalle={ codigo: "flow_modo_manual", motivo: "Flow cambió la pantalla: no encuentro el modo manual", herramienta: "flow_edit_image", plugin_version, flow_build }`, y actualizá `flow_estado_reportar(..., entorno, piezas={ ...piezas_doctor, flow_manual: "error" })`. Si falla el registro, avisá y seguí, nunca frenes el clip por eso.

Con las fotos limpias en `angulos/a1.jpg..a3.jpg` y el guion elegido (Modo B), seguí directo con **`storyboard-flow`**, **`animacion-flow`**, **`voces-elevenlabs`** y **`montaje-clip`** (pasando cada tanda por `clip_revisar`). En Modo A (`crudo_edicion`), pasá directo a **`voces-elevenlabs`** y **`montaje-clip`** con los 6 tramos ya cortados en `anim/e1.mp4..e6.mp4` (`creditos_flow = 0`).
