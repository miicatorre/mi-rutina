import test from 'node:test';
import assert from 'node:assert/strict';
import { EJERCICIOS, porId } from '../js/ejercicios.js';
import { analizar, generarPlan, ponerEspecificos, diaSuelto, SUELTOS, alternativas, pesoInicial, duracion, apto, conFormato, faseDe } from '../js/plan.js';
import { sugerencia, discosPorLado, records, recordsNuevos, unoRM, volumen } from '../js/progreso.js';
import { crearHiit, configInicial, pasos, segundos, enMomento, alternativasHiit, zona, MINUTOS, TIEMPOS, FOCOS } from '../js/hiit.js';
import { repartir, minutosSemana, FUENTES } from '../js/semana.js';
import { MONIGOTES, postura, resaltado } from '../js/monigotes.js';
import { vacio, validarCopia, cargar, guardar, erroresPerfil, errorSesion } from '../js/datos.js';

const P = (x = {}) => ({ objetivo: 'musculo', edad: 30, altura: 170, peso: 68, sexo: '', nivel: 2, dias: 3, minutos: 60, lugar: 'gym', material: [], molestias: [], ...x });
const S = (id, series, fin = 1) => ({ nombre: 'x', dia: 0, inicio: 0, fin, items: [{ id, series: series.map(([kg, reps]) => ({ kg, reps })) }] });

test('catálogo completo y sin duplicados', () => {
  assert.ok(EJERCICIOS.length >= 60);
  assert.equal(new Set(EJERCICIOS.map(x => x.id)).size, EJERCICIOS.length);
  for (const x of EJERCICIOS) { assert.match(x.video, /^[\w-]{11}$/); assert.ok(x.tecnica.length >= 3 && x.errores.length >= 2, x.id); }
});

test('todos los perfiles dan sesiones válidas, aptas y dentro del tiempo', () => {
  let n = 0;
  for (const objetivo of ['musculo', 'fuerza', 'grasa', 'tono']) for (const nivel of [1, 2, 3]) for (const dias of [2, 3, 4, 5, 6])
    for (const minutos of [30, 45, 60, 75]) for (const [lugar, material] of [['gym', []], ['casa', []], ['casa', ['mancuernas', 'banda']]])
      for (const edad of [15, 30, 55, 70]) for (const molestias of [[], ['rodilla'], ['rodilla', 'lumbar', 'hombro', 'muneca']]) {
        const p = P({ objetivo, nivel, dias, minutos, lugar, material, edad, molestias }), plan = generarPlan(p, 7), quien = JSON.stringify(p);
        assert.equal(plan.dias.length, dias);
        for (const d of plan.dias) {
          assert.ok(d.items.length >= 2, quien + d.items.map(i => i.id));
          assert.equal(new Set(d.items.map(i => i.id)).size, d.items.length, quien);
          assert.ok(d.items.every(i => apto(porId(i.id), p)), quien);
          assert.ok(duracion(d.items) <= minutos + 1, quien + duracion(d.items));
        }
        n++;
      }
  assert.ok(n > 1000);
});

test('el objetivo cambia repeticiones y descanso', () => {
  const f = generarPlan(P({ objetivo: 'fuerza' })).dias[0].items[0], g = generarPlan(P({ objetivo: 'grasa' })).dias[0].items[0];
  assert.deepEqual([f.min, f.max, f.descanso], [4, 6, 180]);
  assert.deepEqual([g.min, g.max, g.descanso], [10, 15, 60]);
});

test('misma semilla, mismo plan; otra semilla, otro plan', () => {
  assert.deepEqual(generarPlan(P(), 3), generarPlan(P(), 3));
  assert.notDeepEqual(generarPlan(P(), 3), generarPlan(P(), 4));
});

test('no hay plan de pérdida de grasa con peso bajo o menor de edad', () => {
  assert.equal(analizar(P({ objetivo: 'grasa', peso: 48 })).objetivo, 'tono');
  assert.equal(analizar(P({ objetivo: 'grasa', edad: 16 })).objetivo, 'tono');
  assert.equal(analizar(P({ objetivo: 'grasa' })).objetivo, 'grasa');
});

test('edad: sin cargas máximas y con más descanso', () => {
  const x = generarPlan(P({ objetivo: 'fuerza', edad: 70 })).dias[0].items[0];
  assert.ok(x.min >= 8 && x.descanso === 210);
});

