---
name: ads-follow-brand
description: Lee en el panel de Mercado Ads las campañas de Follow Ads y Brand Ads (inversión, impresiones, clics, seguidores ganados, costo por seguidor y ventas atribuidas) y las guarda en domup.app para ver la mezcla completa de publicidad; con el OK del vendedor prende, pausa o ajusta su presupuesto. Usar con «cómo van mis Follow Ads», «leé Brand Ads», «cuánto me sale cada seguidor», «la mezcla de publicidad».
---

# Follow Ads y Brand Ads

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.
Product Ads y Display ya se leen por el conector (`campanas_ads`, `dsp_campanas`). Follow y Brand no tienen API publicada:
domup.app hoy ve solo su gasto en la facturación (`resumen_facturacion_ml`).

## 1 · Antes de mirar
`presupuesto_ads` y `semaforo_tacos` para saber la brújula de la cuenta. Para Follow Ads: Mi Página tiene que estar armada
(si no, ofrecé `mi-pagina-armar` primero: comprar seguidores para una página vacía es tirar la plata).

## 2 · Leer (Chrome)
Mercado Ads → Follow Ads y Brand Ads (leé los nombres en pantalla), últimos 30 días y, si se puede, 7 días. Por campaña:
estado, presupuesto diario, inversión, impresiones, clics, seguidores ganados (Follow), costo por seguidor (Follow) y ventas
o ingresos atribuidos (Brand). Lo que la pantalla no da va vacío.

## 3 · Registrar
`piloto_captura_registrar(tipo: "ads_follow" | "ads_brand", ref: <id de campaña>, fecha: <hoy>, datos: { periodo_dias, inversion, impresiones, clics, seguidores, costo_seguidor, ventas })`.

## 4 · Decidir (con OK)
- Follow: si el costo por seguidor sube dos semanas seguidas o Mi Página no convierte seguidores en compradores
  (`mi-pagina-medir`), proponé bajar o pausar.
- Brand: cuidá que no le saque presupuesto a los Recomendados de Product Ads (la brújula del 3 % es para toda la publicidad).
Cada cambio se hace en Mercado Ads con su OK y se registra.

| Campaña | Inversión 30 d | Resultado | Costo por resultado | Propuesta |
|---|---|---|---|---|
