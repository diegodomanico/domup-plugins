// Identidad de montaje de cada marca (27-Oct-2026). Hasta hoy el montaje solo conocía a una cuenta (marcas/<cust>.json) y
// el primer clip de otra marca (una cuenta, de una cuenta) se frenó al final con «No such file: marcas/<cust>.json».
// Orden de búsqueda:
//   1. marcas/<cust>-<tienda>.json   (identidad hecha a mano para una tienda oficial)
//   2. marcas/<cust>.json            (identidad hecha a mano para la cuenta, como una cuenta)
//   3. una identidad armada sola con lo que la marca ya tiene cargado, guardada en clips-auto/_marcas/<cust>-<tienda>/
//      y reusada en los clips siguientes:
//        - el logo de la marca (esencia.logo_url: el que cargó la marca en domup.app o el de ML);
//        - el color del logo, oscurecido hasta que el blanco encima llegue a 4,5:1 (regla de contraste de la casa);
//        - una música del kit (musica_url_firmada) o de ElevenLabs con lo que la esencia pide (esencia.musica), instrumental y sin voces;
//        - el cierre «TIENDA OFICIAL <MARCA>».
// La plantilla del montaje es la misma de una cuenta; el rojo de los acentos se cambia por el color de la marca (montar.py).
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { ENV_LOCAL } from './rutas.mjs';

export const AVISO_LOGO_INSERVIBLE = 'logo de marca inservible, cargalo en Mi marca';
export const LOGO_MIN_LADO_LARGO = 200;
export const LOGO_MIN_LADO_CORTO = 64;
const CODIGOS_LOGO_INSERVIBLE = new Set(['placeholder_ml', 'gif', 'no_imagen', 'vacio', 'logo_vacio', 'dimensiones_insuficientes']);

const RE_URL_PLACEHOLDER_LOGO = /(^|[\/_.-])(placeholder|default[-_]?logo|logo[-_]?default|no[-_]?logo|sin[-_]?logo|tienda[-_]?oficial[-_]?default|official[-_]?store[-_]?default|generic[-_]?logo|empty[-_]?logo|blank[-_]?logo)([\/_.-]|$)|\/(frontend|static)\/assets\/[^/]*logo/i;

export function esUrlPlaceholderLogo(url) {
  const s = String(url || '').trim();
  if (!s) return false;
  return RE_URL_PLACEHOLDER_LOGO.test(s);
}