test('siempre hay alternativa en casa sin material y con la máquina ocupada', () => {
  for (const x of EJERCICIOS) for (const nivel of [1, 2, 3]) {
    const p = P({ nivel });
    const c = alternativas(x.id, 'casa', p);
    if (x.eq.length) assert.ok(c.length, 'casa ' + x.id); // los que no usan material ya sirven en casa
    assert.ok(c.every(y => !y.eq.length && y.id !== x.id && (y.musculo === x.musculo || y.patron === x.patron || y.patron === 'posterior')));
    assert.ok(alternativas(x.id, 'ocupada', p).length, 'ocupada ' + x.id);
  }
  assert.ok(alternativas('press-banca', 'ocupada', P()).every(x => !x.eq.includes('barra')));
  assert.equal(alternativas('jalon', 'casa', P({ molestias: ['lumbar'] })).some(x => x.id === 'superman'), false);
});

test('pesos iniciales sensibles a medidas y edad', () => {
  const b = porId('prensa');
  assert.ok(pesoInicial(b, P({ edad: 65 }), 10) < pesoInicial(b, P(), 10));
  assert.ok(pesoInicial(b, P({ peso: 100, altura: 160 }), 10) < pesoInicial(b, P({ peso: 100, altura: 195 }), 10));
  assert.equal(pesoInicial(porId('flexiones'), P(), 10), null);
});

test('progresión: subir, mantener y bajar', () => {
  const it = { id: 'press-banca', series: 3, min: 8, max: 12 };
  const u = (...s) => sugerencia(it, P(), s);
  assert.equal(u().tipo, 'inicial');
  assert.deepEqual([u(S('press-banca', [[50, 12], [50, 12], [50, 12]])).tipo, u(S('press-banca', [[50, 12], [50, 12], [50, 12]])).kg], ['subir', 52.5]);
  assert.equal(u(S('press-banca', [[50, 12], [50, 12]])).tipo, 'mantener');
  const mal = f => S('press-banca', [[50, 8], [50, 7], [50, 6]], f);
  assert.equal(u(mal(1)).tipo, 'mantener');
  assert.deepEqual([u(mal(1), mal(2)).tipo, u(mal(1), mal(2)).kg], ['bajar', 45]);
});

test('dominada asistida: progresar es quitar ayuda', () => {
  const it = { id: 'dominada-asistida', series: 2, min: 8, max: 12 };
  assert.equal(sugerencia(it, P(), [S(it.id, [[30, 12], [30, 12]])]).kg, 25);
  assert.equal(sugerencia(it, P(), [S(it.id, [[30, 5], [30, 5]], 1), S(it.id, [[30, 5], [30, 5]], 2)]).kg, 35);
  assert.equal(records([S(it.id, [[30, 8]], 1), S(it.id, [[20, 8]], 2)])[0].valor, 20);
});

test('récords, 1RM, volumen y discos', () => {
  assert.equal(recordsNuevos(S('jalon', [[45, 8]], 2), [S('jalon', [[40, 8]], 1)]).length, 1);
  assert.equal(recordsNuevos(S('jalon', [[40, 8]], 2), []).length, 0);
  assert.equal(unoRM(100, 1), 100); assert.equal(unoRM(50, 20), null);
  assert.equal(volumen(S('press-mancuernas', [[10, 10]])), 200);
  assert.deepEqual(discosPorLado(67.5), { discos: [20, 2.5, 1.25], resto: 0 });
  assert.equal(discosPorLado(15), null);
});

test('copia de seguridad: ida y vuelta, y rechazo de datos dañados', () => {
  const p = P(), d = { ...vacio(), perfil: p, plan: generarPlan(p), sesiones: [S('jalon', [[40, 8]])] };
  assert.deepEqual(validarCopia(JSON.stringify(d)), d);
  for (const malo of ['', '{}', 'null', JSON.stringify({ ...d, perfil: { ...p, edad: '<img>' } }), JSON.stringify({ ...d, sesiones: [{ items: [{ id: 'nada' }] }] }), JSON.stringify({ ...d, plan: null })])
    assert.throws(() => validarCopia(malo));
  assert.ok(erroresPerfil({ edad: NaN, altura: 170, peso: 60 }).edad);
});

