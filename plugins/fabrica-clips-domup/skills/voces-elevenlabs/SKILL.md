---
name: voces-elevenlabs
description: Genera las voces de un clip de MercadoLibre usando la voz asignada a cada personaje del elenco DomUP (voz_id), ya sea con la clave local de ElevenLabs del vendedor o mediante el puente incluido `clip_voces_generar` del conector DomUP cuando el vendedor no tiene clave propia. Usar cuando pidan «hacé las voces», «locución del clip», «grabá las frases con ElevenLabs» o como paso 5 de fabrica-clip.
---

# Voces con ElevenLabs (clave propia o puente DomUP)

> **Auto-chequeo de la fábrica (una vez por conversación):**
> 1. Si el chat no tiene terminal (`claude.ai` web), salteá el doctor y el instalador y seguí en modo web. Si tiene terminal, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --json`. En una PC, si `node` no existe o es menor a 20, pedí doble clic en `instalar/instalar-fabrica.cmd` (Windows) o `instalar/instalar-fabrica.command` (Mac) dentro de la carpeta del plugin, que reinicie Claude, y no insistas.
> 2. Si el paso usa Flow: llamá a `flow_status`; y llamá a `flow_login` **solo** si falta la sesión y hay una persona en el chat (nunca en una tarea programada: si falta la sesión en una tarea programada, avisá y frená).
> 3. Llamá a `flow_estado_reportar` pasando el objeto `reporte` tal cual lo devolvió el doctor, más `conectado` y, si el vendedor tiene varias cuentas, `cust_id` (sin `cust_id` la llamada da error). Si `reporte` trae `piezas`, sumale `"flow_sesion": conectado ? "ok" : "falta"`. Si el paso no usa Flow, no abras Chrome ni reportes `conectado=false`: salteá este reporte.
> 4. Si un paso necesita una pieza que figura en `falta` o si el paso falla por una pieza, corré `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --json` completo antes de ese paso (sin `--rapido`: ese sí instala y espera).

⛔ **ElevenLabs, solo voces** (Diego, 24-Nov). Las imágenes y los videos salen siempre de Google Flow. Las claves nunca pasan por el chat.

1. Verificá que la cuenta tenga voces listas sin gastar créditos (`flow_estado_reportar.elevenlabs`, `clips_estado.elevenlabs` o `clip_voces_generar(solo_consultar=true)`):
   - Solo seguí con síntesis si el estado es `ok` (clave propia con plan pago y saldo > 0, o `sin_permiso_musica` cuando el montaje usa la música del kit o sin música propia) o `puente_habilitado` (voz prestada de DomUP habilitada y vigente).
   - Si es `plan_gratis_sin_voces_pro`, `puente_no_habilitado` o `error`, frená sin sintetizar, explicá en una línea el paso concreto (subir a plan pago en elevenlabs.io, cargar clave propia en `domup.app → Inteligencia Artificial → Configuración` o pedir habilitación al consultor) y ofrecé seguir sin voces (con subtítulos). Nunca prometas que DomUP pone las voces.
2. Llamá a `clip_receta` (o `elenco_estado`) y `clip_kit_montaje(cust_id?, clip_ref?, item_id?)` → confirmá los personajes adultos del elenco y verificá si hay cierre fijo elegido:
   - Priorizá el campo `"cierre"` del guion elegido en `guiones.json` (acción o beneficio en ≤ 8 palabras, reflejado en `anim-plan.json` → `cierre_voz.texto`) salvo que el vendedor haya elegido cerrar con la frase fija de su marca (`pedido.cierre_elegido === "esencia"`).
   - Solo si el vendedor eligió la frase fija de la marca (o no hay `guion.cierre`) y `kit.cierre.cierre_audio_url_firmada` viene informada, **descargala antes** a `cierre-marca.wav` (o `.mp3`) dentro de la carpeta del clip y guardá en `pedido.json`: `"cierre_audio": { "archivo": "<carpeta>/cierre-marca.wav", "texto": "<texto del cierre>" }`.
3. **En sesión local CON clave propia en `.env.local` (`elevenlabs_origen === "env_local"` y `piezas.elevenlabs` en `ok` | `sin_permiso_musica`):**
   - Corré idéntico a siempre:
     `node "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/voces.mjs" "<carpeta del clip>"`
   - Usa TTS + STS directo con la cuenta del vendedor, caché `_voz-cache/`, control de acento y transcripción automática.
4. **En sesión local con clave en Vault de `domup.app` (`elevenlabs_origen === "vault_domup"`) o con voz prestada habilitada (`piezas.elevenlabs === "puente_habilitado"`):**
   - **Paso A (preparar solicitud local):** corré
     `node "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/voces.mjs" "<carpeta del clip>" --preparar-puente`
     Esto extrae con `ffmpeg` los audios `voz/cam-<slot>-flow.wav` si hay frases a cámara y deja lista `voz/puente-solicitud.json`.
   - **Paso B (sintetizar por puente MCP `clip_voces_generar`):**
     - Si `voz/puente-solicitud.json` trae entradas con `modo: "sts"` y `wav_local`, pedí primero URLs de subida llamando a `clip_voces_generar(cust_id?, item_id, clip_ref, preparar_subidas_sts=N)`, subí cada WAV con `curl -sS -X PUT -H "Content-Type: audio/wav" --upload-file "<wav_local>" "<upload_url>"` y asigná su `wav_storage_path = archivo.path`.
     - Llamá a `clip_voces_generar(cust_id?, item_id, clip_ref, official_store_id?, lineas)` con las líneas de `voz/puente-solicitud.json` (solo `slot` del elenco, nunca `voice_id` libre) y guardá el JSON devuelto en `<carpeta del clip>/voz/puente-respuesta.json`. Si `tope_alcanzado: true` o `codigo === "voz_prestada_no_habilitada"`, mostrá `error` tal cual en español y frená sin reintentar.
   - **Paso C (cortar y armar `voz/manifest.json`):** corré
     `node "${CLAUDE_PLUGIN_ROOT}/fabrica/lib/voces.mjs" "<carpeta del clip>" --aplicar-puente`
     Descarga las `audio_url_firmada` a `voz/`, recorta cada tramo `f<escena>-<n>.mp3` con las marcas de tiempo devueltas y escribe `voz/manifest.json` listo para `montaje-clip`.
5. **Sin sesión local (`claude.ai` web) cuando `estado` es `ok` (Vault) o `puente_habilitado`:** llamá a `clip_voces_generar(cust_id?, item_id, clip_ref, lineas)` con una entrada `modo: "tts"` por frase aprobada (pasando `slot`, `texto`, `previo` y `siguiente`), descargá cada `audio_url_firmada` a `voz/f<escena>-<n>.mp3`, medí con `ffprobe` (≤ 3,5 s por escena) y armá `voz/manifest.json`. Niños (`nina`/`nino`) y mascotas (`perro`/`gato`) no llevan voz.

Nunca repitas una generación para «probar»; si una toma sale mal, decí por qué y generá a lo sumo una vez más (`toma: 1`).

**Regla obligatoria de trazabilidad**: al terminar las voces (o si falla/hay aviso), sumá los caracteres reales (`caracteres_elevenlabs`) y llamá a `clip_registrar_paso(cust_id?, clip_ref, paso="voces", estado="ok"|"error"|"aviso", item_id, detalle={ tomas, dur_max_s, caracteres_elevenlabs, plugin_version, via: "llave_propia"|"puente_domup", motivo? })` usando el `clip_ref` de `clip-<item>/config.json`. Nunca mandes llaves ni rutas locales; si falla el registro, avisá y seguí.
