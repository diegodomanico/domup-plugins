// Helpers puros para los 3 estilos de video de CLIPS-C152:
// 1) crudo_edicion (video crudo del vendedor -> 6 tramos 9:16 + montaje con 0 créditos Flow)
// 2) responde_preguntas (top 2-3 dudas frecuentes de compradores, parafraseadas sin PII)
// 3) resena_negativa (crítica frecuente en 1-2 estrellas dada vuelta con empatía, sin atacar al comprador ni prometer fuera de ficha)

export const ESTILOS_VIDEO_C152 = ['crudo_edicion', 'responde_preguntas', 'resena_negativa'];
export const ESTILOS_VIDEO_VALIDOS = ['clasico', ...ESTILOS_VIDEO_C152];

const ALIAS_ESTILOS = new Map([
  ['clasico', 'clasico'],
  ['viral', 'clasico'],
  ['estandar', 'clasico'],
  ['crudo', 'crudo_edicion'],
  ['crudo_edicion', 'crudo_edicion'],
  ['crudo+edicion', 'crudo_edicion'],
  ['edicion_crudo', 'crudo_edicion'],
  ['preguntas', 'responde_preguntas'],
  ['responde_preguntas', 'responde_preguntas'],
  ['faq', 'responde_preguntas'],
  ['resena', 'resena_negativa'],
  ['resenas', 'resena_negativa'],
  ['resena_negativa', 'resena_negativa'],
  ['da_vuelta_resena', 'resena_negativa'],
]);

const STOPWORDS_ES = new Set([
  'hola', 'buenas', 'tardes', 'dias', 'noches', 'quiero', 'saber', 'tiene', 'tienen',
  'para', 'como', 'cuando', 'donde', 'cual', 'cuales', 'este', 'esta', 'esto', 'estos',
  'estas', 'unos', 'unas', 'pero', 'porque', 'sobre', 'entre', 'desde', 'hasta', 'solo',
  'puede', 'puedo', 'sirve', 'viene', 'viola', 'consulta', 'pregunta', 'porfa', 'favor',
  'gracias', 'muchas', 'algun', 'alguna', 'producto', 'publicacion', 'articulo', 'modelo',
]);

