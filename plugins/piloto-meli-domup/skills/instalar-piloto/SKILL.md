---
name: instalar-piloto
description: Deja listo el Piloto MELI de DomUP. Verifica el conector DomUP, Claude en Chrome y que Chrome esté logueado en la misma cuenta de Mercado Libre; si el vendedor quiere, lo guía para sumar a Claude como colaborador con permisos mínimos. Usar con «instalá el piloto», «configurá el piloto», «Claude ayudante», o cuando otra habilidad del piloto no encuentra Chrome o la cuenta.
---

# Instalar el Piloto MELI

Leé primero `${CLAUDE_PLUGIN_ROOT}/references/reglas-del-piloto.md`.

## 1 · El conector DomUP
1. Llamá a `version` y a `cuentas`. Si no responden, pedile al vendedor que en `/mcp` autorice `domup` (en la app de Claude:
   Ajustes → Conectores → DomUP) y frená hasta que esté.
2. Si tiene varias cuentas, preguntá con cuál trabaja el piloto y anotá su `cust_id`.

## 2 · Claude en Chrome
1. Cargá las herramientas de Claude en Chrome en una sola búsqueda y abrí una pestaña nueva en
   `https://www.mercadolibre.com.ar/` (o el dominio de su país, según el site de la cuenta).
2. Si no hay Chrome conectado, explicá en dos líneas cómo instalar la extensión Claude en Chrome y frená.
3. Leé el apodo del encabezado. Tiene que coincidir con la cuenta elegida en el paso 1. Si no coincide, pedile que cierre
   sesión y entre con esa cuenta; no lo hagas vos.

## 3 · Claude ayudante (opcional, recomendado para equipos)
Mercado Libre deja sumar colaboradores con permisos por sección. Si el vendedor quiere que el piloto trabaje con un usuario
propio en vez de su sesión:
1. Llevalo a la Central de vendedores → Configuración → Colaboradores (leé el nombre exacto en pantalla).
2. Proponé permisos mínimos según las habilidades que va a usar (Promociones y Marketing para cupones, relámpagos y canal;
   Full para envíos y puntaje; Publicidad para Ads). No le des permisos de facturación ni de cobros.
3. El alta la confirma el vendedor con su mail: no ingreses contraseñas ni códigos.

## 4 · Avisar a DomUP
Registrá con `piloto_captura_registrar(tipo: "piloto_estado", datos: { chrome: true, cuenta_ok: true, colaborador: <sí/no>, version: "<versión del plugin>" })`.

## Reporte
| Pieza | Estado |
|---|---|
| Conector DomUP | |
| Claude en Chrome | |
| Cuenta en Chrome = cuenta del conector | |
| Colaborador «Claude ayudante» | |
