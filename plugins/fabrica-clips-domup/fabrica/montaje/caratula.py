# Carátula del primer cuadro (Diego, 18-Oct-2026): escena de la historia + producto real + logo + frase gancho.
# Copia para el programa automático de clips (23-Oct-2026): el logo y el color de la franja vienen de marcas/<cust_id>.json
# (Diego, 23-Oct, clip v2: «te falta la primera imagen… con el producto, el logo y la pregunta… eso ya lo teníamos»).
# Uso: python caratula.py <panel.png> <foto_producto> "<¿PREGUNTA linea1|linea2?>" "<NOMBRE DEL PRODUCTO>" <salida.png> <logo.png> [r,g,b]
# El texto va sobre franjas de color sólido y se mide el contraste (mínimo 4,5:1, regla de la casa).
import math
import os
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
if sys.platform == 'darwin':
    _p = os.environ.get('PATH', '')
    for _d in ('/opt/homebrew/bin', '/opt/homebrew/opt/node@20/bin', '/usr/local/bin'):
        if _d not in _p.split(':'):
            _p = _d + ':' + _p
    os.environ['PATH'] = _p
if AQUI not in sys.path:
    sys.path.insert(0, AQUI)
from zona_segura import W, H, SAFE_L, SAFE_R, SAFE_T, SAFE_B

_MODELO_CARAS_REL = os.path.join('assets', 'modelos-caras', 'face_detection_yunet_2023mar.onnx')
MODELO_CARAS_SKILL = os.environ.get('SHORTS_MTL', os.path.join(AQUI, '..', '..', 'vendor', 'shorts-mtl')) + '/assets/modelos-caras/face_detection_yunet_2023mar.onnx'

# Margen interno de >= 2 puntos porcentuales sobre la zona segura de ML (12%..88% x 14%..75%),
# para que franja, miniatura, logo y su sombra/blur queden siempre dentro de x=14%..86% e y=16%..73%.
PCT_MARGEN_IZQ = 0.14
PCT_MARGEN_DER = 0.86
PCT_MARGEN_SUP = 0.16
PCT_MARGEN_INF = 0.73

CARATULA_L = math.ceil(W * PCT_MARGEN_IZQ)
CARATULA_R = math.floor(W * PCT_MARGEN_DER)
CARATULA_T = math.ceil(H * PCT_MARGEN_SUP)
CARATULA_B = math.floor(H * PCT_MARGEN_INF)

FRANJA_PAD_X = 56
FRANJA_RADIO = 24
TARJETA_ANCHO_IMG = 152
TARJETA_PAD = 10
TARJETA_RADIO = 18
LOGO_MAX_ANCHO = 116
LOGO_RADIO_MAX = 24
SOMBRA_DX = 4
SOMBRA_DY = 8
SOMBRA_BLUR = 10
SOMBRA_ALPHA_FRANJA = 110
SOMBRA_ALPHA_TARJETA = 120

CARA_ANCHO_MIN = 30
CARA_UMBRAL_DETECCION = 0.6
CARA_EXP_IZQ = 0.25
CARA_EXP_SUP = 0.45
CARA_EXP_DER = 1.25
CARA_EXP_INF = 1.7
TORSO_EXP_IZQ = 0.8
TORSO_INICIO_Y = 1.5
TORSO_EXP_DER = 1.8

PESO_SOLAPE_CARA = 1000.0
PESO_SOLAPE_TORSO = 100.0
PESO_SOLAPE_INFERIOR = 10.0

TAM_TIT_SUP = 52
PASO_TIT_SUP = 64
PAD_SUP_ARRIBA = 34
PAD_SUP_ABAJO = 16
TAM_TIT_ALT = 46
PASO_TIT_ALT = 56
PAD_ALT_ARRIBA = 32
PAD_ALT_ABAJO = 12
PASO_ESCANEO_Y = 8

