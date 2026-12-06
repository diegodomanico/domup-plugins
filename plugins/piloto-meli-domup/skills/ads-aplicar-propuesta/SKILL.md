---
name: ads-aplicar-propuesta
description: Aplica en Mercado Ads los movimientos de anuncios entre niveles (Recomendados, Base, Reserva) y los ajustes de campaña que el vendedor ya aprobó en domup.app, de a uno, verificando que quedó, y marca la propuesta como aplicada. Usar con «aplicá la propuesta de Ads», «mové los anuncios que aprobé», «pasá el vampiro a Reserva».
---

# Aplicar una propuesta de Ads aprobada

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.

1. **Qué está aprobado:** `mis_propuestas` (solo las aprobadas por el vendedor en https://domup.app/?view=propuestas-copiloto)
   y `niveles_ads` para ver dónde está hoy cada anuncio. Si un anuncio ya no está donde decía la propuesta, frená ese
   movimiento y avisá: la propuesta quedó vieja.
2. **Tabla** con anuncio, campaña de hoy, campaña destino, motivo (TACOS, vampiro, etapa). Una confirmación más del vendedor:
   la aprobación en DomUP fue de la idea, esta es de la ejecución.
3. **Aplicar (Chrome):** Mercado Ads → la campaña de origen → quitar o mover el anuncio a la campaña destino (leé los botones
   en pantalla). Releé ambas campañas para confirmar.
4. **Registrar:** `piloto_captura_registrar(tipo: "propuesta_aplicada", ref: <id de la propuesta>, datos: { anuncios: n, campanas: [...] })`.
5. Recordá la regla del lunes: se mueve el anuncio, no el ROAS objetivo; la próxima lectura con `tacos_tendencia` es en 7 días.

| Anuncio | De | A | Estado |
|---|---|---|---|
