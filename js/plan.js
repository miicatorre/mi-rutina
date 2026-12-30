import { EJERCICIOS, porId } from './ejercicios.js';

export const OBJETIVOS = { musculo: 'Ganar músculo', fuerza: 'Ganar fuerza', grasa: 'Perder grasa', tono: 'Tonificar' };
export const MATERIAL = { mancuernas: 'Mancuernas', banda: 'Bandas elásticas', banco: 'Banco', dominadas: 'Barra de dominadas', barra: 'Barra, discos y soporte' };
export const MOLESTIAS = { rodilla: 'Rodilla', lumbar: 'Zona lumbar', hombro: 'Hombro', muneca: 'Muñeca' };
const COMPUESTOS = new Set(['sentadilla', 'bisagra', 'zancada', 'gluteo', 'empuje-h', 'empuje-v', 'traccion-h', 'traccion-v']);

// reps [mín, máx] y descanso en segundos: [compuestos, aislados]
const ESQUEMAS = {
  musculo: { series: 3, reps: [[8, 12], [10, 15]], descanso: [90, 60], cardio: 0 },
  fuerza: { series: 4, reps: [[4, 6], [8, 12]], descanso: [180, 75], cardio: 0 },
  grasa: { series: 3, reps: [[10, 15], [12, 15]], descanso: [60, 45], cardio: 12 },
  tono: { series: 3, reps: [[10, 15], [12, 15]], descanso: [60, 45], cardio: 6 },
};

// Con resistencia a la insulina: músculos grandes primero, 10-12 repeticiones y cardio en cada sesión (Church 2010, ACSM 2022).
const INSULINA = { series: 3, reps: [[10, 12], [10, 15]], descanso: [75, 60], cardio: 15 };
const DIAS_INSULINA = {
  cuerpoA: ['sentadilla', 'traccion-h', 'empuje-h', 'bisagra', 'empuje-v', 'core', 'femoral', 'traccion-v'],
  cuerpoB: ['bisagra', 'traccion-v', 'empuje-v', 'zancada', 'traccion-h', 'core', 'empuje-h', 'gemelo'],
  cuerpoC: ['gluteo', 'empuje-h', 'traccion-v', 'cuadriceps', 'femoral', 'core', 'traccion-h', 'lateral'],
};
// Al final de la fuerza, antes del cardio: poco volumen para lo que los grandes ejercicios trabajan solo de paso.
// El abdomen va en todos los de cuerpo completo aunque no quepa en el tiempo elegido.
const ESPECIFICOS = {
  cuerpoA: ['core', 'biceps', 'lateral'], cuerpoB: ['core', 'triceps', 'gemelo'], cuerpoC: ['core', 'biceps', 'triceps'],
  torsoA: ['biceps', 'triceps'], torsoB: ['biceps', 'triceps'], piernaA: ['gemelo'], piernaB: ['gemelo'], empuje: ['triceps', 'lateral'], traccion: ['biceps', 'posterior'],
};

const DIAS = {
  cuerpoA: ['Cuerpo completo A', ['sentadilla', 'empuje-h', 'traccion-h', 'bisagra', 'core', 'lateral', 'biceps', 'triceps']],
  cuerpoB: ['Cuerpo completo B', ['bisagra', 'traccion-v', 'empuje-v', 'zancada', 'core', 'triceps', 'femoral', 'gemelo']],
  cuerpoC: ['Cuerpo completo C', ['gluteo', 'empuje-h', 'traccion-v', 'cuadriceps', 'core', 'posterior', 'biceps', 'gemelo']],
  torsoA: ['Tren superior A', ['empuje-h', 'traccion-h', 'empuje-v', 'traccion-v', 'biceps', 'triceps', 'lateral', 'posterior']],
  piernaA: ['Tren inferior A', ['sentadilla', 'bisagra', 'zancada', 'femoral', 'core', 'gemelo', 'cuadriceps', 'gluteo']],
  torsoB: ['Tren superior B', ['traccion-v', 'empuje-h', 'traccion-h', 'lateral', 'pecho', 'triceps', 'biceps', 'posterior']],
  piernaB: ['Tren inferior B', ['gluteo', 'sentadilla', 'femoral', 'cuadriceps', 'core', 'gemelo', 'zancada']],
  empuje: ['Empuje', ['empuje-h', 'empuje-v', 'pecho', 'lateral', 'triceps', 'triceps', 'core']],
  traccion: ['Tirón', ['traccion-v', 'traccion-h', 'posterior', 'biceps', 'traccion-h', 'biceps', 'core']],
};
const SEMANAS = {
  2: ['cuerpoA', 'cuerpoB'],
  3: ['cuerpoA', 'cuerpoB', 'cuerpoC'],
  4: ['torsoA', 'piernaA', 'torsoB', 'piernaB'],
  5: ['torsoA', 'piernaA', 'empuje', 'traccion', 'piernaB'],
  6: ['empuje', 'traccion', 'piernaA', 'empuje', 'traccion', 'piernaB'],
};

