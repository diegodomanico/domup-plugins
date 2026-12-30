# Fábrica de clips DomUP

La fábrica de clips de DomUP, la misma que corre para los clientes, en el Claude de cada vendedor: guion desde virales, preguntas y reseñas; perfil completo de cada avatar; storyboard de 6 cuadros y animación en Google Flow manejado desde Chrome; voces de ElevenLabs; montaje con carátula, subtítulos, logo y cierre; revisores en cada paso; y la galería de fotos que sale del clip.

## Habilidades

| Habilidad | Qué hace |
|---|---|
| `fabrica-clip` | Orquesta los 8 pasos con su puerta. Empezá por acá: «haceme el clip de MLA…» |
| `jugalo` | Modo aprendizaje «Jugalo» paso a paso sin gastar créditos ni tocar publicaciones reales (`https://domup.app/?view=clips&jugar=1`) |
| `clip-desde-video` | Arma un clip híbrido desde un video crudo del producto (extrae 5 fotos limpias en Flow + `uso.md` + 3 guiones y sigue con `storyboard-flow`) |
| `guion-viral` | Relevamiento de virales (YouTube, TikTok, Meta) + preguntas + reseñas → 3 guiones de 6 escenas |
| `perfil-completo-avatar` | Hoja de personaje de 8 vistas por avatar |
| `storyboard-flow` | 6 cuadros 9:16 en Flow con 3 fotos del producto, placas y hojas |
| `animacion-flow` | 6 tramos de 4 s en Flow con los bloques fijos de la fábrica |
| `voces-elevenlabs` | Las frases con la voz de cada personaje |
| `montaje-clip` | El MP4 final con las reglas de montaje de la fábrica |
| `galeria-desde-clip` | Portada 01 (solo producto en fondo blanco puro), fotos 2 a 12 y portada B con avatar (`01b`) desde el video/storyboard |
| `carrusel-editor-nb3` | Editor de fotos del carrusel, placas y cuadros con todas las operaciones de Nano Banana 3 y edición por capas (`flow_edit_image`) |
| `fotos-carrusel` | Arma carruseles de 12 fotos verticales (1125×2000) y resuelve retoques pendientes («Esperando tu fábrica») |
| `instalar-fabrica` | Deja lista tu computadora en Windows (`instalar/instalar-fabrica.cmd`) o Mac (`instalar/instalar-fabrica.command`) con doble clic y verifica `domup-flow`. Pedilo con «instalá la fábrica de clips» |
| `programar-clips` | Agenda clips o tandas nocturnas en el programador local de tu compu (Windows `schtasks` / Mac `launchd`), controla tope de créditos y reporta el resultado a `domup.app/?view=clips` |
| `subir-fotos-publicacion` | Valida fondo blanco de la portada, carga en orden explícito y verifica el orden en ML con respaldo y deshacer |

⛔ ElevenLabs se usa solo para voces. Imágenes o video con ElevenLabs gastan tus créditos: Claude te avisa y espera tu sí.

## Qué hace falta

1. **Instalador en Windows o Mac (sin terminal)**: ejecutá con doble clic `instalar/instalar-fabrica.cmd` (Windows) o `instalar/instalar-fabrica.command` (Mac) dentro de la carpeta del plugin —o decile a Claude «**instalá la fábrica de clips**»— (instala ffmpeg, Python 3.12 + OpenCV/Pillow/numpy, Node 20+ y HyperFrames si faltan, arma `Fabrica DomUP/clips` y `.env.local`, y abre `.env.local` para pegar `ELEVENLABS_API_KEY`).
2. **Conector DomUP** (`https://mcp.domup.app/api/mcp`), con la cuenta vinculada y el setup de Clips completo en domup.app: esencia, elenco, voces y 2 locaciones.
3. **Conector completo de ElevenLabs** (`https://api.elevenlabs.io/v1/mcp`) con la API key cargada en domup.app → Clips → Tus cuentas.
4. **Conector local `domup-flow`** (incluido en el plugin) **o Claude en Chrome** con **Google Flow** abierto (`labs.google/flow`).
   - En un **chat en la nube o web** (`claude.ai`, aunque esté vinculado a tu PC), `domup-flow` no arranca porque las herramientas locales del plugin solo se inician en chats locales: para usarlo, abrí un **chat local en la app de escritorio de Claude** en tu computadora (Cowork con carpeta local o pestaña Code en modo Local) y si falta la sesión con una persona en el chat pedile conectar Flow (`flow_login`), o seguí en la web abriendo `labs.google/flow` con **Claude en Chrome**.
   - Créditos de Flow: 50 gratis por día; Google AI Pro suma 1.000 por mes.
5. **Ejecución de código** activada en Ajustes → Capacidades (para ffmpeg).

Las consignas de cada paso (`references/`) son las de la fábrica, textuales.
