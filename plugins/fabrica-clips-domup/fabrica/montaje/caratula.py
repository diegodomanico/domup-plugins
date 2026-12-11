# Carátula del primer cuadro (Diego, 18-Oct-2026): escena de la historia + producto real + logo + frase gancho.
# Copia para el programa automático de clips (23-Oct-2026): el logo y el color de la franja vienen de marcas/<cust_id>.json
# (Diego, 23-Oct, clip v2: «te falta la primera imagen… con el producto, el logo y la pregunta… eso ya lo teníamos»).
# Uso: python caratula.py <panel.png> <foto_producto> "<¿PREGUNTA linea1|linea2?>" "<NOMBRE DEL PRODUCTO>" <salida.png> <logo.png> [r,g,b]
# El texto va sobre franjas de color sólido y se mide el contraste (mínimo 4,5:1, regla de la casa).
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
if sys.platform == 'darwin':
    _p = os.environ.get('PATH', '')
    for _d in ('/opt/homebrew/bin', '/opt/homebrew/opt/node@20/bin', '/usr/local/bin'):
        if _d not in _p.split(':'):
            _p = _d + ':' + _p
    os.environ['PATH'] = _p
_MODELO_CARAS_REL = os.path.join('assets', 'modelos-caras', 'face_detection_yunet_2023mar.onnx')
MODELO_CARAS_SKILL = os.environ.get('SHORTS_MTL', os.path.join(AQUI, '..', '..', 'vendor', 'shorts-mtl')) + '/assets/modelos-caras/face_detection_yunet_2023mar.onnx'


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