export const REPARTOS = { equilibrado: 'Equilibrado', musculos: 'Por músculos' };
// Por músculos: [nombre, músculos del día, movimientos]. El abdomen y el cardio se añaden aparte.
const GLUTEO = ['gluteo', 'bisagra', 'zancada', 'gluteo', 'femoral', 'gluteo', 'zancada'];
const PIERNA = ['sentadilla', 'bisagra', 'cuadriceps', 'femoral', 'zancada', 'gemelo', 'sentadilla'];
const BAJO = ['Glúteo', 'Cuádriceps', 'Isquios', 'Gemelo'];
const DIAS_MUSCULOS = {
  bajo: ['Glúteo y pierna', BAJO, ['gluteo', 'sentadilla', 'bisagra', 'zancada', 'femoral', 'gemelo', 'cuadriceps']],
  alto: ['Espalda, pecho y brazos', ['Espalda', 'Pecho', 'Hombro', 'Bíceps', 'Tríceps'], ['traccion-v', 'empuje-h', 'traccion-h', 'empuje-v', 'biceps', 'triceps', 'lateral']],
  gluteo: ['Glúteo', ['Glúteo', 'Isquios'], GLUTEO],
  pierna: ['Pierna', BAJO, PIERNA],
  espalda: ['Espalda y bíceps', ['Espalda', 'Bíceps'], ['traccion-v', 'traccion-h', 'biceps', 'traccion-h', 'biceps', 'posterior', 'traccion-v']],
  empuje: ['Pecho, hombro y tríceps', ['Pecho', 'Hombro', 'Tríceps'], ['empuje-h', 'empuje-v', 'triceps', 'empuje-h', 'lateral', 'triceps', 'pecho']],
  pecho: ['Pecho y tríceps', ['Pecho', 'Tríceps'], ['empuje-h', 'empuje-h', 'triceps', 'pecho', 'triceps', 'empuje-h']],
  hombro: ['Hombro y brazos', ['Hombro', 'Bíceps', 'Tríceps'], ['empuje-v', 'lateral', 'biceps', 'triceps', 'posterior', 'biceps', 'triceps']],
};
const SEMANAS_MUSCULOS = {
  2: ['bajo', 'alto'],
  3: ['bajo', 'espalda', 'empuje'],
  4: ['gluteo', 'espalda', 'pierna', 'empuje'],
  5: ['gluteo', 'espalda', 'pecho', 'pierna', 'hombro'],
  6: ['gluteo', 'espalda', 'empuje', 'pierna', 'espalda', 'hombro'],
};
export const SUELTOS = {
  gluteo: ['Glúteo', ['Glúteo', 'Isquios'], GLUTEO],
  pierna: ['Pierna', BAJO, PIERNA],
  espalda: ['Espalda', ['Espalda'], ['traccion-v', 'traccion-h', 'traccion-h', 'traccion-v', 'posterior', 'traccion-h']],
  pecho: ['Pecho', ['Pecho'], ['empuje-h', 'empuje-h', 'pecho', 'empuje-h', 'pecho']],
  hombro: ['Hombro', ['Hombro'], ['empuje-v', 'lateral', 'posterior', 'empuje-v', 'lateral', 'posterior']],
  brazos: ['Brazos', ['Bíceps', 'Tríceps'], ['biceps', 'triceps', 'biceps', 'triceps', 'biceps', 'triceps']],
  abdomen: ['Abdomen', ['Abdomen'], ['core', 'core', 'core', 'core', 'core']],
};

