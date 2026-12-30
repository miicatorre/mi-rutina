import { EJERCICIOS, porId } from './ejercicios.js';
import { analizar, azar, PREPARACION } from './plan.js';

export const FOCOS = { completo: 'Cuerpo completo', pierna: 'Pierna', torso: 'Torso', abdomen: 'Abdomen' };
export const TIPOS = { tabata: 'Tabata', hiit: 'HIIT' };
export const MINUTOS = [5, 10, 15, 20, 30];
export const TIEMPOS = [[20, 40], [30, 30], [40, 20], [45, 15], [60, 60]];
export const LIMITES = { trabajo: [10, 90], pausa: [5, 90] };

/** Zona del cuerpo: decide el color del disco y cómo se alternan los circuitos. */
export const zona = ej => ej.musculo === 'Cardio' ? 'cardio' : ej.musculo === 'Abdomen' ? 'abdomen' : ['Cuádriceps', 'Isquios', 'Glúteo', 'Gemelo'].includes(ej.musculo) ? 'pierna'
  : ['Espalda', 'Bíceps'].includes(ej.musculo) || ej.patron === 'posterior' ? 'tiron' : 'empuje';

// Ejercicios que se pueden encadenar por tiempo, sin máquinas ni cargas que haya que colocar.
const APTOS = new Set(['sentadilla-libre', 'zancada-atras', 'puente', 'flexiones', 'flexiones-rodillas', 'diamante', 'fondos-silla', 'pike', 'superman', 'ytw', 'jacks', 'marcha', 'climbers', 'burpees',
  'plancha', 'dead-bug', 'crunch', 'elevacion-piernas', 'goblet', 'zancadas', 'hombro-mancuernas', 'pajaros', 'curl-mancuernas']);
const ORDEN = {
  completo: ['pierna', 'empuje', 'cardio', 'abdomen', 'pierna', 'tiron', 'cardio', 'abdomen'],
  pierna: ['pierna', 'cardio', 'pierna', 'abdomen'],
  torso: ['empuje', 'cardio', 'tiron', 'abdomen'],
  abdomen: ['abdomen', 'cardio', 'abdomen', 'pierna'],
};

export const nombreHiit = c => `${TIPOS[c.formato]} ${c.foco === 'completo' ? 'de cuerpo completo' : 'de ' + FOCOS[c.foco].toLowerCase()}`;

export function configInicial(p) {
  const [trabajo, pausa] = [[20, 40], [30, 30], [40, 20]][p.nivel - 1];
  // 60/60 es el formato más estudiado con sobrepeso y diabetes tipo 2 (Frontiers 2025).
  if (p.salud?.includes('insulina') && p.nivel > 1) return { formato: 'hiit', trabajo: 60, pausa: 60, descanso: 60, minutos: 20, foco: 'completo', material: '', semilla: 1 };
  return { formato: 'hiit', trabajo, pausa, descanso: 60, minutos: p.nivel === 1 ? 10 : 15, foco: 'completo', material: '', semilla: 1 };
}

const banco = (c, p) => {
  const a = analizar(p);
  return EJERCICIOS.filter(x => (x.patron === 'intervalo' || APTOS.has(x.id)) && x.nivel <= p.nivel
    && x.eq.every(q => q === c.material) && !x.mol.some(m => p.molestias.includes(m)) && !(x.impacto && a.sinImpacto));
};

/** Cuántos ejercicios y rondas caben en el tiempo elegido. */
export function medidas(c, max = 8) {
  if (c.formato === 'tabata') { const bloques = Math.max(1, Math.floor((c.minutos * 60 - PREPARACION + 60) / 300)); return { n: bloques * 2, rondas: bloques }; }
  let mejor = null, base = Math.min(4, max);
  while (base > 2 && segundos({ ...c, rondas: 1, ids: Array(base).fill('') }) > c.minutos * 60) base--;
  for (let n = base; n <= max; n++) for (let r = 1; r <= 10; r++) {
    const t = segundos({ ...c, rondas: r, ids: Array(n).fill('') }), sobra = c.minutos * 60 - t;
    if (sobra < 0 && !(n === base && r === 1)) continue;
    const nota = Math.abs(sobra) + (r === 1 ? 45 : 0) + Math.abs(n - 6) * 8;
    if (!mejor || nota < mejor.nota) mejor = { n, rondas: r, nota };
  }
  return { n: mejor.n, rondas: mejor.rondas };
}

/** Crea un circuito alternando zonas. `previos` conserva los ejercicios ya elegidos al cambiar solo los tiempos. */
export function crearHiit(c, p, previos = []) {
  const pool = banco(c, p), { n, rondas } = medidas(c, Math.min(8, Math.max(2, pool.length))), rnd = azar(c.semilla);
  const ids = previos.slice(0, n), orden = ORDEN[c.foco];
  while (ids.length < n) {
    const k = ids.length, quiere = orden[k % orden.length], ant = k ? porId(ids[k - 1]) : null;
    const nota = x => rnd() * 2 + (zona(x) === quiere ? 10 : 0) + (x.eq.length ? 2 : 0) - (ids.includes(x.id) ? 30 : 0)
      - (x.id === ant?.id ? 100 : 0) - (ant && zona(x) === zona(ant) ? 5 : 0);
    ids.push(pool.map(x => [nota(x), x.id]).sort((a, b) => b[0] - a[0])[0][1]);
  }
  return { ...c, rondas, ids };
}

export function alternativasHiit(c, k, p) {
  const z = zona(porId(c.ids[k]));
  return banco(c, p).filter(x => !c.ids.includes(x.id)).map(x => [(zona(x) === z ? 10 : 0) + (x.eq.length ? 1 : 0), x]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

/** Secuencia completa: preparación, trabajo, pausas y descansos. k = posición en ids. */
export function pasos(c) {
  const l = [{ fase: 'prep', seg: PREPARACION, k: 0, ronda: 1 }];
  const orden = c.formato === 'tabata'
    ? Array.from({ length: c.rondas }, (_, r) => Array.from({ length: 8 }, (_, i) => r * 2 + i % 2))
    : Array.from({ length: c.rondas }, () => c.ids.map((_, k) => k));
  const [trabajo, pausa, descanso] = c.formato === 'tabata' ? [20, 10, 60] : [c.trabajo, c.pausa, c.descanso];
  orden.forEach((ronda, r) => ronda.forEach((k, i) => {
    l.push({ fase: 'trabajo', seg: trabajo, k, ronda: r + 1, i: i + 1, de: ronda.length });
    const sig = ronda[i + 1] ?? orden[r + 1]?.[0];
    if (sig !== undefined) l.push(i + 1 < ronda.length ? { fase: 'pausa', seg: pausa, k: sig, ronda: r + 1 } : { fase: 'descanso', seg: descanso, k: sig, ronda: r + 2 });
  }));
  return l;
}
export const segundos = c => pasos(c).reduce((t, x) => t + x.seg, 0);

/** Paso que toca a los `seg` segundos; null si ya ha terminado. */
export function enMomento(seg, lista) {
  let t = 0;
  for (let i = 0; i < lista.length; i++) { if (seg < t + lista[i].seg) return { i, resta: t + lista[i].seg - seg }; t += lista[i].seg; }
  return null;
}
export const inicioDe = (i, lista) => lista.slice(0, i).reduce((t, x) => t + x.seg, 0);
