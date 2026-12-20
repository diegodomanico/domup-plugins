---
name: carrusel-editor-nb3
description: Editor de fotos dentro de la fábrica de clips usando todas las operaciones de Nano Banana 3 en Google Flow (`flow_edit_image` / `flow_generate_image`), edición por capas y guías actualizadas. Edita fotos del carrusel (`01..12`, `01b`), placas de locación y cuadros del storyboard sin regenerar todo ni alterar producto ni avatar. Usar cuando pidan «editá esta foto», «cambiá el fondo», «sacá ese objeto», «ajustá la luz o el ángulo», «editá por capas con Nano Banana 3» o como editor de `galeria-desde-clip` y `fotos-carrusel`.
---

# Editor de fotos con Nano Banana 3 (edición por capas)

> **Auto-chequeo de la fábrica (CLIPS-C85 / C126).** En `claude.ai` web sin terminal local, salteá el doctor local y seguí en modo web. En sesión local: si falta `Documentos/Fabrica DomUP/.doctor-estado.json`, si su `plugin_version` no coincide con `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`, si `listo !== true` o si un paso falla por una pieza faltante, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs"` antes de seguir. **En la primera skill de la fábrica que uses en esta conversación**, confirmá la sesión con `flow_status` (si falta sesión, abrí la ventana con `flow_login`; nunca pidas scripts) y reportá a DomUP con `flow_estado_reportar(conectado, plugin_version, piezas, cust_id?)`.

> **Fuente única del método de fotos:** seguí también `galeria-desde-clip` (`references/fotos.md`, `references/fotos-retoque.md`, `references/revisor-fotos.md`). Todo se ejecuta en el Google Flow del vendedor (`domup-flow` en modo manual, nunca el agente ni cuentas o créditos de DomUP).

---

## Técnica central · Edición por capas de Nano Banana 3

- **Fuente citada:** técnica de **Edición por capas** compartida por **Pablo Álvarez** (`maxmaxdata`, 15-Dic, `https://www.instagram.com/reel/Dg_2riZxT94`).
- **Principio clave:** antes de modificar una foto generada del carrusel, una placa de locación o un cuadro del storyboard, dividí la imagen en **capas semánticas** separadas (en el ejemplo de referencia: gafas, pelo, ropa y resto; en DomUP: **producto**, **avatar/persona**, **fondo/locación** y **accesorios/utilería**).
- Al separar las capas en el prompt o en `flow_edit_image`, modificás **únicamente la capa objetivo** (`target_layer`) y bloqueás todas las demás (`[LOCK IDENTICAL]`) para que Flow no reinvente el producto, no cambie la cara/ropa del avatar ni deforme muebles.

---

## Todas las operaciones soportadas en Flow con Nano Banana 3

Elegí la operación exacta con `flow_edit_image` (o como referencia directa en `flow_generate_image` si corrés en Flow web por Chrome):

| Operación (`operation`) | Cuándo usarla | Referencias obligatorias | Nivel Thinking / Resolución |
|---|---|---|---|
| `editar_por_capas` | Cambiar solo una parte (ej. fondo, accesorio, mano, ropa) dejando el resto intacto | Foto base (`source_image_id`) + capas explícitas en `layers` | `Medium` o `High` · `2k` |
| `cambiar_fondo` | Cambiar ambiente o llevar portada `01` a `#FFFFFF` puro manteniendo producto e iluminación de borde | Foto base + `angulos/a1..a3` | `Medium` · `2k` |
| `quitar_objeto` | Borrar objeto intruso, marca ajena, cable o detalle sobrante reconstruyendo atrás | Foto base + placa del set (si hay) | `Medium` · `2k` |
| `agregar_objeto` | Sumar un accesorio o elemento mencionado en guion con sombra de contacto natural | Foto base + `angulos/a1..a3` | `Medium` · `2k` |
| `cambiar_luz` | Corregir hora del día, contraste, sombras duras o reflejos sin cambiar colores del envase | Foto base + `angulos/a1..a3` | `Low` o `Medium` · `2k` |
| `cambiar_angulo` | Acercar plano o rotar ángulo de cámara manteniendo muebles y producto | Foto base + placa / cuadro vecino + `a1..a3` | `High` · `2k` |
| `mantener_producto` | Devolver fidelidad de forma, colores, escala y diseño real del producto | Foto base + **las 3** `angulos/a1..a3` + frase escala | `High` · `2k` |
| `retocar_texto` | Limpiar texto inventado o deformado por la IA sin escribir micro-texto ni precios nuevos | Foto base + `a1` | `Medium` · `2k` |
| `fidelizar_4k` | Re-render de nitidez/texturas finas en escenas clave manteniendo todo igual | Foto base + `a1..a3` (+ retrato/hoja si hay persona) | `Medium`/`High` · `4k` solo si es gratis o con OK del vendedor |

