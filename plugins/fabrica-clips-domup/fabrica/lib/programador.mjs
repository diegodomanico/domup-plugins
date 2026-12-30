// Programador local de tareas de la fábrica de clips (CLIPS-C150)
// Corre únicamente en la computadora del vendedor con su programador del sistema:
// - Windows: schtasks.exe (SIN generar archivos .ps1)
// - macOS: launchd plist XML en ~/Library/LaunchAgents/ + launchctl (con PATH Homebrew/Node)
// Nunca expone claves, tokens ni rutas personales en los reportes a DomUP.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TIPOS_TAREA_PROGRAMADA = ['clip', 'tanda_nocturna'];
export const ESTILOS_TAREA_PROGRAMADA = ['clasico', 'crudo_edicion', 'responde_preguntas', 'resena_negativa'];
export const FRECUENCIAS_TAREA_PROGRAMADA = ['una_vez', 'diaria', 'semanal'];
export const PLANES_GOOGLE_VALIDOS = ['gratis', 'pro', 'ultra'];

const DIA_SEMANA_SCHTASKS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const RE_HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const RE_REF = /^[a-z0-9][a-z0-9_-]{1,79}$/;
const RE_ITEM = /^ML[ABCMU]\d{6,}$/i;

export function etiquetaSoActual(plataforma = process.platform) {
  if (plataforma === 'win32') return 'windows';
  if (plataforma === 'darwin') return 'macos';
  if (plataforma === 'linux') return 'linux';
  return 'otro';
}

export function resolverDirectorioFabrica(docsDir) {
  const baseDocs = docsDir || process.env.CLIPS_DOCS_DIR || join(homedir(), 'Documents');
  return join(baseDocs, 'Fabrica DomUP');
}

export function archivoRegistroTareas(docsDir) {
  return join(resolverDirectorioFabrica(docsDir), 'programador-tareas.json');
}

export function normalizarTareaProgramada(raw = {}, plataforma = process.platform) {
  const custId = Number(raw.cust_id);
  if (!Number.isInteger(custId) || custId <= 0) {
    throw new Error('cust_id debe ser un entero positivo.');
  }

  const tipo = String(raw.tipo || 'clip').trim();
  if (!TIPOS_TAREA_PROGRAMADA.includes(tipo)) {
    throw new Error(`tipo inválido: ${tipo}. Válidos: ${TIPOS_TAREA_PROGRAMADA.join(', ')}`);
  }

  const itemId = raw.item_id ? String(raw.item_id).trim().toUpperCase() : null;
  if (tipo === 'clip' && (!itemId || !RE_ITEM.test(itemId))) {
    throw new Error('item_id es obligatorio para tipo "clip" (ej. MLA1234567).');
  }

  const estilo = String(raw.estilo || 'clasico').trim();
  if (!ESTILOS_TAREA_PROGRAMADA.includes(estilo)) {
    throw new Error(`estilo inválido: ${estilo}. Válidos: ${ESTILOS_TAREA_PROGRAMADA.join(', ')}`);
  }

  const horaLocal = String(raw.hora_local || '').trim();
  if (!RE_HORA.test(horaLocal)) {
    throw new Error(`hora_local inválida (${horaLocal}): usar formato 24 h HH:MM (ej. 23:00).`);
  }

  const frecuencia = String(raw.frecuencia || 'una_vez').trim();
  if (!FRECUENCIAS_TAREA_PROGRAMADA.includes(frecuencia)) {
    throw new Error(`frecuencia inválida: ${frecuencia}. Válidas: ${FRECUENCIAS_TAREA_PROGRAMADA.join(', ')}`);
  }

  const topeRaw = raw.tope_creditos_flow;
  if (topeRaw === undefined || topeRaw === null || topeRaw === '') {
    throw new Error('tope_creditos_flow numérico obligatorio antes de programar.');
  }
  const tope = Number(topeRaw);
  if (!Number.isInteger(tope) || tope < 0 || tope > 500) {
    throw new Error('tope_creditos_flow debe ser un entero entre 0 y 500.');
  }

  if (raw.confirmado_vendedor !== true) {
    throw new Error('Confirmación explícita del vendedor requerida (confirmado_vendedor=true) para programar.');
  }

  const planGoogle = String(raw.plan_google || 'gratis').trim().toLowerCase();
  if (!PLANES_GOOGLE_VALIDOS.includes(planGoogle)) {
    throw new Error(`plan_google inválido: ${planGoogle}.`);
  }

  const horaSlug = horaLocal.replace(':', '');
  const baseSlug = (tipo === 'clip' && itemId ? `${itemId.toLowerCase()}-${horaSlug}` : `tanda-${horaSlug}`)
    .replace(/[^a-z0-9_-]/g, '-');
  const tareaRef = String(raw.tarea_ref || `${tipo === 'clip' ? 'clip' : 'tanda'}-${baseSlug}`).trim().toLowerCase();
  if (!RE_REF.test(tareaRef)) {
    throw new Error(`tarea_ref inválido (${tareaRef}).`);
  }

  const diaSemana = raw.dia_semana != null ? Number(raw.dia_semana) : 1;
  if (frecuencia === 'semanal' && (!Number.isInteger(diaSemana) || diaSemana < 0 || diaSemana > 6)) {
    throw new Error('dia_semana debe estar entre 0 (domingo) y 6 (sábado).');
  }

  return {
    cust_id: custId,
    tarea_ref: tareaRef,
    tipo,
    item_id: itemId,
    estilo,
    frecuencia,
    hora_local: horaLocal,
    dia_semana: diaSemana,
    fecha: raw.fecha ? String(raw.fecha).trim() : null,
    tope_creditos_flow: tope,
    confirmado_vendedor: true,
    plan_google: planGoogle,
    // Regla del plan: gratis en 360p y usando el modelo sin costo que corresponde al plan.
    resolucion: planGoogle === 'gratis' ? '360p' : '720p',
    modelo_imagen_preferido: raw.modelo_imagen_preferido ? String(raw.modelo_imagen_preferido).trim() : 'sin_costo_del_plan',
    sistema_operativo: etiquetaSoActual(plataforma),
  };
}

