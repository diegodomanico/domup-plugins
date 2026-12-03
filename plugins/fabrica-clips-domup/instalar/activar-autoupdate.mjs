// CLIPS-C84 T2(a) · Deja el marketplace «domup» con actualización automática en el Claude del vendedor.
// Claude Code trae el auto-update APAGADO en marketplaces de terceros; se prende con "autoUpdate": true en
// extraKnownMarketplaces de ~/.claude/settings.json (doc oficial: code.claude.com/docs/en/plugins). Con eso, al abrir
// una sesión Claude baja la versión nueva solo y avisa «Run /reload-plugins».
// Uso: node activar-autoupdate.mjs   (lo corren instalar-fabrica.cmd / instalar-fabrica.command y la habilidad
// instalar-fabrica). No toca nada más del archivo; si el JSON está roto, no lo pisa y avisa.
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const dir = join(homedir(), '.claude');
const archivo = join(dir, 'settings.json');
const SOURCE = { source: 'github', repo: 'diegodomanico/domup-plugins' };

let cfg = {};
if (existsSync(archivo)) {
  const texto = readFileSync(archivo, 'utf8');
  if (texto.trim()) {
    try { cfg = JSON.parse(texto); } catch {
      console.log('❌ Actualización automática: ~/.claude/settings.json tiene un error de formato y no lo toqué.');
      console.log('   Prendela a mano en Claude: /plugin › Marketplaces › domup › Enable auto-update.');
      process.exit(1);
    }
  }
  if (!existsSync(archivo + '.antes-fabrica')) copyFileSync(archivo, archivo + '.antes-fabrica');
} else {
  mkdirSync(dir, { recursive: true });
}
if (typeof cfg !== 'object' || cfg === null || Array.isArray(cfg)) cfg = {};
const extra = (cfg.extraKnownMarketplaces && typeof cfg.extraKnownMarketplaces === 'object' && !Array.isArray(cfg.extraKnownMarketplaces))
  ? cfg.extraKnownMarketplaces : {};
const actual = extra.domup && typeof extra.domup === 'object' ? extra.domup : {};
if (actual.autoUpdate === true && actual.source) {
  console.log('✅ Actualización automática de la fábrica: ya estaba prendida.');
  process.exit(0);
}
extra.domup = { ...actual, source: actual.source ?? SOURCE, autoUpdate: true };
cfg.extraKnownMarketplaces = extra;
writeFileSync(archivo, JSON.stringify(cfg, null, 2) + '\n');
console.log('✅ Actualización automática de la fábrica: prendida (marketplace domup). Cuando Claude diga «Run /reload-plugins», escribilo.');