test('una sesión a medias sobrevive al cierre y lo dañado no se pierde', () => {
  const m = new Map(), al = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const p = P(), plan = generarPlan(p);
  const d = { ...vacio(), perfil: p, plan, activa: { dia: 0, nombre: 'A', inicio: 5, pos: 1, items: plan.dias[0].items.map(i => ({ ...i, hechas: [{ kg: 40, reps: 8, ok: true }] })) } };
  assert.ok(guardar(d, al)); assert.deepEqual(cargar(al), d);
  m.set('rutina.v1', 'roto'); assert.deepEqual(cargar(al), vacio()); assert.equal(m.get('rutina.v1.danado'), 'roto');
  assert.equal(guardar(d, { setItem() { throw new Error(); } }), false);
});

test('todo ejercicio de un plan ofrece alternativas que no están ya en la sesión', () => {
  for (const lugar of ['gym', 'casa']) for (const nivel of [1, 2, 3]) for (const dias of [2, 3, 4, 5, 6]) {
    const p = P({ lugar, nivel, dias, objetivo: 'grasa' });
    for (const d of generarPlan(p, 5).dias) for (const it of d.items)
      if (porId(it.id).eq.length) assert.ok(alternativas(it.id, 'ocupada', p, d.items.map(i => i.id)).length, `${lugar} ${nivel} ${it.id}`);
  }
});

test('HIIT y Tabata: intervalos, límites y quién los recibe', () => {
  const p = P({ objetivo: 'grasa' }), t = conFormato({ id: 'bici' }, 'tabata', p), h = conFormato({ id: 'bici' }, 'hiit', p);
  assert.deepEqual([t.int, t.max], [{ trabajo: 20, pausa: 10, rondas: 8 }, 4]);
  assert.deepEqual(h.int, { trabajo: 30, pausa: 30, rondas: 10 });
  assert.equal(conFormato({ id: 'bici' }, 'hiit', P({ objetivo: 'grasa', nivel: 1 })).int.trabajo, 20);
  assert.equal(conFormato({ id: 'cinta' }, 'tabata', p).int, undefined);
  assert.equal(conFormato(t, 'continuo', p).formato, undefined);
  const formatos = q => generarPlan(q, 2).dias.flatMap(d => d.items).map(i => i.formato).filter(Boolean);
  assert.deepEqual(formatos(P({ objetivo: 'grasa', dias: 6 })), ['hiit', 'tabata']);
  for (const x of [{ nivel: 1 }, { edad: 65 }, { edad: 16 }, { peso: 100 }, { molestias: ['rodilla'] }]) assert.deepEqual(formatos(P({ objetivo: 'grasa', ...x })), []);
});

test('fases del cronómetro de Tabata', () => {
  const i = { trabajo: 20, pausa: 10, rondas: 8 }, f = s => { const x = faseDe(s, i); return [x.fase, x.ronda, x.resta]; };
  assert.deepEqual(f(0), ['prep', 1, 10]); assert.deepEqual(f(10), ['trabajo', 1, 20]);
  assert.deepEqual(f(30), ['pausa', 1, 10]); assert.deepEqual(f(40), ['trabajo', 2, 20]);
  assert.equal(f(239)[0], 'trabajo'); assert.equal(f(240)[0], 'fin');
});

test('la copia acepta HIIT, y también datos anteriores sin formato', () => {
  const p = P({ objetivo: 'grasa' }), d = { ...vacio(), perfil: p, plan: generarPlan(p) };
  assert.deepEqual(validarCopia(JSON.stringify(d)), d);
  const malo = structuredClone(d); malo.plan.dias[0].items.at(-1).int.rondas = 'x';
  assert.throws(() => validarCopia(JSON.stringify(malo)));
  for (const x of d.plan.dias) for (const it of x.items) { delete it.formato; delete it.int; }
  assert.deepEqual(validarCopia(JSON.stringify(d)), d);
});

test('el cardio varía entre días', () => {
  for (let k = 1; k <= 20; k++) assert.ok(new Set(generarPlan(P({ objetivo: 'grasa' }), k).dias.map(d => d.items.at(-1).id)).size >= 2);
});

