---
name: subir-fotos-publicacion
description: Carga las fotos que el vendedor hizo en su propio Flow (las 12 del carrusel de la fábrica, 01 a 12) directo en su publicación de MercadoLibre, desde su Chrome, con respaldo de las fotos de hoy, comparación antes/después, su OK y deshacer. Usar con «subí mis fotos a la publicación», «cargá la galería», «poné las fotos nuevas», «volvé a las fotos de antes», o como último paso de galeria-desde-clip.
---

# Subir mis fotos a la publicación

> **Auto-chequeo de la fábrica (una vez por conversación):**
> 1. Si el chat no tiene terminal (`claude.ai` web), salteá el doctor y el instalador y seguí en modo web. Si tiene terminal, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --json`. En una PC, si `node` no existe o es menor a 20, pedí doble clic en `instalar/instalar-fabrica.cmd` (Windows) o `instalar/instalar-fabrica.command` (Mac) dentro de la carpeta del plugin, que reinicie Claude, y no insistas.
> 2. Si el paso usa Flow: llamá a `flow_status`; y llamá a `flow_login` **solo** si falta la sesión y hay una persona en el chat (nunca en una tarea programada: si falta la sesión en una tarea programada, avisá y frená).
> 3. Llamá a `flow_estado_reportar` pasando el objeto `reporte` tal cual lo devolvió el doctor, más `conectado` y, si el vendedor tiene varias cuentas, `cust_id` (sin `cust_id` la llamada da error). Si `reporte` trae `piezas`, sumale `"flow_sesion": conectado ? "ok" : "falta"`. Si el paso no usa Flow, no abras Chrome ni reportes `conectado=false`: salteá este reporte.
> 4. Si un paso necesita una pieza que figura en `falta` o si el paso falla por una pieza, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --json` completo antes de ese paso (sin `--rapido`: ese sí instala y espera).

Las fotos salen del Flow del vendedor y entran a su publicación sin pasar por otro lado. Nada se cambia sin respaldo,
sin mostrar hoy contra después y sin el OK del vendedor para esa publicación. Si algo falla a la mitad, se vuelve al respaldo.

> **Por qué esta habilidad y no `fotos_subir`.** `fotos_subir` y `fotos_restaurar` del conector DomUP trabajan con los
> carruseles que genera la fábrica de DomUP (piden cupo). Las fotos hechas en el Flow del vendedor van por acá: se cargan
> desde su Chrome, en la pantalla «Modificar» de su publicación, con su sesión de MercadoLibre.

## 0 · Qué necesitás antes

| | |
|---|---|
| **Publicación** | El link o el ID (`MLA…`, `MLM…`, `MLC…`, `MCO…`, `MLU…`). |
| **Fotos** | La carpeta del carrusel: `01.jpg` (producto solo sobre fondo blanco puro `#FFFFFF`) y `02.jpg` a `12.jpg` (más `01b.jpg` con avatar de alternativa/Portada B), 9:16 a 1125x2000, con el revisor de fotos en APTO. |
| **Chrome** | Claude en Chrome conectado al Chrome donde el vendedor está logueado en MercadoLibre con esa cuenta. |

Si falta el revisor de fotos, correlo antes (`galeria-desde-clip`, paso de control con `references/revisor-fotos.md`). Una foto NO APTA no se sube.

## 1 · Controlar la publicación

1. Leé la publicación con el conector DomUP (`item`). Anotá: título, cuenta, cantidad de fotos de hoy y sus links, y si tiene catálogo o variaciones.
2. **Si está vinculada a un producto de catálogo, frená.** El comprador ve las fotos del catálogo, no las de la publicación:
   subirlas acá no cambia lo que se ve. Decíselo en una línea y ofrecé seguir solo si es una tradicional sin catálogo.
