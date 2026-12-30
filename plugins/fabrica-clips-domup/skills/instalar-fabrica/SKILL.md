---
name: instalar-fabrica
description: Instala la fábrica de clips DomUP (videos cortos de producto para Mercado Libre) en tu computadora (Windows o Mac) igual que en DomUP — ffmpeg, Python con OpenCV y Pillow, Node, HyperFrames, Google Chrome y el conector local de Google Flow con la sesión de Google iniciada — y verifica cada pieza sin pedirle comandos al alumno. Usar la primera vez, cuando pidan «instalá la fábrica de clips», «revisá mi fábrica», «preparame la compu para los clips» o cuando otra habilidad diga que falta algo.
---

# Instalar la fábrica de clips en tu computadora

> **Auto-chequeo de la fábrica (CLIPS-C85 / C172 / C192).** En `claude.ai` web o sin terminal local, salteá el doctor y el instalador y avisá en español llano (sin comandos de consola) que para usar `domup-flow` hace falta abrir un chat local en la app de escritorio de Claude (Cowork con carpeta local o pestaña Code en modo Local) —y si falta la sesión con una persona en el chat, abrirla con `flow_login`—, o bien usar **Claude en Chrome** sobre `labs.google/flow` y ejecución de código de Claude. Si el chat tiene terminal, corré primero `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --medir --json`. En una PC, si `node` no existe o es menor a 20, pedí doble clic en `instalar-fabrica.cmd` (Windows) o `instalar-fabrica.command` (Mac), reiniciar Claude, y no insistas.

La fábrica corre en una **sesión local** (Claude Code o la app de escritorio de Claude con una carpeta conectada), porque el montaje y el conector de Flow corren en la máquina del vendedor, como en la PC de DomUP.

**Regla clave:** al alumno **no se le piden comandos de terminal** (ni winget, ni brew, ni pip, ni npm install, ni `npm run login`). El doctor automático instala todo lo que puede solo (`ffmpeg`, `Python 3.12` en `.venv`, `opencv-python/pillow/numpy`, `Node 20+`, `HyperFrames`, `Google Chrome`, carpeta de trabajo, `.env.local` y `autoUpdate` del marketplace `domup`).

## Flujo automático (T1–T4)

1. **Correr el doctor midiendo en vivo y esperar si está instalando:** ejecutá `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --medir --json`. Si responde con `instalando: true`, volvé a consultar `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --json` cada **30 segundos** hasta que `instalando` sea `false` o pasen **15 minutos**; apenas `instalando` pase a `false` o venzan los 15 min, corré una consulta final con `node "${CLAUDE_PLUGIN_ROOT}/instalar/doctor.mjs" --rapido --medir --json` para re-medir en vivo y, si queda algún paso pendiente, mostrá `pasos_usuario[0]`.
2. **Verificar Flow y reportar a DomUP:** llamá a `flow_status` del conector `domup-flow`.
   - Si responde sin sesión (`NOT_SIGNED_IN`) **y hay una persona en el chat**, llamá a `flow_login` para abrir la ventana visible de Google Flow (nunca en una tarea programada: ahí avisá que falta la sesión y frená).
   - Llamá a `flow_estado_reportar` pasando el objeto `reporte` tal cual lo devolvió el doctor (`entorno`, `plugin_version`, `instalacion_tipo`, `modelo_imagen`, y `piezas` solo cuando venga en `reporte`), más `conectado` y, si el vendedor tiene varias cuentas, `cust_id` (sin `cust_id` la llamada da error). Si `reporte` trae `piezas`, sumale `"flow_sesion": conectado ? "ok" : "falta"` (nunca mandes valores de `.env.local`, cuentas de Google ni rutas con nombre de usuario). Si la habilidad invocada no usa Flow, no abras Chrome ni reportes `conectado=false`: salteá el reporte.
   - Si `plugin.estado` viene `"atrasada"` o `"bloqueada"`, mostrale `plugin.mensaje` y los `plugin.pasos` tal cual (ya dicen quién lo actualiza, el vendedor o el dueño de su organización, y cómo; y luego cerrar por completo la app y volver a abrir). **Nunca lo mandes con un administrador porque el plugin figure sincronizado o de solo lectura**: eso también pasa en cuentas personales.