export const imc = p => p.peso / (p.altura / 100) ** 2;

/** Traduce edad y medidas a ajustes concretos, con el motivo para mostrarlo. */
export function analizar(p) {
  const i = imc(p), ajustes = [];
  let objetivo = p.objetivo;
  const menor = p.edad < 18;
  if (objetivo === 'grasa' && (menor || i < 18.5)) {
    objetivo = 'tono';
    ajustes.push(menor
      ? 'Con menos de 18 años no preparo planes para perder grasa. Este es un plan general de fuerza; consulta con un profesional si te preocupa tu peso.'
      : 'Tu peso ya es bajo para tu altura, así que no preparo un plan para perder grasa. Este es un plan general de fuerza; consulta con un profesional sanitario si quieres adelgazar.');
  }
  const mayor = p.edad >= 50, senior = p.edad >= 65;
  const sinImpacto = p.edad >= 60 || (!menor && i >= 30) || p.molestias.includes('rodilla');
  if (menor && objetivo === 'fuerza') ajustes.push('Por tu edad, el plan usa 8 repeticiones o más en lugar de cargas máximas.');
  if (mayor) ajustes.push(`Por tu edad, hay ${senior ? 'menos series, ' : ''}más descanso y no se usan cargas máximas.`);
  if (sinImpacto) ajustes.push('El cardio es sin saltos para cuidar las articulaciones.');
  if (p.nivel === 1) ajustes.push('Empiezas con menos series para aprender la técnica.');
  if (p.nivel === 1 && p.dias >= 5) ajustes.push('Para empezar suelen bastar 3 días. Si te notas muy cansado, baja los días en tu perfil.');
  const insulina = !!p.salud?.includes('insulina'), d = p.deporte, deporteFuerte = d?.intensidad === 2 ? d.dias.length : 0;
  const porMusculos = p.reparto === 'musculos';
  if (porMusculos) ajustes.push('Repartes por músculos, así que cada uno se trabaja a fondo menos días por semana. Si te saltas una sesión, retómala donde la dejaste.');
  if (insulina) ajustes.push((porMusculos ? 'Por la resistencia a la insulina, cada sesión termina con cardio.' : 'Por la resistencia a la insulina, cada sesión trabaja primero los músculos grandes y termina con cardio.') + ' Complementa tu tratamiento, no lo sustituye.');
  if (insulina && !porMusculos && p.minutos >= 45) ajustes.push('Antes del cardio hay ejercicios cortos para brazos, hombros o gemelos. Por eso la sesión suele durar entre 5 y 15 minutos más de lo que elegiste; si vas con prisa, sáltate esos primero.');
  if (deporteFuerte >= 2) ajustes.push(`${d.nombre} ya te da ${deporteFuerte} días de esfuerzo fuerte, así que el cardio de las sesiones es a ritmo continuo.`);
  if (d && p.dias + d.dias.length > 6) ajustes.push(`Entre la fuerza y ${d.nombre} no te queda descanso suficiente. Con 2 o 3 días de fuerza basta para progresar.`);
  return { objetivo, menor, mayor, senior, sinImpacto, insulina, deporteFuerte, imc: i, ajustes };
}

export const materialDe = p => p.lugar === 'gym'
  ? ['maquina', 'polea', ...Object.keys(MATERIAL)] : p.material;

export function apto(ej, p, material = materialDe(p), a = analizar(p)) {
  return ej.eq.every(q => material.includes(q))
    && !ej.mol.some(m => p.molestias.includes(m))
    && !(ej.impacto && a.sinImpacto);
}

