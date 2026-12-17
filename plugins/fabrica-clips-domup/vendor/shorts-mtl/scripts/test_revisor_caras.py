import io
import os
import sys
import types
import unittest
from contextlib import redirect_stdout
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

# Permite correr el test de fuente en entornos sin OpenCV/numpy (ej. CI liviano con solo Pillow).
if 'numpy' not in sys.modules:
    try:
        import numpy  # noqa: F401
    except ImportError:
        sys.modules['numpy'] = types.ModuleType('numpy')

if 'cv2' not in sys.modules:
    try:
        import cv2  # noqa: F401
    except ImportError:
        sys.modules['cv2'] = types.ModuleType('cv2')

import revisor_caras


class TestElegirFuentePortable(unittest.TestCase):
    def test_elige_fuente_por_sistema_y_dibuja_etiqueta(self):
        casos = [
            ('win32', 'C:/Windows/Fonts/arialbd.ttf'),
            ('darwin', '/System/Library/Fonts/Supplemental/Arial Bold.ttf'),
            ('darwin', '/Library/Fonts/Arial Bold.ttf'),
            ('linux', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'),
        ]
        for sistema, esperado in casos:
            llamadas = []

            def fake_truetype(ruta, tamano):
                llamadas.append((ruta, tamano))
                return Image.new('RGB', (1, 1)) and revisor_caras.ImageFont.load_default()

            # Simula que existe únicamente la ruta esperada para ese sistema operativo.
            fuente = revisor_caras.elegir_fuente(
                tamano=15,
                sistema=sistema,
                existe_fn=lambda p, target=esperado: os.path.normpath(p) == os.path.normpath(target),
                truetype_fn=fake_truetype,
            )
            self.assertEqual(len(llamadas), 1, f'fallo para {sistema}: {llamadas}')
            self.assertEqual(os.path.normpath(llamadas[0][0]), os.path.normpath(esperado))
            self.assertEqual(llamadas[0][1], 15)

            img = Image.new('RGB', (260, 80), 'white')
            draw = ImageDraw.Draw(img)
            draw.text((6, 6), 'c1.png', font=fuente, fill=(20, 20, 20))
            draw.text((6, 30), 'misma persona 0.81', font=fuente, fill=(40, 120, 40))

    def test_respaldo_load_default_cuando_no_hay_fuentes_ni_deja_excepcion(self):
        for sistema in ('win32', 'darwin', 'linux'):
            buf = io.StringIO()
            with redirect_stdout(buf):
                fuente = revisor_caras.elegir_fuente(
                    tamano=15,
                    sistema=sistema,
                    existe_fn=lambda _p: False,
                )
            self.assertIsNotNone(fuente)
            self.assertIn('aviso: sin fuente TrueType', buf.getvalue())

            img = Image.new('RGB', (260, 80), 'white')
            draw = ImageDraw.Draw(img)
            draw.text((6, 6), 'c5.png', font=fuente, fill=(20, 20, 20))
            draw.text((6, 30), 'a ojo · 0.62', font=fuente, fill=(200, 20, 20))

    def test_salta_fuente_con_oserror_y_cae_a_load_default(self):
        def broken_truetype(_ruta, _tamano):
            raise OSError('cannot open resource')

        buf = io.StringIO()
        with redirect_stdout(buf):
            fuente = revisor_caras.elegir_fuente(
                tamano=15,
                sistema='darwin',
                existe_fn=lambda _p: True,
                truetype_fn=broken_truetype,
            )
        self.assertIsNotNone(fuente)
        self.assertIn('usando fuente por defecto de PIL', buf.getvalue())


if __name__ == '__main__':
    unittest.main(verbosity=2)