export function detectarFormatoLogoBuffer(buf, contentType = '') {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf || []);
  const ct = String(contentType || '').toLowerCase();
  const hdr6 = b.subarray(0, 6).toString('ascii');
  if (hdr6 === 'GIF87a' || hdr6 === 'GIF89a' || /\bimage\/gif\b/.test(ct)) return 'gif';
  if (b.length < 12) return 'vacio';
  const txtHead = b.subarray(0, 128).toString('utf8').trimStart().toLowerCase();
  if (
    /^(text\/|application\/(json|xml|javascript))/.test(ct)
    || txtHead.startsWith('<html')
    || txtHead.startsWith('<!doctype')
    || txtHead.startsWith('<svg')
    || txtHead.startsWith('<?xml')
    || txtHead.startsWith('{')
  ) {
    return 'no_imagen';
  }
  if (
    (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
    || (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
    || (b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP')
    || (b[0] === 0x42 && b[1] === 0x4d)
  ) {
    return 'raster';
  }
  return 'otro';
}

export function evaluarDimensionesLogo(w, h) {
  const nw = Number(w);
  const nh = Number(h);
  if (!Number.isFinite(nw) || !Number.isFinite(nh) || nw <= 0 || nh <= 0) return false;
  return Math.max(nw, nh) >= LOGO_MIN_LADO_LARGO && Math.min(nw, nh) >= LOGO_MIN_LADO_CORTO;
}

const ENV = ENV_LOCAL;
const clave = () => process.env.ELEVENLABS_API_KEY
  || (existsSync(ENV) && (readFileSync(ENV, 'utf8').match(/^ELEVENLABS_API_KEY\s*=\s*"?([^"\r\n]+)"?/m) || [])[1]?.trim())
  || (() => { throw new Error('falta ELEVENLABS_API_KEY en .env.local'); })();

function resolverPython() {
  const baseFabrica = dirname(ENV);
  const cands = [
    process.env.PYTHON_BIN,
    join(baseFabrica, '.venv', 'Scripts', 'python.exe'),
    join(baseFabrica, '.venv', 'bin', 'python'),
    join(homedir(), 'Documents', 'Fabrica DomUP', '.venv', 'Scripts', 'python.exe'),
    join(homedir(), 'Documents', 'Fabrica DomUP', '.venv', 'bin', 'python'),
    'python3',
    'python',
  ].filter(Boolean);
  for (const bin of cands) {
    const r = spawnSync(bin, ['-c', 'import PIL'], { encoding: 'utf8' });
    if (r.status === 0) return bin;
  }
  return 'python';
}

// Música distinta para UN pedido (12-Nov, una cuenta: «CAMBIAR LA MUSICA» sobre un video ya entregado). Se genera una sola vez por
// pedido en su carpeta y el montaje la usa en lugar de la de la marca (montaje-opciones.json). No cambia la música de la marca.
export async function musicaAlternativa(dir, anterior) {
  const out = join(dir, 'musica-ajuste.mp3');
  if (existsSync(out)) return out.replace(/\\/g, '/');
  const prompt = 'Upbeat, energetic modern instrumental with a clear driving rhythm and a bright catchy melody, positive and dynamic. '
    + (anterior ? 'It must sound clearly different from this previous track: «' + String(anterior).slice(0, 200) + '». ' : '')
    + 'Instrumental only, no vocals, no lyrics, sits under a voiceover, clean ending.';
  let m;
  try {
    m = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': clave(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, music_length_ms: 30000 }),
    });
  } catch (e) {
    throw new Error(`No se pudo conectar a api.elevenlabs.io para música (red bloqueada o sin salida; habilitá api.elevenlabs.io en Configuración o corré en sesión local): ${e?.message || e}`);
  }
  if (!m.ok) throw new Error('música de ElevenLabs ' + m.status + ': ' + (await m.text()).slice(0, 200));
  writeFileSync(out, Buffer.from(await m.arrayBuffer()));
  return out.replace(/\\/g, '/');
}

// Color dominante del logo (sin blancos, negros ni grises), oscurecido hasta 4,5:1 contra el blanco. Si el logo es todo
// blanco y negro, queda un gris carbón. También imprime el tamaño natural WxH en stderr/segunda línea si hace falta.
const PY_COLOR = `
import sys, colorsys
from PIL import Image
im_orig = Image.open(sys.argv[1]).convert('RGBA')
w, h = im_orig.size
im = im_orig.copy(); im.thumbnail((200, 200))
cuenta = {}
for r, g, b, a in im.getdata():
    if a < 128: continue
    hh, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if s < 0.25 or l < 0.12 or l > 0.92: continue
    k = (r // 24, g // 24, b // 24); cuenta[k] = cuenta.get(k, 0) + 1
def lum(c):
    f = lambda v: (v / 255) / 12.92 if v / 255 <= 0.03928 else (((v / 255) + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
tope = max(cuenta.values()) if cuenta else 0
cands = [[x * 24 + 12 for x in k] for k, n in sorted(cuenta.items(), key=lambda kv: -kv[1]) if n >= 0.15 * tope]
# Si el logo ya tiene un color que contrasta solo con el blanco (ej.: el azul marino al lado del dorado), va ese;
# oscurecer el dominante lo deja apagado (el dorado quedaba verde oliva).
listos = [x for x in cands if 1.05 / (lum(x) + 0.05) >= 4.6]
c = listos[0] if listos else (cands[0] if cands else [52, 52, 58])
while (1.05) / (lum(c) + 0.05) < 4.6: c = [int(v * 0.92) for v in c]
has_vis = 1 if im_orig.getextrema()[3][1] >= 16 else 0
print(','.join(map(str, c)))
print(f'{w}x{h}')
print(has_vis)
`;

export async function prepararLogoMarca({
  logoUrl,
  destPng,
  origPath = `${destPng}.orig`,
  log = () => {},
  fetchImpl = fetch,
  ffmpegBin = 'ffmpeg',
  pyBin = null,
  reintentos = 2,
  pausaReintentoMs = 300,
}) {
  if (!logoUrl) {
    return { ok: false, logoInservible: false, motivoCodigo: 'sin_url', motivo: 'sin logo_url', width: 0, height: 0 };
  }
  if (esUrlPlaceholderLogo(logoUrl)) {
    return {
      ok: false,
      logoInservible: true,
      motivoCodigo: 'placeholder_ml',
      motivo: 'URL de placeholder ML',
      width: 0,
      height: 0,
      aviso: AVISO_LOGO_INSERVIBLE,
    };
  }
  const intentosMax = 1 + Math.max(0, Number(reintentos) || 0);
  let res = null;
  let ultimoErrorHttp = null;
  for (let intento = 1; intento <= intentosMax; intento++) {
    try {
      res = await fetchImpl(logoUrl);
      if (res && res.ok) {
        ultimoErrorHttp = null;
        break;
      }
      ultimoErrorHttp = `descarga HTTP ${res?.status ?? 'sin respuesta'}`;
    } catch (e) {
      res = null;
      ultimoErrorHttp = `fallo al descargar logo (${e?.message || e})`;
    }
    if (intento < intentosMax && pausaReintentoMs > 0) {
      await new Promise((r) => setTimeout(r, pausaReintentoMs));
    }
  }
  if (ultimoErrorHttp) {
    return { ok: false, logoInservible: false, motivoCodigo: 'http_error', motivo: ultimoErrorHttp, width: 0, height: 0 };
  }
  const ct = res.headers?.get?.('content-type') || '';
  const buf = Buffer.from(await res.arrayBuffer());
  const fmt = detectarFormatoLogoBuffer(buf, ct);
  if (fmt === 'vacio' || fmt === 'gif' || fmt === 'no_imagen') {
    const desc = fmt === 'gif'
      ? 'GIF no usable como logo'
      : fmt === 'vacio'
        ? 'archivo de logo vacio'
        : 'respuesta HTML/SVG no raster';
    return {
      ok: false,
      logoInservible: CODIGOS_LOGO_INSERVIBLE.has(fmt),
      motivoCodigo: fmt,
      motivo: desc,
      width: 0,
      height: 0,
      aviso: AVISO_LOGO_INSERVIBLE,
    };
  }
  writeFileSync(origPath, buf);
  try {
    const py = pyBin || resolverPython();
    const cv = spawnSync(
      ffmpegBin,
      ['-y', '-loglevel', 'error', '-i', origPath, '-vf', "scale='min(512,iw)':'min(512,ih)':force_original_aspect_ratio=decrease", destPng],
      { encoding: 'utf8' },
    );
    if (cv.error?.code === 'ENOENT') {
      const pyConv = spawnSync(
        py,
        [
          '-c',
          'import sys; from PIL import Image; im = Image.open(sys.argv[1]); im.thumbnail((512, 512)); im.convert("RGBA").save(sys.argv[2], "PNG")',
          origPath,
          destPng,
        ],
        { encoding: 'utf8' },
      );
      if (pyConv.status !== 0 || !existsSync(destPng)) {
        rmSync(destPng, { force: true });
        return { ok: false, logoInservible: false, motivoCodigo: 'pillow_error', motivo: 'no decodificable con Pillow', width: 0, height: 0 };
      }
    } else if (cv.status !== 0 || !existsSync(destPng)) {
      rmSync(destPng, { force: true });
      return { ok: false, logoInservible: false, motivoCodigo: 'ffmpeg_error', motivo: 'no decodificable con ffmpeg', width: 0, height: 0 };
    }
    const col = spawnSync(py, ['-c', PY_COLOR, destPng], { encoding: 'utf8' });
    if (col.status !== 0) {
      rmSync(destPng, { force: true });
      return { ok: false, logoInservible: false, motivoCodigo: 'pillow_error', motivo: 'no legible con Pillow', width: 0, height: 0 };
    }
    const lineasCol = String(col.stdout || '').trim().split(/\r?\n/);
    const color = (lineasCol[0] || '29,29,31').split(',').map(Number);
    const [logoW, logoH] = (lineasCol[1] || '0x0').split('x').map(Number);
    const hasVis = Number(lineasCol[2] ?? 1) > 0;
    if (!hasVis) {
      rmSync(destPng, { force: true });
      return {
        ok: false,
        logoInservible: true,
        motivoCodigo: 'logo_vacio',
        motivo: 'imagen completamente transparente',
        width: logoW,
        height: logoH,
        aviso: AVISO_LOGO_INSERVIBLE,
      };
    }
    if (!evaluarDimensionesLogo(logoW, logoH)) {
      rmSync(destPng, { force: true });
      return {
        ok: false,
        logoInservible: true,
        motivoCodigo: 'dimensiones_insuficientes',
        motivo: `dimensiones insuficientes (${logoW}x${logoH} px < 200x64)`,
        width: logoW,
        height: logoH,
        aviso: AVISO_LOGO_INSERVIBLE,
      };
    }
    const chico = Math.max(logoW, logoH) < 512;
    if (chico) {
      log(`⚠️ logo chico (${logoW}x${logoH} px < 512 px): no se escala arriba de su tamaño para evitar pixelado; cargá un logo >= 512 px en domup.app`);
    }
    return { ok: true, width: logoW, height: logoH, color, chico, ruta: destPng };
  } finally {
    rmSync(origPath, { force: true });
  }
}

export async function marcaDelPedido(pedido, raiz, log = console.log) {
  const aqui = join(import.meta.dirname, '..');
  const tienda = pedido.official_store_id ?? pedido.item?.official_store_id ?? 0;
  const es = pedido.esencia || {};
  const sinLogo = Boolean(pedido.sin_logo ?? es.sin_logo ?? pedido.kit?.sin_logo);
  const sinCierre = Boolean(pedido.sin_cierre ?? es.sin_cierre ?? pedido.kit?.sin_cierre);
  const logoUrl = sinLogo ? null : (es.logo_url || pedido.logo_url || null);
  for (const f of [`${pedido.cust_id}-${tienda}.json`, `${pedido.cust_id}.json`]) {
    const ruta = join(aqui, 'marcas', f);
    if (existsSync(ruta) && !sinLogo && !sinCierre) return ruta;
  }
  const dir = join(raiz, '_marcas', `${pedido.cust_id}-${tienda}`);
  const ruta = join(dir, 'marca.json');
  if (existsSync(ruta)) {
    try {
      const prev = JSON.parse(readFileSync(ruta, 'utf8'));
      const mismaUrl = !logoUrl || !prev.logo_url_origen || prev.logo_url_origen === logoUrl;
      if (!prev.logo_inservible && Boolean(prev.sin_logo) === sinLogo && Boolean(prev.sin_cierre) === sinCierre && (sinLogo || prev.caratula?.logo) && mismaUrl) {
        return ruta;
      }
    } catch { /* regenerar marca.json */ }
  }
  mkdirSync(dir, { recursive: true });
  const nombreMarca = es.nombre_marca || pedido.nombre_marca || 'Marca';
  const musicaUrlFirmada = es.musica_url_firmada || pedido.musica_url_firmada || null;
  if (!nombreMarca && !sinCierre) throw new Error('la marca no tiene nombre cargado: no se puede armar el cierre');
  if (!sinLogo && !logoUrl) throw new Error(`la marca «${nombreMarca}» no tiene logo cargado (ni en domup.app ni en ML): el clip lleva el logo`);
  let color = [29, 29, 31];
  const hexEs = /^#[0-9a-fA-F]{6}$/.test(String(es.colores?.primario || '').trim()) ? String(es.colores.primario).trim() : null;
  if (hexEs) color = [1, 3, 5].map((i) => parseInt(hexEs.slice(i, i + 2), 16));
  let logo = null;
  let logoW = 0, logoH = 0, logoChico = false;
  let sinLogoEf = sinLogo;
  let logoInservible = false;
  let motivoInservible = null;
  if (!sinLogo && logoUrl) {
    const resLogo = await prepararLogoMarca({
      logoUrl,
      destPng: join(dir, 'logo.png'),
      origPath: join(dir, 'logo-original'),
      log,
    });
    if (resLogo.ok) {
      logo = resLogo.ruta;
      logoW = resLogo.width;
      logoH = resLogo.height;
      logoChico = resLogo.chico;
      if (!hexEs && Array.isArray(resLogo.color) && resLogo.color.length === 3) {
        color = resLogo.color;
      }
      // la plantilla busca el logo con el nombre de una cuenta (ojo abierto / cerrado): mismo archivo, así no «pestañea»
      for (const n of ['logo-sq-abierto.png', 'logo-sq-cerrado.png']) copyFileSync(logo, join(dir, n));
    } else if (resLogo.logoInservible) {
      sinLogoEf = true;
      logoInservible = true;
      motivoInservible = resLogo.motivo;
      logo = null;
      for (const n of ['logo.png', 'logo-sq-abierto.png', 'logo-sq-cerrado.png']) rmSync(join(dir, n), { force: true });
      log(`⚠️ ${AVISO_LOGO_INSERVIBLE} (${resLogo.motivo}); continúo sin logo`);
    } else {
      for (const n of ['logo.png', 'logo-sq-abierto.png', 'logo-sq-cerrado.png']) rmSync(join(dir, n), { force: true });
      throw new Error(`no se pudo descargar ni preparar el logo de la marca (${resLogo.motivo || resLogo.motivoCodigo})`);
    }
  }
  // música: primero la del kit firmado (clip_kit_montaje), y solo si falta se genera con ElevenLabs
  const musica = join(dir, 'musica.mp3');
  const pedidoMusica = `${es.musica || 'Soft modern instrumental background music, calm and stylish.'} Instrumental only, no vocals, no lyrics, steady soft groove that sits under a voiceover, clean ending.`;
  if (!existsSync(musica)) {
    if (musicaUrlFirmada) {
      const rm = await fetch(musicaUrlFirmada);
      if (!rm.ok) throw new Error(`no se pudo bajar la música del kit (${rm.status})`);
      writeFileSync(musica, Buffer.from(await rm.arrayBuffer()));
    } else {
      const m = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
        method: 'POST', headers: { 'xi-api-key': clave(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: pedidoMusica, music_length_ms: 30000 }),
      });
      if (!m.ok) throw new Error(`música de ElevenLabs ${m.status}: ${(await m.text()).slice(0, 200)}`);
      writeFileSync(musica, Buffer.from(await m.arrayBuffer()));
    }
  }
  const hex = hexEs && sinLogoEf ? hexEs : ('#' + color.map((v) => v.toString(16).padStart(2, '0')).join(''));
  const marca = {
    _nota: `Armada sola el ${new Date().toISOString().slice(0, 10)} con la esencia de ${nombreMarca} (lib/marca-auto.mjs). Se puede reemplazar por una hecha a mano en marcas/${pedido.cust_id}-${tienda}.json.`,
    plantilla: 'montaje/build-vq.mjs',
    sin_logo: sinLogoEf,
    sin_cierre: sinCierre,
    logo_inservible: logoInservible,
    ...(logoInservible ? {
      aviso_logo: AVISO_LOGO_INSERVIBLE,
      motivo_logo_inservible: motivoInservible,
    } : {}),
    ...(logoUrl ? { logo_url_origen: logoUrl } : {}),
    assets: logo ? [join(dir, 'logo-sq-abierto.png'), join(dir, 'logo-sq-cerrado.png')].map((p) => p.replace(/\\/g, '/')) : [],
    musica: musica.replace(/\\/g, '/'),
    musica_pedido: pedidoMusica,
    marca_outro: `TIENDA OFICIAL ${String(nombreMarca).toUpperCase()}`,
    velocidad: 1.13,
    acento: hex,
    ...(logoW && logoH ? { logo_px: [logoW, logoH], logo_chico: logoChico } : {}),
    caratula: { logo: logo ? logo.replace(/\\/g, '/') : null, color },
  };
  writeFileSync(ruta, JSON.stringify(marca, null, 1), 'utf8');
  log(`marca: identidad armada sola para ${nombreMarca} (color ${hex}, ${sinLogoEf ? (logoInservible ? 'sin logo por logo inservible' : 'sin logo') : `logo ${logoW}x${logoH}`}${sinCierre ? ', sin cierre' : ''}, ${musicaUrlFirmada ? 'música del kit' : 'música nueva'}) en ${dir}`);
  return ruta;
}

