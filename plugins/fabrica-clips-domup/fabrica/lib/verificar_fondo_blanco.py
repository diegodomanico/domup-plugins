"""Control deterministico de fondo blanco puro para la portada (01) antes de subir a Mercado Libre (CLIPS-C91).

Umbral documentado (MELI DOC «Trabajar con imagenes» #422 y «Diagnostico de imagenes» #133):
- Dimensiones minimas: 500 x 500 px.
- Bandas de borde exterior: franja del 5 % desde los 4 bordes (superior, inferior, izquierdo, derecho).
- Esquinas: 4 regiones de 8 % x 8 % (minimo 4 x 4 px) en cada esquina de la imagen.
- Pixel blanco puro: R >= 238, G >= 238, B >= 238 y desbalance de canal max(R,G,B) - min(R,G,B) <= 18
  (evita aprobar fondos beige, rosados o celestes muy claros como blanco).
- Criterio de aprobacion: >= 90.0 % de pixeles blancos puros en el borde exterior Y en cada una de las 4 esquinas.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

from PIL import Image

MIN_LADO_PX = 500
UMBRAL_RGB = 238
UMBRAL_DESBALANCE = 18
UMBRAL_PCT = 90.0
FRACCION_BORDE = 0.05
FRACCION_ESQUINA = 0.08


def es_pixel_blanco_puro(rgb: tuple[int, int, int]) -> bool:
    r, g, b = rgb[0], rgb[1], rgb[2]
    return r >= UMBRAL_RGB and g >= UMBRAL_RGB and b >= UMBRAL_RGB and (max(r, g, b) - min(r, g, b)) <= UMBRAL_DESBALANCE


def _porcentaje_blanco_en_cajas(img: Image.Image, cajas: list[tuple[int, int, int, int]]) -> float:
    """Calcula el % de pixeles blancos puros sobre la union de cajas rectangulares sin duplicar coordenadas."""
    w, h = img.size
    visitados: set[tuple[int, int]] = set()
    px = img.load()
    blancos = 0
    for x0, y0, x1, y1 in cajas:
        xa, xb = max(0, x0), min(w, x1)
        ya, yb = max(0, y0), min(h, y1)
        for y in range(ya, yb):
            for x in range(xa, xb):
                coord = (x, y)
                if coord in visitados:
                    continue
                visitados.add(coord)
                if es_pixel_blanco_puro(px[x, y]):
                    blancos += 1
    total = len(visitados)
    if total == 0:
        return 0.0
    return round((blancos * 100.0) / total, 2)


def verificar_fondo_blanco_imagen(ruta: str | Path) -> dict[str, Any]:
    """Evalua si la portada tiene fondo blanco puro en borde exterior y 4 esquinas."""
    p = Path(ruta)
    if not p.exists():
        return {
            "ok": False,
            "archivo": str(p),
            "motivos": [f"No existe el archivo {p.name}."],
            "mensaje": f"FRENO · No existe la portada {p.name}. No se subio nada a Mercado Libre.",
        }

    try:
        with Image.open(p) as raw:
            img = raw.convert("RGB")
            w, h = img.size
            # Muestreo acotado para imagenes muy grandes (mantiene exactitud sin demorar en 1125x2000)
            if max(w, h) > 1200:
                escala = 1200.0 / max(w, h)
                img_muestra = img.resize((max(1, round(w * escala)), max(1, round(h * escala))), Image.BILINEAR)
            else:
                img_muestra = img
    except Exception as exc:
        return {
            "ok": False,
            "archivo": str(p),
            "motivos": [f"No pude abrir la imagen ({exc})."],
            "mensaje": f"FRENO · No pude leer la portada {p.name} ({exc}). No se subio nada a Mercado Libre.",
        }

    mw, mh = img_muestra.size
    bx = max(2, int(round(mw * FRACCION_BORDE)))
    by = max(2, int(round(mh * FRACCION_BORDE)))
    ex = max(4, int(round(mw * FRACCION_ESQUINA)))
    ey = max(4, int(round(mh * FRACCION_ESQUINA)))

    cajas_borde = [
        (0, 0, mw, by),
        (0, mh - by, mw, mh),
        (0, 0, bx, mh),
        (mw - bx, 0, mw, mh),
    ]
    borde_pct = _porcentaje_blanco_en_cajas(img_muestra, cajas_borde)

    esquinas = {
        "superior_izquierda": _porcentaje_blanco_en_cajas(img_muestra, [(0, 0, ex, ey)]),
        "superior_derecha": _porcentaje_blanco_en_cajas(img_muestra, [(mw - ex, 0, mw, ey)]),
        "inferior_izquierda": _porcentaje_blanco_en_cajas(img_muestra, [(0, mh - ey, ex, mh)]),
        "inferior_derecha": _porcentaje_blanco_en_cajas(img_muestra, [(mw - ex, mh - ey, mw, mh)]),
    }

    motivos: list[str] = []
    if w < MIN_LADO_PX or h < MIN_LADO_PX:
        motivos.append(f"tamano {w}x{h} px debajo del minimo de ML ({MIN_LADO_PX}x{MIN_LADO_PX} px)")
    if borde_pct < UMBRAL_PCT:
        motivos.append(f"borde exterior {borde_pct:.1f}% < {UMBRAL_PCT:.0f}% blanco puro")
    for nombre, pct in esquinas.items():
        if pct < UMBRAL_PCT:
            motivos.append(f"esquina {nombre.replace('_', ' ')} {pct:.1f}% < {UMBRAL_PCT:.0f}% blanco puro")

    ok = len(motivos) == 0
    if ok:
        mensaje = (
            f"OK · Portada {p.name} ({w}x{h}) con fondo blanco puro "
            f"(borde {borde_pct:.1f}%, esquinas min {min(esquinas.values()):.1f}% >= {UMBRAL_PCT:.0f}% con RGB >= {UMBRAL_RGB})."
        )
    else:
        mensaje = (
            f"FRENO · La portada ({p.name}) no tiene fondo blanco puro ({'; '.join(motivos)}; "
            f"umbral: >= {UMBRAL_PCT:.0f}% con R,G,B >= {UMBRAL_RGB} y desbalance <= {UMBRAL_DESBALANCE}). "
            "No se subio nada a Mercado Libre. Usa el producto solo sobre fondo blanco puro (#FFFFFF)."
        )

    return {
        "ok": ok,
        "archivo": str(p),
        "ancho": w,
        "alto": h,
        "borde_pct": borde_pct,
        "esquinas": esquinas,
        "umbral_rgb": UMBRAL_RGB,
        "umbral_desbalance": UMBRAL_DESBALANCE,
        "umbral_pct": UMBRAL_PCT,
        "motivos": motivos,
        "mensaje": mensaje,
    }


def main(argv: list[str]) -> int:
    args = [a for a in argv[1:] if a != "--json"]
    solo_json = "--json" in argv[1:]
    if not args:
        print("Uso: python verificar_fondo_blanco.py <ruta_portada.jpg> [--json]", file=sys.stderr)
        return 2
    res = verificar_fondo_blanco_imagen(args[0])
    if solo_json:
        print(json.dumps(res, ensure_ascii=False))
    else:
        print(res["mensaje"])
        print(json.dumps(res, ensure_ascii=False))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