ROJO = (176, 18, 23)          # color de la franja por default (rojo una cuenta oscurecido); la marca lo puede cambiar
LOGO = None
F_TIT = next((f for f in ('C:/Windows/Fonts/ariblk.ttf', '/System/Library/Fonts/Supplemental/Arial Black.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if __import__('os').path.exists(f)), 'DejaVuSans-Bold.ttf')
F_TXT = next((f for f in ('C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if __import__('os').path.exists(f)), 'DejaVuSans-Bold.ttf')


def resolver_modelo_caras():
    candidatos = []
    env_dir = os.environ.get('SHORTS_MTL')
    if env_dir:
        candidatos.append(os.path.join(env_dir, _MODELO_CARAS_REL))
    candidatos.extend([
        os.path.join(AQUI, '..', '..', 'vendor', 'shorts-mtl', _MODELO_CARAS_REL),
        os.path.join(AQUI, '..', '..', '..', 'plugins', 'vendor', 'shorts-mtl', _MODELO_CARAS_REL),
        MODELO_CARAS_SKILL,
    ])
    for p in candidatos:
        if p and os.path.exists(p):
            return os.path.abspath(p)
    return None


def cargar_fuente(ruta, tam):
    candidatos = [
        ruta,
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
        '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf',
    ]
    for cand in candidatos:
        if cand and os.path.exists(cand):
            try:
                return ImageFont.truetype(cand, tam)
            except Exception:
                pass
    try:
        return ImageFont.load_default(size=tam)
    except TypeError:
        return ImageFont.load_default()


def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = c[:3]
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contraste(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def tarjeta(img, radio):
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, *img.size), radio, fill=255)
    out = Image.new('RGBA', img.size)
    out.paste(img, (0, 0), m)
    return out


def _detectar_caras_raw(modelo_path, base):
    try:
        import cv2
        import numpy as np
    except ImportError as e:
        if os.environ.get('CARATULA_PERMITIR_SIN_CV2') == '1':
            print(
                f'AVISO caratula.py: sin cv2/numpy ({e}); medición de caras omitida por CARATULA_PERMITIR_SIN_CV2=1',
                file=sys.stderr,
            )
            return []
        msg = f'caratula.py: falta cv2/numpy para medir caras ({e})'
        print(msg, file=sys.stderr)
        raise SystemExit(msg)

    im = cv2.cvtColor(np.array(base), cv2.COLOR_RGB2BGR)
    det = cv2.FaceDetectorYN.create(modelo_path, '', (W, H), CARA_UMBRAL_DETECCION)
    _, cs = det.detect(im)
    cajas = []
    for f in (cs if cs is not None else []):
        fx, fy, fw, fh = [float(v) for v in f[:4]]
        if fw >= CARA_ANCHO_MIN:
            cajas.append((fx, fy, fw, fh))
    return cajas


def construir_zonas_persona(caras_raw):
    """Devuelve (caras, torsos) a partir de detecciones (x, y, w, h) de YuNet."""
    caras = []
    torsos = []
    for fx, fy, fw, fh in caras_raw:
        if fw < CARA_ANCHO_MIN:
            continue
        caras.append((
            max(0.0, fx - CARA_EXP_IZQ * fw),
            max(0.0, fy - CARA_EXP_SUP * fh),
            min(float(W), fx + CARA_EXP_DER * fw),
            min(float(H), fy + CARA_EXP_INF * fh),
        ))
        ty1 = max(0.0, fy + TORSO_INICIO_Y * fh)
        if ty1 < float(CARATULA_B):
            torsos.append((
                max(0.0, fx - TORSO_EXP_IZQ * fw),
                ty1,
                min(float(W), fx + TORSO_EXP_DER * fw),
                float(CARATULA_B),
            ))
    return caras, torsos


def area_solape(box_a, box_b):
    x1 = max(box_a[0], box_b[0])
    y1 = max(box_a[1], box_b[1])
    x2 = min(box_a[2], box_b[2])
    y2 = min(box_a[3], box_b[3])
    return max(0.0, x2 - x1) * max(0.0, y2 - y1)


def solape_lista(box, cajas):
    return sum(area_solape(box, otro) for otro in cajas)


def elegir_ubicacion_miniatura_y_logo(card_w, card_h, logo_size, caras, torsos):
    """Ubica miniatura y logo en esquinas inferiores dentro de [CARATULA_L..CARATULA_R] x [CARATULA_T..CARATULA_B]."""
    cy = max(CARATULA_T, CARATULA_B - SOMBRA_DY - card_h)
    lw, lh = logo_size if logo_size else (0, 0)
    ly = max(CARATULA_T, CARATULA_B - SOMBRA_DY - lh) if logo_size else None

    cx_izq = CARATULA_L
    cx_der = max(CARATULA_L, CARATULA_R - SOMBRA_DX - card_w)

    card_izq = (cx_izq, cy, cx_izq + card_w, cy + card_h)
    card_der = (cx_der, cy, cx_der + card_w, cy + card_h)

    if logo_size:
        logo_der = (max(CARATULA_L, CARATULA_R - lw), ly, CARATULA_R, ly + lh)
        logo_izq = (CARATULA_L, ly, min(CARATULA_R, CARATULA_L + lw), ly + lh)
    else:
        logo_der = None
        logo_izq = None

    def costo_par(c_box, l_box):
        c_cara = solape_lista(c_box, caras)
        c_torso = solape_lista(c_box, torsos)
        l_cara = solape_lista(l_box, caras) if l_box else 0.0
        l_torso = solape_lista(l_box, torsos) if l_box else 0.0
        return (
            PESO_SOLAPE_CARA * (c_cara + l_cara)
            + PESO_SOLAPE_TORSO * c_torso
            + (PESO_SOLAPE_TORSO * 0.5) * l_torso
        )

    if solape_lista(card_izq, caras) == 0.0 and solape_lista(card_izq, torsos) == 0.0:
        return 'izquierda', card_izq, logo_der

    if costo_par(card_der, logo_izq) < costo_par(card_izq, logo_der):
        return 'derecha', card_der, logo_izq
    return 'izquierda', card_izq, logo_der


def _alto_franja(num_lineas, paso, pad_sup, pad_inf):
    return pad_sup + num_lineas * paso + pad_inf


def elegir_altura_franja(num_lineas, caras, torsos, cajas_inferiores):
    """Elige (y_band, tam_fuente, paso, alto) priorizando banda superior libre -> hueco sin choque -> mínimo solape."""
    fx1 = CARATULA_L
    fx2 = CARATULA_R - SOMBRA_DX
    alto_sup = _alto_franja(num_lineas, PASO_TIT_SUP, PAD_SUP_ARRIBA, PAD_SUP_ABAJO)
    alto_alt = _alto_franja(num_lineas, PASO_TIT_ALT, PAD_ALT_ARRIBA, PAD_ALT_ABAJO)

    def metricas(y0, alto_f):
        fbox = (fx1, y0, fx2, y0 + alto_f)
        return (
            solape_lista(fbox, caras),
            solape_lista(fbox, torsos),
            solape_lista(fbox, cajas_inferiores),
        )

    if not caras and not torsos:
        if metricas(CARATULA_T, alto_sup)[2] == 0.0:
            return CARATULA_T, TAM_TIT_SUP, PASO_TIT_SUP, alto_sup
        return CARATULA_T, TAM_TIT_ALT, PASO_TIT_ALT, alto_alt

    # Prioridad 1: arriba desde 16%, si entra sin pisar frente/pelo, torso ni miniatura/logo.
    if CARATULA_T + alto_sup + SOMBRA_DY <= CARATULA_B and metricas(CARATULA_T, alto_sup) == (0.0, 0.0, 0.0):
        return CARATULA_T, TAM_TIT_SUP, PASO_TIT_SUP, alto_sup
    if CARATULA_T + alto_alt + SOMBRA_DY <= CARATULA_B and metricas(CARATULA_T, alto_alt) == (0.0, 0.0, 0.0):
        return CARATULA_T, TAM_TIT_ALT, PASO_TIT_ALT, alto_alt

    y_max = max(CARATULA_T, CARATULA_B - SOMBRA_DY - alto_alt)
    alturas = list(range(CARATULA_T, y_max + 1, PASO_ESCANEO_Y))
    if y_max not in alturas:
        alturas.append(y_max)

    # Prioridad 2: primera banda libre sin solape con cara, torso/manos ni miniatura/logo.
    for y0 in alturas:
        if metricas(y0, alto_alt) == (0.0, 0.0, 0.0):
            return y0, TAM_TIT_ALT, PASO_TIT_ALT, alto_alt

    # Prioridad 3: si todo choca, menor solape ponderado (cara > torso/manos > miniatura/logo).
    mejor_y = min(
        alturas,
        key=lambda y0: (
            PESO_SOLAPE_CARA * metricas(y0, alto_alt)[0]
            + PESO_SOLAPE_TORSO * metricas(y0, alto_alt)[1]
            + PESO_SOLAPE_INFERIOR * metricas(y0, alto_alt)[2]
        ),
    )
    return mejor_y, TAM_TIT_ALT, PASO_TIT_ALT, alto_alt


def _componer_sombra_segura(lienzo, box, radio, alpha):
    """Dibuja sombra con blur recortada estrictamente a [CARATULA_L..CARATULA_R] x [CARATULA_T..CARATULA_B]."""
    sombra = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rounded_rectangle(
        (box[0] + SOMBRA_DX, box[1] + SOMBRA_DY, box[2] + SOMBRA_DX, box[3] + SOMBRA_DY),
        radio,
        fill=(0, 0, 0, alpha),
    )
    blur = sombra.filter(ImageFilter.GaussianBlur(SOMBRA_BLUR))
    mascara_segura = Image.new('L', (W, H), 0)
    # ImageDraw.rectangle incluye el borde inferior/derecho; -1 mantiene todo pixel estrictamente dentro de [CARATULA_L..CARATULA_R) x [CARATULA_T..CARATULA_B).
    ImageDraw.Draw(mascara_segura).rectangle((CARATULA_L, CARATULA_T, CARATULA_R - 1, CARATULA_B - 1), fill=255)
    r, g, b, a = blur.split()
    a_clip = ImageChops.darker(a, mascara_segura)
    blur_clip = Image.merge('RGBA', (r, g, b, a_clip))
    return Image.alpha_composite(lienzo, blur_clip)


def _preparar_tarjeta_producto(foto, nombre, recorte):
    p = Image.open(foto).convert('RGB')
    if recorte:
        p = p.crop(recorte)
    p = p.resize((TARJETA_ANCHO_IMG, max(1, int(p.height * TARJETA_ANCHO_IMG / p.width))), Image.LANCZOS)
    card_h = p.height + 66
    card = Image.new('RGB', (TARJETA_ANCHO_IMG + TARJETA_PAD * 2, card_h), 'white')
    card.paste(p, (TARJETA_PAD, TARJETA_PAD))
    dc = ImageDraw.Draw(card)
    fn = cargar_fuente(F_TXT, 14)
    palabras, ln, filas = nombre.split(), '', []
    for pal in palabras:
        if dc.textlength((ln + ' ' + pal).strip(), font=fn) > TARJETA_ANCHO_IMG:
            if ln:
                filas.append(ln)
            ln = pal
        else:
            ln = (ln + ' ' + pal).strip()
    if ln:
        filas.append(ln)
    card = card.resize((card.width, p.height + 20 + 20 * len(filas) + 6))
    dc = ImageDraw.Draw(card)
    dc.rectangle((0, p.height + 16, card.width, card.height), fill='white')
    for i, fila in enumerate(filas):
        dc.text((TARJETA_PAD, p.height + 18 + i * 20), fila, font=fn, fill=(26, 26, 26))
    return tarjeta(card, TARJETA_RADIO)


def _preparar_logo(ruta_logo):
    if not (ruta_logo and str(ruta_logo).lower() not in ('none', 'null', '-') and os.path.exists(ruta_logo)):
        return None
    lg = Image.open(ruta_logo).convert('RGBA')
    ls = min(LOGO_MAX_ANCHO, lg.width) if lg.width > 0 else LOGO_MAX_ANCHO
    if ls != lg.width:
        lg = lg.resize((ls, max(1, int(lg.height * ls / lg.width))), Image.LANCZOS)
    if os.environ.get('LOGO_SIN_TARJETA') == '1':
        # el logo recortado lleva contorno claro pegado a su forma
        alfa = lg.split()[3]
        halo = Image.new('RGBA', lg.size, (255, 255, 255, 0))
        halo.putalpha(alfa.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.2)))
        return Image.alpha_composite(halo, lg)
    return tarjeta(lg, min(LOGO_RADIO_MAX, max(4, min(lg.width, lg.height) // 4)))


def main(panel, foto, titulo, nombre, salida, recorte=None):
    M = resolver_modelo_caras()
    base = Image.open(panel).convert('RGB').resize((W, H), Image.LANCZOS)
    c = Image.new('RGBA', (W, H))
    c.paste(base, (0, 0))

    caras_raw = []
    if not M:
        print(
            f'AVISO caratula.py: falta el modelo de detección de caras {os.path.basename(_MODELO_CARAS_REL)} '
            f'(buscado en SHORTS_MTL, {AQUI} y {MODELO_CARAS_SKILL}); se continúa sin medir caras',
            file=sys.stderr,
        )
    else:
        caras_raw = _detectar_caras_raw(M, base)

    caras, torsos = construir_zonas_persona(caras_raw)
    if caras:
        print(f'caras medidas: {len(caras)} {[(round(a), round(b), round(c2), round(d2)) for a, b, c2, d2 in caras]}')

    card = _preparar_tarjeta_producto(foto, nombre, recorte)
    lg = _preparar_logo(LOGO)

    lado_miniatura, card_box, logo_box = elegir_ubicacion_miniatura_y_logo(
        card.width,
        card.height,
        lg.size if lg else None,
        caras,
        torsos,
    )
    cajas_inferiores = [card_box] + ([logo_box] if logo_box else [])

    lineas = titulo.split('|')
    y_band, tam_tit, paso, alto = elegir_altura_franja(len(lineas), caras, torsos, cajas_inferiores)
    fx1 = CARATULA_L
    fx2 = CARATULA_R - SOMBRA_DX - 1
    franja_box = (fx1, y_band, fx2, y_band + alto)

    if caras and any(
        solape_lista(franja_box, grp) > 0.0 for grp in (caras, torsos, cajas_inferiores)
    ):
        print(f'carátula: no hay franja libre de caras; va donde menos tapa (y={y_band})')
    print(f'carátula franja x={fx1}..{fx2} y={y_band}..{y_band + alto} · miniatura={lado_miniatura} {card_box} (CARATULA_T={CARATULA_T}, CARATULA_B={CARATULA_B})')

    c = _componer_sombra_segura(c, franja_box, FRANJA_RADIO, SOMBRA_ALPHA_FRANJA)
    d = ImageDraw.Draw(c)
    d.rounded_rectangle(franja_box, FRANJA_RADIO, fill=ROJO)

    ft = cargar_fuente(F_TIT, tam_tit)
    y = y_band + 26
    max_txt_w = (fx2 - fx1) - FRANJA_PAD_X
    franja_cx = (fx1 + fx2) / 2
    for l in lineas:
        w = d.textlength(l, font=ft)
        if w > max_txt_w and w > 0:
            ft2 = cargar_fuente(F_TIT, max(12, int(ft.size * max_txt_w / w)))
            w = d.textlength(l, font=ft2)
        else:
            ft2 = ft
        d.text((franja_cx - w / 2, y), l, font=ft2, fill='white')
        y += paso

    c = _componer_sombra_segura(c, card_box, TARJETA_RADIO, SOMBRA_ALPHA_TARJETA)
    c.paste(card, (card_box[0], card_box[1]), card)

    if lg and logo_box:
        c.paste(lg, (logo_box[0], logo_box[1]), lg)

    if contraste((255, 255, 255), ROJO) < 4.5:
        raise SystemExit(f'✗ el blanco sobre la franja {ROJO} no llega a 4,5:1: oscurecer el color en marcas/')
    c.convert('RGB').save(salida, quality=95)
    print(
        salida,
        '· contraste título', round(contraste((255, 255, 255), ROJO), 2),
        ': 1 · nombre', round(contraste((26, 26, 26), (255, 255, 255)), 2), ': 1',
    )
    return {
        'franja': franja_box,
        'miniatura': card_box,
        'logo': logo_box,
        'lado_miniatura': lado_miniatura,
        'caras': caras,
        'torsos': torsos,
    }


if __name__ == '__main__':
    a = sys.argv[1:]
    LOGO = a[5]
    if len(a) > 6:
        ROJO = tuple(int(x) for x in a[6].split(','))
    main(a[0], a[1], a[2], a[3], a[4])