test('circuitos: todos los perfiles y tiempos dan entrenamientos aptos que caben', () => {
  for (const nivel of [1, 2, 3]) for (const edad of [16, 30, 65]) for (const molestias of [[], ['rodilla'], ['rodilla', 'lumbar', 'hombro', 'muneca']])
    for (const formato of ['hiit', 'tabata']) for (const minutos of MINUTOS) for (const foco of Object.keys(FOCOS)) for (const material of ['', 'mancuernas'])
      for (const [trabajo, pausa] of [...TIEMPOS, [10, 5], [90, 90]]) {
        const p = P({ nivel, edad, molestias }), c = crearHiit({ ...configInicial(p), formato, minutos, foco, material, trabajo, pausa }, p), q = JSON.stringify(c);
        assert.ok(c.ids.length >= 2, q);
        if (!(trabajo === 90 && minutos <= 10)) assert.ok(segundos(c) <= minutos * 60, q + segundos(c));
        for (const id of c.ids) { const x = porId(id); assert.ok(!x.mol.some(m => molestias.includes(m)) && x.eq.every(e => e === material) && x.nivel <= nivel, q); if (edad === 65) assert.ok(!x.impacto, q); }
        const t = pasos(c).filter(x => x.fase === 'trabajo'); for (let i = 1; i < t.length; i++) assert.notEqual(c.ids[t[i].k], c.ids[t[i - 1].k], q);
      }
});

test('Tabata: 8 intervalos de 20/10 por bloque y un minuto entre bloques', () => {
  const c = crearHiit({ ...configInicial(P()), formato: 'tabata', minutos: 10 }, P()), l = pasos(c);
  assert.equal(c.rondas, 2); assert.equal(l.filter(x => x.fase === 'trabajo').length, 16);
  assert.ok(l.filter(x => x.fase === 'trabajo').every(x => x.seg === 20) && l.filter(x => x.fase === 'pausa').every(x => x.seg === 10));
  assert.equal(l.filter(x => x.fase === 'descanso').length, 1); assert.equal(l.at(-1).fase, 'trabajo');
});

test('cambiar solo los tiempos conserva los ejercicios elegidos', () => {
  const p = P(), a = crearHiit(configInicial(p), p), alt = alternativasHiit(a, 1, p)[0];
  assert.equal(zona(alt), zona(porId(a.ids[1]))); a.ids[1] = alt.id;
  const b = crearHiit({ ...a, minutos: 30 }, p, a.ids);
  assert.deepEqual(b.ids.slice(0, Math.min(a.ids.length, b.ids.length)), a.ids.slice(0, b.ids.length));
});

test('siempre se puede cambiar un ejercicio del circuito', () => {
  for (const nivel of [1, 2, 3]) for (const foco of Object.keys(FOCOS)) { const p = P({ nivel }), c = crearHiit({ ...configInicial(p), foco }, p); c.ids.forEach((_, k) => assert.ok(alternativasHiit(c, k, p).length)); }
});

test('el momento del circuito avanza paso a paso y termina', () => {
  const l = pasos(crearHiit(configInicial(P()), P()));
  assert.equal(enMomento(0, l).i, 0); assert.equal(enMomento(10, l).i, 1); assert.equal(enMomento(39.5, l).resta, .5); assert.equal(enMomento(1e5, l), null);
});

test('las sesiones de pesas no reciben ejercicios de intervalos y la copia guarda los circuitos', () => {
  const p = P({ molestias: ['rodilla', 'lumbar', 'hombro', 'muneca'], lugar: 'casa' });
  assert.ok(generarPlan(p).dias.every(d => d.items.every(i => porId(i.id).patron !== 'intervalo')));
  const c = crearHiit(configInicial(p), p), d = { ...vacio(), perfil: p, plan: generarPlan(p), hiit: c, hiitActiva: { c, base: 0, desde: null, i: 0, trabajado: 0, hechos: 0, inicio: 1 }, hiits: [{ nombre: 'HIIT', inicio: 1, fin: 2, trabajado: 60, hechos: 2, total: 4, ids: c.ids }] };
  assert.deepEqual(validarCopia(JSON.stringify(d)), d);
  const { hiit, hiitActiva, hiits, ...viejo } = d; assert.deepEqual(validarCopia(JSON.stringify(viejo)).hiits, []);
  assert.throws(() => validarCopia(JSON.stringify({ ...d, hiit: { ...c, ids: ['x'] } })));
});

const TKD = { nombre: 'Taekwondo', dias: [2, 4], min: 60, intensidad: 2 };