---

## Reglas obligatorias antes y después de cada edición

1. **Verificá capacidades reales de la cuenta:** llamá `flow_list_image_models(project_id)` antes del primer lote para confirmar si `Nano Banana 3` está a 0 créditos y qué resoluciones (`1k`, `2k`, `4k`) y `thinking_levels` (`Low`, `Medium`, `High`) ofrece la cuenta. Por defecto `model: "auto"`, `resolution: "2k"`, `allow_paid_model: false` (corta en seco antes de gastar si Flow cotiza > 0 créditos sin permiso explícito del vendedor).
2. **Candados que nunca se rompen al editar:**
   - **Producto real:** si en la foto aparece el producto, pasá siempre `extra_reference_media_ids` con `angulos/a1..a3` y la frase de escala sin números (`cm`/`mm` prohibidos en Flow).
   - **Elenco / Avatar:** si hay una persona, pasá siempre `portrait` + `hoja_url_firmada` + la vista del plano correspondiente (`cara_frente`, `cuerpo_frente`, etc.) y `hoja_vestuario` textual.
   - **Regla de Portada `01` vs `01b` (CLIPS-C91):** `01` siempre queda **SOLO producto en fondo blanco puro `#FFFFFF`**, sin persona ni texto; `01b` lleva avatar.
   - **Zona segura:** en fotos de carrusel dejá libre el **15 % superior al centro** (logo) y el **25 % inferior** (titular); en cuadros del storyboard respetá **`x = 12%..88%`, `y = 14%..75%`**.
   - **Prohibidos:** precios, cuotas, promos, QR, redes, marcas ajenas y micro-textos inventados.
3. **Qué pieza editás y qué sigue:**
   - **Foto de carrusel (`01..12`, `01b`):** editá la base cruda en `crudo/`, recomponé placas con `${CLAUDE_PLUGIN_ROOT}/fabrica/montaje/componer_fotos.py`, chequeá `verificar_fondo_blanco.py` si es `01`, y validá con `clip_revisar` + `clips_diagnosticar_fotos`.
   - **Placa de locación:** conservá dimensiones, paredes/ventanas/muebles y actualizá la placa resultante antes de generar el storyboard o la galería.
   - **Cuadro del storyboard (`paneles/`):** editá el cuadro puntual manteniendo continuidad con los cuadros vecinos (`cuadros_aprobados`) y pasá los controles (`revisor_caras.py`, `medir_panel.py`, `clip_revisar`).
4. **Trazabilidad:** registrá ediciones/retoques con `clip_registrar_paso` (`paso="galeria"` o `"storyboard"`, `estado="ok"|"aviso"`, incluyendo `modelo`, `resolucion`, `thinking_level`, `operation` y `plugin_version`, sin secretos ni rutas locales con usuario). Si `flow_edit_image` o `flow_generate_image` responde «no encuentro el modo manual», corré `flow_doctor` (0 créditos), registralo en el acto con `estado="error"`, `flow_build` y `detalle={ codigo: "flow_modo_manual", motivo: "Flow cambió la pantalla: no encuentro el modo manual", herramienta: "flow_edit_image", plugin_version, flow_build }`, y actualizá `flow_estado_reportar(..., piezas={ ...piezas_doctor, flow_manual: "error" })`.