3. **Si la publicación tiene variaciones con fotos propias (ej. colores distintos) y la cuenta está en DomUP**, NO uses Chrome — aunque Chrome esté logueado en otra cuenta:
   - Mostrá al usuario las variaciones encontradas (su `id` y atributos, por ej. `COLOR: Blanco`) y preguntale explícitamente **a cuál variante** aplicar las fotos.
   - Con la variante confirmada, ejecutá el flujo en 3 pasos de la API de DomUP:
     1) `fotos_subir_urls` (devuelve paths `_subidas/<cust>/...` y `upload_url` firmadas),
     2) `PUT` (fetch o `curl --data-binary`) de cada archivo local a su `upload_url`,
     3) `fotos_portada_sku` en `modo="carrusel_por_item"` pasando `variation_id` o `variante` (por ejemplo `{"COLOR":"Blanco"}`), primero con `confirmar=false` (verificando la comparación antes/después de esa sola variante y que las demás queden sin cambios) y luego `confirmar=true` con el OK explícito.
   - Nota de alcance (FOTOS-F1 v2 / T3): el lote por variante vía `publicaciones-fotos-lote` es solo por API (el selector de variante en `ImagenesEnLotePage` queda fuera).
   - Chrome queda únicamente para publicaciones o operaciones que la API no permite (por ej. cuenta sin conector DomUP o restricción puntual de MercadoLibre); en ese caso confirmá primero que la publicación pertenezca a la cuenta logueada en Chrome (apodo arriba a la derecha) y, si no coincide, frená.

## 2 · Controlar las fotos y el fondo blanco de la portada (`01.jpg`)

1. Listá la carpeta y verificá que estén `01` a `12` en ese orden, sin huecos. Con terminal:
   `python3 -c "from PIL import Image;import glob;[print(f, Image.open(f).size) for f in sorted(glob.glob('carrusel/*.jpg'))]"`.
   Sin terminal, abrilas y contalas.
2. Las 12 tienen que ser 1125x2000 (mínimo 500x500). Una distinta se rehace en Flow, no se estira.
3. **Regla obligatoria de portada (`01` vs `01b`):** la `01.jpg` es SIEMPRE el producto solo sobre fondo blanco puro (`#FFFFFF`, sin persona/avatar, sin texto y sin logo). La `01b.jpg` (con el avatar) NO se sube en posición 1: queda como Portada B del Laboratorio o pasa a posición 2 si el vendedor la elige dentro de la galería.
4. **Control obligatorio de fondo blanco antes de cargar (`T2`, umbral numérico documentado):**
   - Criterio: banda exterior del **5 %** en los 4 bordes y **4 esquinas de 8 % × 8 %** con **>= 90,0 %** de píxeles blanco puro (`R,G,B >= 238` y desbalance `max - min <= 18`), más tamaño >= `500×500`.
   - En sesión local (con terminal): ejecutá
     `python "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/verificar_fondo_blanco.py" carrusel/01.jpg`
   - Además (y obligatorio en modo web sin terminal): verificá con `clips_diagnosticar_fotos(item_id, imagenes=[{ n: "01", tipo: "thumbnail", ... }])` que ML no marque `white_background`, `poor_quality_thumbnail`, `text_logo` o `minimum_size` (regla de imagen principal, MELI DOC `diagnostico-imagenes`), y mirá la foto a ojo para confirmar que no haya persona ni fondo oscuro/escena en bordes ni esquinas.
   - **Si falla cualquiera de los dos controles (o `01.jpg` tiene al avatar o bordes no blancos): FRENÁ de inmediato y no subas nada.** Mostrá exactamente qué falló (porcentajes de borde/esquinas o detección de ML) y proponé usar/regenerar la portada solo producto sobre fondo blanco puro.
5. Si la categoría acepta menos fotos que 12 (MercadoLibre lo avisa al cargar), se suben las primeras en orden manteniendo `01` primera y se dice cuáles quedaron afuera.

## 3 · Mostrar hoy contra después y pedir el OK

Armá una tabla con una fila por posición: foto de hoy (link) → foto nueva (nombre del archivo y qué muestra, una línea).
Abajo: «Se guarda un respaldo de las N fotos de hoy. Si no te gusta, se vuelve atrás con "volvé a las fotos de antes"».
**Esperá un sí claro para esa publicación.** Un OK no vale para otra publicación.

## 4 · Respaldo, antes de tocar nada

1. Creá `respaldos/<item>-<AAAAMMDD-HHMM>/` junto a la carpeta del carrusel.
2. Bajá ahí cada foto de hoy desde su link, con su posición en el nombre (`01.jpg`, `02.jpg`…), y guardá `fotos.json` con
   los links originales en orden. Con terminal, `curl -sSL -o 01.jpg '<link>'` por cada una; sin terminal, desde Chrome.
3. Contá los archivos bajados. **Si no están todas, no sigas**: sin respaldo completo no hay deshacer.