export function nombreTareaWindows(tareaRef) {
  return `\\DomUP\\FabricaClips-${tareaRef}`;
}

export function labelLaunchdMac(tareaRef) {
  return `com.domup.fabricaclips.${tareaRef}`;
}

export function generarPlistMac(tarea, scriptRunCmd = {}) {
  const label = labelLaunchdMac(tarea.tarea_ref);
  const nodeBin = scriptRunCmd.nodeBin || process.execPath || '/opt/homebrew/bin/node';
  const scriptPath = scriptRunCmd.scriptPath || join(dirname(fileURLToPath(import.meta.url)), 'programador.mjs');
  const docsDir = scriptRunCmd.docsDir || '';
  const logDir = join(resolverDirectorioFabrica(docsDir), 'logs');
  const [hh, mm] = tarea.hora_local.split(':').map(Number);

  const calKeys = [`    <key>Hour</key>\n    <integer>${hh}</integer>`, `    <key>Minute</key>\n    <integer>${mm}</integer>`];
  if (tarea.frecuencia === 'semanal') {
    calKeys.push(`    <key>Weekday</key>\n    <integer>${tarea.dia_semana}</integer>`);
  }
  if (tarea.frecuencia === 'una_vez' && tarea.fecha && /^\d{4}-\d{2}-\d{2}$/.test(tarea.fecha)) {
    const [, mes, dia] = tarea.fecha.split('-').map(Number);
    calKeys.push(`    <key>Month</key>\n    <integer>${mes}</integer>`, `    <key>Day</key>\n    <integer>${dia}</integer>`);
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const argsXml = [nodeBin, scriptPath, 'preflight', '--tarea', tarea.tarea_ref]
    .map((a) => `    <string>${esc(a)}</string>`)
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    '<dict>',
    '  <key>Label</key>',
    `  <string>${esc(label)}</string>`,
    '  <key>EnvironmentVariables</key>',
    '  <dict>',
    '    <key>PATH</key>',
    '    <string>/opt/homebrew/bin:/opt/homebrew/opt/node@20/bin:/usr/local/bin:/usr/bin:/bin</string>',
    '  </dict>',
    '  <key>ProgramArguments</key>',
    '  <array>',
    argsXml,
    '  </array>',
    '  <key>StartCalendarInterval</key>',
    '  <dict>',
    ...calKeys,
    '  </dict>',
    '  <key>StandardOutPath</key>',
    `  <string>${esc(join(logDir, `${tarea.tarea_ref}.out.log`))}</string>`,
    '  <key>StandardErrorPath</key>',
    `  <string>${esc(join(logDir, `${tarea.tarea_ref}.err.log`))}</string>`,
    '</dict>',
    '</plist>',
    '',
  ].join('\n');
}