test('semana: la fuerza no cae en días seguidos ni en los del deporte si hay sitio', () => {
  for (const dias of [2, 3]) for (let a = 1; a <= 7; a++) for (let b = a + 1; b <= 7; b++) {
    const s = repartir(P({ dias, deporte: { ...TKD, dias: [a, b] } })), f = Object.keys(s).filter(d => s[d].fuerza).map(Number);
    assert.equal(f.length, dias);
    assert.ok(f.every(d => !f.includes(d % 7 + 1)), `${a},${b}: ${f}`);
    if (dias === 2) assert.ok(f.every(d => !s[d].deporte), `${a},${b}: ${f}`);
    for (let d = 1; d <= 7; d++) assert.ok([d, d % 7 + 1, (d % 7 + 1) % 7 + 1].some(x => s[x].fuerza || s[x].deporte), 'más de dos días sin nada');
  }
  const s = repartir(P({ dias: 3, deporte: TKD })); assert.ok([2, 4].every(d => !s[d].fuerza));
  for (const dias of [2, 3, 4, 5, 6]) assert.equal(Object.values(repartir(P({ dias }))).filter(x => x.fuerza).length, dias);
});

test('resistencia a la insulina: músculos grandes, 10-12 repeticiones y cardio en cada sesión', () => {
  for (const objetivo of ['grasa', 'tono', 'musculo']) for (const nivel of [1, 2, 3]) for (const peso of [62, 95]) for (let semilla = 1; semilla < 8; semilla++) {
    const p = P({ objetivo, nivel, peso, dias: 3, minutos: 60, salud: ['insulina'], deporte: TKD }), plan = generarPlan(p, semilla), series = {};
    for (const d of plan.dias) {
      assert.ok(d.items.filter(i => porId(i.id).unidad !== 'min').length >= 6, `${d.nombre}: ${d.items.length} ejercicios`);
      assert.equal(porId(d.items.at(-1).id).unidad, 'min'); assert.equal(d.items.at(-1).formato, undefined);
      const pats = d.items.map(i => porId(i.id).patron), extra = new Set({ A: ['biceps', 'lateral'], B: ['triceps', 'gemelo'], C: ['biceps', 'triceps'] }[d.nombre.at(-1)]);
      assert.ok([...extra, 'core'].every(x => pats.includes(x)), `${d.nombre}: ${pats}`);
      assert.ok(duracion(d.items.filter(i => ![...extra, 'core'].includes(porId(i.id).patron))) <= 60); assert.ok(duracion(d.items) <= 80, `${d.nombre} ${duracion(d.items)} min`);
      for (const i of d.items) { const x = porId(i.id), g = zona(x); series[g] = (series[g] ?? 0) + i.series; if (x.patron === 'sentadilla' && x.k) assert.deepEqual([i.min, i.max], [10, 12]); }
    }
    for (const g of ['pierna', 'empuje', 'tiron']) assert.ok(series[g] >= (nivel === 1 ? 6 : 10), `${g} ${series[g]} nivel ${nivel}`);
  }
});

test('minutos de la semana: el esfuerzo fuerte cuenta doble y lo antiguo no cuenta', () => {
  const db = { ...vacio(), sesiones: [{ fin: 100, items: [{ id: 'bici', series: [{ kg: null, reps: 15 }] }] }], hiits: [{ fin: 100, trabajado: 600 }],
    actividad: [{ fecha: 100, min: 60, factor: 2 }, { fecha: 100, min: 10, factor: 1 }, { fecha: 1, min: 500, factor: 1 }] };
  assert.equal(minutosSemana(db, 50), 15 + 20 + 120 + 10);
});

test('la copia admite los datos nuevos y también los perfiles antiguos', () => {
  const p = P({ salud: ['insulina'], deporte: TKD }), d = { ...vacio(), perfil: p, plan: generarPlan(p), pesos: [{ fecha: 1, kg: 80, cintura: 95.5 }], actividad: [{ tipo: 'caminata', nombre: 'Caminata', fecha: 1, min: 10, factor: 1 }] };
  assert.deepEqual(validarCopia(JSON.stringify(d)), d);
  const { actividad, ...viejo } = { ...vacio(), perfil: P(), plan: generarPlan(P()) }; assert.deepEqual(validarCopia(JSON.stringify(viejo)).actividad, []);
  for (const mal of [{ perfil: { ...p, salud: ['x'] } }, { perfil: { ...p, deporte: { ...TKD, dias: [9] } } }, { actividad: [{ tipo: 'x' }] }, { pesos: [{ fecha: 1, kg: 80, cintura: 5 }] }]) assert.throws(() => validarCopia(JSON.stringify({ ...d, ...mal })));
  assert.ok(FUENTES.every(f => f.enlaces.length && f.enlaces.every(e => e[1].startsWith('https://'))));
});

