import { porId } from './ejercicios.js';
import { OBJETIVOS, MATERIAL, MOLESTIAS, FORMATOS, REPARTOS } from './plan.js';
import { FOCOS, TIPOS, MINUTOS, LIMITES as TOPES } from './hiit.js';
import { SALUD, INTENSIDAD, DURACIONES } from './semana.js';

const CLAVE = 'rutina.v1';
export const vacio = () => ({ v: 1, perfil: null, plan: null, sesiones: [], pesos: [], activa: null, hiit: null, hiitActiva: null, hiits: [], actividad: [] });

const entre = (n, a, b) => typeof n === 'number' && Number.isFinite(n) && n >= a && n <= b;
const lista = (x, ok) => Array.isArray(x) && x.every(ok);
const en = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);

const LIMITES = { edad: [14, 95, 'La edad debe estar entre 14 y 95 años.'], altura: [120, 230, 'La altura debe estar entre 120 y 230 cm.'], peso: [30, 300, 'El peso debe estar entre 30 y 300 kg.'] };
export function erroresPerfil(p) {
  const e = {};
  for (const [k, [a, b, t]] of Object.entries(LIMITES)) if (!entre(p[k], a, b)) e[k] = t;
  return e;
}
const deporteOk = d => typeof d.nombre === 'string' && d.nombre.length > 0 && d.nombre.length <= 30 && lista(d.dias, x => Number.isInteger(x) && entre(x, 1, 7)) && d.dias.length > 0 && new Set(d.dias).size === d.dias.length
  && DURACIONES.includes(d.min) && en(INTENSIDAD, String(d.intensidad)) && typeof d.intensidad === 'number';
const actividadOk = x => x && ['caminata', 'deporte'].includes(x.tipo) && typeof x.nombre === 'string' && x.nombre.length <= 30 && entre(x.fecha, 0, 1e14) && entre(x.min, 1, 600) && [1, 2].includes(x.factor);
export const CINTURA = [40, 250];
const perfilOk = p => p && !Object.keys(erroresPerfil(p)).length && en(OBJETIVOS, p.objetivo) && ['', 'h', 'm'].includes(p.sexo)
  && [1, 2, 3].includes(p.nivel) && [2, 3, 4, 5, 6].includes(p.dias) && [30, 45, 60, 75].includes(p.minutos)
  && ['gym', 'casa'].includes(p.lugar) && lista(p.material, k => en(MATERIAL, k)) && lista(p.molestias, k => en(MOLESTIAS, k))
  && (p.reparto === undefined || en(REPARTOS, p.reparto)) && (p.salud === undefined || lista(p.salud, k => en(SALUD, k))) && (p.deporte == null || deporteOk(p.deporte));
const formatoOk = i => i.formato === undefined || en(FORMATOS, i.formato);
const intOk = i => (i.formato === undefined) === (i.int === undefined) && (!i.int || (entre(i.int.trabajo, 5, 300) && entre(i.int.pausa, 0, 300) && Number.isInteger(i.int.rondas) && entre(i.int.rondas, 1, 60)));
const itemOk = i => i && !!porId(i.id) && Number.isInteger(i.series) && entre(i.series, 1, 10) && entre(i.min, 1, 600) && entre(i.max, i.min, 600) && entre(i.descanso, 0, 900) && formatoOk(i) && intOk(i);
const serieOk = s => s && (s.kg === null || entre(s.kg, 0, 1000)) && entre(s.reps, 0, 3600);
const sueltaOk = s => s.suelta === undefined || s.suelta === true; // un día suelto no hace avanzar el plan
const sesionOk = s => s && sueltaOk(s) && typeof s.nombre === 'string' && entre(s.inicio, 0, 1e14) && entre(s.fin, s.inicio, 1e14) && Number.isInteger(s.dia) && entre(s.dia, 0, 6)
  && lista(s.items, i => i && !!porId(i.id) && formatoOk(i) && lista(i.series, serieOk));
const activaOk = a => a && sueltaOk(a) && typeof a.nombre === 'string' && Number.isInteger(a.dia) && entre(a.dia, 0, 6) && entre(a.inicio, 0, 1e14) && Array.isArray(a.items) && a.items.length > 0
  && Number.isInteger(a.pos) && entre(a.pos, 0, a.items.length - 1)
  && a.items.every(i => itemOk(i) && (i.desde === undefined || entre(i.desde, 0, 1e14)) && lista(i.hechas, s => serieOk(s) && typeof s.ok === 'boolean') && i.hechas.length > 0);