const esquema = a => a.insulina && a.objetivo !== 'fuerza' ? INSULINA : a.insulina ? { ...ESQUEMAS.fuerza, cardio: 15 } : ESQUEMAS[a.objetivo];
export function prescripcion(ej, p, a = analizar(p)) {
  const q = esquema(a), comp = COMPUESTOS.has(ej.patron), j = comp ? 0 : 1;
  if (ej.unidad === 'min') {
    const t = Math.max(6, Math.min(q.cardio, Math.floor(p.minutos / 4)));
    return { id: ej.id, series: 1, min: t, max: t, descanso: 0 };
  }
  let series = q.series - (p.nivel === 1 ? 1 : 0) + (p.nivel === 3 && comp ? 1 : 0) - (a.senior ? 1 : 0);
  series = Math.min(a.insulina && a.objetivo !== 'fuerza' ? 3 : 4, Math.max(2, series));
  let [min, max] = q.reps[j], descanso = q.descanso[j];
  // Las cargas altas solo tienen sentido con barra o máquina.
  const pesado = ej.k && !ej.asistido && (ej.eq.includes('barra') || ej.eq.includes('maquina'));
  if (comp && a.objetivo === 'fuerza') {
    if (!pesado) { [min, max] = [8, 12]; descanso = 120; }
    else if (a.menor || a.senior) [min, max] = [8, 12];
    else if (a.mayor || p.nivel === 1) [min, max] = [6, 8];
  }
  if (ej.id === 'dominadas') [min, max] = [4, 10];
  else if (!ej.k && comp) [min, max] = [10, 20];
  if (ej.unidad === 'seg') [min, max] = [[20, 30], [30, 45], [45, 60]][p.nivel - 1];
  return { id: ej.id, series, min, max, descanso: descanso + (a.mayor ? 30 : 0) };
}

export const FORMATOS = { continuo: 'Ritmo continuo', hiit: 'HIIT', tabata: 'Tabata' };

/** Cambia el formato de un cardio. En la cinta no: cambiar de velocidad cada pocos segundos no es seguro. */
export function conFormato(it, formato, p) {
  const ej = porId(it.id), base = prescripcion(ej, p);
  if (ej.unidad !== 'min' || ej.continuo || formato === 'continuo') return base;
  if (formato === 'tabata') return { ...base, min: 4, max: 4, descanso: 60, formato, int: { trabajo: 20, pausa: 10, rondas: 8 } };
  const rondas = Math.min(10, base.max), [trabajo, pausa] = [[20, 40], [30, 30], [40, 20]][p.nivel - 1];
  return { ...base, min: rondas, max: rondas, descanso: 60, formato, int: { trabajo, pausa, rondas } };
}

/** Los intervalos intensos solo se proponen solos si no hay motivos para ir con cautela. */
export const intensoApto = (p, a = analizar(p)) => p.nivel >= 2 && !a.menor && !a.sinImpacto && p.edad < 60 && !p.molestias.length;

export const PREPARACION = 10;
/** En qué punto de los intervalos estamos a los `seg` segundos de empezar. */
export function faseDe(seg, { trabajo, pausa, rondas }) {
  if (seg < PREPARACION) return { fase: 'prep', ronda: 1, resta: PREPARACION - seg };
  const t = seg - PREPARACION, ciclo = trabajo + pausa;
  if (t >= rondas * ciclo - pausa) return { fase: 'fin', ronda: rondas, resta: 0 }; // sin pausa tras la última ronda
  const ronda = Math.floor(t / ciclo) + 1, d = t % ciclo;
  return d < trabajo ? { fase: 'trabajo', ronda, resta: trabajo - d } : { fase: 'pausa', ronda, resta: ciclo - d };
}

/** Minutos aproximados, contando descansos, cambios de lado y preparación. */
export function duracion(items) {
  const s = items.reduce((t, it) => {
    const ej = porId(it.id);
    if (ej.unidad === 'min') return t + it.max * 60 + 60;
    const trabajo = (ej.unidad === 'seg' ? it.max : it.max * 3.5) * (ej.lado ? 2 : 1);
    return t + it.series * trabajo + (it.series - 1) * it.descanso + 75;
  }, 300);
  return Math.round(s / 60);
}

// Generador pseudoaleatorio con semilla: el mismo perfil y semilla dan el mismo plan.
export function azar(s) {
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
}

const candidatosDe = (p, a) => EJERCICIOS.filter(x => x.nivel <= p.nivel && apto(x, p, undefined, a)
  && !(x.eq.includes('barra') && x.k && pesoInicial(x, p, 10) < 20));