export function construirPlanSistema(tarea, opts = {}) {
  const plataforma = opts.plataforma || process.platform;
  const nodeBin = opts.nodeBin || process.execPath || 'node';
  const scriptPath = opts.scriptPath || join(dirname(fileURLToPath(import.meta.url)), 'programador.mjs');

  if (plataforma === 'win32') {
    const tn = nombreTareaWindows(tarea.tarea_ref);
    const sc = tarea.frecuencia === 'diaria' ? 'DAILY' : tarea.frecuencia === 'semanal' ? 'WEEKLY' : 'ONCE';
    const tr = `"${nodeBin}" "${scriptPath}" preflight --tarea "${tarea.tarea_ref}"`;
    const crearArgs = ['/Create', '/TN', tn, '/TR', tr, '/SC', sc, '/ST', tarea.hora_local, '/F'];
    if (sc === 'WEEKLY') {
      crearArgs.push('/D', DIA_SEMANA_SCHTASKS[tarea.dia_semana] || 'MON');
    }
    if (sc === 'ONCE' && tarea.fecha && /^\d{4}-\d{2}-\d{2}$/.test(tarea.fecha)) {
      const [y, m, d] = tarea.fecha.split('-');
      crearArgs.push('/SD', `${d}/${m}/${y}`);
    }
    return {
      sistema: 'windows',
      comando: 'schtasks',
      usa_ps1: false,
      crear_args: crearArgs,
      cancelar_args: ['/Delete', '/TN', tn, '/F'],
      listar_args: ['/Query', '/FO', 'LIST'],
      nombre_so: tn,
    };
  }

  if (plataforma === 'darwin') {
    const label = labelLaunchdMac(tarea.tarea_ref);
    const home = opts.homeDir || homedir();
    const plistPath = join(home, 'Library', 'LaunchAgents', `${label}.plist`);
    const xml = generarPlistMac(tarea, { nodeBin, scriptPath, docsDir: opts.docsDir });
    const uid = typeof process.getuid === 'function' ? process.getuid() : 501;
    return {
      sistema: 'macos',
      comando: 'launchctl',
      usa_ps1: false,
      plist_path: plistPath,
      plist_xml: xml,
      cargar_args: ['bootstrap', `gui/${uid}`, plistPath],
      cancelar_args: ['bootout', `gui/${uid}`, plistPath],
      nombre_so: label,
    };
  }

  return {
    sistema: plataforma,
    comando: 'cron',
    usa_ps1: false,
    nombre_so: `domup-${tarea.tarea_ref}`,
  };
}

export function leerRegistroTareas(docsDir) {
  const ruta = archivoRegistroTareas(docsDir);
  if (!existsSync(ruta)) return { tareas: [] };
  try {
    const parsed = JSON.parse(readFileSync(ruta, 'utf8'));
    return { tareas: Array.isArray(parsed?.tareas) ? parsed.tareas : [] };
  } catch {
    return { tareas: [] };
  }
}

export function guardarRegistroTareas(registro, docsDir) {
  const ruta = archivoRegistroTareas(docsDir);
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, JSON.stringify({ tareas: registro.tareas || [] }, null, 2) + '\n', 'utf8');
  return ruta;
}

