---
name: full-envio
description: Arma el envío a Full en la Central de vendedores con las cantidades que calcula el conector (velocidad de 7 días, cobertura y mínimos), reserva la cita, baja las etiquetas y repasa la guía de recepción para que el envío no tenga cargos; registra el envío y la cita en domup.app para que la app avise antes. Usar con «armá el envío a Full», «reservá la cita de Full», «mandá a Full lo del día».
---

# Envío a Full con cita

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.
Por qué por Chrome: la API de Full permite leer los planes de reposición
(https://developers.mercadolibre.com.ar/es_ar/planes-de-reposicion-para-fulfilment), no armar el envío ni reservar la cita.

## 1 · Qué mandar (conector)
1. `envio_del_dia_full` (cajas y unidades del día) y `reposicion_stock` (velocidad 7 días, cobertura, mínimos).
2. `riesgo_medidas` de cada SKU: si las medidas declaradas son de menos, frená ese SKU y avisá (sanción y sobrecosto).
3. Tabla por SKU: unidades sugeridas, stock en depósito, cajas, motivo. Ajustes del vendedor y OK del envío completo.

## 2 · Armar el envío (Chrome)
Central de vendedores → Full → Enviar productos / Planificar envío (leé el nombre en pantalla). Cargá SKU por SKU las
unidades aprobadas. Si la Central sugiere otra cantidad o dice «no apto», copiá el motivo exacto y preguntá.

## 3 · Cita, etiquetas y guía de recepción
1. Elegí la fecha de cita más cercana que dé tiempo a preparar (preguntá cuántos días necesita). Mostrá las opciones y
   reservá con el OK.
2. Bajá las etiquetas por unidad y las de bultos. Recordá: etiqueta en cada unidad, sin tapar otro código, bultos con el
   peso y las medidas que pide la Central, producto frágil protegido.
3. Repasá con el vendedor la guía de recepción en forma de lista para tildar.

## 4 · Registrar
`piloto_captura_registrar(tipo: "full_envio", ref: <número de envío>, fecha: <fecha de la cita>, datos: { unidades, skus, bultos, horario })`.
Con ese registro domup.app avisa el día anterior a la cita y si hay diferencia de unidades.

| SKU | Unidades | Etiquetas | Estado |
|---|---|---|---|
