# Piloto MELI de DomUP

**El conector piensa, el navegador ejecuta y el dato vuelve a domup.app.**

Hace en la Central de vendedores lo que Mercado Libre no abre por API: armar y medir Mi Página, programar el Canal de
difusión, crear cupones, cargar relámpagos, armar el envío a Full con su cita, leer el puntaje y el espacio de Full y leer
las campañas de Follow y Brand Ads. Cada habilidad decide con el conector DomUP, trabaja en tu Chrome con tu sesión de
Mercado Libre, te muestra qué va a hacer, espera tu OK y registra en domup.app lo que vio para que la app lo muestre y te
avise a tiempo.

**Instalar (Claude Code):**
```
/plugin marketplace add diegodomanico/domup-plugins
/plugin install piloto-meli-domup@domup
```
Después escribile a Claude **«instalá el piloto»**.

**Necesitás:** el conector DomUP conectado (`/mcp` → autorizar `domup`) y Claude en Chrome en el Chrome donde estás
logueado en Mercado Libre.

| Habilidad | Qué hace |
|---|---|
| `instalar-piloto` | Deja todo listo y verifica que Chrome esté en la cuenta correcta |
| `mi-pagina-armar` | Arma Mi Página: identidad, banners, destacados, menú y video |
| `mi-pagina-medir` | Lee visitas, seguidores y compradores de Mi Página cada semana |
| `canal-difusion` | Programa el canal con la relámpago o el cupón y mide vistas, clics y CTR |
| `cupones-seguidores` | Crea los cupones de seguidores, fidelidad, carrito y opinión con foto |
| `relampagos-cargar` | Carga las ofertas relámpago que eligió el conector |
| `full-envio` | Arma el envío a Full con las cantidades del día y reserva la cita |
| `full-puntaje` | Lee el puntaje y el espacio de Full y pide espacio extra |
| `ads-follow-brand` | Lee y ajusta Follow Ads y Brand Ads |
| `clips-medir` | Lee vistas, retención y seguidores de cada clip y los lleva a domup.app |
| `ads-aplicar-propuesta` | Aplica en Mercado Ads lo que aprobaste en DomUP |
| `habilidades-taller` | Las habilidades del taller: Consejo, Cazador, publicación frenada, cierre de semana, Gerente y auditor de ficha |

Domup Digital S.A. · https://domup.app