export function detectarLockPerfilFlow(flowProfileDir) {
  const dir = flowProfileDir || join(homedir(), '.google-flow-mcp', 'profile');
  const candidatos = ['SingletonLock', 'lockfile', '.org.chromium.Chromium.lock'];
  const locks = candidatos.filter((n) => existsSync(join(dir, n)));
  return { bloqueado: locks.length > 0, archivos: locks };
}

export function evaluarPrecondicionesEjecucion({
  tarea,
  doctorEstado,
  flowStatus,
  creditosCotizados,
  perfilFlowBloqueado = false,
} = {}) {
  if (!tarea || typeof tarea !== 'object') {
    return { ok: false, estado: 'error', reintentar: false, motivo: 'Falta definición de la tarea programada.' };
  }
  if (tarea.estado === 'cancelada') {
    return { ok: false, estado: 'cancelada', reintentar: false, motivo: 'La tarea ya está cancelada.' };
  }
  if (!doctorEstado || doctorEstado.entorno_listo !== true) {
    return {
      ok: false,
      estado: 'error',
      reintentar: false,
      motivo: 'La fábrica local no está lista en esta compu (corré doctor.mjs antes de volver a programar).',
    };
  }
  if (perfilFlowBloqueado) {
    return {
      ok: false,
      estado: 'abortada_sesion',
      reintentar: false,
      motivo: 'Hay otra ventana de Google Flow usando el perfil local; cerrala antes de correr en segundo plano.',
    };
  }
  if (!flowStatus || flowStatus.signed_in !== true) {
    return {
      ok: false,
      estado: 'abortada_sesion',
      reintentar: false,
      motivo: 'La sesión de Google Flow venció o no está iniciada. Iniciala desde un chat con Claude cuando estés en la compu.',
    };
  }
  const cotFaltante =
    creditosCotizados === undefined ||
    creditosCotizados === null ||
    typeof creditosCotizados === 'boolean' ||
    Array.isArray(creditosCotizados) ||
    (typeof creditosCotizados === 'string' && creditosCotizados.trim() === '');
  const cot = cotFaltante ? NaN : Number(creditosCotizados);
  if (!Number.isFinite(cot) || cot < 0) {
    return {
      ok: false,
      estado: 'error',
      reintentar: false,
      motivo: 'Falta o no se pudo leer la cotización numérica de créditos en Flow; abortado sin gastar.',
    };
  }
  if (cot > Number(tarea.tope_creditos_flow)) {
    return {
      ok: false,
      estado: 'abortada_tope',
      reintentar: false,
      motivo: `La cotización (${cot} créditos) supera el tope autorizado (${tarea.tope_creditos_flow}).`,
    };
  }

  return {
    ok: true,
    estado: 'en_curso',
    reintentar: false,
    resolucion: tarea.plan_google === 'gratis' ? '360p' : '720p',
    creditos_cotizados: cot,
  };
}

export function programarTareaLocal(rawTarea, opts = {}) {
  const tarea = normalizarTareaProgramada(rawTarea, opts.plataforma);
  const plan = construirPlanSistema(tarea, opts);
  const docsDir = opts.docsDir;

  if (!opts.dryRun) {
    if (plan.sistema === 'windows') {
      execFileSync(plan.comando, plan.crear_args, { encoding: 'utf8', windowsHide: true });
    } else if (plan.sistema === 'macos') {
      mkdirSync(dirname(plan.plist_path), { recursive: true });
      mkdirSync(join(resolverDirectorioFabrica(docsDir), 'logs'), { recursive: true });
      writeFileSync(plan.plist_path, plan.plist_xml, 'utf8');
      try { execFileSync('launchctl', plan.cancelar_args, { stdio: 'ignore' }); } catch {}
      execFileSync('launchctl', plan.cargar_args, { encoding: 'utf8' });
    }
  }

  const reg = leerRegistroTareas(docsDir);
  const ahora = new Date().toISOString();
  const entrada = {
    ...tarea,
    estado: 'programada',
    nombre_so: plan.nombre_so,
    actualizado_at: ahora,
    creado_at: reg.tareas.find((x) => x.tarea_ref === tarea.tarea_ref)?.creado_at || ahora,
  };
  const restantes = reg.tareas.filter((x) => x.tarea_ref !== tarea.tarea_ref);
  restantes.unshift(entrada);
  const ruta = guardarRegistroTareas({ tareas: restantes }, docsDir);
  return { ok: true, dry_run: Boolean(opts.dryRun), tarea: entrada, plan, registro_archivo: ruta };
}

