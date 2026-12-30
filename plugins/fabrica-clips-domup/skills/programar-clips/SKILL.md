---
name: programar-clips
description: Programa tareas automáticas de la fábrica de clips en la compu del vendedor (Windows schtasks o Mac launchd, sin archivos .ps1), lista y cancela tareas, respeta el modelo sin costo del plan y tope de créditos en Flow, y reporta cada ejecución a domup.app/?view=clips. Usar cuando pidan «programá un clip», «tanda nocturna», «dejá corriendo los clips a la noche», «mis tareas programadas» o «cancelá la tarea programada».
---

# Programador local de la fábrica de clips (CLIPS-C150)

> **Regla de DomUP para cada tienda:** las tareas programadas corren **siempre en la computadora del vendedor** con su propio programador del sistema (**Programador de tareas de Windows** vía `schtasks.exe` o **`launchd` en Mac**), usando su sesión de Google Flow y su clave propia de ElevenLabs. DomUP no corre tareas, videos ni voces por el vendedor. **Prohibido crear archivos `.ps1`** (PowerShell).

> **Auto-chequeo previo:** si el chat tiene terminal, corré primero `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --json` (una vez por conversación; si falta una pieza necesaria, corré después `doctor.mjs --json`) y confirmá sesión con `flow_status` (nunca abras Playwright ni pidas login automático en tareas programadas; si falta la sesión, avisá y frená). Luego reportá a DomUP con `flow_estado_reportar` pasando `reporte` tal cual lo devolvió el doctor, más `conectado` y, si el vendedor tiene varias cuentas, `cust_id` (si `reporte` trae `piezas`, sumale `"flow_sesion": conectado ? "ok" : "falta"`).

---

## 1 · Programar una tarea (`accion: "programar"`)

Antes de crear cualquier tarea en el sistema operativo o en DomUP, **definí y confirmá estos 5 puntos con el vendedor**:

1. **Qué va a producir**: un clip puntual (`tipo: "clip"`, pasando `item_id` y `estilo`: `clasico | crudo_edicion | responde_preguntas | resena_negativa`) o una tanda nocturna (`tipo: "tanda_nocturna"`).
2. **Cuándo corre**: hora local 24 h (`HH:MM`, ej. `"23:00"`) y frecuencia (`una_vez` | `diaria` | `semanal`).
3. **Resolución y modelo según SU plan (nunca gastar créditos de más)**:
   - Preguntale su plan si no está anotado: **plan gratis** (50 créditos/día → `360p` y modelo de imagen sin costo del plan) o **Google AI Pro / Ultra** (`720p` dentro de su tope).
4. **Tope numérico máximo de créditos de Flow por corrida (`tope_creditos_flow`, obligatorio `0..500`)**: si no alcanza con el modelo sin costo o si Flow cotiza por encima del tope antes de generar, la corrida se frena sin gastar nada.
5. **Confirmación explícita del vendedor (`confirmado_vendedor: true`)**: mostrá el resumen en una tabla corta y esperá su **sí** antes de agendar.

### Paso técnico (al recibir su confirmación)

1. Registrá la tarea en el programador local de la compu (`schtasks` en Windows o `LaunchAgents` `.plist` en Mac con `PATH` Homebrew/Node; cero `.ps1`):
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/programador.mjs" programar --json '<JSON>'
   ```
   (Guardá también el registro local en `Documentos/Fabrica DomUP/programador-tareas.json`.)
2. Guardala en DomUP para que aparezca al instante en **`https://domup.app/?view=clips`**:
   ```
   clip_programar_tarea(accion="guardar", cust_id?, tarea_ref, tipo, item_id?, estilo, hora_local, frecuencia, sistema_operativo, tope_creditos_flow, confirmado_vendedor=true, detalle={ resolucion, modelo_imagen_preferido, plugin_version })
   ```

---

## 2 · Cómo corre la tarea programada (guardas anti-gasto y bloqueo)

Al dispararse a la hora programada (o al ejecutar `preflight`):
1. Corré `node "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/programador.mjs" preflight --tarea <tarea_ref> --signed-in true --creditos <cotizados>` tras confirmar `flow_status` (`signed_in: true`) y la cotización real en créditos (`<= tope_creditos_flow`; si falta cotización, aborta sin gastar).
2. **Si falla una precondición** (falta `.doctor-estado.json`, hay otro Chrome ocupando el perfil `~/.google-flow-mcp/profile`, la sesión de Flow venció o la cotización supera `tope_creditos_flow`):
   - **Abortá de inmediato sin generar nada y SIN reintentar en bucle.**
   - Reportá el resultado real en DomUP con `clip_programar_tarea(accion="reportar", cust_id?, tarea_ref, estado="abortada_tope"|"abortada_sesion"|"error", ultimo_resultado="<motivo en palabras llanas, sin rutas ni llaves>", creditos_flow_usados=0)`.
3. **Si está todo en orden**:
   - Marcá `clip_programar_tarea(accion="reportar", tarea_ref, estado="en_curso")`.
   - Corré la producción habitual respetando las puertas (`fabrica-clip` / `clip-desde-video`) y el modelo sin costo del plan, comparando créditos antes y después.
   - Al terminar (o fallar), registrá el cierre con `clip_programar_tarea(accion="reportar", cust_id?, tarea_ref, estado="ok"|"error", ultimo_resultado, creditos_flow_usados, ultimo_clip_ref)` y el paso correspondiente con `clip_registrar_paso` (nunca envíes rutas con nombre de usuario ni llaves).

---

## 3 · Listar y cancelar tareas programadas

- **Listar**: leé local (`node "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/programador.mjs" listar`) y compará con `clip_programar_tarea(accion="listar", cust_id?)`.
- **Cancelar**: eliminá del programador del sistema y del registro local + avisá a DomUP en dos pasos:
  1. `node "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/programador.mjs" cancelar --tarea <tarea_ref>`
  2. `clip_programar_tarea(accion="cancelar", cust_id?, tarea_ref, ultimo_resultado="Cancelada por el vendedor")`