const idsOk = l => lista(l, id => !!porId(id)) && l.length > 0 && l.length <= 20;
const hiitOk = c => c && en(TIPOS, c.formato) && en(FOCOS, c.foco) && ['', 'mancuernas'].includes(c.material) && MINUTOS.includes(c.minutos) && entre(c.trabajo, ...TOPES.trabajo) && entre(c.pausa, ...TOPES.pausa)
  && [30, 60, 90].includes(c.descanso) && entre(c.semilla, 0, 1e12) && Number.isInteger(c.rondas) && entre(c.rondas, 1, 10) && idsOk(c.ids) && (c.formato !== 'tabata' || c.ids.length === c.rondas * 2);
const hiitActivaOk = a => a && hiitOk(a.c) && entre(a.base, 0, 1e8) && (a.desde === null || entre(a.desde, 0, 1e14)) && Number.isInteger(a.i) && entre(a.i, 0, 400) && entre(a.trabajado, 0, 1e6) && entre(a.hechos, 0, 400) && entre(a.inicio, 0, 1e14);
const hechoOk = h => h && typeof h.nombre === 'string' && entre(h.inicio, 0, 1e14) && entre(h.fin, h.inicio, 1e14) && entre(h.trabajado, 0, 1e6) && entre(h.hechos, 0, 400) && entre(h.total, 0, 400) && idsOk(h.ids);

/** Devuelve datos limpios o lanza un Error con un texto que se puede enseñar. */
export function validarCopia(texto) {
  let d;
  try { d = JSON.parse(texto); } catch { throw new Error('El archivo no es una copia de esta app.'); }
  if (!d || d.v !== 1 || !Array.isArray(d.sesiones) || !Array.isArray(d.pesos)) throw new Error('El archivo no es una copia de esta app.');
  const ok = (d.perfil === null || perfilOk(d.perfil))
    && (d.plan === null || (d.plan && entre(d.plan.semilla, 0, 1e12) && lista(d.plan.dias, x => x && typeof x.nombre === 'string' && lista(x.items, itemOk)) && d.plan.dias.length > 0 && d.plan.dias.length < 8))
    && !!d.perfil === !!d.plan && d.sesiones.every(sesionOk) && d.pesos.every(x => x && entre(x.fecha, 0, 1e14) && entre(x.kg, 30, 300) && (x.cintura === undefined || entre(x.cintura, ...CINTURA)))
    && (d.activa == null || activaOk(d.activa))
    && (d.hiit == null || hiitOk(d.hiit)) && (d.hiitActiva == null || hiitActivaOk(d.hiitActiva)) && (d.hiits === undefined || lista(d.hiits, hechoOk)) && (d.actividad === undefined || lista(d.actividad, actividadOk));
  if (!ok) throw new Error('La copia está dañada. No he cambiado tus datos.');
  return { v: 1, perfil: d.perfil, plan: d.plan, sesiones: d.sesiones, pesos: d.pesos, activa: d.activa ?? null, hiit: d.hiit ?? null, hiitActiva: d.hiitActiva ?? null, hiits: d.hiits ?? [], actividad: d.actividad ?? [] };
}

/** Comprueba una sesión terminada tras corregirla. Devuelve un texto si hay algo mal. */
export function errorSesion(s) {
  for (const i of s.items) {
    const ej = porId(i.id), tope = ej.unidad === 'min' ? 600 : 3600;
    for (const x of i.series) {
      if (ej.k ? !entre(x.kg, 0, 1000) : x.kg !== null) return `${ej.nombre}: el peso debe estar entre 0 y 1000 kg.`;
      if (!Number.isInteger(x.reps) || !entre(x.reps, 1, tope)) return `${ej.nombre}: escribe un número entero de ${{ reps: 'repeticiones', seg: 'segundos', min: 'minutos' }[ej.unidad]}, entre 1 y ${tope}.`;
    }
  }
  if (!s.items.some(i => i.series.length)) return 'La sesión se quedaría vacía. Si no la quieres, bórrala desde el historial.';
  return sesionOk(s) ? '' : 'La duración debe estar entre 1 y 600 minutos.';
}

export function cargar(almacen = localStorage) {
  const t = almacen.getItem(CLAVE);
  if (!t) return vacio();
  try { return validarCopia(t); } catch {
    almacen.setItem(CLAVE + '.danado', t); // se conserva por si se puede recuperar
    return vacio();
  }
}
export function guardar(d, almacen = localStorage) {
  try { almacen.setItem(CLAVE, JSON.stringify(d)); return true; } catch { return false; }
}