export function cancelarTareaLocal(tareaRef, opts = {}) {
  const ref = String(tareaRef || '').trim().toLowerCase();
  if (!RE_REF.test(ref)) throw new Error(`tarea_ref inválido: ${tareaRef}`);
  const reg = leerRegistroTareas(opts.docsDir);
  const encontrada = reg.tareas.find((x) => x.tarea_ref === ref) || { tarea_ref: ref, hora_local: '00:00', frecuencia: 'una_vez' };
  const plan = construirPlanSistema(encontrada, opts);

  if (!opts.dryRun) {
    if (plan.sistema === 'windows') {
      try { execFileSync(plan.comando, plan.cancelar_args, { encoding: 'utf8', windowsHide: true }); } catch {}
    } else if (plan.sistema === 'macos' && plan.plist_path) {
      try { execFileSync('launchctl', plan.cancelar_args, { stdio: 'ignore' }); } catch {}
      if (existsSync(plan.plist_path)) unlinkSync(plan.plist_path);
    }
  }

  const actualizadas = reg.tareas.map((t) =>
    t.tarea_ref === ref ? { ...t, estado: 'cancelada', actualizado_at: new Date().toISOString() } : t,
  );
  guardarRegistroTareas({ tareas: actualizadas }, opts.docsDir);
  return { ok: true, dry_run: Boolean(opts.dryRun), tarea_ref: ref, nombre_so: plan.nombre_so };
}

function parseArgs(argv) {
  const [cmd = '', ...rest] = argv;
  const flags = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--dry-run' || a === '--json') flags[a.slice(2)] = true;
    else if (a.startsWith('--') && i + 1 < rest.length) {
      flags[a.slice(2)] = rest[i + 1];
      i++;
    }
  }
  return { cmd, flags };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { cmd, flags } = parseArgs(process.argv.slice(2));
  try {
    if (cmd === 'programar') {
      const payloadRaw = flags.json && typeof flags.json === 'string'
        ? (existsSync(flags.json) ? readFileSync(flags.json, 'utf8') : flags.json)
        : '{}';
      const out = programarTareaLocal(JSON.parse(payloadRaw), {
        dryRun: Boolean(flags['dry-run']),
        docsDir: flags.docs,
      });
      console.log(JSON.stringify(out, null, 2));
    } else if (cmd === 'listar') {
      console.log(JSON.stringify(leerRegistroTareas(flags.docs), null, 2));
    } else if (cmd === 'cancelar') {
      console.log(JSON.stringify(cancelarTareaLocal(flags.tarea, { dryRun: Boolean(flags['dry-run']), docsDir: flags.docs }), null, 2));
    } else if (cmd === 'preflight') {
      const reg = leerRegistroTareas(flags.docs);
      const tarea = reg.tareas.find((t) => t.tarea_ref === String(flags.tarea || '').toLowerCase());
      const docPath = join(resolverDirectorioFabrica(flags.docs), '.doctor-estado.json');
      const doctorEstado = existsSync(docPath) ? JSON.parse(readFileSync(docPath, 'utf8')) : null;
      const lock = detectarLockPerfilFlow();
      const res = evaluarPrecondicionesEjecucion({
        tarea,
        doctorEstado,
        flowStatus: flags['signed-in'] === 'true' ? { signed_in: true } : { signed_in: false },
        creditosCotizados: flags.creditos,
        perfilFlowBloqueado: lock.bloqueado,
      });
      console.log(JSON.stringify(res, null, 2));
      if (!res.ok) process.exit(1);
    } else {
      console.error('Uso: node programador.mjs <programar|listar|cancelar|preflight>');
      process.exit(2);
    }
  } catch (err) {
    console.error('ERROR:', err.message);
    process.exit(1);
  }
}