/** Añade los específicos a un plan, nuevo o ya guardado, sin tocar lo que tiene. Solo una vez. Devuelve si lo ha cambiado. */
export function ponerEspecificos(plan, p) {
  const a = analizar(p);
  if (!a.insulina || p.reparto === 'musculos' || p.minutos < 45 || plan.especificos || plan.dias.length !== p.dias) return false;
  const rnd = azar(plan.semilla + 7919), lista = candidatosDe(p, a), veces = id => plan.dias.flatMap(d => d.items).filter(i => i.id === id).length;
  plan.dias.forEach((d, n) => {
    for (const patron of ESPECIFICOS[SEMANAS[p.dias][n]]) {
      if (d.items.some(i => porId(i.id).patron === patron)) continue;
      const nota = x => rnd() - veces(x.id) * 4 + (x.eq.length && !(p.lugar === 'gym' && x.eq.includes('banda')) ? 5 : 0);
      const ej = lista.filter(x => x.patron === patron).map(x => [nota(x), x]).sort((x, y) => y[0] - x[0])[0]?.[1];
      if (!ej) continue;
      const cardio = d.items.findIndex(i => porId(i.id).unidad === 'min');
      d.items.splice(cardio < 0 ? d.items.length : cardio, 0, patron === 'core' ? prescripcion(ej, p, a) : { ...prescripcion(ej, p, a), series: 2 });
    }
  });
  plan.especificos = true;
  return true;
}

/** Prepara un generador de sesiones que comparte semilla y evita repetir ejercicios entre días. */
function generador(p, semilla) {
  const a = analizar(p), rnd = azar(semilla), usados = new Map(), candidatos = candidatosDe(p, a);
  const nota = ej => {
    let n = rnd() * 2.5 - (usados.get(ej.id) || 0) * 4;
    if (ej.eq.length && !(p.lugar === 'gym' && ej.eq.includes('banda'))) n += 5;
    if (p.nivel === 1 && ej.eq.includes('maquina')) n += 2;
    if (p.nivel > 1 && COMPUESTOS.has(ej.patron) && ej.eq.includes('barra')) n += a.objetivo === 'fuerza' ? 4 : 1.5;
    if (ej.id === 'dominadas') n += 1;
    return n;
  };
  const elegir = (patron, dentro, vale = () => true) => {
    const c = candidatos.filter(x => x.patron === patron && !dentro.has(x.id) && vale(x)).map(x => [nota(x), x]).sort((x, y) => y[0] - x[0]);
    return c[0]?.[1];
  };
  const usar = id => usados.set(id, (usados.get(id) || 0) + 1);
  // musculos: los del día, si es por músculos. En esos días el abdomen tiene el sitio reservado.
  return ({ nombre, patrones, musculos, formato = null }) => {
    const dentro = new Set(), items = [];
    const cardio = esquema(a).cardio ? elegir('cardio', dentro, x => !formato || !x.continuo) : null;
    if (cardio) usar(cardio.id);
    const final = !cardio ? [] : [formato ? conFormato({ id: cardio.id }, formato, p) : prescripcion(cardio, p, a)];
    const core = musculos && !musculos.includes('Abdomen') ? elegir('core', dentro) : null, reserva = core ? [prescripcion(core, p, a)] : [];
    if (core) usar(core.id);
    const total = (...mas) => duracion([...items, ...mas, ...reserva, ...final]);
    for (const pat of patrones) {
      const ej = elegir(pat, dentro);
      if (!ej) continue;
      const it = prescripcion(ej, p, a), pasa = () => total(it) > p.minutos;
      while (items.length < 3 && it.series > 2 && pasa()) it.series--;
      if (items.length >= 2 && pasa()) continue;
      items.push(it); dentro.add(ej.id); usar(ej.id);
    }
    // Si queda sitio (poco material o molestias), completa con otros ejercicios aptos.
    const completar = (hasta, vale) => {
      for (const ej of candidatos) {
        if (items.length >= hasta) break;
        if (dentro.has(ej.id) || ej.patron === 'cardio' || ej.patron === 'intervalo' || ej.id === core?.id || !vale(ej)) continue;
        const it = prescripcion(ej, p, a);
        if (total(it) > p.minutos) continue;
        items.push(it); dentro.add(ej.id);
      }
    };
    completar(4, ej => !musculos || musculos.includes(ej.musculo));
    if (musculos) completar(3, ej => ej.musculo !== 'Abdomen' && BAJO.includes(ej.musculo) === BAJO.includes(musculos[0]));
    while (final.length && !final[0].formato && final[0].max > 4 && total() > p.minutos) final[0].min = --final[0].max;
    return { nombre, items: [...items, ...reserva, ...final] };
  };
}