test('muñecos animados: huesos de longitud fija, sin saltos y dentro de la escena', () => {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const id of MONIGOTES) {
    assert.ok(porId(id), id); assert.ok(resaltado(porId(id)) !== 'Cardio', id);
    let antes = null;
    for (let t = 0; t < 12; t += 1 / 60) {
      const j = postura(id, t);
      assert.ok(Math.abs(d(j.hombro, j.cadera) - 46) < 1.5, `${id}: tronco`);
      const pts = [j.cabeza, j.cadera];
      for (const l of j.lados) {
        assert.ok(Math.abs(d(l.H, l.codo) - 25) < .1 && Math.abs(d(l.K, l.rodilla) - 36) < .1, `${id}: hueso`);
        pts.push(l.mano, l.codo, l.rodilla, l.tobillo, l.punta);
      }
      for (const [x, y] of pts) assert.ok(x > -8 && x < 328 && y > -18 && y < 168, `${id}: fuera de la escena en ${t.toFixed(2)} (${x.toFixed()}, ${y.toFixed()})`);
      assert.ok(j.cabeza[1] - 10.6 > -20, `${id}: cabeza cortada`);
      if (antes) pts.forEach((p, i) => assert.ok(d(p, antes[i]) < 14, `${id}: salto de ${d(p, antes[i]).toFixed(1)} en ${t.toFixed(2)}`));
      antes = pts;
    }
  }
});

test('un plan ya guardado recibe los específicos una vez y conserva lo demás', () => {
  const p = P({ objetivo: 'grasa', salud: ['insulina'], deporte: TKD }), plan = generarPlan(p, 3);
  delete plan.especificos;
  for (const d of plan.dias) d.items = d.items.filter(i => !['biceps', 'triceps', 'lateral', 'gemelo'].includes(porId(i.id).patron));
  plan.dias[0].items[0].series = 5; // cambio a mano
  const antes = structuredClone(plan);
  assert.ok(ponerEspecificos(plan, p));
  plan.dias.forEach((d, n) => {
    assert.deepEqual(d.items.filter(i => antes.dias[n].items.some(x => x.id === i.id)), antes.dias[n].items);
    assert.equal(d.items.length, antes.dias[n].items.length + 2); assert.equal(porId(d.items.at(-1).id).unidad, 'min');
  });
  const uno = structuredClone(plan); assert.equal(ponerEspecificos(plan, p), false); assert.deepEqual(plan, uno);
  assert.equal(validarCopia(JSON.stringify({ ...vacio(), perfil: p, plan })).plan.especificos, true);
  const q = P({ objetivo: 'grasa' }), otro = generarPlan(q); assert.equal(ponerEspecificos(otro, q), false);
  for (const lugar of ['gym', 'casa']) for (const dias of [2, 3, 4, 5, 6]) for (const minutos of [30, 45, 75]) {
    const x = P({ lugar, dias, minutos, salud: ['insulina'] }), g = generarPlan(x, 5); validarCopia(JSON.stringify({ ...vacio(), perfil: x, plan: g }));
    for (const d of g.dias) assert.equal(new Set(d.items.map(i => i.id)).size, d.items.length, 'repetido');
  }
});