if (process.argv[1]?.endsWith('marca-auto.mjs')) {
  const args = process.argv.slice(2);
  const flag = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const dirArg = !args[0]?.startsWith('--') ? args[0] : null;
  const pedidoPath = flag('--pedido') || (dirArg ? join(dirArg, 'pedido.json') : null);
  const kitPath = flag('--kit') || (dirArg && existsSync(join(dirArg, 'kit-montaje.json')) ? join(dirArg, 'kit-montaje.json') : null);
  const raizOut = flag('--out') || (pedidoPath ? dirname(pedidoPath) : process.cwd());
  if (!pedidoPath || !existsSync(pedidoPath)) {
    console.error('Uso: node marca-auto.mjs <carpeta_clip> | --pedido <pedido.json> [--kit <kit-montaje.json>] [--out <raiz>]');
    process.exit(2);
  }
  const ped = JSON.parse(readFileSync(pedidoPath, 'utf8'));
  const kit = kitPath && existsSync(kitPath) ? JSON.parse(readFileSync(kitPath, 'utf8')) : null;
  if (kit) {
    ped.esencia = ped.esencia || {};
    if (!ped.esencia.nombre_marca && kit.nombre_marca) ped.esencia.nombre_marca = kit.nombre_marca;
    if (kit.logo_url) ped.esencia.logo_url = kit.logo_url;
    if (kit.musica_url_firmada) ped.esencia.musica_url_firmada = kit.musica_url_firmada;
    if (kit.cierre?.texto && !ped.esencia.cierre) ped.esencia.cierre = kit.cierre.texto;
  }
  marcaDelPedido(ped, raizOut)
    .then((ruta) => console.log(ruta))
    .catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
}
