import { porId } from './ejercicios.js';
import { paso, pesoInicial } from './plan.js';

/** Estimación de Epley; solo es razonable hasta unas 12 repeticiones. */
export const unoRM = (kg, reps) => reps === 1 ? kg : reps > 0 && reps <= 12 ? kg * (1 + reps / 30) : null;

/** Veces que se hizo un ejercicio, de la más antigua a la más reciente. */
export const historial = (id, sesiones) => [...sesiones].sort((a, b) => a.fin - b.fin)
  .flatMap(s => s.items.filter(i => i.id === id && i.series.length).map(i => ({ ...i, fecha: s.fin })));

/** Qué poner hoy: {kg, reps, tipo: inicial|subir|mantener|bajar, texto} */
export function sugerencia(it, p, sesiones) {
  const ej = porId(it.id), h = historial(it.id, sesiones), u = ej.unidad === 'reps' ? 'repeticiones' : ej.unidad === 'seg' ? 'segundos' : 'minutos';
  if (ej.unidad === 'min') {
    const ult = h.at(-1)?.series.reduce((t, s) => t + s.reps, 0);
    return { kg: null, reps: it.max, tipo: 'mantener', texto: `Los ${it.max} minutos son orientativos. Haz más o menos y apunta los que hagas, a un ritmo en el que puedas hablar.${ult ? ` La última vez hiciste ${ult}.` : ''}` };
  }
  if (!h.length) {
    const kg = pesoInicial(ej, p, it.max);
    return { kg, reps: it.min, tipo: 'inicial', texto: ej.asistido ? 'Ayuda orientativa. Ponte más si no llegas con buena técnica.'
      : kg == null ? `Empieza con ${it.min} ${u} y buena técnica.` : 'Peso orientativo. Bájalo si no llegas con buena técnica.' };
  }
  const ult = h.at(-1), sinKg = !ej.k;
  const base = x => { const k = x.series.map(s => s.kg ?? 0); return ej.asistido ? Math.min(...k) : Math.max(...k); };
  const kg = sinKg ? null : base(ult);
  const enBase = x => x.series.filter(s => sinKg || (s.kg ?? 0) === base(x));
  const completo = ult.series.length >= it.series && enBase(ult).length === ult.series.length && ult.series.every(s => s.reps >= it.max);
  if (completo) {
    if (sinKg) return { kg, reps: it.max + (ej.unidad === 'seg' ? 5 : 1), tipo: 'subir', texto: `Completaste todo. Prueba con ${ej.unidad === 'seg' ? '5 segundos' : 'una repetición'} más o baja más despacio.` };
    if (ej.asistido) { const n = Math.max(0, kg - paso(ej)); return { kg: n, reps: it.min, tipo: 'subir', texto: n < kg ? `Completaste todo. Prueba con ${num(n)} kg de ayuda.` : 'Completaste todo sin ayuda. Prueba las dominadas libres.' }; }
    const n = kg + paso(ej);
    return { kg: n, reps: it.min, tipo: 'subir', texto: `Completaste todas las repeticiones. Sube a ${num(n)} kg.` };
  }
  const fallo = x => enBase(x).some(s => s.reps < it.min);
  const prev = h.at(-2);
  if (!sinKg && prev && base(prev) === kg && fallo(ult) && fallo(prev)) {
    const s = paso(ej), n = ej.asistido ? kg + s : Math.max(s, Math.min(kg - s, Math.floor(kg * .9 / s) * s));
    if (n !== kg) return { kg: n, reps: it.min, tipo: 'bajar', texto: ej.asistido ? `Dos sesiones sin llegar. Usa ${num(n)} kg de ayuda.` : `Dos sesiones sin llegar al mínimo. Baja a ${num(n)} kg y recupera la técnica.` };
  }
  const mejor = Math.min(...enBase(ult).map(s => s.reps));
  return { kg, reps: Math.min(it.max, Math.max(it.min, mejor + 1)), tipo: 'mantener', texto: sinKg ? `La última vez hiciste ${ult.series.map(s => s.reps).join(', ')}. Intenta mejorar una serie.` : `Mantén ${num(kg)} kg e intenta sumar una repetición.` };
}

export const num = n => Number(n).toLocaleString('es-ES', { maximumFractionDigits: 2 });

/** Valor que resume una vez: kg máximos, ayuda mínima, o repeticiones/segundos si no hay kilos. */
export function marca(ej, series) {
  if (!ej.k) return Math.max(...series.map(s => s.reps));
  const k = series.map(s => s.kg ?? 0);
  return ej.asistido ? Math.min(...k) : Math.max(...k);
}
export const mejora = (ej, a, b) => ej.asistido ? a < b : a > b;

export function records(sesiones) {
  const r = new Map();
  for (const s of [...sesiones].sort((a, b) => a.fin - b.fin)) for (const it of s.items) {
    const ej = porId(it.id);
    if (!ej || !it.series.length || ej.unidad === 'min') continue;
    const v = marca(ej, it.series), ant = r.get(it.id);
    const rm = ej.k && !ej.asistido ? Math.max(0, ...it.series.map(x => unoRM(x.kg ?? 0, x.reps) ?? 0)) : 0;
    if (!ant) r.set(it.id, { id: it.id, valor: v, fecha: s.fin, rm });
    else { if (mejora(ej, v, ant.valor)) { ant.valor = v; ant.fecha = s.fin; } ant.rm = Math.max(ant.rm, rm); }
  }
  return [...r.values()];
}

/** Récords que mejora una sesión respecto a las anteriores (la primera vez no cuenta). */
export function recordsNuevos(sesion, previas) {
  const ant = new Map(records(previas).map(r => [r.id, r]));
  return records([sesion]).filter(r => ant.has(r.id) && mejora(porId(r.id), r.valor, ant.get(r.id).valor));
}

export const volumen = s => s.items.reduce((t, it) => {
  const ej = porId(it.id);
  if (!ej?.k || ej.asistido) return t;
  const manos = ej.eq.includes('mancuernas') && !ej.una && it.id !== 'remo-mancuerna' ? 2 : 1;
  return t + it.series.reduce((x, y) => x + (y.kg ?? 0) * y.reps * manos * (ej.lado ? 2 : 1), 0);
}, 0);

const DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25];
/** Discos para cada lado de una barra de 20 kg. null si pesa menos que la barra. */
export function discosPorLado(kg, barra = 20) {
  if (kg < barra) return null;
  let r = (kg - barra) / 2; const d = [];
  for (const x of DISCOS) while (r >= x - 1e-9) { d.push(x); r -= x; }
  return { discos: d, resto: Math.round(r * 200) / 100 };
}