## 5 · Cargar en MercadoLibre desde Chrome (orden explícito)

Seguí la habilidad de Claude en Chrome (pestaña nueva, nunca una del vendedor).

1. Abrí `https://www.mercadolibre.com.<dominio>/publicaciones/<item>/modificar` (dominio por el prefijo: MLA `ar`, MLM `mx`,
   MLC `cl`, MCO `co`, MLU `uy`, MLB `br`). Buscá la sección de fotos.
2. **No cargues todas juntas de un saque si ML las desordena al terminar cada archivo en paralelo (`T3`):**
   - Primero cargá **sola `01.jpg`** con `file_upload`, esperá a que termine de subir y ubicala **primera** en la grilla (sacá o mové después las fotos viejas para que `01.jpg` quede fija en la posición 1).
   - Después cargá `02.jpg` → `12.jpg` **de a una en orden** (esperando que aparezca cada miniatura antes de subir la siguiente) o, si la pantalla las intercala, reordená las miniaturas manualmente en la grilla hasta dejar el orden exacto `01` → `12` y sacá las fotos viejas.
3. Antes del botón de guardar, sacá una captura de la sección de fotos confirmando que **la posición 1 muestra `01.jpg` (solo producto en fondo blanco)** y que el orden `01..N` coincide con la tabla acordada, y mostrásela al vendedor. **Guardá recién con su OK** (es el clic que publica el cambio).
4. Si MercadoLibre rechaza una foto (tamaño, peso, texto encima), anotá el mensaje textual, no reintentes en ráfaga y decí cuál fue.

## 6 · Verificar el efecto y el orden en vivo

1. Esperá 30 a 60 segundos tras guardar y volvé a leer la publicación con `item(item_id)` (consulta `GET /items/{id}` de ML):
   - Verificá la cantidad total de `pictures[]`.
   - Verificá el **orden explícito**: `pictures[0]` tiene que ser la portada nueva (`01.jpg`, fondo blanco) y toda la secuencia `01..N` debe respetar el orden pedido.
2. **Si MercadoLibre cambió el orden o dejó otra foto como portada:**
   - **No des la subida por terminada ni ocultes el desorden.**
   - Volvé a `publicaciones/<item>/modificar`, reordená las miniaturas explícitamente dejando `01` primera y la secuencia exacta `02..N`, guardá de nuevo y repetí `item(item_id)` para confirmar que quedó corregido.
   - Si después de reintentar ML vuelve a mover alguna posición o si la galería viene de un carrusel de DomUP (`fotos_subir` aplica `PUT /items/{id}` explícito y verifica `GET /items/{id}`), avisalo con claridad al vendedor en el cierre y ofrecé deshacer.
3. Abrí la publicación pública (`Ver`) y confirmá a ojo la portada blanca y el orden de la galería.
4. Reportá en una línea: «✅ <item> · 12 fotos nuevas · portada blanca y orden verificados · respaldo en respaldos/<carpeta>» (o avisando si hubo que corregir orden).
5. **Regla obligatoria de trazabilidad**: registrá en domup.app con `clip_registrar_paso(cust_id?, clip_ref, paso="subido_fotos", estado="ok"|"error"|"aviso", item_id, detalle={ fotos_subidas, orden_verificado, orden_corregido?, plugin_version, motivo? })` usando el `clip_ref` de `clip-<item>/config.json` (o armando `<item>-<aaaammdd-hhmm>` si se corrió suelta). Si ML alteró el orden y hubo que corregirlo, dejalo asentado en `detalle`. Nunca mandes llaves ni rutas locales; si falla el registro, avisá y seguí, nunca frenes el flujo por eso.

## Deshacer: «volvé a las fotos de antes»

1. Buscá el último respaldo de esa publicación en `respaldos/` (o el que nombre el vendedor) y mostrá qué va a quedar.
2. Con su OK, repetí el paso 5 con los archivos del respaldo, en el orden de `fotos.json`.
3. Verificá como en el paso 6. El respaldo no se borra.

## Reglas

- Una publicación por vez, con su OK. Nunca en lote sin que el vendedor vea cada comparación.
- Nunca se borra un respaldo.
- Nada de llaves, contraseñas ni códigos: si MercadoLibre pide iniciar sesión o un código, lo hace el vendedor.
