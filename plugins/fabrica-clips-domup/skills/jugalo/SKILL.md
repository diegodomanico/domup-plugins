---
name: jugalo
description: Modo aprendizaje interactivo («Jugalo») de la fábrica de clips DomUP para practicar paso a paso el circuito completo sin gastar créditos ni tocar publicaciones reales. Usar cuando pidan «jugalo», «aprender», «modo aprendizaje», «practicá la fábrica», «cómo funciona paso a paso» o `/jugalo`.
---

# Modo aprendizaje «Jugalo» · Fábrica de clips sin gastar créditos

> **Candado obligatorio de cero gasto (CLIPS-C149 · T3):** Este modo es 100 % práctica guiada. Tenés **PROHIBIDO** llamar a `flow_generate_image`, `flow_generate_video`, `flow_edit_image`, `clip_voces_generar`, `pub_lanzar`, `fotos_subir` o modificar pedidos/publicaciones reales de Mercado Libre. Toda la práctica corre con los datos ficticios de `${CLAUDE_PLUGIN_ROOT}/skills/jugalo/aprendizaje-ejemplo/receta-ejemplo.json` o jugando directo en **`https://domup.app/?view=clips&jugar=1`** (donde además queda registrado el progreso de la cuenta).

> **Regla de DomUP para cada tienda:** la fábrica se instala y corre en la compu de cada vendedor con su cuenta de Google Flow (50 créditos gratis por día) y su clave de ElevenLabs en plan Starter; DomUP no produce videos, hojas de personaje ni voces en nombre del vendedor.

---

## Cómo jugar el circuito completo (9 pasos en orden)

Arrancá leyendo `${CLAUDE_PLUGIN_ROOT}/skills/jugalo/aprendizaje-ejemplo/receta-ejemplo.json` y presentá al vendedor el menú interactivo o jugalo paso a paso haciéndole una pregunta corta por paso, mostrando qué pasa en la vida real y corrigiendo antes de avanzar:

| # | Paso de la fábrica | Qué practicamos con el ejemplo ficticio | Regla de oro que no se rompe |
|---|---|---|---|
| 1 | **Instalar tu fábrica** (`instalar-fabrica`) | Chequeo de doctor, sesión de Flow, clave ElevenLabs propia (paso 4) | Sin plan Starter en ElevenLabs no corren voces Pro; nunca se prometen voces incluidas |
| 2 | **Elegir publicación** (`fabrica-clip` / `clips_estado`) | Comparar publicaciones simuladas del kit (`candidatas_sin_clip`) | Priorizar ventas de últimos 30 días + visitas; nunca elegir 0 ventas salvo que toda la cuenta esté en 0 |
| 3 | **Guion** (`guion-viral`) | Gancho de 3 capas en los primeros 2 s, 6 escenas y cierre concreto | Tuteo o voseo según marca, 0 precios/promos/envíos, nada de frases que achiquen el producto |
| 4 | **Elenco y vistas** (`perfil-completo-avatar`) | Usar un avatar aprobado vs uno pendiente sin hoja de 8 vistas | Nunca usar en storyboard o fotos un avatar sin hoja de 8 vistas aprobada |
| 5 | **Storyboard** (`storyboard-flow`) | 3 ángulos reales, candado de producto, 2 locaciones fijas y edición por capas | Escala en palabras contra mano/rostro (nunca `cm` en Flow); si falla 1 elemento, editar por capas |
| 6 | **Animar** (`animacion-flow`) | Elegir `360p` (gratis 50/día) vs `720p` (Google AI Pro/Ultra) y modo primer cuadro | Exigir primer cuadro sin redibujar; si cambia a referencias múltiples, cortar sin reintentar a ciegas |
| 7 | **Voces** (`voces-elevenlabs`) | Tomas ≤ 3,5 s por escena y qué hacer cuando actúa un chico o mascota | Si aparece chico/mascota en escena, locuta un adulto en voz en off; conservar WAV pendientes si falla subida |
| 8 | **Montaje y revisión** (`montaje-clip`) | Ritmo 1,13x, mezcla `-14 LUFS`, zona segura ML (`12%..88%`, `14%..75%`) y puerta | Si marca un rótulo en el montaje, mover solo ese texto sin volver a gastar en Flow; al aprobar, ofrecer armar las 12 fotos |
| 9 | **Subir a ML y fotos** (`galeria-desde-clip` + `subir-fotos-publicacion`) | Portada `01` solo producto en `#FFFFFF`, `01b` con avatar, respaldo y OK final | Jamás publicar sin OK expreso del vendedor ni poner persona en portada principal `01` |
| + | **3 estilos nuevos (CLIPS-C152)** (`crudo_edicion`, `responde_preguntas`, `resena_negativa`) | Video crudo propio editado directo (0 Flow), FAQ reales y reseña negativa dada vuelta | Sin `@`/nicks de compradores; reseña se reconoce con solución real sin atacar al comprador |
| + | **Programar tareas (CLIPS-C150)** (`programar-clips`) | Agendar clip puntual o tanda nocturna en Windows/Mac con reporte en `domup.app/?view=clips` | Exige confirmación y tope de créditos; respeta modelo sin costo del plan; si falla no reintenta en bucle |

---

## Dinámica en cada turno del juego

1. Elegí el paso actual (empezando por el 1 o el que pida el vendedor) usando los datos del producto de ejemplo (`Mate térmico Demo Andes · DEMO-001`).
2. Mostrá una situación corta real con 3 opciones claras (A, B, C) — sin códigos internos ni nombres de tablas — y esperá la respuesta del vendedor.
3. Devolvé en **2 líneas** si acertó o qué falla evitar, explicando brevemente el **porqué** medido en la fábrica real, y ofrecé pasar al paso siguiente o abrir **`https://domup.app/?view=clips&jugar=1`** para sumar el recorrido oficial en su cuenta.