3. **Solo si falta algo que requiere al vendedor (de a UN paso por vez, con el texto exacto):**
   - **Falta Homebrew en Mac (pide contraseña de la Mac):**
     > «Abrí `${CLAUDE_PLUGIN_ROOT}/instalar/` y hacé doble clic en **`instalar-fabrica.command`** (si macOS pregunta por seguridad la primera vez: clic derecho → Abrir; cuando pida la contraseña de tu Mac, escribila y presioná Enter). Después cerrá y volvé a abrir Claude.»
   - **Windows pidió permiso de administrador (UAC), antivirus (ej. Avast) bloqueó `instalar-fabrica.cmd`, o faltó Node antes del doctor:**
     > «Abrí `${CLAUDE_PLUGIN_ROOT}/instalar/` y hacé doble clic en **`instalar-fabrica.cmd`** (aceptá el permiso si Windows te lo pide; si tu antivirus lo pone en cuarentena, restauralo y agregá excepción a la carpeta del plugin). Cuando termine, cerrá y volvé a abrir Claude.»
   - **Carpeta de Documentos con OneDrive (Windows):** el doctor detecta automáticamente `OneDrive\Documentos\Fabrica DomUP` (o `Documents\Fabrica DomUP`) vía el registro de Windows. Si usás la app de escritorio con carpeta conectada, conectá esa misma carpeta real en el chat antes de empezar un clip.
   - **Falta iniciar sesión de Google en Flow (`flow_sesion` = `falta`):**
     Solo si hay una persona en el chat, llamá a `flow_login` para abrir Chrome visible en `flow.google.com` y decile:
     > «Se abrió Google Flow en Chrome. Iniciá sesión ahí con la cuenta de Google que usás para Flow y avisame cuando ya estés adentro.»
   - **Falta o fue rechazada `ELEVENLABS_API_KEY` en `.env.local` (`elevenlabs` = `falta` | `error`):**
     Abrí el archivo directamente desde tu sesión (Windows: `start "" notepad.exe "<DOCS>\Fabrica DomUP\.env.local"`, Mac: `open -a TextEdit "<DOCS>/Fabrica DomUP/.env.local"`) y decile (aclarando que para uso comercial corresponde ElevenLabs Starter):
     > «Te abrí `.env.local`. Pegá tu clave de ElevenLabs en `ELEVENLABS_API_KEY=<tu-clave>` (plan Starter si todavía no tenés cuenta paga), guardá el archivo y cerralo (nunca la pegues en el chat). Cuando termines, avisame.»

## Tabla de piezas (lo que revisa el doctor)

| Pieza | Clave en `piezas` | Qué verifica |
|---|---|---|
| ffmpeg y ffprobe | `ffmpeg` | `ffmpeg -version` y `ffprobe -version` |
| Python 3.12 (`.venv`) | `python` | `<Documentos>/Fabrica DomUP/.venv` (Win `.venv\Scripts\python.exe` · Mac `.venv/bin/python`, nunca alias vacío `WindowsApps`) |
| Librerías Python | `python_libs` | `import cv2, PIL, numpy` dentro del `.venv` |
| Node 20+ | `node` | `node -v` >= 20 |
| HyperFrames | `hyperframes` | `hyperframes --version` (instalado con `npm install -g hyperframes`) |
| curl | `curl` | `curl.exe --version` (Win) / `curl --version` (Mac) |
| Google Chrome | `chrome` | Chrome instalado o `FLOW_CHROME_PATH` válido |
| Carpeta de trabajo | `carpeta` | `<Documentos>/Fabrica DomUP/clips` |
| Archivo `.env.local` | `env_local` | `<Documentos>/Fabrica DomUP/.env.local` con `CLIPS_RAIZ` y `CLIPS_ENV_LOCAL` |
| Clave de ElevenLabs | `elevenlabs` | `ELEVENLABS_API_KEY` cargada en `.env.local` |
| Auto-update del marketplace | `autoupdate` | `extraKnownMarketplaces.domup.autoUpdate === true` en `~/.claude/settings.json` |
| Versión al día | `version` | `plugin.json` al día contra `domup-plugins` en GitHub |
| Modo manual de Flow (C83/C90) | `flow_manual` | `version >= requisitos.json.version_minima`, `ensureManualLayout` y `flow_doctor` en el bundle |
| Sesión de Google en Flow | `flow_sesion` | Confirmada por `flow_status` del conector `domup-flow` |

## Respuesta final corta al vendedor (T4)

Mostrá una tabla ✅/❌ con las piezas y cerrá con UNA sola línea:
- Si todo está ✅: **«Tu fábrica está lista.»**
- Si falta un paso humano: indicá **solo ese único paso siguiente** con las instrucciones exactas de arriba.