const RE_EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const RE_ARROBA = /(^|[\s([{"'«])@[a-z0-9._-]{2,}/i;
const RE_TELEFONO_SEP = /(?:\+?54\s*9?\s*)?(?:11|15|[23]\d{2,3})[\s.-]\d{3,4}[\s.-]\d{4}\b/;
const RE_DIGITOS_LARGOS = /\b\d{8,}\b/;
const RE_URL_PERFIL = /https?:\/\/(?:www\.)?(?:mercadolibre\.com(?:\.[a-z]{2})?\/perfil|perfil\.mercadolibre\.|instagram\.com|facebook\.com|wa\.me|t\.me)\S*/i;
const RE_ATRIBUCION_COMPRADOR = /\b(?:usuario|nick|comprador(?:a)?|cliente)\s*:\s*[a-z0-9._-]{2,}/i;
const RE_ATAQUE_COMPRADOR = /\b(?:(?:el|la)\s+(?:comprador|compradora|cliente|clienta|usuario|usuaria)|la\s+gente|quien\s+compr[oó]|los\s+que\s+se\s+quejan)\s+(?:no\s+(?:sabe|lee|entiende)|se\s+equivoc[oó]|miente|exagera|no\s+mir[oó])\b|\b(?:culpa\s+del?\s+(?:comprador|cliente|usuario)|rese[ñn]a\s+falsa|comentario\s+falso|es\s+mentira|si\s+no\s+sab[eé]s\s+(?:leer|usar|armar))\b/i;

export function normalizarEstiloVideo(estilo) {
  const raw = String(estilo || '').trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');
  if (!raw) return null;
  return ALIAS_ESTILOS.get(raw) || null;
}

export function normalizarDetalleEstilo(estilo, extra = {}) {
  const norm = normalizarEstiloVideo(estilo);
  if (!norm) {
    throw new Error(`Estilo de video desconocido: ${String(estilo || '')}. Válidos: ${ESTILOS_VIDEO_VALIDOS.join(', ')}`);
  }
  const cleanExtra = extra && typeof extra === 'object' && !Array.isArray(extra) ? extra : {};
  return { ...cleanExtra, estilo: norm };
}

export function controlarTextoPublicoSinPii(texto) {
  const s = String(texto || '');
  const fallas = [];
  if (!s.trim()) return fallas;
  if (RE_EMAIL.test(s)) fallas.push('contiene correo electrónico');
  else if (RE_ARROBA.test(s)) fallas.push('contiene @nick o usuario');
  if (RE_TELEFONO_SEP.test(s)) fallas.push('contiene teléfono');
  if (RE_DIGITOS_LARGOS.test(s)) fallas.push('contiene número de 8 o más dígitos (orden/documento/teléfono)');
  if (RE_URL_PERFIL.test(s)) fallas.push('contiene URL a perfil o red personal');
  if (RE_ATRIBUCION_COMPRADOR.test(s)) fallas.push('identifica nick o nombre de comprador real');
  return fallas;
}

export function limpiarParafraseoComprador(texto) {
  return String(texto || '')
    .replace(RE_EMAIL, '[dato privado]')
    .replace(RE_URL_PERFIL, '')
    .replace(/\b(?:usuario|nick|comprador(?:a)?|cliente)\s*:\s*[a-z0-9._-]{2,}\b/gi, '')
    .replace(/(^|[\s([{"'«])@[a-z0-9._-]{2,}/gi, '$1un comprador')
    .replace(RE_TELEFONO_SEP, '')
    .replace(/\b\d{8,}\b/g, '')
    .replace(/\b(?:hola|buenas\s+(?:tardes|d[ií]as|noches)|gracias|saludos)[,!.\s]*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function controlarTonoResenaNegativa(texto) {
  const s = String(texto || '');
  const m = s.match(RE_ATAQUE_COMPRADOR);
  if (m) {
    return [`ataca o culpa al comprador («${m[0]}»): reconocé la crítica sin negarla ni agredir y mostrá la solución real`];
  }
  return [];
}

function claveTema(texto) {
  const tokens = limpiarParafraseoComprador(texto)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS_ES.has(w));
  if (!tokens.length) return '';
  return [...new Set(tokens)].slice(0, 4).sort().join(' ');
}

export function resumirPreguntasFrecuentes(preguntas = [], max = 3) {
  const lista = Array.isArray(preguntas) ? preguntas : (preguntas?.questions || []);
  const tope = Math.max(1, Math.min(3, Number(max) || 3));
  const grupos = new Map();

  for (const q of lista) {
    const raw = typeof q === 'string' ? q : (q?.text || q?.pregunta || q?.question || '');
    const limpia = limpiarParafraseoComprador(raw);
    if (limpia.length < 5) continue;
    const clave = claveTema(limpia) || limpia.toLowerCase().slice(0, 32);
    const prev = grupos.get(clave);
    if (prev) {
      prev.veces += 1;
      if (limpia.length < prev.ejemplo_parafraseado.length && limpia.length >= 10) {
        prev.ejemplo_parafraseado = limpia;
      }
    } else {
      grupos.set(clave, {
        tema: clave,
        veces: 1,
        ejemplo_parafraseado: limpia.slice(0, 140),
        con_respuesta_vendedor: Boolean(q?.respuesta || q?.answer),
      });
    }
  }

  const ordenadas = [...grupos.values()]
    .sort((a, b) => b.veces - a.veces || a.ejemplo_parafraseado.length - b.ejemplo_parafraseado.length)
    .slice(0, tope);

  if (!ordenadas.length) {
    return {
      ok: false,
      vacio: true,
      estilo: 'responde_preguntas',
      preguntas_top: [],
      aviso: 'La publicación no tiene preguntas reales disponibles. No inventes dudas: ofrecé al vendedor usar objeciones verificables de la categoría o elegir otro estilo.',
    };
  }

  return {
    ok: true,
    vacio: false,
    estilo: 'responde_preguntas',
    total_analizadas: lista.length,
    preguntas_top: ordenadas,
  };
}

export function resumirCriticaFrecuente(resenasInput = [], max = 3) {
  const lista = Array.isArray(resenasInput) ? resenasInput : (resenasInput?.resenas || []);
  const negativas = lista.filter((r) => {
    const stars = Number(r?.rate ?? r?.estrellas ?? r?.calificacion ?? r?.rating ?? 0);
    return stars > 0 ? stars <= 2 : Boolean(r?.negativa);
  });

  if (!negativas.length) {
    return {
      ok: false,
      vacio: true,
      estilo: 'resena_negativa',
      critica_top: null,
      criticas: [],
      aviso: 'La publicación no tiene reseñas negativas (1–2 estrellas). No inventes críticas: ofrecé usar dudas reales de preguntas o elegir otro estilo.',
    };
  }

  const propias = negativas.filter((r) => !r?.de_otro_vendedor && r?.alcance !== 'ajenas');
  const fuente = propias.length ? propias : negativas;
  const soloAjenas = propias.length === 0;
  const grupos = new Map();

  for (const r of fuente) {
    const raw = [r?.title || r?.titulo || '', r?.comment || r?.comentario || r?.texto || r?.content || '']
      .filter(Boolean)
      .join(' — ');
    const limpia = limpiarParafraseoComprador(raw);
    if (limpia.length < 5) continue;
    const clave = claveTema(limpia) || limpia.toLowerCase().slice(0, 32);
    const prev = grupos.get(clave);
    if (prev) {
      prev.veces += 1;
    } else {
      grupos.set(clave, {
        tema: clave,
        veces: 1,
        sintesis_sin_pii: limpia.slice(0, 160),
        es_de_otro_vendedor: Boolean(r?.de_otro_vendedor || r?.alcance === 'ajenas'),
      });
    }
  }

  const criticas = [...grupos.values()]
    .sort((a, b) => b.veces - a.veces)
    .slice(0, Math.max(1, Math.min(3, Number(max) || 3)));

  if (!criticas.length) {
    return {
      ok: false,
      vacio: true,
      estilo: 'resena_negativa',
      critica_top: null,
      criticas: [],
      aviso: 'Las reseñas negativas no traen texto legible para trabajar. Ofrecé pasar a preguntas frecuentes o estilo clásico.',
    };
  }

  return {
    ok: true,
    vacio: false,
    estilo: 'resena_negativa',
    total_negativas: negativas.length,
    solo_de_otro_vendedor: soloAjenas,
    critica_top: criticas[0],
    criticas,
  };
}

export function planificarCortesCrudo({ duracionS, width, height, escenas = 6, inicioS = 0 } = {}) {
  const dur = Number(duracionS);
  const w = Number(width);
  const h = Number(height);
  const n = Number(escenas) || 6;
  const iniBase = Math.max(0, Number(inicioS) || 0);

  if (!Number.isFinite(dur) || dur < 5 || dur > 60) {
    throw new Error(`La duración del crudo (${duracionS}s) debe estar entre 5 y 60 s.`);
  }
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 240 || h < 240) {
    throw new Error(`Resolución inválida en el crudo (${width}x${height}).`);
  }
  if (n !== 6) {
    throw new Error(`La fábrica corta en 6 escenas (recibió ${escenas}).`);
  }

  const usable = Math.max(5, dur - iniBase);
  const totalObjetivo = usable >= 15 ? 15.0 : Math.max(12.0, Math.min(18.0, usable >= 12 ? usable : 13.2));
  const durEsc = Math.round((totalObjetivo / n) * 100) / 100;

  const segmentos = [];
  for (let i = 0; i < n; i++) {
    let inicio = iniBase + (i * durEsc);
    if (inicio + durEsc > dur) {
      // Si el crudo dura entre 5 y 12 s, recorre ventanas reales repartidas sin congelar ni estirar Flow
      const spanMax = Math.max(0.1, dur - durEsc);
      inicio = Math.min(spanMax, Math.round(((spanMax * i) / Math.max(1, n - 1)) * 100) / 100);
    }
    const fin = Math.min(dur, Math.round((inicio + durEsc) * 100) / 100);
    segmentos.push({
      escena: i + 1,
      inicio_s: Math.round(inicio * 100) / 100,
      fin_s: fin,
      dur_s: Math.round((fin - Math.round(inicio * 100) / 100) * 100) / 100,
    });
  }

  const ratioCrudo = w / h;
  const ratio916 = 9 / 16;
  const requiereRecorte916 = Math.abs(ratioCrudo - ratio916) > 0.03;
  const vf = requiereRecorte916
    ? 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280:(iw-720)/2:(ih-1280)/2,setsar=1,fps=30,format=yuv420p'
    : 'scale=720:1280,setsar=1,fps=30,format=yuv420p';

  return {
    ok: true,
    estilo: 'crudo_edicion',
    creditos_flow: 0,
    width: 720,
    height: 1280,
    requiere_recorte_9_16: requiereRecorte916,
    quitar_audio_original: true,
    vf,
    duracion_crudo_s: dur,
    duracion_objetivo_s: Math.round(durEsc * n * 100) / 100,
    segmentos,
    zona_segura: { width: 720, height: 1280, left: 88, right: 632, top: 184, bottom: 956 },
  };
}
