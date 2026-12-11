> **Consigna de la fábrica de clips de DomUP, textual.** En el plugin el PEDIDO es la salida de `clip_receta` (más `preguntas` y `opiniones`), Flow se maneja con Claude en Chrome o con el conector `domup-flow` del plugin, y las carpetas de la PC de DomUP se leen como `${CLAUDE_PLUGIN_ROOT}`. Reglas, controles, prompts y cantidades se aplican **igual, sin aflojar nada**.

---

# Hoja de personaje de 8 vistas (4x2, 16:9)

Fuente única de DomUP para generar la lámina maestra de 8 vistas de cada personaje o mascota del elenco a partir de su retrato oficial (y sus fotos reales de referencia, si las hay) y el vestuario fijo del kit de marca.

## Datos del personaje
- Personaje: {{NOMBRE}} (`{{SLOT}}`) · estilo visual: `{{ESTILO}}`
- Proyecto de Flow: `{{PROYECTO}}` · referencia(s) subida(s) `media_id`: `[{{REFS}}]` (copia local principal: `retrato{{EXT}}`)
- Quién es (semilla): {{SEMILLA}}
- Vestuario fijo de la marca (TEXTUAL en el prompt): {{VESTUARIO}}
- Corrección pedida para esta nueva vista previa (si dice «ninguna», seguí la consigna estándar): {{NOTA_CORRECCION}}

## Prompt para PERSONAS (`mujer*`, `hombre*`, `nina*`, `nino*`)

Generá con `mcp__domup-flow__flow_generate_image` en ese proyecto: `aspect 16:9`, `count 2`, `model "auto"`, `resolution "2k"`, `reference_media_ids [{{REFS}}]`, UNA LÁMINA MAESTRA con este prompt en inglés y el vestuario TEXTUAL:

```text
Professional character reference sheet, landscape, a clean grid of 8 equal panels in 4 columns and 2 rows separated by thin white gutters, plain medium-gray studio background in every panel, soft even studio light, {{ESTILO_FRASE_PERSONA}}, sharp focus. The SAME person as the reference image(s) in all 8 panels (same face, hair, skin, age and build), wearing <vestuario TEXTUAL>.
TOP ROW, head-and-shoulders bust, left to right: 1) facing the camera, smiling; 2) three-quarter view turned to his/her right; 3) 90-degree strict LEFT-FACING side profile with the nose, chin and gaze pointing strictly toward the LEFT edge of the image (showing only the left cheek and left ear, back of the head toward the right, facing the opposite way from panel 5); 4) three-quarter view turned to his/her left.
BOTTOM ROW, left to right: 5) head-and-shoulders 90-degree strict RIGHT-FACING side profile with the nose, chin and gaze pointing strictly toward the RIGHT edge of the image (showing only the right cheek and right ear, back of the head toward the left, opposite side of panel 3); 6) full body from head to feet facing the camera, arms relaxed; 7) full body from head to feet in side view facing left; 8) full body from head to feet seen from the back.
No text, no labels, no numbers, no extra logos (only the logo described in the outfit, if any).
```
*(Usá «his» o «her» según el personaje.)*

## Prompt para MASCOTAS (`perro*`, `gato*`, u otros animales del elenco)

Generá con `mcp__domup-flow__flow_generate_image` en ese proyecto: `aspect 16:9`, `count 2`, `model "auto"`, `resolution "2k"`, `reference_media_ids [{{REFS}}]`, UNA LÁMINA MAESTRA con este prompt en inglés y el accesorio/collar TEXTUAL (solo collar/pañuelo si corresponde, nunca ropa ni poses humanas):

```text
Professional animal character reference sheet, landscape, a clean grid of 8 equal panels in 4 columns and 2 rows separated by thin white gutters, plain medium-gray studio background in every panel, soft even studio light, {{ESTILO_FRASE_MASCOTA}}, sharp focus. ANIMAL ONLY, NO HUMAN, NO PERSON, NO CLOTHES, NO HUMAN POSES: the EXACT SAME animal as the attached reference photo(s) in all 8 panels (same species/breed, coat/fur/quills, colors, markings, ears, eye color, muzzle and build), with <collar o accesorio TEXTUAL del kit, sin ropa>.
TOP ROW, head-and-chest close-up, left to right: 1) facing the camera; 2) three-quarter view turned to its right; 3) 90-degree strict LEFT-FACING side profile with the muzzle and nose pointing strictly toward the LEFT edge of the image (showing only its left side, opposite way from panel 5); 4) three-quarter view turned to its left.
BOTTOM ROW, left to right: 5) head-and-chest 90-degree strict RIGHT-FACING side profile with the muzzle and nose pointing strictly toward the RIGHT edge of the image (showing only its right side, opposite side of panel 3); 6) full body from head to paws/feet in natural standing or sitting animal posture facing the camera; 7) full body from head to paws/feet in natural side view facing left; 8) full body seen from the back showing coat/back markings and tail.
No clothes, no human posture, no text, no labels, no numbers, no logos.
```

## Criterios de elección (los 5 obligatorios)

Descargá las 2 variantes con `mcp__domup-flow__flow_download_media` a esta carpeta y miralas. Elegí la que cumple los 5 criterios:
1. **(a) 8 celdas en 4x2 y en orden**: fila superior bustos (1=frente, 2=3/4 derecha, 3=perfil mirando al borde IZQUIERDO, 4=3/4 izquierda); fila inferior (5=perfil mirando al borde DERECHO, 6=cuerpo entero de frente, 7=cuerpo entero de costado, 8=cuerpo entero de espaldas).
2. **(b) Misma identidad y estilo exacto**: es la MISMA persona o el MISMO animal que `retrato{{EXT}}` (y sus fotos de referencia) en las 8 celdas (cara/hocico, pelo/pelaje, edad/raza, rasgos), respetando estrictamente `{{ESTILO}}` (`real` = foto real, nunca 3D ni caricatura; `3d` = personaje 3D igual a la referencia).
3. **(c) Cuerpo entero en 6, 7 y 8**: de la cabeza a los pies (o de la cabeza a las patas y cola), sin cortes.
4. **(d) Vestuario / collar exacto**: lleva el vestuario (o solo collar/sin ropa en mascotas) textual del kit, sin agregados ni poses humanas en mascotas.
5. **(e) Sin texto**: sin letras, etiquetas, números ni logos extra.

Si ninguna de las 2 cumple los 5 criterios, generá 2 más **una sola vez**.

## Guardado en la fábrica
- Copiá la elegida como `lamina.png` (convertí a PNG con `ffmpeg -y -loglevel error -i <archivo> lamina.png` si bajó en otro formato) y borrá las descartadas (`node -e "require('fs').unlinkSync('<archivo>')"`, no tenés permiso para `cp` ni `rm`). NO la cortes: la corta la fábrica con `cortar_lamina.py`.
- Escribí `hoja.json`: `{"proyecto": "{{PROYECTO}}", "retrato": "{{REF}}", "refs": [{{REFS}}], "estilo": "{{ESTILO}}", "lamina": "<media_id>", "nota": "<una línea: qué se ve>"}`.
- Terminá con `OK hoja` o `ERROR: <motivo>`.