W, H = 720, 1280
# Zonas seguras del visor fullscreen de ML (9:20 / 1080x2400): 12% lateral, 14% arriba (X + contador), 25% abajo (tarjeta ML).
SAFE_L, SAFE_R = 86, W - 86
SAFE_T, SAFE_B = 180, 960
ROJO = (176, 18, 23)          # color de la franja por default (rojo Veoquiero oscurecido); la marca lo puede cambiar
LOGO = None
F_TIT = next((f for f in ('C:/Windows/Fonts/ariblk.ttf', '/System/Library/Fonts/Supplemental/Arial Black.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if __import__('os').path.exists(f)), 'DejaVuSans-Bold.ttf')
F_TXT = next((f for f in ('C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if __import__('os').path.exists(f)), 'DejaVuSans-Bold.ttf')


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
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, *img.size), radio, fill=255)
    out = Image.new('RGBA', img.size); out.paste(img, (0, 0), m); return out

def main(panel, foto, titulo, nombre, salida, recorte=None):
    M = resolver_modelo_caras()
    base = Image.open(panel).convert('RGB').resize((W, H), Image.LANCZOS)
    c = Image.new('RGBA', (W, H)); c.paste(base, (0, 0))
    d = ImageDraw.Draw(c)
    # franja del título dentro de la zona segura horizontal [SAFE_L..SAFE_R] y vertical [SAFE_T..SAFE_B]
    lineas = titulo.split('|')
    ft = cargar_fuente(F_TIT, 52)
    paso = 64
    alto = 34 + len(lineas) * paso + 16
    # 05-Nov (rack de VentiMaku): la franja iba siempre arriba (y=66) y en el cuadro elegido tapaba la frente y los ojos de Matías.
    # Se miden las caras del cuadro (con pelo y mentón) y la franja va a la primera altura libre dentro de la zona segura.
    caras = []
    if not M:
        print(
            f'AVISO caratula.py: falta el modelo de detección de caras {os.path.basename(_MODELO_CARAS_REL)} '
            f'(buscado en SHORTS_MTL, {AQUI} y {MODELO_CARAS_SKILL}); se continúa sin medir caras',
            file=sys.stderr,
        )
    else:
        try:
            import cv2, numpy as np
        except ImportError as e:
            if os.environ.get('CARATULA_PERMITIR_SIN_CV2') == '1':
                print(f'AVISO caratula.py: sin cv2/numpy ({e}); medición de caras omitida por CARATULA_PERMITIR_SIN_CV2=1', file=sys.stderr)
            else:
                msg = f'caratula.py: falta cv2/numpy para medir caras ({e})'
                print(msg, file=sys.stderr)
                raise SystemExit(msg)
        else:
            im = cv2.cvtColor(np.array(base), cv2.COLOR_RGB2BGR)
            det = cv2.FaceDetectorYN.create(M, '', (W, H), 0.6); _, cs = det.detect(im)
            for f in (cs if cs is not None else []):
                x, yy, w, h = [float(v) for v in f[:4]]
                if w >= 30: caras.append((x - 0.25 * w, yy - 0.45 * h, x + 1.25 * w, yy + 1.7 * h))
            print(f'caras medidas: {len(caras)} {[(round(a), round(b), round(c2), round(d2)) for a, b, c2, d2 in caras]}')
    tope_abajo = SAFE_B - 250   # arriba de la tarjeta del producto y el logo dentro de [SAFE_T..SAFE_B]
    def tapa(y0):
        return sum(max(0, min(SAFE_R, b) - max(SAFE_L, a)) * max(0, min(y0 + alto, d2) - max(y0, c0)) for a, c0, b, d2 in caras)
    y_band = SAFE_T + 4 if tapa(SAFE_T + 4) == 0 else None
    if y_band is None:
        # Fuera de arriba, la franja va más baja: letra un poco más chica para dejar aire con el producto abajo.
        ft = cargar_fuente(F_TIT, 46); paso = 56; alto = 32 + len(lineas) * paso + 12
    alturas = [SAFE_T + 4] + list(range(SAFE_T + 20, max(SAFE_T + 21, tope_abajo - alto), 20))
    if y_band is None: y_band = next((y0 for y0 in alturas if tapa(y0) == 0), None)
    if y_band is None: y_band = min(alturas, key=tapa); print(f'carátula: no hay franja libre de caras; va donde menos tapa (y={y_band})')
    print(f'carátula franja y={y_band}..{y_band + alto} (SAFE_T={SAFE_T}, SAFE_B={SAFE_B})')
    sombra = Image.new('RGBA', (W, H)); ImageDraw.Draw(sombra).rounded_rectangle((SAFE_L + 4, y_band + 8, SAFE_R + 4, y_band + 8 + alto), 24, fill=(0, 0, 0, 110))
    c = Image.alpha_composite(c, sombra.filter(ImageFilter.GaussianBlur(10))); d = ImageDraw.Draw(c)
    d.rounded_rectangle((SAFE_L, y_band, SAFE_R, y_band + alto), 24, fill=ROJO)
    y = y_band + 26
    max_txt_w = (SAFE_R - SAFE_L) - 56
    for l in lineas:
        w = d.textlength(l, font=ft)
        if w > max_txt_w: ft2 = cargar_fuente(F_TIT, int(ft.size * max_txt_w / w)); w = d.textlength(l, font=ft2)
        else: ft2 = ft
        d.text(((W - w) / 2, y), l, font=ft2, fill='white'); y += paso
    # producto real en tarjeta blanca (arriba del 25% inferior de ML y dentro del 12% izquierdo)
    p = Image.open(foto).convert('RGB')
    if recorte: p = p.crop(recorte)
    pw = 152; p = p.resize((pw, int(p.height * pw / p.width)), Image.LANCZOS)
    card_h = p.height + 66
    card = Image.new('RGB', (pw + 20, card_h), 'white'); card.paste(p, (10, 10))
    dc = ImageDraw.Draw(card); fn = cargar_fuente(F_TXT, 14)
    palabras, ln, filas = nombre.split(), '', []
    for pal in palabras:
        if dc.textlength((ln + ' ' + pal).strip(), font=fn) > pw: filas.append(ln); ln = pal
        else: ln = (ln + ' ' + pal).strip()
    filas.append(ln)
    card = card.resize((card.width, p.height + 20 + 20 * len(filas) + 6)); dc = ImageDraw.Draw(card)
    dc.rectangle((0, p.height + 16, card.width, card.height), fill='white')
    for i, f in enumerate(filas): dc.text((10, p.height + 18 + i * 20), f, font=fn, fill=(26, 26, 26))
    card = tarjeta(card, 18)
    cx, cy = SAFE_L, SAFE_B - card.height - 14
    sh = Image.new('RGBA', (W, H)); ImageDraw.Draw(sh).rounded_rectangle((cx + 4, cy + 8, cx + card.width + 4, cy + card.height + 8), 18, fill=(0, 0, 0, 120))
    c = Image.alpha_composite(c, sh.filter(ImageFilter.GaussianBlur(10))); c.paste(card, (cx, cy), card)
    if LOGO and str(LOGO).lower() not in ('none', 'null', '-') and os.path.exists(LOGO):
        # logo (abajo a la derecha dentro de [SAFE_L..SAFE_R] x [SAFE_T..SAFE_B]): nunca escalar por encima de su ancho original
        lg = Image.open(LOGO).convert('RGBA')
        ls = min(116, lg.width) if lg.width > 0 else 116
        if ls != lg.width:
            lg = lg.resize((ls, max(1, int(lg.height * ls / lg.width))), Image.LANCZOS)
        if os.environ.get('LOGO_SIN_TARJETA') == '1':
            # sin tarjeta (12-Nov, Veoquiero: «el logo no es así»): el logo recortado, con un contorno claro pegado a su forma
            alfa = lg.split()[3]
            halo = Image.new('RGBA', lg.size, (255, 255, 255, 0)); halo.putalpha(alfa.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.2)))
            lg = Image.alpha_composite(halo, lg)
        else:
            lg = tarjeta(lg, min(24, max(4, min(lg.width, lg.height) // 4)))
        c.paste(lg, (SAFE_R - lg.width, SAFE_B - lg.height - 14), lg)
    if contraste((255, 255, 255), ROJO) < 4.5: raise SystemExit(f'✗ el blanco sobre la franja {ROJO} no llega a 4,5:1: oscurecer el color en marcas/')
    c.convert('RGB').save(salida, quality=95)
    print(salida, '· contraste título', round(contraste((255, 255, 255), ROJO), 2), ': 1 · nombre', round(contraste((26, 26, 26), (255, 255, 255)), 2), ': 1')

if __name__ == '__main__':
    a = sys.argv[1:]
    LOGO = a[5]
    if len(a) > 6: ROJO = tuple(int(x) for x in a[6].split(','))
    main(a[0], a[1], a[2], a[3], a[4])