test('reparto por músculos y días sueltos: cada día en su zona, con abdomen y sin pasarse de tiempo', () => {
  const MUS = { 'Glúteo y pierna': ['Glúteo', 'Cuádriceps', 'Isquios', 'Gemelo'], 'Espalda y bíceps': ['Espalda', 'Bíceps', 'Hombro'], 'Pecho, hombro y tríceps': ['Pecho', 'Hombro', 'Tríceps'] };
  const revisar = (d, x, texto) => {
    const m = d.items.map(i => porId(i.id).musculo), fuerza = m.filter(y => y !== 'Cardio');
    assert.equal(new Set(d.items.map(i => i.id)).size, d.items.length, texto); assert.ok(m.includes('Abdomen'), texto); assert.ok(fuerza.length >= (x.minutos < 45 ? 2 : 3), `${texto}: ${m}`);
    assert.ok(duracion(d.items) <= x.minutos + (x.minutos < 45 ? 12 : 2), `${texto}: ${duracion(d.items)} min`);
    if (x.salud || x.objetivo === 'grasa') assert.equal(m.at(-1), 'Cardio', texto);
  };
  for (const lugar of ['gym', 'casa']) for (const nivel of [1, 2, 3]) for (const minutos of [30, 45, 60, 75]) for (const salud of [undefined, ['insulina']]) for (const objetivo of ['grasa', 'fuerza']) {
    const x = P({ lugar, nivel, minutos, salud, objetivo, peso: 80, reparto: 'musculos' });
    for (const dias of [2, 3, 4, 5, 6]) {
      const plan = generarPlan({ ...x, dias }, 4); assert.equal(plan.dias.length, dias);
      validarCopia(JSON.stringify({ ...vacio(), perfil: { ...x, dias }, plan }));
      for (const d of plan.dias) { revisar(d, x, `${lugar} ${nivel} ${minutos} ${dias} ${d.nombre}`); if (dias === 3) assert.ok(d.items.every(i => [...MUS[d.nombre], 'Abdomen', 'Cardio'].includes(porId(i.id).musculo)), d.nombre); }
    }
    for (const k of Object.keys(SUELTOS)) { const d = diaSuelto(k, x, 9), m = d.items.map(i => porId(i.id).musculo); revisar(d, x, `suelto ${k} ${lugar} ${nivel} ${minutos}`); assert.ok(SUELTOS[k][1].includes(m[0]), `${k}: ${m}`); }
  }
  const sesion = { nombre: 'Día de glúteo', dia: 0, suelta: true, inicio: 1, fin: 2, items: [] }, copia = { ...vacio(), sesiones: [sesion] };
  assert.equal(validarCopia(JSON.stringify(copia)).sesiones[0].suelta, true);
  assert.throws(() => validarCopia(JSON.stringify({ ...copia, sesiones: [{ ...sesion, suelta: 'x' }] })));
});

test('cardio con tiempo libre: cuenta lo que se hace y recuerda la última vez', () => {
  const p = P({}), it = { id: 'cinta', series: 1, min: 15, max: 15, descanso: 0 }, id = EJERCICIOS.find(x => x.unidad === 'min' && x.patron === 'cardio').id; it.id = id;
  const s = { nombre: 'A', dia: 0, inicio: 1, fin: 2, items: [{ id, series: [{ kg: null, reps: 20 }, { kg: null, reps: 12 }] }] };
  assert.match(sugerencia(it, p, [s]).texto, /La última vez hiciste 32\./); assert.doesNotMatch(sugerencia(it, p, []).texto, /última/);
  assert.equal(minutosSemana({ ...vacio(), sesiones: [s] }, 0), 32);
  const activa = { nombre: 'A', dia: 0, inicio: 1, pos: 0, items: [{ ...it, desde: 5, hechas: [{ kg: null, reps: 15, ok: false }] }] };
  assert.equal(validarCopia(JSON.stringify({ ...vacio(), activa })).activa.items[0].desde, 5);
  activa.items[0].desde = 'x'; assert.throws(() => validarCopia(JSON.stringify({ ...vacio(), activa })));
});

test('corregir una sesión terminada: valida lo escrito', () => {
  const s = { nombre: 'A', dia: 0, inicio: 1, fin: 60001, items: [{ id: 'press-banca', series: [{ kg: 40, reps: 10 }] }, { id: 'cinta', series: [{ kg: null, reps: 32 }] }] };
  const con = f => { const c = structuredClone(s); f(c); return errorSesion(c); };
  assert.equal(errorSesion(s), '');
  assert.match(con(c => { c.items[0].series[0].kg = 'x'; }), /peso/); assert.match(con(c => { c.items[0].series[0].reps = 0; }), /repeticiones/);
  assert.match(con(c => { c.items[1].series[0].reps = 601; }), /minutos/); assert.match(con(c => { c.items = []; }), /vacía/); assert.match(con(c => { c.inicio = NaN; }), /duración/);
});
test('la versión de la app y la de la caché coinciden', async () => {
  const { readFile } = await import('node:fs/promises'), leer = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.equal((await leer('js/app.js')).match(/VERSION = (\d+)/)[1], (await leer('sw.js')).match(/rutina-(\d+)/)[1]);
});