export function generarPlan(p, semilla = 1) {
  const a = analizar(p), crear = generador(p, semilla), porMusculos = p.reparto === 'musculos';
  const dias = (porMusculos ? SEMANAS_MUSCULOS : SEMANAS)[p.dias].map((clave, n) => {
    // Como mucho dos días intensos por semana: uno de HIIT y otro de Tabata.
    const formato = intensoApto(p, a) && a.deporteFuerte < 2 ? { 0: 'hiit', 2: 'tabata' }[n] ?? null : null;
    if (porMusculos) { const [nombre, musculos, patrones] = DIAS_MUSCULOS[clave]; return crear({ nombre, patrones, musculos, formato }); }
    return crear({ nombre: DIAS[clave][0], patrones: a.insulina && DIAS_INSULINA[clave] || DIAS[clave][1], formato });
  });
  const plan = { semilla, dias };
  ponerEspecificos(plan, p);
  return plan;
}

/** Sesión de un solo grupo, fuera del plan. */
export function diaSuelto(clave, p, semilla = 1) {
  const [corto, musculos, patrones] = SUELTOS[clave];
  return generador(p, semilla)({ nombre: `Día de ${corto.toLowerCase()}`, patrones, musculos });
}

const TRACCION = new Set(['traccion-h', 'traccion-v']); // la espalda alta también trabaja en los de hombro posterior

/** Equivalentes: primero el mismo movimiento, después el mismo músculo. */
export function alternativas(id, motivo, p, excluidos = [], materialCasa = p.material) {
  const ej = porId(id), a = analizar(p);
  const material = motivo === 'casa' ? materialCasa : materialDe(p);
  // Si la barra o la polea están ocupadas, lo están para todos sus ejercicios.
  const ocupado = motivo === 'ocupada' ? ej.eq.filter(q => q === 'barra' || q === 'polea' || q === 'dominadas') : [];
  const buscar = nivel => EJERCICIOS
    .filter(x => x.id !== id && x.patron !== 'intervalo' && !excluidos.includes(x.id) && (x.musculo === ej.musculo || x.patron === ej.patron || (TRACCION.has(ej.patron) && x.patron === 'posterior'))
      && x.nivel <= nivel && apto(x, p, material, a) && !x.eq.some(q => ocupado.includes(q)))
    .map(x => [(x.patron === ej.patron ? 10 : x.musculo === ej.musculo ? 5 : 0) + (x.eq.length ? 2 : 0), x])
    .sort((x, y) => y[0] - x[0]).map(x => x[1]);
  const lista = buscar(Math.max(p.nivel, ej.nivel));
  return lista.length ? lista : buscar(3);
}

export const paso = ej => ej.eq.includes('maquina') ? 5 : ej.eq.includes('mancuernas') ? (ej.k < .1 ? 1 : 2)
  : ej.eq.includes('barra') && ej.inferior ? 5 : 2.5;

/** Peso de partida orientativo y prudente. null si el ejercicio no usa kilos. */
export function pesoInicial(ej, p, reps) {
  if (!ej.k) return null;
  // El peso que supera un IMC de 25 cuenta solo una cuarta parte: no equivale a más fuerza.
  const ref = 25 * (p.altura / 100) ** 2;
  const base = p.peso > ref ? ref + (p.peso - ref) * .25 : p.peso;
  const sexo = p.sexo === 'm' ? (ej.inferior ? .72 : .55) : p.sexo === 'h' ? 1 : (ej.inferior ? .8 : .7);
  const nivel = [.5, .75, 1][p.nivel - 1];
  const edad = p.edad < 18 ? .7 : Math.max(.6, 1 - Math.max(0, p.edad - 40) * .0075);
  const f = sexo * nivel * edad, s = paso(ej);
  if (ej.asistido) return Math.round(p.peso * Math.min(.6, .25 + .4 * (1 - f)) / s) * s;
  const r = reps <= 6 ? 1.12 : reps >= 15 ? .88 : 1;
  return Math.max(s, Math.floor(base * ej.k * f * r / s) * s);
}
