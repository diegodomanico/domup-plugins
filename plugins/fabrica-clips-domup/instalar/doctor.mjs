// Doctor automático de la fábrica de clips DomUP (CLIPS-C85: T1, T2, T4, T7-T11, T13).
// Verifica e instala solo lo que falta en Windows y Mac, de forma paralela, rápida e idempotente.
// Nunca imprime ni envía llaves (.env.local), cookies ni rutas con nombre de usuario.
// Nunca abre Playwright contra ~/.google-flow-mcp/profile (la sesión de Flow la verifica el MCP flow_status).
import { execFile as execFileCb, execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFile = promisify(execFileCb);
const IS_WIN = process.platform === 'win32';
const IS_MAC = process.platform === 'darwin';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = process.env.CLAUDE_PLUGIN_ROOT || join(SCRIPT_DIR, '..');

const MARKETPLACE_URL = 'https://raw.githubusercontent.com/diegodomanico/domup-plugins/main/.claude-plugin/marketplace.json';
const REQUISITOS_URL = 'https://raw.githubusercontent.com/diegodomanico/domup-plugins/main/plugins/fabrica-clips-domup/requisitos.json';
const MARKETPLACE_SOURCE = { source: 'github', repo: 'diegodomanico/domup-plugins' };

export const PIEZAS_VALIDAS = [
  'ffmpeg', 'python', 'python_libs', 'node', 'hyperframes', 'curl',
  'chrome', 'carpeta', 'env_local', 'elevenlabs', 'autoupdate',
  'version', 'flow_manual',
];

// O1: el caché de entorno listo depende del runtime local, nunca de la clave de usuario ni de versión remota.
export const PIEZAS_ENTORNO_CACHE = [
  'ffmpeg', 'python', 'python_libs', 'node', 'hyperframes', 'curl',
  'chrome', 'carpeta', 'env_local', 'autoupdate', 'flow_manual',
];
export const FALLO_BACKOFF_MS = 24 * 60 * 60 * 1000;

export const GUIA_FLOW_SESION = {
  pieza: 'flow_sesion',
  etiqueta: 'Sesión de Google en Flow',
  verificar_con: 'flow_status',
  abrir_login_con: 'flow_login',
  reportar_con: 'flow_estado_reportar',
  requiere_playwright_en_doctor: false,
  paso_si_falta: 'Si flow_status responde NOT_SIGNED_IN y hay una persona en el chat, llamá flow_login para abrir la ventana visible de Google Flow y dejá que el usuario inicie sesión (sin terminal ni comandos). En una tarea programada, avisá que falta la sesión y frená sin llamar flow_login.',
};

export function leerModeloImagenLocal() {
  try {
    const p = join(homedir(), '.google-flow-mcp', 'modelo-imagen-estado.json');
    if (!existsSync(p)) return null;
    const raw = JSON.parse(readFileSync(p, 'utf8'));
    if (!raw || typeof raw !== 'object') return null;
    const detectados = Array.isArray(raw.models)
      ? raw.models.map((m) => ({
          name: String(m?.name || ''),
          credits: typeof m?.credits === 'number' ? m.credits : null,
          resolutions: Array.isArray(m?.resolutions) ? m.resolutions : [],
          thinking_levels: Array.isArray(m?.thinking_levels) ? m.thinking_levels : [],
        })).filter((m) => m.name)
      : [];
    const recomendado = typeof raw.recommended_free === 'string' ? raw.recommended_free : null;
    const currentDefault = typeof raw.current_default === 'string' ? raw.current_default : null;
    const efectivo = recomendado || currentDefault || null;
    return {
      detectados,
      recomendado,
      current_default: currentDefault,
      efectivo,
      actualizado_at: typeof raw.updated_at === 'string' ? raw.updated_at : null,
    };
  } catch {
    return null;
  }
}

export function esEntornoListoParaCache(piezas) {
  return PIEZAS_ENTORNO_CACHE.every((k) => piezas?.[k] === 'ok');
}

export const ELEVENLABS_CACHE_TTL_MS = 10 * 60 * 1000;

export function leerStatEnvLocal(envFile) {
  try {
    if (!existsSync(envFile)) return null;
    const st = statSync(envFile);
    return {
      mtime_ms: Math.round(st.mtimeMs),
      size: st.size,
    };
  } catch {
    return null;
  }
}

export function envLocalStatCambio(actual, previo) {
  if (!actual && !previo) return false;
  if (!actual || !previo) return true;
  return Number(actual.mtime_ms) !== Number(previo.mtime_ms) || Number(actual.size) !== Number(previo.size);
}

export function evaluarSuscripcionElevenLabsLocal(status, body) {
  if (status >= 200 && status < 300) {
    const tier = String(body?.tier || '').trim().toLowerCase() || 'unknown';
    const count = Number(body?.character_count ?? 0);
    const limit = Number(body?.character_limit ?? 0);
    const tieneLimite = Number.isFinite(limit) && limit > 0;
    const restantes = tieneLimite ? Math.max(0, limit - (Number.isFinite(count) ? count : 0)) : null;

    if (tier === 'free') {
      return {
        estado: 'plan_gratis_sin_voces_pro',
        tier,
        restantes,
        limite: tieneLimite ? limit : null,
        detalle: 'Tu cuenta de ElevenLabs está en plan Free y no habilita voces de biblioteca/Pro vía API. Pasá a plan pago (Starter o Creator) o elegí seguir sin voces (con subtítulos).',
        transitorio: false,
      };
    }

    if (restantes !== null && restantes <= 0) {
      return {
        estado: 'error',
        tier,
        restantes: 0,
        limite: limit,
        detalle: 'Tu clave de ElevenLabs en .env.local tiene 0 caracteres disponibles este mes. Recargá saldo o subí de plan en elevenlabs.io.',
        transitorio: false,
      };
    }

    return {
      estado: 'ok',
      tier,
      restantes,
      limite: tieneLimite ? limit : null,
      detalle: tier !== 'unknown'
        ? `Clave propia ElevenLabs activa (plan ${tier}${restantes !== null ? `, ${restantes} caracteres disponibles` : ''}).`
        : 'Clave propia ElevenLabs activa.',
      transitorio: false,
    };
  }

  if (status === 401 || status === 403) {
    const rawDetail =
      typeof body?.detail?.message === 'string'
        ? body.detail.message
        : typeof body?.detail === 'string'
        ? body.detail
        : typeof body?.message === 'string'
        ? body.message
        : JSON.stringify(body || '');
    const msg = `${String(body?.detail?.status || '')} ${rawDetail}`.toLowerCase();

    if (/music_generation|music_permission|\bmusic\b.*permission|missing_permissions.*music/i.test(msg)) {
      return {
        estado: 'sin_permiso_musica',
        tier: 'unknown',
        restantes: null,
        limite: null,
        detalle: 'Tu API key de ElevenLabs en .env.local no tiene permiso music_generation. Activá el permiso en elevenlabs.io, o seguí usando la música del kit / sin música propia.',
        transitorio: false,
      };
    }

    if (msg.includes('user_read') || msg.includes('missing_permissions')) {
      return {
        estado: 'error',
        tier: 'unknown',
        restantes: null,
        limite: null,
        detalle: 'Tu API key de ElevenLabs en .env.local no tiene permiso user_read para validar plan y saldo. Habilitá user_read y text_to_speech / speech_to_speech en elevenlabs.io.',
        transitorio: false,
      };
    }

    return {
      estado: 'error',
      tier: 'unknown',
      restantes: null,
      limite: null,
      detalle: 'Tu ELEVENLABS_API_KEY en Documentos/Fabrica DomUP/.env.local fue rechazada por ElevenLabs (401/403). Corregila o dejala vacía si tenés voz prestada habilitada.',
      transitorio: false,
    };
  }

  return {
    estado: 'ok',
    tier: 'unknown',
    restantes: null,
    limite: null,
    detalle: `No se pudo verificar ElevenLabs (HTTP ${status}); se conserva la clave cargada.`,
    transitorio: true,
  };
}

export async function validarClaveElevenLabsLocal(elKey, fetchFn = globalThis.fetch) {
  const key = String(elKey || '').trim();
  if (!key) {
    return {
      estado: 'falta',
      tier: 'unknown',
      restantes: null,
      limite: null,
      detalle: 'Falta clave propia en .env.local.',
      transitorio: false,
    };
  }
  try {
    const rEl = await fetchFn('https://api.elevenlabs.io/v1/user/subscription', {
      method: 'GET',
      headers: { 'xi-api-key': key },
      signal: AbortSignal.timeout(4000),
    });
    const body = await rEl.json().catch(() => ({}));
    return evaluarSuscripcionElevenLabsLocal(rEl.status, body);
  } catch {
    return {
      estado: 'ok',
      tier: 'unknown',
      restantes: null,
      limite: null,
      detalle: 'Sin red para validar ElevenLabs; se conserva la clave cargada en .env.local.',
      transitorio: true,
    };
  }
}

export function resolverEstadoElevenLabsLocal({ tieneKeyEnvLocal, domupEstado, cached } = {}) {
  if (tieneKeyEnvLocal) {
    return { estado: 'ok', origen: 'env_local' };
  }
  const modoDomup = String(
    domupEstado?.elevenlabs_modo || domupEstado?.modo || cached?.domup_elevenlabs_modo || '',
  ).trim().toLowerCase();
  const piezaDomup = String(
    domupEstado?.piezas_elevenlabs || domupEstado?.elevenlabs_estado || '',
  ).trim();
  const detalleDomup = typeof domupEstado?.elevenlabs_detalle === 'string' && domupEstado.elevenlabs_detalle.trim()
    ? domupEstado.elevenlabs_detalle.trim()
    : null;
  if (modoDomup === 'puente_domup' || piezaDomup === 'puente_habilitado' || piezaDomup === 'puente_no_habilitado') {
    const estPuente =
      piezaDomup === 'puente_habilitado' || piezaDomup === 'puente_no_habilitado' ? piezaDomup : 'puente_domup';
    return { estado: estPuente, origen: 'puente_domup', ...(detalleDomup ? { detalle: detalleDomup } : {}) };
  }
  const tieneVault =
    modoDomup === 'propia_vault' ||
    modoDomup === 'propia' ||
    domupEstado?.tiene_clave_propia === true ||
    cached?.elevenlabs_vault === true ||
    process.env.CLIPS_ELEVENLABS_VAULT === '1';
  if (tieneVault) {
    const estadoVault = ['ok', 'sin_permiso_musica', 'plan_gratis_sin_voces_pro', 'error'].includes(piezaDomup)
      ? piezaDomup
      : 'ok';
    return { estado: estadoVault, origen: 'vault_domup', ...(detalleDomup ? { detalle: detalleDomup } : {}) };
  }
  return { estado: 'puente_domup', origen: 'puente_domup', ...(detalleDomup ? { detalle: detalleDomup } : {}) };
}

export function enBackoffFallo(fallos, clave, ahoraMs = Date.now(), ttlMs = FALLO_BACKOFF_MS) {
  const iso = fallos?.[clave]?.at;
  if (!iso) return false;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && ahoraMs - ms >= 0 && ahoraMs - ms < ttlMs;
}

export function registrarFalloInstalacion(fallos, clave, motivo, ahoraMs = Date.now()) {
  const base = fallos && typeof fallos === 'object' ? { ...fallos } : {};
  const prev = base[clave] || {};
  base[clave] = {
    at: new Date(ahoraMs).toISOString(),
    intentos: (Number(prev.intentos) || 0) + 1,
    motivo: sanitizarTexto(motivo || 'fallo').slice(0, 180),
  };
  return base;
}

const ETIQUETAS = {
  ffmpeg: 'ffmpeg y ffprobe',
  python: 'Python 3.12 (.venv)',
  python_libs: 'Librerías Python (cv2, PIL, numpy)',
  node: 'Node.js 20+',
  hyperframes: 'HyperFrames',
  curl: 'curl',
  chrome: 'Google Chrome',
  carpeta: 'Carpeta Fabrica DomUP/clips',
  env_local: 'Archivo .env.local',
  elevenlabs: 'Clave de ElevenLabs',
  autoupdate: 'Auto-update marketplace domup',
  version: 'Versión del plugin al día',
  flow_manual: 'Conector domup-flow modo manual',
};

const RE_SECRETO = new RegExp(
  '(eyJ[A-Za-z0-9_-]{6,}\\.[A-Za-z0-9_-]{4,}|eyJ[A-Za-z0-9_-]{12,}|'
  + 'sb_' + 'secret_|' + 'sb_' + 'publishable_|'
  + '(^|[^A-Za-z0-9_])(sk-[A-Za-z0-9_-]{8,}|sk_[A-Za-z0-9_-]{8,}|xi-[A-Za-z0-9_-]{8,})|'
  + 'Bearer\\s+[A-Za-z0-9._-]{16,})',
);
const RE_RUTA_USUARIO = /([A-Za-z]:[/\\]{1,2}Users[/\\]{1,2}[^"\\/\s]+|\/(Users|home)\/[^"/\s]+)/g;

export function sanitizarTexto(txt) {
  return String(txt || '')
    .replace(RE_RUTA_USUARIO, '<usuario>')
    .replace(RE_SECRETO, '<secreto>')
    .trim();
}

export function compararVersion(a, b) {
  const pa = String(a || '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b || '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

export const INSTALACION_TIPO_VALIDOS = ['personal', 'team', 'desconocida'];

const MS_DIA_DOCTOR = 86_400_000;

export function resolverGraciaVersion(req = null, ahoraMs = Date.now()) {
  const diasRaw = req?.dias_gracia != null && Number.isFinite(Number(req.dias_gracia))
    ? Math.max(0, Math.round(Number(req.dias_gracia)))
    : null;
  const bloqueoRawMs = req?.fecha_bloqueo ? Date.parse(req.fecha_bloqueo) : NaN;
  const desdeRawMs = req?.version_minima_desde ? Date.parse(req.version_minima_desde) : NaN;

  let fechaBloqueoMs = null;
  if (Number.isFinite(bloqueoRawMs)) {
    fechaBloqueoMs = bloqueoRawMs;
  } else if (Number.isFinite(desdeRawMs) && diasRaw !== null && diasRaw > 0) {
    fechaBloqueoMs = desdeRawMs + diasRaw * MS_DIA_DOCTOR;
  }

  if (fechaBloqueoMs === null || diasRaw === 0) {
    return {
      dias_gracia: diasRaw,
      fecha_bloqueo: Number.isFinite(bloqueoRawMs) ? new Date(bloqueoRawMs).toISOString() : null,
      en_gracia: false,
      dias_restantes: null,
    };
  }
  const enGracia = ahoraMs < fechaBloqueoMs;
  const diasRestantes = enGracia ? Math.max(1, Math.ceil((fechaBloqueoMs - ahoraMs) / MS_DIA_DOCTOR)) : 0;
  return {
    dias_gracia: diasRaw,
    fecha_bloqueo: new Date(fechaBloqueoMs).toISOString(),
    en_gracia: enGracia,
    dias_restantes: diasRestantes,
  };
}

// Copias del plugin que maneja la propia app: las que baja de la cuenta de Claude (`synced`, `remote-plugins`) y las que
// viven en la carpeta de datos de la app de escritorio. La cuenta puede ser personal o de una organización: ahí llega
// igual lo que agregó la persona y lo que repartió un administrador, así que la ruta no dice de quién es.
// Doc oficial: https://code.claude.com/docs/en/plugins/loading.md («Plugins synced from claude.ai»).
export function esCopiaDeLaApp(pluginRoot = PLUGIN_ROOT) {
  const ruta = String(pluginRoot ?? '').toLowerCase().replace(/\\/g, '/');
  if (/(?:^|\/)(?:synced|\.?remote-plugins)(?:\/|$)/.test(ruta)) return true;
  if (ruta.includes('/.claude/plugins/marketplaces/') || ruta.includes('/.claude/plugins/cache/')) return false;
  return (
    ruta.includes('/appdata/roaming/claude/') ||
    ruta.includes('/localcache/roaming/claude/') || // app instalada desde la tienda de Windows
    ruta.includes('/library/application support/claude/')
  );
}

// Carpeta del sistema donde solo un administrador puede dejar plugins para toda la organización.
// Doc oficial: https://claude.com/docs/third-party/claude-desktop/organization-plugins.md
const RE_CARPETA_ORG = /^(?:[a-z]:)?\/(?:library\/application support\/claude|program files\/claude|etc\/claude-desktop)\/org-plugins(?:\/|$)/;

/**
 * Dice quién actualiza el plugin en esta compu: 'team' (una organización), 'personal' (quien lo instaló) o 'desconocida'.
 * 'team' exige una marca documentada de organización y nunca se afirma por descarte:
 *   - la carpeta de sistema `org-plugins`, o
 *   - el registro del plugin en installed_plugins.json con `scope: "managed"` (configuración administrada).
 * Una copia que maneja la app es 'desconocida': no hay una marca DOCUMENTADA en disco que separe cuenta personal de
 * organización. Sí hay datos sin documentar al lado de esas copias (dentro de `synced`, `manifest.json` y
 * `<plugin>.meta.json` traen el tipo de marketplace y la preferencia de instalación). No se usan hasta comparar qué dicen
 * en una cuenta de organización real y en una personal con el marketplace domup.
 */
export function detectarInstalacionPlugin(opts = {}) {
  const pluginRoot = String(opts.pluginRoot ?? PLUGIN_ROOT ?? '');
  const homeDir = String(opts.homeDir ?? homedir());
  const ruta = pluginRoot.toLowerCase().replace(/\\/g, '/');

  if (RE_CARPETA_ORG.test(ruta)) return 'team';

  let instaladoPorLaPersona = false;
  const installed = leerJsonSeguro(join(homeDir, '.claude', 'plugins', 'installed_plugins.json'));
  const registros = installed?.plugins && typeof installed.plugins === 'object' ? installed.plugins : installed;
  if (registros && typeof registros === 'object') {
    for (const [clave, valor] of Object.entries(registros)) {
      for (const e of Array.isArray(valor) ? valor : [valor]) {
        const id = String(Array.isArray(registros) ? e?.key || e?.name || e?.plugin || '' : clave).toLowerCase();
        if (id !== 'fabrica-clips-domup' && !id.startsWith('fabrica-clips-domup@')) continue;
        const scope = String(e?.scope || '').toLowerCase();
        if (scope === 'managed') return 'team';
        // `@claudeai-…` es una biblioteca de claude.ai: puede ser la de la organización o la de la persona.
        if (['user', 'project', 'local'].includes(scope) && !id.includes('@claudeai-')) instaladoPorLaPersona = true;
      }
    }
  }

  // Puede haber además una instalación propia, pero la que está corriendo es la de la app: no se sabe quién la maneja.
  if (esCopiaDeLaApp(pluginRoot)) return 'desconocida';
  if (instaladoPorLaPersona) return 'personal';

  // Copia bajada de un marketplace agregado en esta compu. El `extraKnownMarketplaces.domup` de settings.json no cuenta
  // como prueba: lo escribe este mismo doctor (asegurarAutoupdate).
  if (/\/\.claude\/plugins\/(?:marketplaces|cache)\/(?!claudeai-)/.test(ruta)) return 'personal';
  return 'desconocida';
}

export const PASOS_QUE_CUESTAN_CREDITOS = new Set([
  'storyboard',
  'animacion',
  'storyboard-flow',
  'animacion-flow',
]);
const VERSION_CACHE_TTL_MS = 15 * 60 * 1000;
const GRACIA_PUBLICADA_MS = 24 * 60 * 60 * 1000;
const LOCK_FONDO_TTL_MS = 15 * 60 * 1000;

export function detectarEntorno({ platform = process.platform, env = process.env } = {}) {
  const esPcLocal = (platform === 'win32' || platform === 'darwin') && env?.CLAUDE_CODE_REMOTE !== 'true';
  return esPcLocal ? 'pc' : 'nube';
}

export function esInstalandoEnFondo(lockFile, ahoraMs = Date.now()) {
  try {
    if (!lockFile || !existsSync(lockFile)) return false;
    const edadMs = ahoraMs - statSync(lockFile).mtimeMs;
    return Number.isFinite(edadMs) && edadMs < LOCK_FONDO_TTL_MS;
  } catch {
    return false;
  }
}

export function armarReporte(res, entorno = 'pc') {
  const out = {};
  const ent = typeof entorno === 'string' && entorno.trim() ? entorno.trim() : null;
  if (ent != null) out.entorno = ent;
  if (res?.plugin_version != null && String(res.plugin_version).trim() !== '') {
    out.plugin_version = String(res.plugin_version).trim();
  }
  if (res?.instalacion_tipo != null && String(res.instalacion_tipo).trim() !== '') {
    out.instalacion_tipo = String(res.instalacion_tipo).trim();
  }
  if (res?.modelo_imagen != null) {
    out.modelo_imagen = res.modelo_imagen;
  }
  if (ent === 'pc' && res?.piezas != null && typeof res.piezas === 'object') {
    out.piezas = res.piezas;
  }
  return out;
}

export function normalizarPasoDoctor(paso) {
  if (typeof paso !== 'string') return null;
  const limpio = paso.trim().toLowerCase().replaceAll('_', '-');
  return limpio || null;
}

export function esPasoQueCuestaCreditos(paso) {
  const p = normalizarPasoDoctor(paso);
  return Boolean(p && PASOS_QUE_CUESTAN_CREDITOS.has(p));
}

export function parsearPublicadaMs(publicada, publicadaAt = null) {
  if (typeof publicadaAt === 'string' && publicadaAt.trim()) {
    const t = Date.parse(publicadaAt.trim());
    if (Number.isFinite(t)) return t;
  }
  if (typeof publicada !== 'string') return null;
  const m = /^1\.(\d{2})(\d{2})(\d{2})\.(\d+)$/.exec(publicada.trim());
  if (!m) return null;
  const yy = 2000 + Number(m[1]);
  const mm = Number(m[2]);
  const dd = Number(m[3]);
  const rawMin = Number(m[4]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  const mins =
    rawMin >= 1440 && rawMin <= 2359 && rawMin % 100 < 60
      ? Math.floor(rawMin / 100) * 60 + (rawMin % 100)
      : rawMin;
  return Date.UTC(yy, mm - 1, dd) + mins * 60_000;
}

// Quién y cómo actualiza: una acción por paso y, aparte, qué hacer si no alcanza. Van iguales en
// domup-mcp/app/api/mcp/clips-textos-actualizar.ts y lib/clipsPaso0Puro.mjs (lo controla scripts/plugins/doctor.test.mjs). Botones y menús verificados el 25-Dic-2026 en la documentación oficial:
//   https://claude.com/docs/plugins/overview  («Manage installed plugins»: Add → Manage marketplaces, Check for updates)
//   https://claude.com/docs/plugins/admin     («Manage synced marketplaces»: Re-sync / Check for updates)
//   https://claude.com/docs/cowork/guide/plugins  («This plugin is required by your organization»)
// 'personal' es una instalación hecha en esa compu: no figura en la lista de marketplaces de la cuenta, así que «Manage
// marketplaces» no le sirve. Se actualiza sola en una sesión local de la pestaña Code: espera hasta 10 minutos después del
// primer mensaje y recién ahí baja, por eso el texto dice 15. Cowork lee los plugins de la cuenta, no los de la compu:
//   https://claude.com/docs/plugins/platform-support  («Claude Code reads them from the machine it runs on»)
//   https://code.claude.com/docs/en/desktop.md  (pestaña Code, entorno Local)
//   https://code.claude.com/docs/en/plugins/loading.md  («When auto-update runs»)
//   https://code.claude.com/docs/en/plugins/troubleshooting.md  («A plugin doesn't update in the desktop app»)
//
// Variantes de una instalación hecha en la compu, según la actualización automática:
//   personal_falta   sin activar: cerrar y reabrir no alcanza, primero la activa este diagnóstico sin --solo-chequeo.
//   personal_recien  este mismo diagnóstico la acaba de activar: se toma al reabrir («After changing auto-update or
//                    settings, quit and reopen the desktop app»). Solo existe acá.
//   personal_error   no baja nada solo («Settings errors stop auto-update»): va directo a DomUP, sin pasos.
export const COMO_ACTUALIZAR = {
  personal: {
    intro: 'Se actualiza desde tu compu:',
    pasos: [
      'En la app de Claude, abrí la pestaña «Code». En Cowork no funciona: no actualiza lo que está instalado en tu compu.',
      'Elegí «Local» (tu compu, no la nube).',
      'Mandá un mensaje.',
      'Dejá la app abierta unos 15 minutos: así la actualización automática baja la versión nueva.',
      'Cerrá Claude por completo (ícono junto al reloj en Windows o Cmd+Q en Mac).',
      'Volvé a abrirlo.',
    ],
    alFinal: [
      'Si sigue la versión vieja, escribile a DomUP y la actualizamos con vos.',
    ],
  },
  personal_falta: {
    intro: 'Se actualiza desde tu compu:',
    pasos: [
      'Decile a Claude «revisá mi fábrica»: así queda activada la actualización automática de tu compu.',
      'Cerrá Claude por completo (ícono junto al reloj en Windows o Cmd+Q en Mac).',
      'Volvé a abrirlo, para que la tome.',
      'En la app de Claude, abrí la pestaña «Code». En Cowork no funciona: no actualiza lo que está instalado en tu compu.',
      'Elegí «Local» (tu compu, no la nube).',
      'Mandá un mensaje.',
      'Dejá la app abierta unos 15 minutos: así la actualización automática baja la versión nueva.',
      'Cerrá Claude por completo otra vez.',
      'Volvé a abrirlo.',
    ],
    alFinal: [
      'Si sigue la versión vieja, escribile a DomUP y la actualizamos con vos.',
    ],
  },
  personal_recien: {
    intro: 'Se actualiza desde tu compu:',
    pasos: [
      'Cerrá Claude por completo (ícono junto al reloj en Windows o Cmd+Q en Mac).',
      'Volvé a abrirlo, para que tome la actualización automática.',
      'En la app de Claude, abrí la pestaña «Code». En Cowork no funciona: no actualiza lo que está instalado en tu compu.',
      'Elegí «Local» (tu compu, no la nube).',
      'Mandá un mensaje.',
      'Dejá la app abierta unos 15 minutos: así la actualización automática baja la versión nueva.',
      'Cerrá Claude por completo otra vez.',
      'Volvé a abrirlo.',
    ],
    alFinal: [
      'Si sigue la versión vieja, escribile a DomUP y la actualizamos con vos.',
    ],
  },
  personal_error: {
    intro: 'La actualización automática de tu compu tiene un error y la versión nueva no va a bajar sola: escribile a DomUP y la actualizamos con vos.',
    pasos: [],
    alFinal: [],
  },
  team: {
    intro: 'Lo actualiza tu organización:',
    pasos: [
      'Pedile al dueño de tu organización en Claude (Owner) que entre a Organization settings → Plugins & skills → Marketplaces.',
      'Que abra «domup» y toque «Re-sync» o «Check for updates» (el que le aparezca).',
      'Cuando te avise que está, cerrá Claude por completo (ícono junto al reloj en Windows o Cmd+Q en Mac).',
      'Volvé a abrirlo.',
    ],
    alFinal: [
      'Si el dueño repartió el plugin por otro lado, que publique ahí la versión nueva.',
      'Si sigue la versión vieja, escribile a DomUP.',
    ],
  },
  desconocida: {
    intro: 'Probá primero esto:',
    pasos: [
      'En la app de Claude, entrá a Plugins (si ves «Personalizar» o «Customize», está ahí adentro).',
      'Tocá Agregar (Add) → «Manage marketplaces» (administrar las tiendas de plugins). Estos carteles pueden aparecerte traducidos.',
      'Buscá «domup» y elegí «Check for updates» (buscar actualizaciones).',
      'Activá también «Sync automatically» (sincronizar solo), para que la próxima llegue sola.',
      'Cerrá Claude por completo (ícono junto al reloj en Windows o Cmd+Q en Mac).',
      'Volvé a abrirlo.',
    ],
    alFinal: [
      'Solo si el menú de «domup» dice «Managed by your administrator» (lo maneja tu administrador), o el plugin dice «This plugin is required by your organization» (tu organización lo exige), lo maneja tu organización. Pedile la actualización a su dueño en Claude (Owner): Organization settings (configuración de la organización) → Plugins & skills → Marketplaces → «domup». Después cerrá y volvé a abrir Claude.',
      'Si «domup» está en Manage marketplaces, es tuya y seguís con la versión vieja después de buscar actualizaciones: en el menú de «domup» tocá Quitar (Remove) y confirmá (al quitarla se quitan también sus plugins; tu elenco está guardado en DomUP y lo de tu compu está en la carpeta «Fabrica DomUP», no la borres), volvé a agregarla desde Agregar (Add) → «Add marketplace» (agregar tienda) con diegodomanico/domup-plugins, instalá fabrica-clips-domup, volvé a instalar también los otros plugins que usabas de esa tienda, volvé a activar Sync automatically, cerrá Claude y abrilo de nuevo; si en tu lista de plugins queda una copia vieja (la de versión más baja), quitala.',
      'Si «domup» no aparece en esa lista, agregala desde Agregar (Add) → «Add marketplace» (agregar tienda) con diegodomanico/domup-plugins, instalá fabrica-clips-domup desde esa tienda, volvé a instalar también los otros plugins que usabas de esa tienda, volvé a activar Sync automatically, si la copia vieja (la de versión más baja) sigue en tu lista de plugins, quitala, y si no la ves ahí, escribile a DomUP; después cerrá Claude y abrilo de nuevo (tu elenco está guardado en DomUP y lo de tu compu está en la carpeta «Fabrica DomUP», no la borres).',
      'Si después de eso sigue la versión vieja, escribile a DomUP.',
    ],
  },
};

/** Texto completo, con los pasos numerados y un renglón por acción. `autoupdate`: 'error', 'falta' o 'recien'. */
export function textoComoActualizar(instalacionTipo, autoupdate = null) {
  const variante = instalacionTipo === 'personal' ? COMO_ACTUALIZAR[`personal_${autoupdate}`] ?? COMO_ACTUALIZAR.personal : null;
  const { intro, pasos, alFinal } = variante ?? (instalacionTipo === 'team' ? COMO_ACTUALIZAR.team : COMO_ACTUALIZAR.desconocida);
  const lista = [intro, ...pasos.map((p, i) => `${i + 1}. ${p}`)].join('\n');
  return [lista, alFinal.join('\n')].filter(Boolean).join('\n\n');
}

export function construirMensajeActualizarPlugin(instalacionTipo, verInfo = null, autoupdate = null) {
  const localVer =
    typeof verInfo?.local_version === 'string' && verInfo.local_version.trim()
      ? verInfo.local_version.trim()
      : typeof verInfo?.plugin_version === 'string' && verInfo.plugin_version.trim()
      ? verInfo.plugin_version.trim()
      : null;
  const pubVer = typeof verInfo?.publicada === 'string' && verInfo.publicada.trim() ? verInfo.publicada.trim() : null;
  const avisoVersion =
    localVer && pubVer && localVer !== pubVer
      ? ` (instalada v${localVer} → publicada v${pubVer})`
      : pubVer
      ? ` (publicada v${pubVer})`
      : '';
  const avisoGracia =
    verInfo?.en_gracia && verInfo?.fecha_bloqueo
      ? ` (período de gracia amarillo: quedan ${verInfo.dias_restantes} día(s) hasta el ${String(verInfo.fecha_bloqueo).slice(0, 10)} antes de frenar)`
      : verInfo?.en_gracia_publicada && typeof verInfo?.horas_restantes_publicada === 'number'
      ? ` (publicada hace < 24 h: se frena en ~${verInfo.horas_restantes_publicada} h si no actualizás)`
      : '';
  return `Hay que actualizar fabrica-clips-domup${avisoVersion}${avisoGracia}.\n${textoComoActualizar(instalacionTipo, autoupdate)}`;
}

// Si el instructivo para actualizar ya salió en otro paso, no se repite entero.
function mensajeFlowManualViejo(yaDijoComoActualizar, instalacionTipo, verInfo, autoupdate) {
  const base = 'El conector domup-flow quedó desactualizado (falta flow_login o parches de modo manual).';
  return yaDijoComoActualizar
    ? `${base} Se arregla con la misma actualización del plugin.`
    : `${base} ${construirMensajeActualizarPlugin(instalacionTipo, verInfo, autoupdate)}`;
}

export function evaluarPuertaVersionPaso({
  paso = null,
  localVersion = null,
  verInfo = null,
  instalacionTipo = null,
  autoupdate = null,
  ahoraMs = Date.now(),
} = {}) {
  const pasoNorm = normalizarPasoDoctor(paso);
  const cuestaCreditos = esPasoQueCuestaCreditos(pasoNorm);
  const redOk = Boolean(verInfo?.red_ok && verInfo?.publicada);
  const atrasContraPublicada = Boolean(
    redOk && localVersion && verInfo?.publicada && compararVersion(localVersion, verInfo.publicada) < 0,
  );
  const debajoMinima = Boolean(
    redOk && localVersion && verInfo?.minima && compararVersion(localVersion, verInfo.minima) < 0,
  );
  const enGraciaMinima = Boolean(debajoMinima && verInfo?.en_gracia);
  const minimaVencida = Boolean(debajoMinima && !enGraciaMinima);

  const pubMs = parsearPublicadaMs(verInfo?.publicada ?? null, verInfo?.publicada_at ?? null);
  const edadPublicadaMs = Number.isFinite(pubMs) && pubMs !== null ? Math.max(0, ahoraMs - pubMs) : null;
  const publicadaSupero24h = Boolean(
    atrasContraPublicada && edadPublicadaMs !== null && edadPublicadaMs >= GRACIA_PUBLICADA_MS,
  );
  const enGraciaPublicada = Boolean(
    atrasContraPublicada && !minimaVencida && !publicadaSupero24h,
  );
  const horasRestantesPublicada =
    enGraciaPublicada && edadPublicadaMs !== null
      ? Math.max(1, Math.ceil((GRACIA_PUBLICADA_MS - edadPublicadaMs) / 3_600_000))
      : null;

  // R1 (revisora) + C1 (Claude): con red caída (redOk === false) nunca frenar.
  // En pasos que cuestan créditos (storyboard/animacion), frenar solo si:
  //   (a) local < minima y venció la gracia de la mínima, o
  //   (b) local < publicada y la publicada tiene >= 24 h.
  const requiereFreno = Boolean(
    cuestaCreditos && redOk && (minimaVencida || publicadaSupero24h),
  );
  const motivoFreno = !requiereFreno
    ? null
    : minimaVencida
    ? 'minima_sin_gracia'
    : 'publicada_mayor_24h';
  const estado =
    atrasContraPublicada || debajoMinima || verInfo?.estado === 'desactualizada'
      ? 'desactualizada'
      : 'ok';
  const verConLocal = {
    ...(verInfo && typeof verInfo === 'object' ? verInfo : {}),
    local_version: localVersion ?? verInfo?.local_version ?? null,
    en_gracia: enGraciaMinima,
    en_gracia_publicada: enGraciaPublicada,
    horas_restantes_publicada: horasRestantesPublicada,
  };
  const baseMsg = estado !== 'ok' ? construirMensajeActualizarPlugin(instalacionTipo, verConLocal, autoupdate) : null;
  const mensaje =
    requiereFreno && baseMsg
      ? `Frenado antes de gastar créditos de Flow en ${pasoNorm}: ${baseMsg}`
      : baseMsg;
  return {
    paso: pasoNorm,
    cuesta_creditos: cuestaCreditos,
    estado,
    red_ok: redOk,
    local_version: localVersion ?? null,
    publicada: verInfo?.publicada ?? null,
    publicada_at: Number.isFinite(pubMs) && pubMs !== null ? new Date(pubMs).toISOString() : null,
    atras_contra_publicada: atrasContraPublicada,
    publicada_supero_24h: publicadaSupero24h,
    en_gracia_publicada: enGraciaPublicada,
    horas_restantes_publicada: horasRestantesPublicada,
    motivo_freno: motivoFreno,
    requiere_freno: requiereFreno,
    frenar: requiereFreno,
    paso_bloqueado: requiereFreno ? pasoNorm : null,
    mensaje,
  };
}

function asegurarPathMac() {
  if (!IS_MAC) return;
  const extras = ['/opt/homebrew/bin', '/opt/homebrew/opt/node@20/bin', '/usr/local/bin'];
  const actual = (process.env.PATH || '').split(':').filter(Boolean);
  const faltan = extras.filter((p) => !actual.includes(p));
  if (faltan.length) {
    process.env.PATH = [...faltan, ...actual].join(':');
  }
}

function expandirVarsWin(raw) {
  return String(raw || '').replace(/%([^%]+)%/g, (_, k) => process.env[k] || process.env[k.toUpperCase()] || `%${k}%`);
}

function resolverDocumentos() {
  if (process.env.CLIPS_DOCS_DIR) return process.env.CLIPS_DOCS_DIR;
  if (!IS_WIN) return join(homedir(), 'Documents');
  if (process.env.DOMUP_SANDBOX === '1') return join(homedir(), 'Documents');
  try {
    const out = execFileSync(
      'reg',
      ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', '/v', 'Personal'],
      { encoding: 'utf8', timeout: 3000, windowsHide: true },
    );
    const m = out.match(/Personal\s+REG_(?:EXPAND_)?SZ\s+([^\r\n]+)/i);
    if (m && m[1]) {
      const p = expandirVarsWin(m[1].trim());
      if (p) return p;
    }
  } catch { /* fallback a USERPROFILE/Documents */ }
  return join(homedir(), 'Documents');
}

function recargarPathWindows() {
  if (!IS_WIN) return;
  const leerClave = (key) => {
    try {
      const out = execFileSync('reg', ['query', key, '/v', 'Path'], { encoding: 'utf8', timeout: 3000, windowsHide: true });
      const m = out.match(/Path\s+REG_(?:EXPAND_)?SZ\s+([^\r\n]+)/i);
      return m?.[1] ? expandirVarsWin(m[1].trim()) : '';
    } catch {
      return '';
    }
  };
  const partes = [
    leerClave('HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment'),
    leerClave('HKCU\\Environment'),
    process.env.PATH || '',
  ]
    .join(';')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  process.env.PATH = [...new Set(partes)].join(';');
}

async function runCmd(bin, args = [], timeout = 6000) {
  if (IS_WIN && /\.(cmd|bat)$/i.test(bin)) {
    return runShellBin(bin, args, timeout);
  }
  try {
    const { stdout, stderr } = await execFile(bin, args, {
      encoding: 'utf8',
      timeout,
      maxBuffer: 10 * 1024 * 1024,
      windowsHide: true,
    });
    return { ok: true, stdout: String(stdout || ''), stderr: String(stderr || '') };
  } catch (e) {
    return {
      ok: false,
      code: e?.code ?? 1,
      stdout: String(e?.stdout || ''),
      stderr: String(e?.stderr || e?.message || ''),
    };
  }
}

async function runShellBin(cmd, args = [], timeout = 6000) {
  if (IS_WIN) {
    // En Windows comandos como hyperframes.cmd o npm.cmd requieren shell sin array de args (evita DEP0190 en Node 24+)
    const line = [cmd, ...args].map((a) => (/[\s"&|<>^()]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a)).join(' ');
    try {
      const { stdout, stderr } = await execFile(line, [], {
        encoding: 'utf8',
        timeout,
        windowsHide: true,
        shell: true,
      });
      return { ok: true, stdout: String(stdout || ''), stderr: String(stderr || '') };
    } catch (e) {
      return { ok: false, stdout: String(e?.stdout || ''), stderr: String(e?.stderr || e?.message || '') };
    }
  }
  return runCmd(cmd, args, timeout);
}

function leerJsonSeguro(ruta) {
  try {
    if (!existsSync(ruta)) return null;
    return JSON.parse(readFileSync(ruta, 'utf8'));
  } catch {
    return null;
  }
}

function leerEnvLocal(envFile) {
  if (!existsSync(envFile)) return {};
  const out = {};
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^"|"$/g, '').trim();
  }
  return out;
}

function asegurarEnvLocal(workDir, clipsDir, envFile) {
  mkdirSync(clipsDir, { recursive: true });
  const prev = leerEnvLocal(envFile);
  const lines = [
    `CLIPS_RAIZ=${clipsDir.replace(/\\/g, '/')}`,
    `CLIPS_ENV_LOCAL=${envFile.replace(/\\/g, '/')}`,
    `ELEVENLABS_API_KEY=${prev.ELEVENLABS_API_KEY || ''}`,
  ];
  for (const [k, v] of Object.entries(prev)) {
    if (k !== 'CLIPS_RAIZ' && k !== 'CLIPS_ENV_LOCAL' && k !== 'ELEVENLABS_API_KEY') {
      lines.push(`${k}=${v}`);
    }
  }
  writeFileSync(envFile, lines.join('\n') + '\n', 'utf8');
  return Boolean(prev.ELEVENLABS_API_KEY);
}

export function asegurarAutoupdate({ aplicar, instalacionTipo = 'desconocida', homeDir = homedir(), pluginRoot = PLUGIN_ROOT }) {
  // El auto-update de ~/.claude/settings.json solo rige para marketplaces agregados en esta compu: no toca lo que maneja
  // una organización ni la copia que baja la app desde la cuenta.
  if (instalacionTipo === 'team' || esCopiaDeLaApp(pluginRoot)) {
    return 'ok';
  }
  const dir = join(homeDir, '.claude');
  const archivo = join(dir, 'settings.json');
  if (!existsSync(archivo)) {
    if (!aplicar) return 'falta';
    mkdirSync(dir, { recursive: true });
    writeFileSync(archivo, JSON.stringify({ extraKnownMarketplaces: { domup: { source: MARKETPLACE_SOURCE, autoUpdate: true } } }, null, 2) + '\n');
    return 'ok';
  }
  const texto = readFileSync(archivo, 'utf8');
  let cfg = {};
  if (texto.trim()) {
    try { cfg = JSON.parse(texto); } catch { return 'error'; }
  }
  if (typeof cfg !== 'object' || cfg === null || Array.isArray(cfg)) cfg = {};
  const extra = cfg.extraKnownMarketplaces && typeof cfg.extraKnownMarketplaces === 'object' && !Array.isArray(cfg.extraKnownMarketplaces)
    ? cfg.extraKnownMarketplaces : {};
  const actual = extra.domup && typeof extra.domup === 'object' ? extra.domup : {};
  if (actual.autoUpdate === true && actual.source) return 'ok';
  if (!aplicar) return 'falta';
  if (!existsSync(archivo + '.antes-fabrica')) copyFileSync(archivo, archivo + '.antes-fabrica');
  extra.domup = { ...actual, source: actual.source ?? MARKETPLACE_SOURCE, autoUpdate: true };
  cfg.extraKnownMarketplaces = extra;
  writeFileSync(archivo, JSON.stringify(cfg, null, 2) + '\n');
  return 'ok';
}

function encontrarChrome(platform = process.platform, opts = {}) {
  if (opts?.sinChrome || process.env.CLIPS_DOCTOR_SIN_CHROME === '1') {
    return null;
  }
  if (typeof opts?.chromeBin === 'string') {
    return opts.chromeBin && existsSync(opts.chromeBin) ? opts.chromeBin : null;
  }
  if (process.env.FLOW_CHROME_PATH && existsSync(process.env.FLOW_CHROME_PATH)) {
    return process.env.FLOW_CHROME_PATH;
  }
  const cands = platform === 'win32'
    ? [
        join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        join(process.env.LocalAppData || join(homedir(), 'AppData', 'Local'), 'Google', 'Chrome', 'Application', 'chrome.exe'),
      ]
    : platform === 'darwin'
    ? [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        join(homedir(), 'Applications', 'Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome'),
      ]
    : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'];
  return cands.find((p) => existsSync(p)) || null;
}

async function probarPythonReal(cmd, extraArgs = []) {
  const probe = 'import sys; print("WINDOWSAPPS" if "WindowsApps" in sys.executable else f"{sys.version_info[0]}.{sys.version_info[1]}|{sys.executable}")';
  const r = await runCmd(cmd, [...extraArgs, '-c', probe], 5000);
  if (!r.ok) return null;
  const line = r.stdout.trim().split(/\r?\n/)[0] || '';
  if (!line || line === 'WINDOWSAPPS' || line.includes('WindowsApps')) return null;
  const [ver, exe] = line.split('|');
  const [maj, min] = (ver || '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  if (maj < 3 || (maj === 3 && min < 10)) return null;
  return { cmd, extraArgs, version: ver, exe, es312Plus: maj > 3 || min >= 12 };
}

async function buscarPythonBase() {
  const cands = IS_WIN
    ? [
        [join(process.env.LocalAppData || join(homedir(), 'AppData', 'Local'), 'Programs', 'Python', 'Python312', 'python.exe'), []],
        [join(process.env.ProgramFiles || 'C:\\Program Files', 'Python312', 'python.exe'), []],
        ['py', ['-3.12']],
        ['py', ['-3']],
        ['python', []],
      ]
    : [
        ['/opt/homebrew/opt/python@3.12/libexec/bin/python3', []],
        ['/opt/homebrew/bin/python3.12', []],
        ['/usr/local/bin/python3.12', []],
        ['python3.12', []],
        ['python3', []],
      ];
  const resultados = await Promise.all(
    cands.map(async ([bin, args]) => {
      if (bin.includes('/') || bin.includes('\\')) {
        if (!existsSync(bin)) return null;
      }
      return probarPythonReal(bin, args);
    }),
  );
  const validos = resultados.filter(Boolean);
  return validos.find((x) => x.es312Plus) || validos[0] || null;
}

async function chequearFfmpeg() {
  const [a, b] = await Promise.all([runCmd('ffmpeg', ['-version']), runCmd('ffprobe', ['-version'])]);
  return a.ok && b.ok ? 'ok' : 'falta';
}

async function chequearNode() {
  const maj = Number.parseInt(process.versions.node.split('.')[0], 10) || 0;
  if (maj >= 20) return 'ok';
  const r = await runCmd('node', ['-v']);
  const m = r.stdout.trim().match(/^v?(\d+)/);
  return m && Number.parseInt(m[1], 10) >= 20 ? 'ok' : 'falta';
}

async function chequearHyperframes() {
  const r = await runShellBin('hyperframes', ['--version'], 6000);
  return r.ok ? 'ok' : 'falta';
}

async function chequearCurl() {
  const r = await runCmd(IS_WIN ? 'curl.exe' : 'curl', ['--version'], 4000);
  return r.ok ? 'ok' : 'falta';
}

async function chequearPythonYVenv(venvPy) {
  if (existsSync(venvPy)) {
    const [verRes, libsRes] = await Promise.all([
      probarPythonReal(venvPy),
      runCmd(venvPy, ['-c', 'import cv2, PIL, numpy'], 6000),
    ]);
    if (verRes) {
      return {
        python: 'ok',
        python_libs: libsRes.ok ? 'ok' : 'falta',
        base: verRes,
        tieneVenv: true,
      };
    }
  }
  const base = await buscarPythonBase();
  return {
    python: base ? 'ok' : 'falta',
    python_libs: 'falta',
    base,
    tieneVenv: false,
  };
}

export function chequearFlowManual(pluginVersion) {
  const req = leerJsonSeguro(join(PLUGIN_ROOT, 'requisitos.json'));
  const cands = [
    join(PLUGIN_ROOT, 'vendor', 'google-flow-mcp', 'dist', 'index.js'),
    join(PLUGIN_ROOT, '..', 'vendor', 'google-flow-mcp', 'dist', 'index.js'),
  ];
  const bundle = cands.find((p) => existsSync(p));
  if (!bundle) return 'falta';
  const contenido = readFileSync(bundle, 'utf8');
  const tieneParche =
    contenido.includes('ensureManualLayout') &&
    contenido.includes('flow_doctor') &&
    contenido.includes('flow_login');
  if (!tieneParche) return 'desactualizada';
  if (req?.version_minima && pluginVersion && compararVersion(pluginVersion, req.version_minima) < 0) {
    return 'desactualizada';
  }
  return 'ok';
}

export async function chequearVersionRemota(
  localVersion,
  ahoraMs = Date.now(),
  fetchFn = globalThis.fetch,
  opts = {},
) {
  const fetchJson = async (url) => {
    try {
      const r = await fetchFn(url, { signal: AbortSignal.timeout(3500), cache: 'no-store' });
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    }
  };
  const [mk, reqRemote] = await Promise.all([fetchJson(MARKETPLACE_URL), fetchJson(REQUISITOS_URL)]);
  const mkPlugin = (Array.isArray(mk?.plugins) ? mk.plugins : []).find((p) => p?.name === 'fabrica-clips-domup') ?? null;
  const pub = mkPlugin?.version ?? null;
  const reqLocal = leerJsonSeguro(join(PLUGIN_ROOT, 'requisitos.json'));
  const reqEfe = reqRemote && typeof reqRemote === 'object' ? reqRemote : reqLocal;
  const minima = (typeof reqEfe?.version_minima === 'string' && reqEfe.version_minima.trim())
    || (typeof reqLocal?.version_minima === 'string' && reqLocal.version_minima.trim())
    || null;
  const publicada = typeof pub === 'string' && pub.trim() ? pub.trim() : null;
  const publicadaAtRaw =
    mkPlugin?.publicada_at ?? mkPlugin?.published_at ?? mkPlugin?.updated_at ?? mk?.publicada_at ?? mk?.updated_at ?? null;
  const pubMs = parsearPublicadaMs(publicada, publicadaAtRaw);
  const publicadaAt = Number.isFinite(pubMs) && pubMs !== null ? new Date(pubMs).toISOString() : null;
  const redOk = Boolean(publicada);
  const gracia = resolverGraciaVersion(reqEfe || reqLocal, ahoraMs);
  let estado = 'ok';
  if (redOk && localVersion && publicada && compararVersion(localVersion, publicada) < 0) {
    estado = 'desactualizada';
  } else if (localVersion && minima && compararVersion(localVersion, minima) < 0) {
    estado = 'desactualizada';
  }
  const baseVer = {
    estado,
    local_version: localVersion ?? null,
    publicada,
    publicada_at: publicadaAt,
    minima,
    motivo: typeof reqEfe?.motivo === 'string' ? reqEfe.motivo : null,
    dias_gracia: gracia.dias_gracia,
    fecha_bloqueo: gracia.fecha_bloqueo,
    en_gracia: Boolean(localVersion && minima && compararVersion(localVersion, minima) < 0 && gracia.en_gracia),
    dias_restantes: gracia.dias_restantes,
    red_ok: redOk,
  };
  const puerta = evaluarPuertaVersionPaso({
    paso: opts?.paso ?? null,
    localVersion,
    verInfo: baseVer,
    instalacionTipo: opts?.instalacionTipo ?? null,
    ahoraMs,
  });
  return {
    ...baseVer,
    publicada_supero_24h: puerta.publicada_supero_24h,
    en_gracia_publicada: puerta.en_gracia_publicada,
    horas_restantes_publicada: puerta.horas_restantes_publicada,
    motivo_freno: puerta.motivo_freno,
    requiere_freno: puerta.requiere_freno,
    frenar: puerta.frenar,
    paso_bloqueado: puerta.paso_bloqueado,
  };
}

async function instalarWinget(id, etiqueta, pasosUsuario) {
  const wCheck = await runCmd('winget', ['--version'], 4000);
  if (!wCheck.ok) {
    const motivo = `No encontré winget para instalar ${etiqueta}. Abrí el instalador instalar-fabrica.cmd o instalá ${etiqueta} manualmente.`;
    pasosUsuario.push(motivo);
    return { ok: false, motivo };
  }
  const r = await runCmd(
    'winget',
    ['install', '--id', id, '-e', '--scope', 'user', '--accept-package-agreements', '--accept-source-agreements'],
    180000,
  );
  if (r.ok) return { ok: true, motivo: '' };
  const combined = `${r.stdout}\n${r.stderr}`;
  let motivo;
  if (/elevation|administrator|UAC|0x80070005|Access is denied|permiso/i.test(combined)) {
    motivo = `Windows pidió permiso de administrador (UAC) para instalar ${etiqueta}. Aceptá la ventana de permiso o ejecutá instalar-fabrica.cmd.`;
  } else {
    motivo = `No pude instalar ${etiqueta} solo con winget (${sanitizarTexto(combined).slice(0, 140)}). Ejecutá instalar-fabrica.cmd.`;
  }
  pasosUsuario.push(motivo);
  return { ok: false, motivo };
}

async function instalarBrew(formula, { cask = false, etiqueta, pasosUsuario }) {
  const bCheck = await runCmd('brew', ['--version'], 5000);
  if (!bCheck.ok) {
    const motivo = `Falta Homebrew para instalar ${etiqueta}. Hacé doble clic en instalar-fabrica.command (pide la contraseña de tu Mac una sola vez).`;
    pasosUsuario.push(motivo);
    return { ok: false, motivo };
  }
  const args = cask ? ['install', '--cask', formula] : ['install', formula];
  const r = await runCmd('brew', args, 240000);
  if (!r.ok) {
    const motivo = `No pude instalar ${etiqueta} con Homebrew. Ejecutá instalar-fabrica.command.`;
    pasosUsuario.push(motivo);
    return { ok: false, motivo };
  }
  if (formula === 'node@20') {
    await runCmd('brew', ['link', '--overwrite', '--force', 'node@20'], 15000);
  }
  return { ok: true, motivo: '' };
}

function lanzarInstaladorEnFondo(workDir, lockFile) {
  try {
    if (existsSync(lockFile) && Date.now() - statSync(lockFile).mtimeMs < 15 * 60 * 1000) {
      return false;
    }
    mkdirSync(workDir, { recursive: true });
    writeFileSync(lockFile, new Date().toISOString(), 'utf8');
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--fondo'], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
    return true;
  } catch {
  return false;
  }
}

export function filtrarPiezasInstalables({
  pesadasFaltantes = [],
  piezas = {},
  pyInfo = null,
  fallosInstalacion = {},
  ahoraMs = Date.now(),
  forzar = false,
  platform = process.platform,
} = {}) {
  const tieneInstaladorSo = platform === 'win32' || platform === 'darwin';
  const sinBackoff = (clave) => Boolean(forzar) || !enBackoffFallo(fallosInstalacion, clave, ahoraMs);
  const puedeInstalarBase = (clave) => tieneInstaladorSo && sinBackoff(clave);

  const instalables = [];
  const requierenPersona = [];

  for (const k of pesadasFaltantes) {
    let ok = false;
    if (k === 'hyperframes') {
      const nodeDisponible = piezas?.node === 'ok' || puedeInstalarBase('node');
      ok = nodeDisponible && sinBackoff('hyperframes');
    } else if (k === 'python_libs') {
      const pythonDisponible =
        Boolean(pyInfo?.tieneVenv) ||
        (Boolean(pyInfo?.base) && sinBackoff('python_venv')) ||
        (piezas?.python === 'ok' && sinBackoff('python_venv')) ||
        (puedeInstalarBase('python') && sinBackoff('python_venv'));
      ok = pythonDisponible && sinBackoff('python_libs');
    } else {
      ok = puedeInstalarBase(k);
    }
    if (ok) instalables.push(k);
    else requierenPersona.push(k);
  }

  return { instalables, requierenPersona };
}

export async function esperarLockFondoSiVigente(lockFile, opts = {}) {
  if (!lockFile) return { espero: false, iteraciones: 0 };
  const pollMs = typeof opts.pollMs === 'number' && opts.pollMs >= 0 ? opts.pollMs : 1000;
  const maxWaitMs = typeof opts.maxWaitMs === 'number' && opts.maxWaitMs >= 0 ? opts.maxWaitMs : LOCK_FONDO_TTL_MS;
  const esperarFn = typeof opts.esperarFn === 'function' ? opts.esperarFn : (ms) => new Promise((r) => setTimeout(r, ms));
  const stderrWrite = typeof opts.stderrWrite === 'function' ? opts.stderrWrite : (s) => process.stderr.write(s);
  const inicio = Date.now();
  let iteraciones = 0;
  let waited = 0;
  while (esInstalandoEnFondo(lockFile, Date.now())) {
    if (waited >= maxWaitMs || Date.now() - inicio >= maxWaitMs) break;
    if (iteraciones === 0) {
      stderrWrite('hay una instalación en curso, espero a que termine\n');
    }
    iteraciones++;
    await esperarFn(pollMs);
    waited += Math.max(pollMs, 1);
  }
  return { espero: iteraciones > 0, iteraciones };
}

export async function ejecutarDoctor(opts = {}) {
  const t0 = Date.now();
  const ahoraMs = Date.now();
  const targetPlatform = opts.platform ?? process.platform;
  asegurarPathMac();

  const soloChequeo = Boolean(opts.soloChequeo);
  const forzar = Boolean(opts.forzar);
  const hookMode = Boolean(opts.hook);
  const rapidoMode = Boolean(opts.rapido || hookMode);
  const medirMode = Boolean(opts.medir);
  const fondoMode = Boolean(opts.fondo);
  const paso = normalizarPasoDoctor(opts.paso);

  const pluginJson = leerJsonSeguro(join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json')) || {};
  const pluginVersion = typeof pluginJson.version === 'string' ? pluginJson.version : '0.0.0';

  const docsDir = resolverDocumentos();
  const workDir = join(docsDir, 'Fabrica DomUP');
  const clipsDir = join(workDir, 'clips');
  const venvDir = join(workDir, '.venv');
  const venvPy = IS_WIN ? join(venvDir, 'Scripts', 'python.exe') : join(venvDir, 'bin', 'python');
  const envFile = join(workDir, '.env.local');
  const cacheFile = join(workDir, '.doctor-estado.json');
  const domupEstadoFile = join(workDir, '.domup-estado.json');
  const lockFondo = join(workDir, '.doctor-fondo.lock');

  // P3 + Q4 (CLIPS-C192): el modo completo espera si hay una instalación --fondo vigente para no instalar dos veces en paralelo.
  if (!soloChequeo && !rapidoMode && !fondoMode && !forzar) {
    await esperarLockFondoSiVigente(lockFondo, {
      pollMs: opts.lockPollMs,
      maxWaitMs: opts.lockWaitMaxMs,
      esperarFn: opts.esperarFn,
      stderrWrite: opts.stderrWrite,
    });
  }

  const cached = leerJsonSeguro(cacheFile);
  const domupEstado = opts.domupEstado ?? leerJsonSeguro(domupEstadoFile);
  const fetchFn = opts.fetchFn ?? globalThis.fetch;
  const marketplaceFetchFn = opts.fetchMarketplaceFn ?? opts.fetchFn ?? globalThis.fetch;
  const instalacionTipo = opts.instalacionTipo ?? detectarInstalacionPlugin();
  let fallosInstalacion =
    cached?.fallos_instalacion && typeof cached.fallos_instalacion === 'object' ? { ...cached.fallos_instalacion } : {};

  // O1: En modo rápido/hook, si el caché de entorno de la misma versión está listo, no repetimos chequeos/instalaciones pesadas
  // (independiente de si falta ELEVENLABS_API_KEY o si hay una versión más nueva remota).
  // CLIPS-C141 (O4): revalida ElevenLabs sin gasto si cambió mtime/tamaño de .env.local o venció el TTL corto.
  // CLIPS-C152 R1 (T2) + CLIPS-C192 (O3, P2): --medir saltea el caché rápido y re-mide herramientas en vivo.
  if (
    rapidoMode &&
    !forzar &&
    !medirMode &&
    cached &&
    cached.plugin_version === pluginVersion &&
    (cached.entorno_listo === true || esEntornoListoParaCache(cached.piezas))
  ) {
    let carpeta = existsSync(clipsDir) ? 'ok' : 'falta';
    let envLocal = existsSync(envFile) ? 'ok' : 'falta';
    let envVars = leerEnvLocal(envFile);
    let elKey = String(envVars.ELEVENLABS_API_KEY || '').trim();
    let tieneKeyEnv = Boolean(elKey);
    let autoupdate = asegurarAutoupdate({ aplicar: false, instalacionTipo });
    if (!soloChequeo && (carpeta !== 'ok' || envLocal !== 'ok')) {
      tieneKeyEnv = asegurarEnvLocal(workDir, clipsDir, envFile);
      carpeta = existsSync(clipsDir) ? 'ok' : 'falta';
      envLocal = existsSync(envFile) ? 'ok' : 'falta';
      envVars = leerEnvLocal(envFile);
      elKey = String(envVars.ELEVENLABS_API_KEY || '').trim();
    }
    const envStat = leerStatEnvLocal(envFile);
    let elLocal = resolverEstadoElevenLabsLocal({ tieneKeyEnvLocal: tieneKeyEnv, domupEstado, cached });
    let elevenlabs = elLocal.estado;
    let elevenlabsDetalle = elLocal.detalle ?? cached.elevenlabs_detalle ?? null;
    let elevenlabsTier = cached.elevenlabs_tier ?? null;
    let elevenlabsRestantes = cached.elevenlabs_restantes ?? null;
    let elevenlabsCheckedAt = cached.elevenlabs_checked_at ?? null;
    let cacheActualizado = false;

    if (tieneKeyEnv && elLocal.origen === 'env_local') {
      const checkedMs = elevenlabsCheckedAt ? Date.parse(elevenlabsCheckedAt) : NaN;
      const ttlVencido = !Number.isFinite(checkedMs) || ahoraMs - checkedMs >= ELEVENLABS_CACHE_TTL_MS;
      const statCambio = envLocalStatCambio(envStat, cached.env_local_stat);
      const estadoPrevio = cached.piezas?.elevenlabs;
      const necesitaRevalidar =
        !soloChequeo &&
        (statCambio || ttlVencido || !['ok', 'sin_permiso_musica', 'plan_gratis_sin_voces_pro', 'error'].includes(estadoPrevio));
      if (necesitaRevalidar) {
        const valEl = await validarClaveElevenLabsLocal(elKey, fetchFn);
        elevenlabs = valEl.estado;
        elevenlabsDetalle = valEl.detalle;
        elevenlabsTier = valEl.tier;
        elevenlabsRestantes = valEl.restantes;
        if (!valEl.transitorio) {
          elevenlabsCheckedAt = new Date(ahoraMs).toISOString();
          cacheActualizado = true;
        } else if (['error', 'plan_gratis_sin_voces_pro', 'sin_permiso_musica'].includes(estadoPrevio) && !statCambio) {
          // Sin respuesta de ElevenLabs no se pisa un estado malo que ya estaba confirmado para esta misma clave.
          elevenlabs = estadoPrevio;
          elevenlabsDetalle = cached.elevenlabs_detalle ?? elevenlabsDetalle;
          elevenlabsTier = cached.elevenlabs_tier ?? null;
          elevenlabsRestantes = cached.elevenlabs_restantes ?? null;
        }
      } else if (['ok', 'sin_permiso_musica', 'plan_gratis_sin_voces_pro', 'error'].includes(estadoPrevio)) {
        elevenlabs = estadoPrevio;
      }
    }

    let autoupdateParaTexto = autoupdate;
    if (!soloChequeo && autoupdate !== 'ok') {
      autoupdate = asegurarAutoupdate({ aplicar: true, instalacionTipo });
      autoupdateParaTexto = autoupdate === 'ok' ? 'recien' : autoupdate;
    }
    let versionEstado = cached.piezas?.version ?? 'ok';
    let versionPublicada = cached.publicada ?? null;
    let versionMinima = cached.minima ?? null;
    let versionRedOk = Boolean(cached.red_ok);
    let versionCheckedAt = cached.version_checked_at ?? null;
    let verRemotaHook = null;
    const versionCheckedMs = versionCheckedAt ? Date.parse(versionCheckedAt) : NaN;
    const versionTtlVencido = !Number.isFinite(versionCheckedMs) || ahoraMs - versionCheckedMs >= VERSION_CACHE_TTL_MS;
    const puedeConsultarRemoto = process.env.DOMUP_SANDBOX !== '1' || Boolean(opts.fetchMarketplaceFn);
    const debeChequearVersionEnHook =
      puedeConsultarRemoto &&
      (Boolean(paso) || (!soloChequeo && (Boolean(opts.fetchMarketplaceFn) || versionTtlVencido)));
    if (debeChequearVersionEnHook) {
      verRemotaHook = await chequearVersionRemota(pluginVersion, ahoraMs, opts.fetchMarketplaceFn ?? fetchFn, {
        paso,
        instalacionTipo,
      });
      versionRedOk = verRemotaHook.red_ok;
      if (verRemotaHook.red_ok) {
        versionEstado = verRemotaHook.estado;
        versionPublicada = verRemotaHook.publicada;
        versionMinima = verRemotaHook.minima;
        versionCheckedAt = new Date(ahoraMs).toISOString();
        cacheActualizado = true;
      }
    }
    const verInfoHook = verRemotaHook ?? {
      estado: versionEstado,
      local_version: pluginVersion,
      publicada: versionPublicada,
      minima: versionMinima,
      dias_gracia: cached.dias_gracia ?? null,
      fecha_bloqueo: cached.fecha_bloqueo ?? null,
      en_gracia: Boolean(cached.en_gracia),
      dias_restantes: cached.dias_restantes ?? null,
      red_ok: versionRedOk,
    };
    const piezas = { ...(cached.piezas || {}), carpeta, env_local: envLocal, elevenlabs, autoupdate, version: versionEstado };
    const puertaHook = evaluarPuertaVersionPaso({
      paso,
      localVersion: pluginVersion,
      verInfo: verInfoHook,
      instalacionTipo,
      autoupdate: autoupdateParaTexto,
      ahoraMs,
    });
    const pasosUsuario = [];
    if (['error', 'plan_gratis_sin_voces_pro', 'sin_permiso_musica', 'puente_no_habilitado'].includes(piezas.elevenlabs)) {
      pasosUsuario.push(
        elevenlabsDetalle ||
          'Tu ELEVENLABS_API_KEY en Documentos/Fabrica DomUP/.env.local fue rechazada por ElevenLabs (corregila o dejala vacía solo si DomUP te habilitó la voz prestada; si no, cargá tu clave de ElevenLabs).',
      );
    }
    if (puertaHook.requiere_freno && puertaHook.mensaje) {
      pasosUsuario.unshift(puertaHook.mensaje);
    } else if (piezas.version !== 'ok') {
      pasosUsuario.push(construirMensajeActualizarPlugin(instalacionTipo, verInfoHook, autoupdateParaTexto));
    }
    if (piezas.flow_manual !== 'ok') {
      pasosUsuario.push(mensajeFlowManualViejo(puertaHook.requiere_freno || piezas.version !== 'ok', instalacionTipo, verInfoHook, autoupdateParaTexto));
    }
    const faltantes = Object.entries(piezas)
      .filter(([, est]) => est !== 'ok' && est !== 'puente_domup' && est !== 'puente_habilitado')
      .map(([k, est]) => ({ pieza: k, etiqueta: ETIQUETAS[k] || k, estado: est }));
    const modeloImagenLocal = leerModeloImagenLocal();
    const resCache = {
      ...cached,
      plugin_version: pluginVersion,
      instalacion_tipo: instalacionTipo,
      publicada: versionPublicada,
      minima: versionMinima,
      red_ok: versionRedOk,
      requiere_freno: puertaHook.requiere_freno,
      frenar: puertaHook.frenar,
      paso: puertaHook.paso,
      paso_bloqueado: puertaHook.paso_bloqueado,
      version_checked_at: versionCheckedAt,
      entorno_listo: esEntornoListoParaCache(piezas),
      listo: faltantes.length === 0,
      piezas,
      flow_sesion: GUIA_FLOW_SESION,
      modelo_imagen: modeloImagenLocal ?? cached.modelo_imagen ?? null,
      elevenlabs_origen: elLocal.origen,
      elevenlabs_vault: elLocal.origen === 'vault_domup',
      elevenlabs_detalle: elevenlabsDetalle,
      elevenlabs_tier: elevenlabsTier,
      elevenlabs_restantes: elevenlabsRestantes,
      elevenlabs_checked_at: elevenlabsCheckedAt,
      env_local_stat: envStat,
      faltantes,
      pasos_usuario: [...new Set(pasosUsuario)].map(sanitizarTexto),
      desde_cache: true,
      duracion_ms: Date.now() - t0,
    };
    if (cacheActualizado && !soloChequeo && !(rapidoMode && esInstalandoEnFondo(lockFondo, Date.now()))) {
      try {
        writeFileSync(cacheFile, JSON.stringify({ ...resCache, desde_cache: false }, null, 2) + '\n', 'utf8');
      } catch { /* ignore */ }
    }
    return resCache;
  }

  // 1. Chequeos locales + versión remota EN PARALELO
  const [ffmpeg, node, hyperframes, curl, pyInfo, verInfo] = await Promise.all([
    chequearFfmpeg(),
    chequearNode(),
    chequearHyperframes(),
    chequearCurl(),
    chequearPythonYVenv(venvPy),
    chequearVersionRemota(pluginVersion, ahoraMs, marketplaceFetchFn, { paso, instalacionTipo }),
  ]);

  const chromeBin = encontrarChrome(targetPlatform, opts);
  let chrome = chromeBin ? 'ok' : 'falta';
  let carpeta = existsSync(clipsDir) ? 'ok' : 'falta';
  let envLocal = existsSync(envFile) ? 'ok' : 'falta';
  let tieneKeyEnv = Boolean(leerEnvLocal(envFile).ELEVENLABS_API_KEY);
  let elLocal = resolverEstadoElevenLabsLocal({ tieneKeyEnvLocal: tieneKeyEnv, domupEstado, cached });
  let elevenlabs = elLocal.estado;
  let autoupdate = asegurarAutoupdate({ aplicar: false, instalacionTipo });
  const flowManual = chequearFlowManual(pluginVersion);

  const piezas = {
    ffmpeg,
    python: pyInfo.python,
    python_libs: pyInfo.python_libs,
    node,
    hyperframes,
    curl,
    chrome,
    carpeta,
    env_local: envLocal,
    elevenlabs,
    autoupdate,
    version: verInfo.estado,
    flow_manual: flowManual,
  };

  for (const k of ['ffmpeg', 'python', 'python_libs', 'node', 'hyperframes', 'chrome']) {
    if (piezas[k] === 'ok') delete fallosInstalacion[k];
  }
  if (pyInfo.tieneVenv) delete fallosInstalacion.python_venv;

  const pasosUsuario = [];
  const instaladas = [];

  // 2. Auto-instalación rápida (carpeta, .env.local, auto-update) — corre también en --hook
  if (!soloChequeo) {
    if (carpeta !== 'ok' || envLocal !== 'ok') {
      const tieneKey = asegurarEnvLocal(workDir, clipsDir, envFile);
      carpeta = existsSync(clipsDir) ? 'ok' : 'falta';
      envLocal = existsSync(envFile) ? 'ok' : 'falta';
      elLocal = resolverEstadoElevenLabsLocal({ tieneKeyEnvLocal: tieneKey, domupEstado, cached });
      elevenlabs = elLocal.estado;
      piezas.carpeta = carpeta;
      piezas.env_local = envLocal;
      piezas.elevenlabs = elevenlabs;
      if (carpeta === 'ok') instaladas.push('carpeta');
      if (envLocal === 'ok') instaladas.push('env_local');
    }

    if (autoupdate !== 'ok') {
      autoupdate = asegurarAutoupdate({ aplicar: true, instalacionTipo });
      piezas.autoupdate = autoupdate;
      if (autoupdate === 'ok') instaladas.push('autoupdate');
    }
  }
  let elevenlabsDetalle = elLocal.detalle ?? null;
  let elevenlabsTier = null;
  let elevenlabsRestantes = null;
  let elevenlabsCheckedAt = null;
  const envStat = leerStatEnvLocal(envFile);

  if (elLocal.origen === 'env_local' && piezas.elevenlabs === 'ok') {
    const elKey = String(leerEnvLocal(envFile).ELEVENLABS_API_KEY || '').trim();
    const estadoPrevio = cached?.piezas?.elevenlabs;
    const prevCheckedMs = cached?.elevenlabs_checked_at ? Date.parse(cached.elevenlabs_checked_at) : NaN;
    const ttlVigente = Number.isFinite(prevCheckedMs) && ahoraMs - prevCheckedMs < ELEVENLABS_CACHE_TTL_MS;
    const statIgual = cached?.env_local_stat && !envLocalStatCambio(envStat, cached.env_local_stat);
    // CLIPS-C192 R3: en --rapido se reusa el estado previo solo si sigue vigente; si no hay, venció o cambió .env.local,
    // se valida (consulta sin gasto, 4 s como máximo). Nunca se contesta «ok» sin haber mirado la clave.
    const previoSirve =
      ['ok', 'sin_permiso_musica', 'plan_gratis_sin_voces_pro', 'error'].includes(estadoPrevio) &&
      statIgual &&
      (ttlVigente || estadoPrevio === 'error');
    if (!soloChequeo && (!rapidoMode || medirMode || !previoSirve) && elKey) {
      const valEl = await validarClaveElevenLabsLocal(elKey, fetchFn);
      piezas.elevenlabs = valEl.estado;
      elevenlabsDetalle = valEl.detalle;
      elevenlabsTier = valEl.tier;
      elevenlabsRestantes = valEl.restantes;
      if (!valEl.transitorio) {
        elevenlabsCheckedAt = new Date(ahoraMs).toISOString();
      } else if (['error', 'plan_gratis_sin_voces_pro', 'sin_permiso_musica'].includes(estadoPrevio) && statIgual) {
        piezas.elevenlabs = estadoPrevio;
        elevenlabsDetalle = cached.elevenlabs_detalle ?? elevenlabsDetalle;
        elevenlabsCheckedAt = cached.elevenlabs_checked_at ?? null;
      }
    } else if (previoSirve) {
      piezas.elevenlabs = estadoPrevio;
      elevenlabsDetalle = cached.elevenlabs_detalle ?? elevenlabsDetalle;
      elevenlabsTier = cached.elevenlabs_tier ?? elevenlabsTier;
      elevenlabsRestantes = cached.elevenlabs_restantes ?? elevenlabsRestantes;
      elevenlabsCheckedAt = cached.elevenlabs_checked_at ?? null;
    }
  }

  // 3. Instalaciones pesadas (winget / brew / npm -g / venv / pip): NUNCA bloquean --hook ni reintentan fallos <24h
  const pesadasFaltantes = ['ffmpeg', 'python', 'node', 'chrome', 'hyperframes', 'python_libs'].filter((k) => piezas[k] !== 'ok');
  const intentarInstalar = (clave) => forzar || !enBackoffFallo(fallosInstalacion, clave, ahoraMs);
  let mensajeFondo = null;

  if (!soloChequeo && !rapidoMode && pesadasFaltantes.length > 0) {
    let recargarWin = false;
    if (IS_WIN) {
      for (const [piezaKey, wingetId, etiq] of [
        ['ffmpeg', 'Gyan.FFmpeg', ETIQUETAS.ffmpeg],
        ['python', 'Python.Python.3.12', 'Python 3.12'],
        ['node', 'OpenJS.NodeJS.LTS', ETIQUETAS.node],
        ['chrome', 'Google.Chrome', ETIQUETAS.chrome],
      ]) {
        if (piezas[piezaKey] !== 'ok' && intentarInstalar(piezaKey)) {
          const ri = await instalarWinget(wingetId, etiq, pasosUsuario);
          if (ri.ok) {
            recargarWin = true;
            instaladas.push(piezaKey);
            delete fallosInstalacion[piezaKey];
          } else {
            fallosInstalacion = registrarFalloInstalacion(fallosInstalacion, piezaKey, ri.motivo, ahoraMs);
          }
        }
      }
      if (recargarWin) {
        recargarPathWindows();
        if (piezas.ffmpeg !== 'ok') piezas.ffmpeg = await chequearFfmpeg();
        if (piezas.node !== 'ok') piezas.node = await chequearNode();
        if (piezas.chrome !== 'ok') piezas.chrome = encontrarChrome(targetPlatform, opts) ? 'ok' : 'falta';
      }
    } else if (IS_MAC) {
      for (const [piezaKey, formula, cask, etiq] of [
        ['ffmpeg', 'ffmpeg', false, ETIQUETAS.ffmpeg],
        ['python', 'python@3.12', false, 'Python 3.12'],
        ['node', 'node@20', false, ETIQUETAS.node],
        ['chrome', 'google-chrome', true, ETIQUETAS.chrome],
      ]) {
        if (piezas[piezaKey] !== 'ok' && intentarInstalar(piezaKey)) {
          const ri = await instalarBrew(formula, { cask, etiqueta: etiq, pasosUsuario });
          if (ri.ok) {
            if (piezaKey === 'node') asegurarPathMac();
            if (piezaKey === 'ffmpeg') piezas.ffmpeg = await chequearFfmpeg();
            if (piezaKey === 'node') piezas.node = await chequearNode();
            if (piezaKey === 'chrome') piezas.chrome = encontrarChrome(targetPlatform, opts) ? 'ok' : 'falta';
            if (piezas[piezaKey] === 'ok' || piezaKey === 'python') instaladas.push(piezaKey);
            delete fallosInstalacion[piezaKey];
          } else {
            fallosInstalacion = registrarFalloInstalacion(fallosInstalacion, piezaKey, ri.motivo, ahoraMs);
          }
        }
      }
    }

    // HyperFrames global (Windows y Mac)
    if (piezas.hyperframes !== 'ok' && piezas.node === 'ok' && intentarInstalar('hyperframes')) {
      const rHf = await runShellBin('npm', ['install', '-g', 'hyperframes', '--no-audit', '--no-fund'], 180000);
      if (rHf.ok) {
        piezas.hyperframes = await chequearHyperframes();
        if (piezas.hyperframes === 'ok') {
          instaladas.push('hyperframes');
          delete fallosInstalacion.hyperframes;
        } else {
          fallosInstalacion = registrarFalloInstalacion(fallosInstalacion, 'hyperframes', 'hyperframes no quedó en PATH tras npm -g', ahoraMs);
        }
      } else {
        fallosInstalacion = registrarFalloInstalacion(fallosInstalacion, 'hyperframes', rHf.stderr || rHf.stdout || 'npm install -g falló', ahoraMs);
      }
    }

    // Python .venv + libs (unificado en Windows y Mac · M1/T13)
    const pyCheck = await chequearPythonYVenv(venvPy);
    piezas.python = pyCheck.python;
    piezas.python_libs = pyCheck.python_libs;
    if (pyCheck.base && !pyCheck.tieneVenv && intentarInstalar('python_venv')) {
      const rVenv = await runCmd(pyCheck.base.cmd, [...pyCheck.base.extraArgs, '-m', 'venv', venvDir], 60000);
      if (rVenv.ok && existsSync(venvPy)) {
        instaladas.push('python_venv');
        delete fallosInstalacion.python_venv;
      } else {
        fallosInstalacion = registrarFalloInstalacion(fallosInstalacion, 'python_venv', rVenv.stderr || 'no se pudo crear .venv', ahoraMs);
      }
    }
    if (existsSync(venvPy) && piezas.python_libs !== 'ok' && intentarInstalar('python_libs')) {
      await runCmd(venvPy, ['-m', 'pip', 'install', '--no-input', '--progress-bar', 'off', '--upgrade', 'pip'], 60000);
      const rPip = await runCmd(venvPy, ['-m', 'pip', 'install', '--no-input', '--progress-bar', 'off', '--upgrade', 'opencv-python', 'pillow', 'numpy'], 240000);
      if (rPip.ok) {
        const libsOk = await runCmd(venvPy, ['-c', 'import cv2, PIL, numpy'], 6000);
        piezas.python_libs = libsOk.ok ? 'ok' : 'falta';
        if (piezas.python_libs === 'ok') {
          instaladas.push('python_libs');
          delete fallosInstalacion.python_libs;
        } else {
          fallosInstalacion = registrarFalloInstalacion(fallosInstalacion, 'python_libs', 'imports Python fallaron tras pip', ahoraMs);
        }
      } else {
        fallosInstalacion = registrarFalloInstalacion(fallosInstalacion, 'python_libs', rPip.stderr || 'pip install falló', ahoraMs);
      }
    } else if (existsSync(venvPy)) {
      piezas.python = 'ok';
    }
  } else if (!soloChequeo && rapidoMode && pesadasFaltantes.length > 0) {
    const { instalables: instalablesSinBackoff, requierenPersona } = filtrarPiezasInstalables({
      pesadasFaltantes,
      piezas,
      pyInfo,
      fallosInstalacion,
      ahoraMs,
      forzar,
      platform: targetPlatform,
    });
    if (requierenPersona.length > 0) {
      const nombresPiezas = requierenPersona.map((k) => ETIQUETAS[k] || k).join(', ');
      if (targetPlatform === 'win32') {
        pasosUsuario.push(`Faltan herramientas locales (${nombresPiezas}). Si no se instalaron solas, hacé doble clic en instalar-fabrica.cmd.`);
      } else if (targetPlatform === 'darwin') {
        pasosUsuario.push(`Faltan herramientas locales (${nombresPiezas}). Si no se instalaron solas, hacé doble clic en instalar-fabrica.command.`);
      } else {
        pasosUsuario.push(`En este chat no se puede instalar. Abrí un chat local en tu compu (${nombresPiezas}).`);
      }
    }
    if (instalablesSinBackoff.length > 0 && process.env.CLIPS_DOCTOR_SIN_FONDO !== '1') {
      const lanzarFondo = opts.lanzarFondoFn ?? lanzarInstaladorEnFondo;
      const lanzado = lanzarFondo(workDir, lockFondo);
      if (lanzado) {
        mensajeFondo = `Instalando en segundo plano: ${instalablesSinBackoff.map((k) => ETIQUETAS[k] || k).join(', ')}.`;
      }
    }
  }

  for (const k of pesadasFaltantes) {
    if (piezas[k] !== 'ok' && enBackoffFallo(fallosInstalacion, k, ahoraMs) && fallosInstalacion[k]?.motivo) {
      pasosUsuario.push(fallosInstalacion[k].motivo);
    }
  }

  if (['error', 'plan_gratis_sin_voces_pro', 'sin_permiso_musica', 'puente_no_habilitado'].includes(piezas.elevenlabs)) {
    pasosUsuario.push(
      elevenlabsDetalle ||
        'Tu ELEVENLABS_API_KEY en Documentos/Fabrica DomUP/.env.local fue rechazada por ElevenLabs (corregila o dejala vacía solo si DomUP te habilitó la voz prestada; si no, cargá tu clave de ElevenLabs, nunca en el chat).',
    );
  }
  const autoupdateParaTexto = instaladas.includes('autoupdate') ? 'recien' : piezas.autoupdate;
  const puertaPaso = evaluarPuertaVersionPaso({
    paso,
    localVersion: pluginVersion,
    verInfo,
    instalacionTipo,
    autoupdate: autoupdateParaTexto,
    ahoraMs,
  });
  if (puertaPaso.requiere_freno && puertaPaso.mensaje) {
    pasosUsuario.unshift(puertaPaso.mensaje);
  } else if (piezas.version !== 'ok') {
    pasosUsuario.push(construirMensajeActualizarPlugin(instalacionTipo, verInfo, autoupdateParaTexto));
  }
  if (piezas.flow_manual !== 'ok') {
    pasosUsuario.push(mensajeFlowManualViejo(puertaPaso.requiere_freno || piezas.version !== 'ok', instalacionTipo, verInfo, autoupdateParaTexto));
  }
  if (mensajeFondo) {
    pasosUsuario.push(mensajeFondo);
  }

  const faltantes = Object.entries(piezas)
    .filter(([, est]) => est !== 'ok' && est !== 'puente_domup' && est !== 'puente_habilitado')
    .map(([k, est]) => ({ pieza: k, etiqueta: ETIQUETAS[k] || k, estado: est }));

  const resultado = {
    plugin_version: pluginVersion,
    instalacion_tipo: instalacionTipo,
    publicada: verInfo.publicada,
    minima: verInfo.minima,
    dias_gracia: verInfo.dias_gracia,
    fecha_bloqueo: verInfo.fecha_bloqueo,
    en_gracia: verInfo.en_gracia,
    dias_restantes: verInfo.dias_restantes,
    requiere_freno: puertaPaso.requiere_freno,
    frenar: puertaPaso.frenar,
    paso: puertaPaso.paso,
    paso_bloqueado: puertaPaso.paso_bloqueado,
    red_ok: verInfo.red_ok,
    version_checked_at: verInfo.red_ok ? new Date(ahoraMs).toISOString() : (cached?.version_checked_at ?? null),
    checked_at: new Date(ahoraMs).toISOString(),
    duracion_ms: Date.now() - t0,
    desde_cache: false,
    entorno_listo: esEntornoListoParaCache(piezas),
    listo: faltantes.length === 0,
    piezas,
    flow_sesion: GUIA_FLOW_SESION,
    modelo_imagen: leerModeloImagenLocal(),
    elevenlabs_origen: elLocal.origen,
    elevenlabs_vault: elLocal.origen === 'vault_domup',
    elevenlabs_detalle: elevenlabsDetalle,
    elevenlabs_tier: elevenlabsTier,
    elevenlabs_restantes: elevenlabsRestantes,
    elevenlabs_checked_at: elevenlabsCheckedAt,
    env_local_stat: envStat,
    instaladas,
    faltantes,
    pasos_usuario: [...new Set(pasosUsuario)].map(sanitizarTexto),
    fallos_instalacion: fallosInstalacion,
  };

  if ((!soloChequeo || existsSync(workDir)) && !(rapidoMode && esInstalandoEnFondo(lockFondo, Date.now()))) {
    try {
      mkdirSync(workDir, { recursive: true });
      writeFileSync(cacheFile, JSON.stringify(resultado, null, 2) + '\n', 'utf8');
    } catch { /* no bloquear si Documents es solo lectura */ }
  }
  if (fondoMode && existsSync(lockFondo)) {
    try { rmSync(lockFondo, { force: true }); } catch { /* ignore */ }
  }

  return resultado;
}

function imprimirHumano(res) {
  console.log(`Fábrica de clips DomUP · v${res.plugin_version} (${res.duracion_ms} ms)`);
  for (const k of PIEZAS_VALIDAS) {
    const est = res.piezas[k];
    const ico = (est === 'ok' || est === 'puente_domup' || est === 'puente_habilitado')
      ? '✅'
      : (est === 'desactualizada' || est === 'sin_permiso_musica' || est === 'plan_gratis_sin_voces_pro')
      ? '🟡'
      : '❌';
    const sufijo =
      k === 'elevenlabs' && res.elevenlabs_detalle
        ? `${est} (${res.elevenlabs_detalle})`
        : k === 'elevenlabs' && est === 'puente_domup'
        ? 'puente_domup (sin clave en .env.local; se verifica en domup.app con flow_estado_reportar)'
        : k === 'elevenlabs' && res.elevenlabs_origen === 'vault_domup'
        ? `${est} (clave propia conectada en domup.app)`
        : est;
    console.log(`  ${ico} ${ETIQUETAS[k] || k}: ${sufijo}`);
  }
  if (res.requiere_freno && res.pasos_usuario.length) {
    console.log(`\n⛔ FRENADO (${res.paso_bloqueado}):\n  - ` + res.pasos_usuario[0]);
  } else if (res.listo) {
    console.log('\n✅ Tu fábrica está lista (confirmá sesión con flow_status; si falta y hay una persona en el chat, llamá flow_login; en una tarea programada, avisá que falta la sesión y frená).');
  } else if (res.pasos_usuario.length) {
    console.log('\nSiguiente paso:\n  - ' + res.pasos_usuario[0]);
  }
}

const isCli = process.argv[1] && resolve(fileURLToPath(import.meta.url)).toLowerCase() === resolve(process.argv[1]).toLowerCase();
if (isCli) {
  const rawArgs = process.argv.slice(2);
  const args = new Set(rawArgs);
  if (args.has('--hook')) {
    process.exit(0);
  }
  let pasoArg = null;
  for (let i = 0; i < rawArgs.length; i++) {
    const a = rawArgs[i];
    if (a.startsWith('--paso=')) pasoArg = a.slice('--paso='.length);
    else if (a === '--paso' && rawArgs[i + 1] && !rawArgs[i + 1].startsWith('--')) pasoArg = rawArgs[i + 1];
  }
  const entorno = detectarEntorno({ platform: process.platform, env: process.env });
  const res = await ejecutarDoctor({
    rapido: args.has('--rapido'),
    medir: args.has('--medir'),
    fondo: args.has('--fondo'),
    soloChequeo: args.has('--solo-chequeo'),
    forzar: args.has('--forzar'),
    paso: pasoArg,
  });
  if (args.has('--json')) {
    const docsDirCli = resolverDocumentos();
    const lockFondoCli = join(docsDirCli, 'Fabrica DomUP', '.doctor-fondo.lock');
    const instalando = esInstalandoEnFondo(lockFondoCli);
    const reporte = armarReporte(res, entorno);
    console.log(JSON.stringify({ ...res, entorno, instalando, reporte }, null, 2));
  } else {
    imprimirHumano(res);
  }
}
