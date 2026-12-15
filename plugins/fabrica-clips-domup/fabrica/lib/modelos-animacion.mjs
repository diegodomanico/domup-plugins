/** Elige la duración disponible más cercana que encaje en el montaje (primero la menor >= objetivo; si no hay, la mayor < objetivo). */
export function elegirDuracionCercanaMontaje(disponibles, duracion = 4) {
  const objetivo = Number(duracion || 4);
  const uniq = [...new Set((Array.isArray(disponibles) ? disponibles : []).filter((n) => typeof n === 'number' && Number.isFinite(n)))].sort((a, b) => a - b);
  if (!uniq.length) return null;
  if (uniq.includes(objetivo)) return objetivo;
  const mayores = uniq.filter((d) => d >= objetivo);
  return mayores.length ? mayores[0] : uniq[uniq.length - 1];
}

/** Elige el modelo Omni (start_frame, prefiriendo 720p y Omni 1.2 / macaron_cookie frente a abra/1.1) para `duracion`, o la más cercana que encaje en montaje. */
export function resolverModeloAnimacion(models, duracion = 4, { soloStartFrame = false } = {}) {
  const dur = Number(duracion || 4);
  const activos = (Array.isArray(models) ? models : []).filter((m) => !/low_priority|relaxed|ultra/i.test(String(m?.key || '')));
  const esOmni = (m) => /omni/i.test(String(m?.family || '')) || /macaron_cookie|abra/i.test(String(m?.familyKey || m?.key || ''));
  let candidatos = activos.filter((m) => esOmni(m) && m.mode === 'start_frame');
  if (!candidatos.length && !soloStartFrame) {
    candidatos = activos.filter((m) => esOmni(m) && m.mode === 'references');
  }
  if (!candidatos.length) return null;

  const con720 = candidatos.filter((m) => m.resolution === '720p' || !m.resolution);
  const pool = con720.length ? con720 : candidatos;

  const durs = pool.map((m) => m.durationSec).filter((n) => typeof n === 'number' && Number.isFinite(n));
  const durExacta = pool.filter((m) => m.durationSec === undefined || m.durationSec === dur);
  const durElegida = durExacta.length ? dur : elegirDuracionCercanaMontaje(durs, dur);
  const filtrados = durExacta.length
    ? durExacta
    : pool.filter((m) => m.durationSec === undefined || m.durationSec === durElegida);

  const pesoFam = (x) => (/1\.2|macaron_cookie/i.test(`${x.family} ${x.familyKey} ${x.key}`) ? 0 : 1);
  const pesoMode = (x) => (x.mode === 'start_frame' ? 0 : 1);
  const pesoRes = (x) => (x.resolution === '720p' ? 0 : !x.resolution ? 1 : 2);
  return (filtrados.length ? filtrados : pool).sort(
    (a, b) => pesoFam(a) - pesoFam(b) || pesoMode(a) - pesoMode(b) || pesoRes(a) - pesoRes(b) || (a.credits ?? 999) - (b.credits ?? 999),
  )[0] || null;
}

/** Verifica si Flow devolvió un modelKey distinto al pedido (p. ej. r2v cuando se pidió i2v). */
export function verificarModeloEfectivoVideo(pedidoKey, item) {
  const req = String(pedidoKey || '').trim();
  const actual = String(item?.effective_model_key || item?.modelKey || '').trim();
  if (item?.modelo_efectivo_distinto === true) {
    return { distinto: true, pedido: req || item?.requested_model_key || null, efectivo: actual || 'desconocido' };
  }
  if (!req || !actual) return { distinto: false, pedido: req || null, efectivo: actual || null };
  return req === actual
    ? { distinto: false, pedido: req, efectivo: actual }
    : { distinto: true, pedido: req, efectivo: actual };
}
