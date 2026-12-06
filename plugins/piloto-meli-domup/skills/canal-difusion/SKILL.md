---
name: canal-difusion
description: Programa el Canal de difusión y las Historias de Mercado Libre desde la Central de vendedores, coordinados con las relámpagos y los cupones vigentes (receta de 3 mensajes y calendario semanal), y después lee vistas, clics y CTR de cada comunicación y los guarda en domup.app. Usar con «programá la difusión», «armá el calendario del canal», «difundí la relámpago», «cómo le fue al canal».
---

# Canal de difusión

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.

## A · Armar el calendario de la semana (conector)
1. `relampagos_programadas` y `cupones` vigentes, y `campanas_futuras` para los eventos de la semana.
2. **Receta de 3 mensajes por oferta:** aviso (24 h antes), arranque (al inicio de la oferta) y último llamado (2 h antes
   del final). Un cupón de seguidores se anuncia en el mensaje de bienvenida y una vez por semana. Máximo un mensaje por día
   al canal: si hay más ofertas, elegí por plata en juego (`recibis`).
3. Mostrá el calendario en una tabla (día, hora, publicación, oferta, formato, texto propuesto) y esperá el OK del calendario
   completo; después se pide OK por cada mensaje al guardarlo.

## B · Programar cada mensaje (Chrome)
1. Central de vendedores → Canal de difusión → «Elegí el producto que querés comunicar». Buscá el ID sin el prefijo del site.
   Si no aparece, la publicación no tiene promoción elegible: reportalo y seguí.
2. Elegí el formato (Historia, Canal o los dos). Si el botón está deshabilitado con «Ya no tenés fechas disponibles…», no
   insistas: anotá el texto exacto y pasá a la siguiente.
3. Fecha y hora: las del calendario, dentro de la ventana de la oferta. Releé el campo después de cargarlo.
4. Imagen: la que genera el formulario o una 9:16 de la ficha (sin datos que no estén en la ficha). Texto corto, en la voz de
   la marca (`voz_marca`), con el beneficio real de la oferta y 2 a 4 emojis; nunca prometas precio, stock ni plazo que no
   estén cargados.
5. Mostrá el mensaje completo, esperá el OK y guardá. Confirmá en pantalla que quedó programado.
6. `piloto_captura_registrar(tipo: "canal_mensaje", ref: <item_id>, fecha: <fecha de envío>, datos: { formato, oferta, hora })`.

## C · Medir (a las 48 h y cada lunes)
En el listado de comunicaciones del canal, leé por mensaje: enviados, vistas, clics y CTR (si la pantalla lo da; si no,
calculalo como clics ÷ vistas y decilo). Registrá con `piloto_captura_registrar(tipo: "canal_metricas", ref: <item_id>, fecha, datos: { vistas, clics, ctr })`.

| Mensaje | Envío | Vistas | Clics | CTR | Ventas de la oferta (`promos_item`) |
|---|---|---|---|---|---|
