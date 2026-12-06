---
name: relampagos-cargar
description: Carga en la Central de vendedores las ofertas relámpago comunes que eligió el conector (candidatas puntuadas por plata en juego), de a una, con precio, stock y franja verificados y el OK del vendedor, y las deja listas para el Canal de difusión. Usar con «cargá las relámpago», «programá las ofertas relámpago», «subí las candidatas».
---

# Cargar ofertas relámpago

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.

## 1 · Cuáles (conector)
1. `relampagos_candidatas`: candidatas puntuadas. `relampagos_compartidas`: si ML pone plata, van primero.
2. Para cada una: `promos_item` (que no tenga otra promoción que la pise), `recibis` al precio de la oferta contra el piso
   de ingreso objetivo y stock suficiente para la franja.
3. Tabla: publicación, precio hoy, precio de la oferta, recibís, stock, día y franja sugerida. OK de la tanda; después, OK por
   cada carga.

## 2 · Cargar (Chrome)
Central de vendedores → Promociones → Ofertas relámpago (o el nombre que muestre). Buscá la publicación, elegí día y franja
disponibles (si la sugerida no está, elegí la más cercana y decilo), cargá precio y stock, releé el resumen, mostrálo y
confirmá con el OK. Verificá que quedó programada.
Registrá: `piloto_captura_registrar(tipo: "relampago", ref: <item_id>, fecha: <día>, datos: { franja, precio, stock, compartida })`.

## 3 · Lo que sigue
Ofrecé programar la difusión de cada una con la habilidad `canal-difusion`.

| Publicación | Día y franja | Precio | Recibís | Estado |
|---|---|---|---|---|
