// Rutas centralizadas del worker de clips (CLIPS-C36 / TUNING-T148).
// Permite correr en Windows (PC en D:) o Linux (VPS de Hostinger) mediante variables de entorno.
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
if (process.platform === 'darwin') {
  const _ext = ['/opt/homebrew/bin', '/opt/homebrew/opt/node@20/bin', '/usr/local/bin'];
  const _act = (process.env.PATH || '').split(':').filter(Boolean);
  const _add = _ext.filter((d) => !_act.includes(d));
  if (_add.length) process.env.PATH = [..._add, ..._act].join(':');
}
const _resolverDocs = () => {
  if (process.env.CLIPS_DOCS_DIR) return process.env.CLIPS_DOCS_DIR;
  if (process.platform === 'win32' && process.env.DOMUP_SANDBOX !== '1') {
    try {
      const out = execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', '/v', 'Personal'], { encoding: 'utf8', timeout: 2500, windowsHide: true });
      const m = out.match(/Personal\s+REG_(?:EXPAND_)?SZ\s+([^\r\n]+)/i);
      if (m?.[1]) return m[1].trim().replace(/%([^%]+)%/g, (_, k) => process.env[k] || process.env[k.toUpperCase()] || `%${k}%`);
    } catch {}
  }
  return join(homedir(), 'Documents');
};
const _FAB_DOC = join(_resolverDocs(), 'Fabrica DomUP');
const _ENV_DOC = join(_FAB_DOC, '.env.local');
const _ENV_CWD = join(process.cwd(), '.env.local');
const _ENV_DEF = existsSync(_ENV_DOC) ? _ENV_DOC : (existsSync(_ENV_CWD) ? _ENV_CWD : _ENV_DOC);
const _CLIPS_DOC = join(_FAB_DOC, 'clips');
const _CLIPS_CWD = join(process.cwd(), 'clips');
const _CLIPS_FROM_ENV = (() => { try { return existsSync(_ENV_DEF) ? (readFileSync(_ENV_DEF, 'utf8').match(/^CLIPS_RAIZ\s*=\s*"?([^"\r\n]+)"?/m) || [])[1]?.trim() : ''; } catch { return ''; } })();
const _CLIPS_DEF = _CLIPS_FROM_ENV || (existsSync(_CLIPS_DOC) ? _CLIPS_DOC : (existsSync(_CLIPS_CWD) ? _CLIPS_CWD : _CLIPS_DOC));

const LIB_DIR = dirname(fileURLToPath(import.meta.url));
export const AQUI = join(LIB_DIR, '..');

function normalizarUnidadDatos(raw = 'D:') {
  const m = String(raw || '').trim().match(/^([A-Za-z]):?/);
  return m ? `${m[1].toUpperCase()}:` : 'D:';
}

export const DISCO_DATOS = normalizarUnidadDatos(process.env.ANTY_DISCO_DATOS || 'D:');
export const ANTY_REPO = (process.env.ANTY_REPO || `${DISCO_DATOS}/Dom-App`).replace(/\\/g, '/');

export const RAIZ = process.env.CLIPS_RAIZ || `${DISCO_DATOS}/DomUp-Reels/clips-auto`;
export const RAIZ_SETS = process.env.CLIPS_RAIZ_SETS || join(RAIZ, '_sets').replace(/\\/g, '/');
export const ENV_SECRET = process.env.CLIPS_ENV_SECRET || `${ANTY_REPO}/.env.secret`;
export const ENV_LOCAL = process.env.CLIPS_ENV_LOCAL || `${DISCO_DATOS}/DomUp-Reels/.env.local`;
export const SKILL_SCRIPTS = process.env.CLIPS_SKILL_SCRIPTS || join(AQUI, '..', 'vendor', 'shorts-mtl', 'scripts').replace(/\\/g, '/');
export const PLAYWRIGHT_CORE = process.env.CLIPS_PLAYWRIGHT_CORE || join(AQUI, '..', 'vendor', 'google-flow-mcp', 'dist', 'lib.js').replace(/\\/g, '/');
export const FLOW_MCP_DIST = process.env.CLIPS_FLOW_MCP_DIST || join(AQUI, '..', 'vendor', 'google-flow-mcp', 'dist').replace(/\\/g, '/');

export const CHROME_RUTAS = [
  process.env.CLIPS_CHROME_BIN,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  join(homedir(), 'AppData/Local/Google/Chrome/Application/chrome.exe').replace(/\\/g, '/'),
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
].filter(Boolean);
export const CHROME_BIN = CHROME_RUTAS.find(existsSync) || null;
