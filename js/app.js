import { EJERCICIOS, porId } from './ejercicios.js';
import { OBJETIVOS, MATERIAL, MOLESTIAS, FORMATOS, conFormato, intensoApto, faseDe, analizar, generarPlan, ponerEspecificos, diaSuelto, REPARTOS, SUELTOS, alternativas, prescripcion, duracion, apto, paso } from './plan.js';
import { FOCOS, TIPOS, MINUTOS, TIEMPOS, LIMITES, zona, nombreHiit, configInicial, crearHiit, alternativasHiit, pasos, segundos, enMomento, inicioDe } from './hiit.js';
import { SALUD, DIAS_SEMANA, INTENSIDAD, DURACIONES, META, FUENTES, repartir, minutosSemana } from './semana.js';
import { sugerencia, historial, marca, records, recordsNuevos, volumen, unoRM, discosPorLado, num } from './progreso.js';
import { MONIGOTES, dibujar, resaltado, vista as angulo } from './monigotes.js';
import { cargar, guardar, validarCopia, erroresPerfil, errorSesion, vacio, CINTURA } from './datos.js';

const $ = s => document.querySelector(s);
const app = $('#app'), nav = $('#nav'), hoja = $('#hoja'), pregunta = $('#pregunta'), barraDescanso = $('#descanso');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const NIVELES = { 1: 'Empiezo ahora', 2: 'Llevo unos meses', 3: 'Llevo más de un año' };
const UNIDAD_CORTA = { kg: 'peso', reps: 'cantidad' };
const UNIDAD = { reps: 'Repeticiones', seg: 'Segundos', min: 'Minutos' };
const CALENTAR = 'Cinco minutos de cardio suave, movilidad de hombros y cadera, y una o dos series ligeras del primer ejercicio.';

let db = cargar();
// Los planes guardados antes de esta mejora reciben los específicos sin perder los cambios hechos a mano.
const alDia = () => { if (db.plan && ponerEspecificos(db.plan, db.perfil)) guardar(db); };
alDia();
let vista = 'hoy', diaElegido = null, editando = null, filtro = '', musculo = '', graficaDe = null;
let montada = false; // la barra solo se carga con animación al abrir la app
const VERSION = 9; // la misma que en sw.js
let edicion = null; // copia de la sesión terminada que se está corrigiendo
let hojaCtx = null, reloj = null, tic = null, audio = null, bloqueo = null;
let ticHiit = null, ultimoTic = 0, cuenta = '';

const salvar = () => { if (!guardar(db)) avisar('No se ha podido guardar. Libera espacio en el móvil.'); };
let quitaAviso;
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(quitaAviso); quitaAviso = setTimeout(() => a.classList.remove('ver'), 3200); }
const fecha = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const numero = t => { const s = String(t).trim().replace(',', '.'); return s === '' ? NaN : Number(s); };
const suf = ej => ({ reps: '', seg: ' s', min: ' min' })[ej.unidad];
const objetivoTexto = it => {
  const ej = porId(it.id), r = it.min === it.max ? it.max : `${it.min}–${it.max}`;
  return ej.unidad === 'min' ? `${it.formato ? FORMATOS[it.formato] + ' ' : ''}${it.max} min` : `${it.series} × ${r}${suf(ej)}`;
};
const serieTexto = (ej, s) => ej.k ? `${num(s.kg ?? 0)} kg × ${num(s.reps)}` : `${num(s.reps)}${suf(ej) || ' rep.'}`;

/* ---------- Diálogos ---------- */
function abrirHoja(html, ctx = null) { hojaCtx = ctx; hoja.innerHTML = `<div>${html}</div>`; if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
hoja.addEventListener('close', () => { if (hoja.open) return; hoja.innerHTML = ''; hojaCtx = null; }); // el aviso puede llegar con otra hoja ya abierta
hoja.addEventListener('click', ev => { if (ev.target === hoja) hoja.close(); });
const cabHoja = t => `<div class="cab" style="margin-bottom:14px"><h2 tabindex="-1" autofocus style="outline:0">${esc(t)}</h2><button class="cerrar" data-a="cerrar" aria-label="Cerrar">×</button></div>`;
function preguntar(titulo, texto, si, peligro = false) {
  return new Promise(res => {
    pregunta.innerHTML = `<div><h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="pila"><button class="btn ${peligro ? 'peligro' : 'pri'}" value="si">${esc(si)}</button><button class="btn" value="no" autofocus>Cancelar</button></div></div>`;
    pregunta.returnValue = 'no';
    pregunta.onclick = ev => { const b = ev.target.closest('button'); if (b) pregunta.close(b.value); };
    pregunta.onclose = () => res(pregunta.returnValue === 'si');
    pregunta.oncancel = () => { pregunta.returnValue = 'no'; };
    pregunta.showModal();
  });
}

/* ---------- Piezas ---------- */
// Muñeco animado. El tiempo es común, así que no salta si la pantalla se vuelve a pintar.
let quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, relojMuneco = 0;
customElements.define('muneco-ej', class extends HTMLElement {
  connectedCallback() {
    const c = document.createElement('canvas'), id = this.dataset.id, musc = resaltado(porId(id));
    this.replaceChildren(c);
    let previo = performance.now();
    const cuadro = t => {
      if (this === document.querySelector('muneco-ej') && !quieto) relojMuneco += Math.min(.1, Math.max(0, t - previo) / 1000);
      previo = t; dibujar(c, id, relojMuneco, musc); this.raf = requestAnimationFrame(cuadro);
    };
    cuadro(previo);
  }
  disconnectedCallback() { cancelAnimationFrame(this.raf); }
});
const textoMuneco = () => quieto ? 'Reproducir' : 'Pausar';
const video = ej => MONIGOTES.includes(ej.id) ? `<button class="video muneco" data-a="muneco"><muneco-ej data-id="${ej.id}" role="img" aria-label="Animación de ${esc(ej.nombre)}. ${angulo(ej.id)}."></muneco-ej><span class="ver${quieto ? '' : ' pausa'}">${textoMuneco()}</span></button>
<div class="pie-muneco"><p class="suave">${angulo(ej.id)}. En rojo, el músculo principal.</p><a class="enlace chico" href="https://www.youtube.com/watch?v=${ej.video}" target="_blank" rel="noopener">Ver a una persona en YouTube</a></div>` : `<button class="video" data-a="video" data-v="${ej.video}" aria-label="Ver vídeo: ${esc(ej.nombre)}"><img src="https://i.ytimg.com/vi/${ej.video}/hqdefault.jpg" alt="" loading="lazy"><span class="ver">Ver vídeo</span></button>
<a class="enlace chico" href="https://www.youtube.com/watch?v=${ej.video}" target="_blank" rel="noopener">Abrir en YouTube</a>`;
const ficha = ej => `<h3 style="margin:14px 0 10px">Cómo se hace</h3><ol class="pasos">${ej.tecnica.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
<h3 style="margin:20px 0 8px">Evita</h3><ul class="evita">${ej.errores.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
const material = ej => ej.eq.length ? ej.eq.map(q => ({ maquina: 'Máquina', polea: 'Polea', barra: 'Barra', mancuernas: 'Mancuernas', banda: 'Banda', banco: 'Banco', dominadas: 'Barra de dominadas' })[q]).join(' y ').replace(/ y B/, ' y b') : 'Sin material';
/** Accesos directos a las alternativas, siempre visibles antes del vídeo. */
const botonesCambio = (ej, accion, datos = '') => ej.eq.length
  ? `<div class="par"><button class="btn" data-a="${accion}" data-m="ocupada" ${datos}>Máquina ocupada</button><button class="btn" data-a="${accion}" data-m="casa" ${datos}>Estoy en casa</button></div>`
  : `<button class="btn ancho" data-a="${accion}" data-m="ocupada" ${datos}>Cambiar ejercicio</button>`;
/** Selector de ritmo para el cardio. */
function selectorFormato(it, datos = '') {
  const ej = porId(it.id), f = it.formato ?? 'continuo';
  if (ej.unidad !== 'min') return '';
  if (ej.continuo) return '<p class="caja rel chico" style="margin-top:12px"><b>HIIT o Tabata:</b> en la cinta no es seguro cambiar de ritmo cada pocos segundos. Cambia a bicicleta, remo o un ejercicio sin material.</p>';
  const i = it.int, texto = i ? `${i.rondas} rondas de ${i.trabajo} s fuerte y ${i.pausa} s de pausa.` : `Unos ${it.max} minutos, o los que quieras, a un ritmo en el que puedas hablar.`;
  return `<fieldset class="menor"><legend>Ritmo</legend><div class="ops">${Object.entries(FORMATOS).map(([k, t]) => `<label class="op"><input type="radio" name="formato" value="${k}" ${datos} ${k === f ? 'checked' : ''}>${t}</label>`).join('')}</div>
  <p style="margin-top:10px">${texto}</p>${i && !intensoApto(db.perfil) ? '<p class="suave chico" style="margin-top:6px">Con tu perfil, empieza suave y mantén un esfuerzo que controles. Si tienes problemas de corazón o tensión, consulta antes con un médico.</p>' : i ? '<p class="suave chico" style="margin-top:6px">Es intenso. Para si notas mareo o dolor en el pecho.</p>' : ''}</fieldset>`;
}
/** Minutos previstos de un cardio del plan. */
const selectorMinutos = (it, dia, k) => porId(it.id).unidad !== 'min' || it.int ? '' : `<div class="caja rel" style="margin-top:12px"><div class="linea" style="padding:0"><label for="i-plan">Minutos</label><div class="rueda"><button data-a="masPlan" data-dia="${dia}" data-k="${k}" data-v="-5" aria-label="5 minutos menos">−</button><input id="i-plan" data-dia="${dia}" data-k="${k}" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${it.max}"><button data-a="masPlan" data-dia="${dia}" data-k="${k}" data-v="5" aria-label="5 minutos más">+</button></div></div><p class="suave chico" style="margin-top:8px">Es el tiempo previsto. En la sesión apuntas los minutos que hagas de verdad.</p></div>`;
function ponerMinutosPlan(dia, k, v) {
  const it = db.plan.dias[dia].items[k];
  if (!Number.isFinite(v)) avisar('Escribe un número.'); else { it.min = it.max = Math.min(600, Math.max(1, Math.round(v))); salvar(); pintar(); }
  const i = $('#i-plan'); if (i) i.value = it.max;
}
const ZONAS = { pierna: 'Pierna', empuje: 'Empuje', tiron: 'Tirón', abdomen: 'Abdomen', cardio: 'Cardio' };
const disco = (it, k = 0) => `<i class="disco z-${zona(porId(it.id))}" style="--h:${Math.min(124, 60 + it.series * 14)}px;--i:${k}"></i>`;
const barra = (items, cls = '') => `<div class="bar ${cls}" aria-hidden="true">${items.map(disco).join('')}</div>`;
const leyenda = items => { const z = new Set(items.map(i => zona(porId(i.id)))); return `<p class="zonas">${Object.keys(ZONAS).filter(k => z.has(k)).map(k => `<span><i class="canto mini z-${k}"></i>${ZONAS[k]}</span>`).join('')}</p>`; };
const fila = (ej, extra, attrs) => `<li><button class="fila" ${attrs}><i class="canto z-${zona(ej)}"></i><span class="nom"><b>${esc(ej.nombre)}</b><span class="suave chico">${esc(ej.musculo)}, ${material(ej).toLowerCase()}</span></span>${extra ? `<span class="dato">${extra}</span>` : ''}</button></li>`;

const COLOR = { 25: '#c4212f', 20: '#1553b7', 15: '#f2b705', 10: '#1a8a4a', 5: '#f4f5f6', 2.5: '#3a424a', 1.25: '#98a2ab' };
function dibujoBarra(kg) {
  const d = discosPorLado(kg);
  if (!d) return `<p class="suave chico">Pesa menos que la barra de 20 kg. Usa una barra más ligera o mancuernas.</p>`;
  let x = 82, s = '';
  for (const p of d.discos) { const h = p >= 10 ? 84 : p >= 5 ? 62 : p > 2 ? 46 : 36, w = p >= 20 ? 24 : p >= 10 ? 20 : 17; s += `<rect x="${x}" y="${62 - h / 2}" width="${w}" height="${h}" rx="3" fill="${COLOR[p]}" stroke="#14212b" stroke-width="1.2"/><text x="${x + w / 2}" y="${54 - h / 2 + 1}">${num(p)}</text>`; x += w + 4; }
  const t = d.discos.length ? `Por lado: ${d.discos.map(num).join(' + ')} kg` : 'Solo la barra, 20 kg';
  return `<svg class="barra" viewBox="0 0 335 108" aria-hidden="true"><rect y="58" width="72" height="8" fill="#93a1aa"/><rect x="68" y="46" width="10" height="32" rx="2" fill="#768690"/><rect x="78" y="55" width="${Math.max(130, x - 50)}" height="14" fill="#b6c1c7"/>${s}</svg>
  <p class="chico"><b>${t}</b>${d.resto ? `. Faltan ${num(d.resto)} kg por lado que no cubren los discos normales.` : ''}</p>`;
}

/* ---------- Pantallas ---------- */
const ICONOS = { hoy: 'M5 12l5 5L20 7', plan: 'M4 6h16M4 12h16M4 18h10', hiit: 'M12 21a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM12 13.5V9.5M9.5 2.5h5', ejercicios: 'M2 12h20M6 7v10M18 7v10', progreso: 'M4 18l6-7 4 4 6-9', perfil: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' };
const NOMBRES = { hoy: 'Hoy', plan: 'Plan', hiit: 'HIIT', ejercicios: 'Ejercicios', progreso: 'Progreso', perfil: 'Perfil' };

function pintar(arriba = false) {
  if (vista === 'hiitSesion' && !db.hiitActiva) vista = 'hiit';
  if (vista === 'edicion' && !edicion) vista = 'progreso';
  const enSesion = vista === 'sesion' && db.activa || vista === 'hiitSesion' || vista === 'edicion';
  if (vista === 'sesion' && !enSesion) vista = 'hoy';
  app.className = enSesion ? 'sesion' : '';
  nav.hidden = !db.perfil || !!enSesion;
  nav.innerHTML = `<div>${Object.keys(NOMBRES).map(k => `<button data-a="ir" data-v="${k}" ${vista === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONOS[k]}"/></svg>${NOMBRES[k]}</button>`).join('')}</div>`;
  const abiertos = arriba ? [] : [...app.querySelectorAll('details.dia')].map(d => d.open); // al cambiar un día del plan, sigue abierto
  app.innerHTML = !db.perfil ? vPerfil() : { hoy: vHoy, plan: vPlan, ejercicios: vEjercicios, progreso: vProgreso, perfil: vPerfil, sesion: vSesion, hiit: vHiit, hiitSesion: vHiitSesion, edicion: vEdicion }[vista]();
  if (vista === 'plan') app.querySelectorAll('details.dia').forEach((d, i) => { if (i in abiertos) d.open = abiertos[i]; });
  if (vista === 'progreso') montarGraficas();
  if (vista === 'hiitSesion') pintarPaso();
  if (enSesion && vista === 'sesion' && actual().desde && reloj?.tipo !== 'libre') correrLibre();
  if (arriba) { scrollTo(0, 0); app.focus({ preventScroll: true }); }
}

const proximo = () => { const u = db.sesiones.filter(s => !s.suelta).sort((a, b) => a.fin - b.fin).at(-1); return u ? (u.dia + 1) % db.plan.dias.length : 0; };
function lunes() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }

function vHoy() {
  const p = db.perfil, sem = db.sesiones.filter(s => !s.suelta && s.fin >= lunes()).length;
  const i = Math.min(diaElegido ?? proximo(), db.plan.dias.length - 1), d = db.plan.dias[i], a = analizar(p);
  const semana = `<div class="semana">${Array.from({ length: p.dias }, (_, k) => `<i class="${k < sem ? 'si' : ''}"></i>`).join('')}<p class="chico">${sem} de ${p.dias} esta semana</p></div>`;
  const carga = montada ? '' : 'monta'; montada = true;
  if (db.activa) return `${semana}<h1>${esc(db.activa.nombre)}</h1>${barra(db.activa.items, carga)}<section class="caja rel pila" style="margin-top:8px"><h2>Tienes una sesión a medias</h2><p>Empezó el ${fecha(db.activa.inicio)}. Tus series están guardadas.</p><button class="btn pri" data-a="continuar">Continuar sesión</button><button class="btn peligro" data-a="descartar">Descartar sesión</button></section>`;
  return `${semana}<h1>${esc(d.nombre)}</h1><p style="margin-top:10px">${d.items.length} ejercicios, unos ${duracion(d.items)} minutos</p>${barra(d.items, carga)}${leyenda(d.items)}
  <div class="pila" style="margin-top:20px"><button class="btn pri" data-a="empezar" data-v="${i}">Empezar sesión</button><button class="btn" data-a="empezarCasa" data-v="${i}">${p.lugar === 'gym' ? 'Hacerla en casa' : 'Hacerla sin material'}</button></div>
  <section><h2>Ejercicios</h2><ul class="caja">${d.items.map((it, k) => fila(porId(it.id), objetivoTexto(it), `data-a="ficha" data-v="${it.id}" data-dia="${i}" data-k="${k}"`)).join('')}</ul></section>
  <section><h2>Un día suelto</h2><p class="suave" style="margin-bottom:12px">Dedica una sesión a un solo grupo. Se guarda en tu historial y tu plan sigue donde estaba.</p><div class="ops">${Object.entries(SUELTOS).map(([k, [t]]) => `<button class="btn" data-a="suelto" data-v="${k}">${t}</button>`).join('')}</div></section>
  ${vSemana()}
  <section class="caja"><details><summary>Calentamiento</summary><p style="padding-bottom:14px">${CALENTAR}</p></details>
  ${a.ajustes.length ? `<details ${db.sesiones.length ? '' : 'open'}><summary>Cómo he adaptado tu plan</summary><ul class="lista">${a.ajustes.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}
  <details><summary>Elegir otra sesión</summary><div class="ops" style="padding-bottom:14px">${db.plan.dias.map((x, k) => `<button class="btn" data-a="dia" data-v="${k}" ${k === i ? 'aria-pressed="true"' : ''}>${k + 1}. ${esc(x.nombre)}</button>`).join('')}</div></details></section>`;
}

const diaHoy = () => (new Date().getDay() + 6) % 7 + 1;
const enumerar = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? '';
/** Calendario de la semana, minutos de actividad y registro rápido. */
function vSemana() {
  const p = db.perfil, r = repartir(p), min = minutosSemana(db, lunes()), dep = p.deporte, hoy = diaHoy();
  const dias = que => enumerar(Object.keys(r).filter(d => r[d][que]).map(d => DIAS_SEMANA[d].toLowerCase()));
  const hay = db.actividad.some(x => x.fecha >= lunes());
  return `<section id="semana"><h2>Tu semana</h2><div class="caja rel">
  <ol class="cal" aria-hidden="true">${Object.entries(r).map(([d, x]) => `<li class="${+d === hoy ? 'hoy' : ''}"><span>${DIAS_SEMANA[d] === 'Miércoles' ? 'X' : DIAS_SEMANA[d][0]}</span>${x.fuerza ? '<i class="m-fuerza"></i>' : ''}${x.deporte ? '<i class="m-deporte"></i>' : ''}${x.fuerza || x.deporte ? '' : '<i class="m-paseo"></i>'}</li>`).join('')}</ol>
  <ul class="cal-ley"><li><i class="m-fuerza"></i><span><b>Fuerza:</b> ${dias('fuerza')}</span></li>${dep ? `<li><i class="m-deporte"></i><span><b>${esc(dep.nombre)}:</b> ${dias('deporte')}</span></li>` : ''}<li><i class="m-paseo"></i><span><b>Los demás días:</b> descansa y camina</span></li></ul>
  <p style="margin-top:20px"><span class="dato">${min} de ${META} min</span><br>de actividad esta semana</p>
  <div class="meta" role="progressbar" aria-label="Minutos de actividad de la semana" aria-valuemin="0" aria-valuemax="${META}" aria-valuenow="${Math.min(min, META)}" aria-valuetext="${min} de ${META} minutos"><i style="transform:scaleX(${Math.min(1, min / META)})"></i></div>
  <p class="suave chico" style="margin:8px 0 16px">${min >= META ? 'Has llegado al mínimo recomendado. Lo que sumes ahora también cuenta.' : 'Cuenta el cardio de tus sesiones y lo que apuntes aquí. El esfuerzo fuerte vale el doble.'}</p>
  <div class="pila">${dep ? `<button class="btn" data-a="apuntar" data-t="deporte">Apuntar ${esc(dep.nombre)}, ${dep.min} min</button>` : ''}<div class="par"><button class="btn" data-a="apuntar" data-t="caminata" data-v="10">Caminata, 10 min</button><button class="btn" data-a="apuntar" data-t="caminata" data-v="30">Caminata, 30 min</button></div></div>
  ${hay ? '<button class="enlace chico" data-a="desapuntar">Quitar lo último que apunté</button>' : ''}</div>
  <p class="chico" style="margin-top:12px"><b>Si pasas muchas horas en la silla,</b> levántate unos 3 minutos cada media hora y camina 10 minutos justo después de comer.</p></section>`;
}
const vFuentes = () => { const ins = db.perfil.salud?.includes('insulina'); return `<section><h2>En qué se basa</h2><div class="caja">${FUENTES.filter(f => ins || !f.insulina).map(f => `<details><summary>${f.titulo}</summary><p>${f.texto}</p><p style="padding-bottom:14px">${f.enlaces.map(([t, u]) => `<a class="enlace chico" href="${u}" target="_blank" rel="noopener">${t}</a>`).join('<br>')}</p></details>`).join('')}</div>
  <p class="suave chico" style="margin-top:12px">${ins ? 'Parte de las guías se escribió para diabetes tipo 2 y aquí se aplica a la resistencia a la insulina, que es un paso anterior. Los' : 'Los'} estudios dan resultados medios: cada cuerpo responde a su ritmo.</p>
  ${ins ? `<h3 style="margin:20px 0 6px">Háblalo en tu consulta</h3><p>Enseña este plan a quien te lleva el diagnóstico y pregunta cada cuánto repetir la analítica. Si tomas insulina o medicación que pueda bajar el azúcar, pregunta cómo entrenar sin riesgo de hipoglucemia. El ejercicio solo suele bajar poco peso: para notar más cambio, pide también ayuda con la alimentación.</p>` : ''}</section>`; };

function vPlan() {
  return `<h1>Tu plan</h1><p class="suave" style="margin-top:8px">${OBJETIVOS[analizar(db.perfil).objetivo]}, ${db.plan.dias.length} sesiones por semana. Haz una sesión tras otra, dejando algún día de descanso.</p>
  ${db.plan.dias.map((d, i) => `<details class="dia" ${i === proximo() ? 'open' : ''}><summary><h2>${esc(d.nombre)}</h2><span class="suave chico">${duracion(d.items)} min</span></summary>${barra(d.items, 'fina')}<ul class="caja">${d.items.map((it, k) => fila(porId(it.id), objetivoTexto(it), `data-a="ficha" data-v="${it.id}" data-dia="${i}" data-k="${k}"`)).join('')}</ul><button class="btn ancho" style="margin:10px 0 18px" data-a="anadir" data-dia="${i}">Añadir ejercicio</button></details>`).join('')}
  <section><button class="btn ancho" data-a="regenerar">Generar otro plan</button><p class="suave chico" style="margin-top:8px">Mantiene tu perfil y tu historial, y cambia los ejercicios.</p></section>${vFuentes()}`;
}

const normal = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function listaEjercicios(todos = EJERCICIOS, texto = filtro, grupo = musculo, accion = 'ficha') {
  const l = todos.filter(x => (!grupo || x.musculo === grupo) && normal(`${x.nombre} ${x.musculo} ${material(x)} ${x.unidad === 'min' && !x.continuo || x.patron === 'intervalo' ? 'HIIT Tabata' : ''}`).includes(normal(texto.trim())));
  if (!l.length) return '<p class="suave">Ningún ejercicio coincide. Prueba con otro nombre o elige «Todos».</p>';
  return [...new Set(l.map(x => x.musculo))].map(m => `<h2 class="grupo">${m}</h2><ul class="caja">${l.filter(x => x.musculo === m).map(x => fila(x, '', `data-a="${accion}" data-v="${x.id}"`)).join('')}</ul>`).join('');
}
function vEjercicios() {
  const ms = [...new Set(EJERCICIOS.map(x => x.musculo))];
  return `<h1>Ejercicios</h1><div style="margin:18px 0 12px"><label class="campo"><span>Buscar</span><input type="search" id="busca" value="${esc(filtro)}" autocomplete="off"></label></div>
  <div class="tira" role="radiogroup" aria-label="Músculo">${['', ...ms].map(m => `<label class="op"><input type="radio" name="musculo" value="${m}" ${m === musculo ? 'checked' : ''}>${m || 'Todos'}</label>`).join('')}</div>
  <div id="lista">${listaEjercicios()}</div>`;
}

const marcaTexto = (ej, v) => ej.k ? `${num(v)} kg${ej.asistido ? ' de ayuda' : ''}` : `${num(v)}${suf(ej) || ' rep.'}`;
function vProgreso() {
  const ss = [...db.sesiones].sort((a, b) => b.fin - a.fin);
  const hs = [...db.hiits].sort((a, b) => b.fin - a.fin), total = ss.length + hs.length;
  const con = [...new Set(ss.flatMap(s => s.items.map(i => i.id)))].filter(id => porId(id).unidad !== 'min');
  if (!con.includes(graficaDe)) graficaDe = con[0] ?? null;
  const rec = records(db.sesiones).sort((a, b) => b.fecha - a.fecha);
  return `<h1>Progreso</h1>
  ${total ? `<dl class="cifras"><div><dt>${total === 1 ? "sesión" : "sesiones"}</dt><dd>${total}</dd></div><div><dt>esta semana</dt><dd>${[...ss, ...hs].filter(s => s.fin >= lunes()).length}</dd></div>${ss.length ? `<div><dt>kg movidos en la última</dt><dd>${num(Math.round(volumen(ss[0])))}</dd></div>` : ''}</dl>`
    : `<p class="suave" style="margin-top:8px">Cuando termines una sesión, aquí verás tus cargas y récords.</p>`}
  ${graficaDe ? `<section><h2>Evolución por ejercicio</h2><label class="campo"><span>Ejercicio</span><select id="grafEj">${con.map(id => `<option value="${id}" ${id === graficaDe ? 'selected' : ''}>${esc(porId(id).nombre)}</option>`).join('')}</select></label><div class="caja rel" style="margin-top:10px"><div class="graf" id="g1"></div></div></section>` : ''}
  <section><h2>Peso y cintura</h2><div class="caja rel"><h3 style="margin-bottom:8px">Peso</h3><div class="graf" id="g2"></div>${db.pesos.some(x => x.cintura) ? '<h3 style="margin:20px 0 8px">Cintura</h3><div class="graf" id="g3"></div>' : ''}<form id="fpeso" style="margin-top:14px" novalidate><div class="par"><label class="campo"><span>Peso (kg)</span><input name="kg" inputmode="decimal" autocomplete="off" value="${String(db.perfil.peso).replace('.', ',')}"></label><label class="campo"><span>Cintura (cm)</span><input name="cintura" inputmode="decimal" autocomplete="off"></label></div><p class="error" id="epeso" role="alert"></p><button class="btn pri ancho" style="margin-top:12px">Guardar medidas</button></form></div><p class="chico" style="margin-top:12px">Mide la cintura a la altura del ombligo, de pie y tras soltar el aire. Una vez por semana es suficiente. Puede bajar aunque el peso no se mueva.</p></section>
  ${rec.length ? `<section><h2>Récords</h2><ul class="caja">${rec.map(r => { const ej = porId(r.id); return `<li><div class="fila"><span class="nom"><b>${esc(ej.nombre)}</b><span class="suave chico">${fecha(r.fecha)}${r.rm ? `. Máximo estimado: ${num(Math.round(r.rm))} kg` : ''}</span></span><span class="dato">${marcaTexto(ej, r.valor)}</span></div></li>`; }).join('')}</ul></section>` : ''}
  ${ss.length ? `<section><h2>Historial</h2><div class="caja">${ss.slice(0, 60).map(s => `<details><summary><span>${esc(s.nombre)} <span class="suave chico">${fecha(s.fin)}</span></span></summary><ul class="lista">${s.items.map(i => `<li><b>${esc(porId(i.id).nombre)}${i.formato ? ` (${FORMATOS[i.formato]})` : ''}</b><br><span class="suave">${i.series.map(x => serieTexto(porId(i.id), x)).join(', ')}</span></li>`).join('')}<li class="cab"><button class="enlace" data-a="editarSesion" data-v="${s.fin}">Editar sesión</button><button class="enlace mal" data-a="borrarSesion" data-v="${s.fin}">Borrar sesión</button></li></ul></details>`).join('')}</div></section>` : ''}
  ${hs.length ? `<section><h2>HIIT y Tabata</h2><div class="caja">${hs.slice(0, 60).map(h => `<details><summary><span>${esc(h.nombre)} <span class="suave chico">${fecha(h.fin)}</span></span></summary><ul class="lista"><li>${h.hechos} de ${h.total} intervalos completos, ${mmss(h.trabajado)} de trabajo fuerte</li><li class="suave">${[...new Set(h.ids)].map(id => esc(porId(id).nombre)).join(', ')}</li><li><button class="enlace mal" data-a="borrarHiit" data-v="${h.fin}">Borrar entrenamiento</button></li></ul></details>`).join('')}</div></section>` : ''}`;
}

function vPerfil() {
  const n = !db.perfil, p = db.perfil ?? { objetivo: 'musculo', edad: '', altura: '', peso: '', sexo: '', nivel: 1, dias: 3, minutos: 60, lugar: 'gym', material: [], molestias: [] }, dep = p.deporte;
  const ops = (name, o, v, tipo = 'radio') => `<div class="ops ${['dias', 'minutos', 'lugar', 'depMin', 'depInt'].includes(name) ? 'igual' : ''}">${Object.entries(o).map(([k, t]) => `<label class="op"><input type="${tipo}" name="${name}" value="${k}" ${(tipo === 'radio' ? String(v) === k : v.includes(k)) ? 'checked' : ''}>${t}</label>`).join('')}</div>`;
  const campo = (k, t) => `<label class="campo"><span>${t}</span><input name="${k}" inputmode="decimal" autocomplete="off" value="${p[k] === '' ? '' : String(p[k]).replace('.', ',')}"></label>`;
  return `<h1>${n ? 'Vamos a crear tu rutina' : 'Tu perfil'}</h1><p class="suave" style="margin-top:10px">${n ? 'Responde a estas preguntas y tendrás tu plan. Los datos se guardan solo en este dispositivo.' : 'Si cambias algo, el plan se genera de nuevo. Tu historial se conserva.'}</p>
  <form id="fperfil" novalidate>
  <fieldset><legend>¿Qué quieres conseguir?</legend>${ops('objetivo', OBJETIVOS, p.objetivo)}</fieldset>
  <fieldset><legend>Tus medidas</legend><div class="campos">${campo('edad', 'Edad')}${campo('altura', 'Altura (cm)')}${campo('peso', 'Peso (kg)')}</div><p class="error" id="emedidas" role="alert"></p></fieldset>
  <fieldset><legend>Sexo (opcional)</legend>${ops('sexo', { m: 'Mujer', h: 'Hombre', '': 'Prefiero no decirlo' }, p.sexo)}<p class="suave chico" style="margin-top:8px">Solo sirve para calcular los pesos de partida.</p></fieldset>
  <fieldset><legend>Tu experiencia</legend>${ops('nivel', NIVELES, p.nivel)}</fieldset>
  <fieldset><legend>Días por semana</legend>${ops('dias', { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }, p.dias)}</fieldset>
  <fieldset><legend>Cómo repartir la semana</legend>${ops('reparto', REPARTOS, p.reparto ?? 'equilibrado')}<p class="suave chico" style="margin-top:8px">Equilibrado: cuerpo completo con 2 o 3 días, y tren superior e inferior con más. Por músculos: cada día se centra en unos pocos, como glúteo y pierna o espalda y bíceps.</p></fieldset>
  <fieldset><legend>Minutos por sesión</legend>${ops('minutos', { 30: '30', 45: '45', 60: '60', 75: '75' }, p.minutos)}</fieldset>
  <fieldset><legend>¿Dónde sueles entrenar?</legend>${ops('lugar', { gym: 'Gimnasio', casa: 'Casa' }, p.lugar)}</fieldset>
  <fieldset><legend>¿Qué material tienes en casa?</legend>${ops('material', MATERIAL, p.material, 'checkbox')}<p class="suave chico" style="margin-top:8px">Si no tienes nada, déjalo vacío.</p></fieldset>
  <fieldset><legend>¿Tienes molestias?</legend>${ops('molestias', MOLESTIAS, p.molestias, 'checkbox')}<p class="suave chico" style="margin-top:8px">Evitaré los ejercicios que más cargan esa zona. Si tienes una lesión o una enfermedad, consulta antes con un profesional.</p></fieldset>
  <fieldset><legend>¿Tienes algún diagnóstico?</legend>${ops('salud', SALUD, p.salud ?? [], 'checkbox')}<p class="suave chico" style="margin-top:8px">El plan se adapta a lo que han probado los estudios. No sustituye a tu tratamiento.</p></fieldset>
  <fieldset><legend>¿Practicas otro deporte?</legend><label class="campo"><span>Nombre</span><input name="depNombre" maxlength="30" autocomplete="off" value="${esc(dep?.nombre ?? '')}"></label>
  <fieldset class="menor"><legend>Días que lo practicas</legend>${ops('depDias', DIAS_SEMANA, (dep?.dias ?? []).map(String), 'checkbox')}</fieldset>
  <fieldset class="menor"><legend>Minutos por clase</legend>${ops('depMin', Object.fromEntries(DURACIONES.map(x => [x, x])), dep?.min ?? 60)}</fieldset>
  <fieldset class="menor"><legend>Esfuerzo</legend>${ops('depInt', INTENSIDAD, dep?.intensidad ?? 1)}<p class="suave chico" style="margin-top:8px">Es fuerte si durante casi toda la clase solo puedes decir unas pocas palabras seguidas.</p></fieldset>
  <p class="error" id="edeporte" role="alert"></p><p class="suave chico" style="margin-top:8px">Si no practicas ninguno, déjalo vacío.</p></fieldset>
  <button class="btn pri ancho" style="margin-top:28px">${n ? 'Crear mi rutina' : 'Guardar perfil'}</button></form>
  <section><h2>${n ? '¿Ya tenías una copia?' : 'Copia de seguridad'}</h2>${n ? '' : '<p class="suave" style="margin-bottom:12px">Los datos están solo en este dispositivo. Guarda una copia de vez en cuando.</p>'}<div class="pila">${n ? '' : '<button class="btn" data-a="exportar">Descargar copia</button>'}<button class="btn" data-a="importar">Recuperar copia</button>${n ? '' : '<button class="btn peligro" data-a="borrarTodo">Borrar todos los datos</button>'}</div><input type="file" id="archivo" accept="application/json,.json" hidden aria-label="Archivo de copia"><p class="suave chico" style="margin-top:18px">Versión ${VERSION}</p></section>`;
}

/* ---------- HIIT y Tabata ---------- */
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const chips = (name, o, v, igual = false) => `<div class="ops ${igual ? 'igual' : ''}">${o.map(([k, t]) => `<label class="op"><input type="radio" name="h-${name}" value="${k}" ${String(v) === String(k) ? 'checked' : ''}>${t}</label>`).join('')}</div>`;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

function vHiit() {
  const p = db.perfil, a = db.hiitActiva;
  if (a) return `<h1>${esc(nombreHiit(a.c))}</h1>${barra(a.c.ids.map(id => ({ id, series: a.c.rondas })))}<section class="caja rel pila" style="margin-top:8px"><h2>Tienes un entrenamiento a medias</h2><p>Está en pausa. Quedan ${mmss(Math.max(0, segundos(a.c) - ahoraHiit(a)))} minutos.</p><button class="btn pri" data-a="hContinuar">Continuar</button><button class="btn peligro" data-a="hDescartar">Descartar entrenamiento</button></section>`;
  if (!db.hiit) { db.hiit = crearHiit({ ...configInicial(p), semilla: Math.floor(Math.random() * 1e6) }, p); salvar(); }
  const c = db.hiit, tab = c.formato === 'tabata', min = Math.round(segundos(c) / 60);
  const rueda = (k, t) => `<div class="linea"><span id="l-${k}">${t}</span><div class="rueda" role="group" aria-labelledby="l-${k}"><button data-a="hMas" data-c="${k}" data-v="-5" aria-label="5 segundos menos">−</button><output>${c[k]}<small> s</small></output><button data-a="hMas" data-c="${k}" data-v="5" aria-label="5 segundos más">+</button></div></div>`;
  const item = k => { const ej = porId(c.ids[k]); return `<li class="con"><button class="fila" data-a="hFicha" data-v="${k}"><i class="canto z-${zona(ej)}"></i><span class="nom"><b>${esc(ej.nombre)}</b><span class="suave chico">${esc(ej.musculo)}, ${material(ej).toLowerCase()}</span></span></button><button class="btn" data-a="hCambiar" data-v="${k}" aria-label="Cambiar ${esc(ej.nombre)}">Cambiar</button></li>`; };
  const lista = tab ? Array.from({ length: c.rondas }, (_, b) => `<h3 class="grupo">Bloque ${b + 1}</h3><ul class="caja">${item(b * 2)}${item(b * 2 + 1)}</ul>`).join('') : `<ul class="caja">${c.ids.map((_, k) => item(k)).join('')}</ul>`;
  return `<h1>HIIT y Tabata</h1><div style="margin-top:18px" role="radiogroup" aria-label="Formato">${chips('formato', Object.entries(TIPOS), c.formato, true)}</div>
  <h2 style="margin-top:26px">${FOCOS[c.foco]}, ${plural(min, 'minuto', 'minutos')}</h2>
  <p style="margin-top:6px">${tab ? `${plural(c.rondas, 'bloque', 'bloques')} de 8 intervalos: 20 s fuerte y 10 s de pausa.` : `${plural(c.rondas, 'ronda', 'rondas')} de ${c.ids.length} ejercicios: ${c.trabajo} s fuerte y ${c.pausa} s de pausa.`}</p>
  ${barra(c.ids.map(id => ({ id, series: c.rondas })))}${leyenda(c.ids.map(id => ({ id })))}
  <div class="pila" style="margin-top:20px"><button class="btn pri" data-a="hEmpezar">Empezar ${TIPOS[c.formato]}</button><button class="btn" data-a="hOtro">Crear otro entrenamiento</button></div>
  <p class="suave chico" style="margin-top:12px">${intensoApto(p) ? 'Es intenso. Calienta cinco minutos y para si notas mareo o dolor en el pecho.' : 'Con tu perfil, empieza suave y mantén un esfuerzo que controles. Si tienes problemas de corazón o tensión, consulta antes con un médico.'}</p>
  <section><h2>Tiempos</h2>
  <fieldset class="menor" style="margin-top:0"><legend>Duración en minutos</legend>${chips('minutos', MINUTOS.map(m => [m, m]), c.minutos, true)}</fieldset>
  ${tab ? '<p style="margin-top:14px">En Tabata los intervalos son siempre de 20 y 10 segundos. Entre bloques descansas un minuto. Para elegir otros tiempos, usa HIIT.</p>'
    : `<fieldset class="menor"><legend>Trabajo y pausa</legend>${chips('tiempos', TIEMPOS.map(([t, d]) => [`${t}/${d}`, `${t} / ${d}`]), `${c.trabajo}/${c.pausa}`)}${c.trabajo >= 45 ? '<p class="suave chico" style="margin-top:8px">En intervalos largos no vayas al máximo: busca un esfuerzo que puedas repetir en todos.</p>' : ''}<div class="caja rel ruedas" style="margin-top:12px">${rueda('trabajo', 'Trabajo')}${rueda('pausa', 'Pausa')}</div></fieldset>
  <fieldset class="menor"><legend>Descanso entre rondas</legend>${chips('descanso', [[30, '30 s'], [60, '60 s'], [90, '90 s']], c.descanso, true)}</fieldset>`}</section>
  <section><h2>Ejercicios</h2>
  <fieldset class="menor" style="margin-top:0"><legend>Zona</legend>${chips('foco', Object.entries(FOCOS), c.foco)}</fieldset>
  <fieldset class="menor" style="margin-bottom:20px"><legend>Material</legend>${chips('material', [['', 'Sin material'], ['mancuernas', 'Con mancuernas']], c.material, true)}</fieldset>${lista}</section>`;
}

function fichaHiit(k) {
  const ej = porId(db.hiit.ids[k]);
  abrirHoja(`${cabHoja(ej.nombre)}<p class="suave" style="margin-bottom:12px">${ej.musculo}, ${material(ej).toLowerCase()}</p><button class="btn ancho" style="margin-bottom:16px" data-a="hCambiar" data-v="${k}">Cambiar ejercicio</button>${video(ej)}${ficha(ej)}`);
}
/** ctx: {hiit:true, k, sesion, sin} */
function cambioHiit(ctx) {
  const c = ctx.sesion ? db.hiitActiva.c : db.hiit, l = alternativasHiit({ ...c, material: ctx.sin ? '' : c.material }, ctx.k, db.perfil);
  abrirHoja(`${cabHoja('Cambiar ejercicio')}<p style="margin-bottom:14px">${ctx.sesion ? 'Solo cambia el entrenamiento de hoy. El reloj está en pausa.' : 'El cambio se queda en este entrenamiento.'} Sustituye a <b>${esc(porId(c.ids[ctx.k]).nombre)}</b>.</p>
  ${c.material ? `<div class="ops" style="margin-bottom:18px"><label class="op"><input type="checkbox" name="hsin" ${ctx.sin ? 'checked' : ''}>Mancuernas ocupadas</label></div>` : ''}
  ${l.length ? `<ul class="caja">${l.map(x => fila(x, '', `data-a="hElegir" data-v="${x.id}"`)).join('')}</ul>` : '<p>No hay más ejercicios que encajen con tu perfil. Puedes saltarlo durante el entrenamiento.</p>'}`, ctx);
}

const ahoraHiit = a => a.base + (a.desde ? Math.max(0, Date.now() - a.desde) / 1000 : 0);
/** Al abrir la app o recuperar una copia, el entrenamiento vuelve en pausa al principio del intervalo. */
function asentarHiit() {
  const a = db.hiitActiva; if (!a) return;
  const l = pasos(a.c); a.i = Math.min(a.i, l.length - 1);
  if (a.desde || enMomento(a.base, l)?.i !== a.i) { a.base = inicioDe(a.i, l); a.desde = null; }
}

function vHiitSesion() {
  return `<div class="cab"><button class="enlace" data-a="hSalir">Salir</button><span class="suave" id="hronda"></span><button class="enlace" data-a="hTerminar">Terminar</button></div>
  <div id="hdiscos" aria-hidden="true"></div><div id="hpanel"></div>
  <div class="mando"><button class="btn" data-a="hAnterior">Anterior</button><button class="btn pri" data-a="hPausa" id="hpausa"></button><button class="btn" data-a="hSaltar">Saltar</button></div>
  <div id="hficha"></div>`;
}
function pintarPaso() {
  const a = db.hiitActiva, l = pasos(a.c), s = l[a.i], ej = porId(a.c.ids[s.k]), sig = l.slice(a.i + 1).find(x => x.fase === 'trabajo'), tab = a.c.formato === 'tabata';
  const ronda = l.map((x, i) => ({ ...x, n: i })).filter(x => x.fase === 'trabajo' && x.ronda === s.ronda);
  const texto = { prep: 'Prepárate para', trabajo: 'Fuerte', pausa: 'Recupera. Después viene', descanso: 'Descansa. Después viene' }[s.fase];
  $('#hronda').textContent = `${tab ? 'Bloque' : 'Ronda'} ${s.ronda} de ${a.c.rondas}`;
  const ahora = s.fase === 'trabajo' ? a.i : ronda.find(x => x.n > a.i)?.n;
  $('#hdiscos').innerHTML = `<div class="bar viva">${ronda.map(x => `<span class="${x.n < a.i ? 'hecho' : ''} ${x.n === a.i - 1 ? 'encaja' : ''}" ${x.n === ahora ? 'aria-current="step"' : ''}>${disco({ id: a.c.ids[x.k], series: 4 })}</span>`).join('')}</div>`;
  $('#hpanel').innerHTML = `<div class="fase" data-fase="${s.fase}"><i id="hp"></i><p aria-live="polite">${texto}<span class="oculto"> ${s.fase === 'trabajo' ? esc(ej.nombre) : ''}</span></p><div id="ht" role="timer"></div><h1>${esc(ej.nombre)}</h1>${ej.lado ? '<p>A mitad del tiempo, cambia de lado.</p>' : ''}${s.fase === 'trabajo' ? `<p>${sig ? `Después: ${esc(porId(a.c.ids[sig.k]).nombre)}` : 'Es el último intervalo.'}</p>` : ''}</div>`;
  const f = $('#hficha');
  if (f.dataset.id !== ej.id + s.k) { f.dataset.id = ej.id + s.k; f.innerHTML = `<button class="btn ancho" style="margin:8px 0 20px" data-a="hCambiarSesion">Cambiar ejercicio</button>${video(ej)}${ficha(ej)}`; }
  pintarTiempo();
}
function pintarTiempo() {
  const a = db.hiitActiva, l = pasos(a.c), m = enMomento(ahoraHiit(a), l); if (!m || !$('#ht')) return;
  const q = Math.ceil(m.resta), t = mmss(q);
  if ($('#ht').textContent !== t) $('#ht').textContent = t;
  $('#hp').style.transform = `scaleX(${m.resta / l[m.i].seg})`;
  $('#hpausa').textContent = a.desde ? 'Pausa' : ahoraHiit(a) ? 'Seguir' : 'Empezar';
  if (a.desde && q <= 3 && cuenta !== `${m.i}-${q}`) { cuenta = `${m.i}-${q}`; tono(660, 0, .09); }
}
function correrHiit() { const a = db.hiitActiva; a.desde = Date.now(); salvar(); prepararAudio(); mantenerPantalla(); ultimoTic = Date.now(); clearInterval(ticHiit); ticHiit = setInterval(latidoHiit, 200); pintarTiempo(); }
function pausarHiit(hasta = Date.now()) {
  const a = db.hiitActiva; clearInterval(ticHiit);
  if (!a?.desde) return;
  a.base += Math.max(0, hasta - a.desde) / 1000; a.desde = null; salvar();
  if (vista === 'hiitSesion') pintarTiempo();
}
function latidoHiit() {
  const a = db.hiitActiva; if (!a?.desde) return clearInterval(ticHiit);
  // Si el móvil ha dormido la app, nadie ha oído los avisos: se para donde estaba.
  if (Date.now() - ultimoTic > 30000) { pausarHiit(ultimoTic); return avisar('En pausa: la app ha estado cerrada un rato.'); }
  ultimoTic = Date.now();
  const l = pasos(a.c), m = enMomento(ahoraHiit(a), l), hasta = m ? m.i : l.length;
  if (hasta > a.i) {
    for (const s of l.slice(a.i, hasta)) if (s.fase === 'trabajo') { a.hechos++; a.trabajado += s.seg; }
    pitar();
    if (!m) { a.i = l.length - 1; return guardarHiit(); }
    a.i = hasta; salvar(); if (vista === 'hiitSesion') pintarPaso();
  } else pintarTiempo();
}
const parcial = a => { const l = pasos(a.c); return l[a.i].fase === 'trabajo' ? Math.max(0, Math.min(l[a.i].seg, ahoraHiit(a) - inicioDe(a.i, l))) : 0; };
function moverHiit(d) {
  const a = db.hiitActiva, l = pasos(a.c), llevo = ahoraHiit(a) - inicioDe(a.i, l);
  const previo = l.findLastIndex((x, i) => i < a.i && x.fase === 'trabajo');
  const dest = d > 0 ? a.i + 1 : llevo > 3 || previo < 0 ? a.i : previo;
  a.trabajado += parcial(a);
  if (dest >= l.length) { a.base = inicioDe(a.i, l); if (a.desde) a.desde = Date.now(); return guardarHiit(); }
  a.i = dest; a.base = inicioDe(dest, l); if (a.desde) a.desde = Date.now();
  cuenta = ''; salvar(); pintarPaso();
}
function cerrarHiit() { clearInterval(ticHiit); db.hiitActiva = null; bloqueo?.release?.(); bloqueo = null; salvar(); vista = 'hiit'; pintar(true); }
function guardarHiit() {
  const a = db.hiitActiva, seg = Math.round(a.trabajado);
  if (seg < 1) { cerrarHiit(); return avisar('No has hecho ningún intervalo. No se ha guardado.'); }
  const h = { nombre: nombreHiit(a.c), inicio: a.inicio, fin: Math.max(Date.now(), a.inicio), trabajado: seg, hechos: Math.min(400, a.hechos), total: pasos(a.c).filter(x => x.fase === 'trabajo').length, ids: a.c.ids };
  db.hiits.push(h); if (hoja.open) hoja.close(); cerrarHiit(); navigator.storage?.persist?.();
  abrirHoja(`${cabHoja('Entrenamiento guardado')}<dl class="cifras" style="margin:0 0 20px"><div><dt>minutos en total</dt><dd>${Math.max(1, Math.round((h.fin - h.inicio) / 60000))}</dd></div><div><dt>de trabajo fuerte</dt><dd>${mmss(seg)}</dd></div><div><dt>intervalos completos</dt><dd>${h.hechos}</dd></div></dl><p style="margin-bottom:18px">Camina un par de minutos hasta que baje el pulso.</p><button class="btn pri ancho" data-a="cerrar">Listo</button>`);
}
async function terminarHiit() {
  pausarHiit(); const a = db.hiitActiva;
  if (!await preguntar('¿Terminar el entrenamiento?', 'Se guardará lo que has hecho hasta ahora.', 'Terminar y guardar') || db.hiitActiva !== a) return;
  a.trabajado += parcial(a); guardarHiit();
}
function cambiarHiit(k, v) {
  const c = { ...db.hiit };
  if (k === 'tiempos') [c.trabajo, c.pausa] = v.split('/').map(Number); else c[k] = ['minutos', 'descanso'].includes(k) ? +v : v;
  db.hiit = crearHiit(c, db.perfil, ['foco', 'material'].includes(k) ? [] : c.ids); salvar(); pintar();
}

/* ---------- Ficha y cambio de ejercicio ---------- */
function abrirFicha(id, dia, k) {
  const ej = porId(id), h = historial(id, db.sesiones).at(-1), enPlan = dia != null;
  const lista = (t, l) => l.length ? `<details><summary>${t}</summary><ul class="caja" style="margin-bottom:14px">${l.slice(0, 6).map(x => fila(x, '', `data-a="ficha" data-v="${x.id}"`)).join('')}</ul></details>` : '';
  abrirHoja(`${cabHoja(ej.nombre)}<p class="suave" style="margin-bottom:12px">${ej.musculo}, ${material(ej).toLowerCase()}</p><div style="margin-bottom:16px">${enPlan ? botonesCambio(ej, 'cambiar', `data-dia="${dia}" data-k="${k}"`) : ej.patron === 'intervalo' ? '<p>Lo encontrarás en los entrenamientos de la pestaña HIIT.</p>' : `<div class="caja">${lista('Si la máquina está ocupada', alternativas(id, 'ocupada', db.perfil)) + lista('Si estás en casa', alternativas(id, 'casa', db.perfil))}</div>`}${enPlan ? selectorMinutos(db.plan.dias[dia].items[k], dia, k) + selectorFormato(db.plan.dias[dia].items[k], `data-dia="${dia}" data-k="${k}"`) : ej.unidad === 'min' && !ej.continuo ? '<p style="margin-top:12px">Puedes hacerlo a ritmo continuo, en HIIT o en Tabata. Elígelo en tu plan o durante la sesión.</p>' : ''}</div>
  ${video(ej)}${ficha(ej)}
  ${enPlan ? `<button class="btn ancho" style="margin-top:20px" data-a="quitarDelPlan" data-dia="${dia}" data-k="${k}">Quitar de este día</button>` : ''}
  ${h ? `<p style="margin-top:20px"><b>Última vez, ${fecha(h.fecha)}:</b> ${h.series.map(s => serieTexto(ej, s)).join(', ')}</p>` : ''}`);
}

/** ctx: {dia,k} cambia el plan; {sesion:true} cambia solo la sesión de hoy. */
function abrirCambio(ctx) {
  const items = ctx.sesion ? db.activa.items : db.plan.dias[ctx.dia].items, k = ctx.sesion ? db.activa.pos : ctx.k, id = items[k].id;
  ctx.motivo ??= db.perfil.lugar === 'gym' ? 'ocupada' : 'casa';
  const l = alternativas(id, ctx.motivo, db.perfil, items.map(i => i.id));
  abrirHoja(`${cabHoja('Cambiar ejercicio')}<p style="margin-bottom:14px">${ctx.sesion ? 'Solo cambia la sesión de hoy.' : 'El cambio se queda en tu plan. Para cambiarlo solo hoy, empieza la sesión y hazlo desde allí.'} Sustituye a <b>${esc(porId(id).nombre)}</b>.</p>
  <div class="ops" role="radiogroup" aria-label="Motivo">${Object.entries({ ocupada: 'Máquina ocupada', casa: 'Estoy en casa' }).map(([m, t]) => `<label class="op"><input type="radio" name="motivo" value="${m}" ${ctx.motivo === m ? 'checked' : ''}>${t}</label>`).join('')}</div>
  ${ctx.motivo === 'casa' ? `<h3 style="margin:18px 0 8px">Material que tienes en casa</h3><div class="ops">${Object.entries(MATERIAL).map(([m, t]) => `<label class="op"><input type="checkbox" name="matcasa" value="${m}" ${db.perfil.material.includes(m) ? 'checked' : ''}>${t}</label>`).join('')}</div>` : ''}
  <h3 style="margin:18px 0 8px">Alternativas</h3>
  ${l.length ? `<ul class="caja">${l.map(x => fila(x, '', `data-a="elegir" data-v="${x.id}"`)).join('')}</ul>` : '<p>No hay otra opción que encaje con tu material y tus molestias. Puedes saltar este ejercicio.</p>'}`, ctx);
}

function elegir(id) {
  const c = hojaCtx, ej = porId(id);
  if (c.sesion) {
    const a = db.activa, viejo = a.items[a.pos]; cerrarLibre(viejo);
    const hechas = viejo.hechas.filter(s => s.ok), it = conFormato({ id }, viejo.formato ?? 'continuo', db.perfil);
    if (hechas.length) { it.series = Math.max(1, it.series - hechas.length); viejo.hechas = hechas; viejo.series = hechas.length; a.items.splice(++a.pos, 0, preparar(it)); }
    else a.items[a.pos] = preparar(it);
    editando = null; pararReloj();
  } else { const l = db.plan.dias[c.dia].items; l[c.k] = conFormato({ id }, l[c.k].formato ?? 'continuo', db.perfil); }
  salvar(); hoja.close(); pintar(!!c.sesion); avisar(`Cambiado por ${ej.nombre}`);
}

/* ---------- Añadir y quitar ejercicios ---------- */
const MAX_EJERCICIOS = 16;
const listaDe = c => c.edicion ? edicion.items : c.sesion ? db.activa.items : db.plan.dias[c.dia].items;
function abrirAnadir(ctx) {
  const dentro = listaDe(ctx).map(i => i.id);
  if (dentro.length >= MAX_EJERCICIOS) return avisar(`El máximo son ${MAX_EJERCICIOS} ejercicios.`);
  const libres = EJERCICIOS.filter(x => x.patron !== 'intervalo' && !dentro.includes(x.id)), l = libres.filter(x => !x.mol.some(m => db.perfil.molestias.includes(m)));
  abrirHoja(`${cabHoja('Añadir ejercicio')}<p style="margin-bottom:14px">${ctx.edicion ? 'Se añade a la sesión que estás corrigiendo.' : ctx.sesion ? 'Se añade solo a la sesión de hoy, después del ejercicio actual.' : 'Se queda en tu plan, en este día.'}${l.length < libres.length ? ' No aparecen los que pueden cargar tus molestias.' : ''}</p>
  <label class="campo"><span>Buscar</span><input type="search" id="buscaAnadir" autocomplete="off"></label>
  <div class="tira" style="margin-top:12px" role="radiogroup" aria-label="Músculo">${['', ...new Set(l.map(x => x.musculo))].map(m => `<label class="op"><input type="radio" name="grupoAnadir" value="${m}" ${m ? '' : 'checked'}>${m || 'Todos'}</label>`).join('')}</div>
  <div id="listaAnadir"></div>`, { ...ctx, lista: l });
  pintarAnadir();
}
const pintarAnadir = () => { $('#listaAnadir').innerHTML = listaEjercicios(hojaCtx.lista, $('#buscaAnadir').value, $('[name=grupoAnadir]:checked').value, 'elegirNuevo'); };
function elegirNuevo(id) {
  const c = hojaCtx, l = listaDe(c), ej = porId(id), it = conFormato({ id }, 'continuo', db.perfil);
  if (c.edicion) { const s = sugerencia(it, db.perfil, db.sesiones); l.push({ id, series: [{ kg: ej.k ? s.kg ?? 0 : null, reps: s.reps }] }); hoja.close(); pintar(); return avisar(`${ej.nombre} añadido al final`); }
  if (c.sesion) l.splice(db.activa.pos + 1, 0, preparar(it));
  else l.splice(ej.unidad !== 'min' && porId(l.at(-1).id).unidad === 'min' ? l.length - 1 : l.length, 0, it); // el cardio sigue al final
  salvar(); hoja.close(); pintar(); avisar(c.sesion ? `${ej.nombre} es el siguiente` : `${ej.nombre} añadido a tu plan`);
}
async function quitarDeSesion() {
  const a = db.activa, it = actual(), n = porId(it.id).nombre;
  if (a.items.length === 1) return avisar('Es el único ejercicio. Añade otro antes de quitarlo.');
  if ((it.desde || it.hechas.some(s => s.ok)) && !await preguntar(`¿Quitar ${n}?`, 'Se pierde lo que has apuntado hoy en este ejercicio.', 'Quitar ejercicio', true)) return;
  if (db.activa !== a || actual() !== it) return;
  if (reloj && reloj.tipo !== 'descanso') pararReloj();
  a.items.splice(a.pos, 1); a.pos = Math.min(a.pos, a.items.length - 1); editando = null;
  salvar(); pintar(true); avisar(`${n} quitado de hoy`);
}
function quitarDelPlan(dia, k) {
  const l = db.plan.dias[dia].items;
  if (l.length === 1) return avisar('Es el único ejercicio del día. Añade otro antes de quitarlo.');
  const [it] = l.splice(k, 1); salvar(); hoja.close(); pintar(); avisar(`${porId(it.id).nombre} quitado de tu plan`);
}

/* ---------- Corregir una sesión terminada ---------- */
function vEdicion() {
  const e = edicion, val = v => esc(typeof v === 'number' ? String(v).replace('.', ',') : v ?? '');
  return `<div class="cab"><button class="enlace" data-a="edCancelar">Cancelar</button><button class="enlace" data-a="edGuardar">Guardar</button></div>
  <h1>${esc(e.nombre)}</h1><p class="suave" style="margin:8px 0 18px">${fecha(e.fin)}. Tus récords y gráficas se calculan de nuevo al guardar.</p>
  <label class="campo"><span>Duración de la sesión (minutos)</span><input id="edDur" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${val(e.dur)}"></label>
  ${e.items.map((it, i) => { const ej = porId(it.id), kg = ej.asistido ? 'Ayuda (kg)' : 'Peso (kg)', parte = ej.unidad === 'min' ? 'Tramo' : 'Serie';
    return `<section><h2>${esc(ej.nombre)}</h2><div class="caja rel"><div class="ed ${ej.k ? '' : 'sin'}"><span></span>${ej.k ? `<span>${kg}</span>` : ''}<span>${UNIDAD[ej.unidad]}</span><span></span>
    ${it.series.map((s, k) => `<b>${parte} ${k + 1}</b>${ej.k ? `<input data-i="${i}" data-s="${k}" data-c="kg" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="${parte} ${k + 1}, ${kg}" value="${val(s.kg ?? 0)}">` : ''}<input data-i="${i}" data-s="${k}" data-c="reps" inputmode="numeric" enterkeyhint="done" autocomplete="off" aria-label="${parte} ${k + 1}, ${UNIDAD[ej.unidad].toLowerCase()}" value="${val(s.reps)}"><button data-a="edQuitarSerie" data-i="${i}" data-s="${k}" aria-label="Quitar ${parte.toLowerCase()} ${k + 1} de ${esc(ej.nombre)}">×</button>`).join('')}</div>
    <div class="cab"><button class="enlace chico" data-a="edSerie" data-i="${i}">Añadir ${parte.toLowerCase()}</button><button class="enlace chico" data-a="edQuitar" data-i="${i}">Quitar ejercicio</button></div></div></section>`; }).join('')}
  <div class="pila" style="margin-top:28px"><button class="btn" data-a="edAnadir">Añadir ejercicio</button><p class="error" id="eEd" role="alert"></p><button class="btn pri" data-a="edGuardar">Guardar cambios</button></div>`;
}
function editarSesion(fin) {
  const s = db.sesiones.find(x => x.fin === fin); if (!s) return;
  if (hoja.open) hoja.close();
  edicion = structuredClone(s); edicion.dur = Math.max(1, Math.round((s.fin - s.inicio) / 60000)); edicion.original = JSON.stringify([edicion.dur, s.items]);
  vista = 'edicion'; pintar(true);
}
/** Pasa lo escrito a la copia. Lo que no es un número se queda como texto para poder corregirlo. */
function leerEdicion() {
  const v = t => { const n = numero(t.value); return Number.isFinite(n) ? n : t.value; };
  edicion.dur = v($('#edDur'));
  app.querySelectorAll('.ed input').forEach(t => { edicion.items[t.dataset.i].series[t.dataset.s][t.dataset.c] = v(t); });
}
const cambiarEdicion = f => { leerEdicion(); f(edicion.items); pintar(); };
const salirEdicion = () => { edicion = null; vista = 'progreso'; pintar(true); };
async function cancelarEdicion() {
  leerEdicion();
  if (JSON.stringify([edicion.dur, edicion.items]) !== edicion.original && !await preguntar('¿Salir sin guardar?', 'Se pierden los cambios. La sesión se queda como estaba.', 'Salir sin guardar', true)) return;
  salirEdicion();
}
function guardarEdicion() {
  leerEdicion();
  const { dur, original, ...s } = edicion, i = db.sesiones.findIndex(x => x.fin === s.fin), antes = JSON.parse(original)[0];
  s.items = s.items.filter(x => x.series.length);
  if (dur !== antes) s.inicio = dur >= 1 && dur <= 600 ? s.fin - Math.round(dur) * 60000 : NaN; // si no se toca, se conserva la hora exacta
  const error = errorSesion(s);
  if (error || i < 0) { $('#eEd').textContent = error || 'Esta sesión ya no está en tu historial.'; return avisar(error || 'Esta sesión ya no está en tu historial.'); }
  db.sesiones[i] = s; salvar(); salirEdicion(); avisar('Sesión corregida');
}

/* ---------- Días sueltos ---------- */
/** Avisos de sentido común: otro deporte cerca o el mismo músculo trabajado hace poco. */
function avisoSuelto(clave) {
  const dep = db.perfil.deporte, hoy = (new Date().getDay() + 6) % 7 + 1, musculos = SUELTOS[clave][1], cuando = dep?.dias.includes(hoy) ? 'Hoy' : dep?.dias.includes(hoy % 7 + 1) ? 'Mañana' : '';
  const t = [];
  if (cuando && ['gluteo', 'pierna'].includes(clave)) t.push(`${cuando} tienes ${dep.nombre}. Si quieres llegar con las piernas frescas, elige espalda, pecho, hombro o brazos.`);
  const reciente = db.sesiones.some(s => Date.now() - s.fin < 36 * 3600e3 && s.items.reduce((n, i) => n + (musculos.includes(porId(i.id).musculo) ? i.series.length : 0), 0) >= 4);
  if (reciente) t.push('Has trabajado esta zona hace poco. Si la notas cargada, elige otra o déjalo para mañana.');
  return t.map(x => `<p style="margin-bottom:12px">${esc(x)}</p>`).join('');
}
function abrirSuelto(clave, semilla) {
  const d = diaSuelto(clave, db.perfil, semilla);
  if (!d.items.length) return avisar('No hay ejercicios que encajen con tu material y tus molestias.');
  abrirHoja(`${cabHoja(d.nombre)}<p style="margin-bottom:12px">${plural(d.items.length, 'ejercicio', 'ejercicios')}, unos ${duracion(d.items)} minutos</p>${avisoSuelto(clave)}
  <div class="pila" style="margin-bottom:18px"><button class="btn pri" data-a="empezarSuelto">Empezar sesión</button><button class="btn" data-a="empezarSuelto" data-v="casa">${db.perfil.lugar === 'gym' ? 'Hacerla en casa' : 'Hacerla sin material'}</button><button class="btn" data-a="suelto" data-v="${clave}">Ver otros ejercicios</button></div>
  <ul class="caja">${d.items.map(it => { const ej = porId(it.id); return `<li><div class="fila"><i class="canto z-${zona(ej)}"></i><span class="nom"><b>${esc(ej.nombre)}</b><span class="suave chico">${esc(ej.musculo)}, ${material(ej).toLowerCase()}</span></span><span class="dato">${objetivoTexto(it)}</span></div></li>`; }).join('')}</ul>
  <p class="suave chico" style="margin-top:12px">Durante la sesión puedes ver cómo se hace cada ejercicio y cambiar el que quieras.</p>`, { suelto: d });
}

/* ---------- Sesión guiada ---------- */
function preparar(it) {
  const s = sugerencia(it, db.perfil, db.sesiones);
  return { ...it, hechas: Array.from({ length: it.series }, () => ({ kg: s.kg, reps: s.reps, ok: false })) };
}
function empezar(i, casa, suelto = null) {
  const d = suelto ?? db.plan.dias[i];
  let items = d.items;
  if (casa) {
    const mat = db.perfil.lugar === 'gym' ? db.perfil.material : [], dentro = new Set();
    items = items.map(it => {
      const ej = porId(it.id);
      if (apto(ej, db.perfil, mat) && !dentro.has(ej.id)) { dentro.add(ej.id); return it; }
      const alt = alternativas(it.id, 'casa', db.perfil, [...dentro], mat)[0];
      if (!alt) return null;
      dentro.add(alt.id); return conFormato({ id: alt.id }, it.formato ?? 'continuo', db.perfil);
    }).filter(Boolean);
    if (!items.length) return avisar('No hay ejercicios que encajen con tu material y tus molestias.');
  }
  db.activa = { dia: i, ...(suelto ? { suelta: true } : {}), nombre: d.nombre, inicio: Date.now(), pos: 0, items: items.map(preparar) };
  salvar(); editando = null; prepararAudio(); mantenerPantalla(); vista = 'sesion'; pintar(true);
}

function vSesion() {
  const a = db.activa, it = a.items[a.pos], ej = porId(it.id), sug = sugerencia(it, db.perfil, db.sesiones);
  return `<div class="cab"><button class="enlace" data-a="salir">Salir</button><span class="suave">${a.pos + 1} de ${a.items.length}</span><button class="enlace" data-a="terminar">Terminar</button></div>
  <div class="bar viva">${a.items.map((x, k) => { const ok = x.hechas.every(s => s.ok); return `<button data-a="pos" data-v="${k}" class="${ok ? 'hecho' : ''}" ${k === a.pos ? 'aria-current="step"' : ''} aria-label="${k + 1}. ${esc(porId(x.id).nombre)}${ok ? ', hecho' : ''}">${disco(x, k)}</button>`; }).join('')}</div>
  <h1>${esc(ej.nombre)}</h1><p style="margin:8px 0 16px"><b>${objetivoTexto(it)}</b>${ej.unidad === 'min' && !it.int ? ' orientativos' : ''}${ej.lado ? ' por lado' : ''}${it.descanso ? `, ${it.descanso} s de descanso` : ''}</p>
  <div style="margin-bottom:16px">${botonesCambio(ej, 'cambiarSesion')}${it.desde || it.hechas.some(s => s.ok) ? '' : selectorFormato(it)}</div>
  <div id="series">${vSeries()}</div>
  ${a.pos === 0 && !it.hechas.some(s => s.ok) ? `<p class="chico" style="margin-top:8px"><b>Calienta antes.</b> ${CALENTAR}</p>` : ''}
  <p class="${sug.tipo === 'subir' ? 'bien' : 'suave'}" style="margin:12px 0 20px">${it.formato ? 'Ve fuerte en el trabajo y muy suave en la pausa. Baja el ritmo si no puedes mantener la técnica.' : esc(sug.texto)}</p>
  <div class="par" style="margin-bottom:24px"><button class="btn" data-a="anadir">Añadir ejercicio</button><button class="btn" data-a="quitarEjercicio">Quitar este</button></div>
  ${video(ej)}${ficha(ej)}
  <div class="par" style="margin-top:28px"><button class="btn" data-a="pos" data-v="${a.pos - 1}" ${a.pos ? '' : 'disabled style="visibility:hidden"'}>Anterior</button>${a.pos < a.items.length - 1 ? `<button class="btn" data-a="pos" data-v="${a.pos + 1}">Siguiente</button>` : '<button class="btn pri" data-a="terminar">Terminar</button>'}</div>`;
}

function vSeries() {
  const a = db.activa, it = a.items[a.pos], ej = porId(it.id), sig = it.hechas.findIndex(s => !s.ok), act = editando ?? sig;
  const kgTxt = ej.asistido ? 'Ayuda (kg)' : ej.eq.includes('mancuernas') ? (ej.una ? 'Mancuerna (kg)' : 'Kg por mancuerna') : 'Peso (kg)';
  const rueda = (c, t, v) => `<div class="linea"><label for="i-${c}">${t}</label><div class="rueda"><button data-a="mas" data-c="${c}" data-v="-1" aria-label="Menos ${UNIDAD_CORTA[c] ?? ''}">−</button><input id="i-${c}" data-c="${c}" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${String(v).replace('.', ',')}"><button data-a="mas" data-c="${c}" data-v="1" aria-label="Más ${UNIDAD_CORTA[c] ?? ''}">+</button></div></div>`;
  const libre = ej.unidad === 'min' && !it.int, varios = it.hechas.length > 1, parte = it.int ? 'Bloque' : libre ? 'Tramo' : 'Serie';
  const filas = it.hechas.map((s, k) => k === act && it.desde
    ? '<div class="serie"><h3>Cronómetro en marcha</h3><p style="margin-top:6px">Sigue el tiempo que quieras. Al terminar, pulsa «Apuntar» y se guardan los minutos que hayas hecho.</p><button class="enlace chico" data-a="cancelarLibre">Cancelar cronómetro</button></div>'
    : k === act && libre
    ? `<div class="serie"><div class="cab"><h3>${varios ? `Tramo ${k + 1} de ${it.hechas.length}` : 'Lo que has hecho'}</h3></div><div class="ajustes">${rueda('reps', 'Minutos', s.reps)}</div>
      <div class="par" style="margin-bottom:8px"><button class="btn" data-a="mas" data-c="reps" data-v="5">+5 min</button><button class="btn" data-a="mas" data-c="reps" data-v="10">+10 min</button></div>
      <div class="pila"><button class="btn pri" data-a="hecha">${s.ok ? 'Guardar cambios' : 'Apuntar minutos'}</button>${s.ok ? '' : '<button class="btn" data-a="libre">Empezar cronómetro</button>'}</div></div>`
    : k === act && it.int
    ? `<div class="serie pila"><h3>${FORMATOS[it.formato]}${it.hechas.length > 1 ? `, bloque ${k + 1} de ${it.hechas.length}` : ''}</h3><div class="ajustes">${rueda('reps', 'Minutos', s.reps)}</div><button class="btn pri" data-a="intervalos">Empezar ${FORMATOS[it.formato]}</button><button class="btn" data-a="hecha">Marcar como hecho</button></div>`
    : k === act
    ? `<div class="serie"><div class="cab"><h3>Serie ${k + 1} de ${it.hechas.length}</h3></div><div class="ajustes">${ej.k ? rueda('kg', kgTxt, s.kg ?? 0) : ''}${rueda('reps', UNIDAD[ej.unidad], s.reps)}</div>
      <div class="${ej.unidad === 'reps' ? 'pila' : 'par'}">${ej.unidad === 'reps' ? '' : `<button class="btn" data-a="crono">Cronometrar</button>`}<button class="btn pri" data-a="hecha">${s.ok ? 'Guardar cambios' : 'Serie hecha'}</button></div>${ej.eq.includes('barra') ? `<div id="discos" style="margin-top:14px">${dibujoBarra(s.kg ?? 0)}</div>` : ''}</div>`
    : `<button class="fila ${s.ok ? 'hecha' : ''}" data-a="editar" data-v="${k}"><span class="nom">${libre && !varios ? 'Hecho' : `${parte} ${k + 1}`}${ej.unidad === 'min' ? '<span class="suave chico" style="display:block">Toca para cambiar los minutos</span>' : ''}</span><span class="dato">${serieTexto(ej, s)}</span></button>`).join('');
  const fin = sig === -1 && editando == null, ultimo = a.pos === a.items.length - 1;
  return `<div class="caja">${filas}</div>${fin ? `<button class="btn pri ancho" style="margin-top:12px" ${ultimo ? 'data-a="terminar"' : `data-a="pos" data-v="${a.pos + 1}"`}>${ultimo ? 'Terminar sesión' : `Siguiente: ${esc(porId(a.items[a.pos + 1].id).nombre)}`}</button>` : ''}
  ${it.desde ? '' : `<div class="cab"><button class="enlace chico" data-a="otraSerie">${it.int ? 'Añadir otro bloque' : libre ? 'Añadir otro tramo' : 'Añadir serie'}</button>${it.hechas.length > 1 && !it.hechas.at(-1).ok ? '<button class="enlace chico" data-a="quitarSerie">Quitar la última</button>' : ''}</div>`}`;
}
const pintarSeries = () => { $('#series').innerHTML = vSeries(); const b = $('.viva [aria-current]'), ok = actual().hechas.every(s => s.ok);
  if (b) { b.classList.toggle('encaja', ok && !b.classList.contains('hecho')); b.classList.toggle('hecho', ok); } };
const actual = () => db.activa.items[db.activa.pos];
const indiceSerie = () => editando ?? actual().hechas.findIndex(s => !s.ok);

function ponerValor(c, v) {
  const it = actual(), k = indiceSerie(), s = it.hechas[k];
  if (!s || !Number.isFinite(v)) return;
  s[c] = c === 'kg' ? Math.min(1000, Math.max(0, Math.round(v * 100) / 100)) : Math.min(porId(it.id).unidad === 'min' ? 600 : 3600, Math.max(0, Math.round(v)));
  if (c === 'kg' && !s.ok) it.hechas.slice(k + 1).forEach(x => { if (!x.ok) x.kg = s.kg; });
  salvar();
  const i = $(`#i-${c}`); if (i) i.value = String(s[c]).replace('.', ',');
  if (c === 'kg' && $('#discos')) $('#discos').innerHTML = dibujoBarra(s.kg);
}

function marcarHecha() {
  const it = actual(), k = indiceSerie(), s = it.hechas[k];
  if (!s) return;
  if (s.reps < 1) return avisar('Pon al menos 1 para guardar la serie.');
  const eraNueva = !s.ok;
  s.ok = true; editando = null; salvar(); pintarSeries();
  if (!eraNueva) return;
  const queda = db.activa.items.some(x => x.hechas.some(y => !y.ok));
  if (queda && it.descanso) iniciarReloj('descanso', it.descanso); else pararReloj();
}

/* Reloj: guarda la hora de fin, así no se atrasa con la pantalla apagada. */
function iniciarReloj(tipo, seg, extra = {}) { prepararAudio(); reloj = { tipo, fin: Date.now() + seg * 1000, total: seg, ...extra }; clearInterval(tic); tic = setInterval(latido, 250); pintarReloj(); }
function iniciarIntervalos() {
  const it = actual(); prepararAudio();
  reloj = { tipo: 'intervalo', inicio: Date.now(), int: it.int, id: it.id, clave: '' };
  clearInterval(tic); tic = setInterval(latido, 200); barraDescanso.hidden = false;
  barraDescanso.innerHTML = '<i id="tp"></i><div><span class="t"><small id="tf"></small><span id="tt"></span></span><button class="btn" data-a="parar">Parar</button></div>';
  latido();
}
function latidoIntervalo() {
  const f = faseDe((Date.now() - reloj.inicio) / 1000, reloj.int), clave = f.fase + f.ronda;
  if (f.fase === 'fin') { const id = reloj.id; pararReloj(); pitar(); if (db.activa && actual().id === id) { marcarHecha(); avisar('Intervalos terminados'); } return; }
  if (clave !== reloj.clave) {
    if (reloj.clave) pitar();
    reloj.clave = clave; barraDescanso.dataset.fase = f.fase;
    $('#tf').textContent = { prep: 'Prepárate', trabajo: 'Fuerte', pausa: 'Recupera' }[f.fase] + (f.fase === 'prep' ? '' : `, ronda ${f.ronda} de ${reloj.int.rondas}`);
  }
  $('#tp').style.transform = `scaleX(${f.resta / (f.fase === 'prep' ? 10 : reloj.int[f.fase])})`;
  $('#tt').textContent = `0:${String(Math.ceil(f.resta)).padStart(2, '0')}`;
}
/* Cardio sin tiempo fijo: cuenta hacia arriba. La hora de inicio se guarda, así sobrevive si se cierra la app. */
const OLVIDADO = 4 * 3600e3;
function correrLibre() {
  const it = actual();
  prepararAudio(); clearInterval(tic);
  reloj = { tipo: 'libre', desde: it.desde, meta: it.max * 60, avisado: Date.now() - it.desde >= it.max * 60000 };
  barraDescanso.hidden = false;
  barraDescanso.innerHTML = '<i id="tp"></i><div><span class="t"><small>Llevas</small><span id="tt"></span></span><button class="btn" data-a="apuntarLibre">Apuntar</button></div>';
  tic = setInterval(latido, 250); latido();
}
function latidoLibre() {
  const s = Math.max(0, Math.floor((Date.now() - reloj.desde) / 1000));
  $('#tt').textContent = mmss(s); $('#tp').style.transform = `scaleX(${Math.min(1, s / reloj.meta)})`;
  if (s >= reloj.meta && !reloj.avisado) { reloj.avisado = true; pitar(); avisar(`${reloj.meta / 60} minutos. Sigue si te apetece.`); }
}
/** Pasa el cronómetro a minutos apuntados. Si se quedó olvidado horas, no apunta nada. */
function cerrarLibre(it) {
  if (!it.desde) return;
  const ms = Date.now() - it.desde, s = it.hechas.find(x => !x.ok); delete it.desde;
  if (reloj?.tipo === 'libre') pararReloj();
  if (s && ms < OLVIDADO) { s.reps = Math.max(1, Math.round(ms / 60000)); s.ok = true; }
  else if (s) avisar('El cronómetro llevaba horas en marcha. Apunta los minutos a mano.');
  editando = null; salvar();
}
function pararReloj() { delete barraDescanso.dataset.fase; reloj = null; clearInterval(tic); barraDescanso.hidden = true; }
function pintarReloj() {
  barraDescanso.hidden = false;
  barraDescanso.innerHTML = `<i id="tp"></i><div><span class="t"><small>${{ descanso: 'Descanso', trabajo: 'En marcha', lado2: 'Ahora el otro lado' }[reloj.tipo]}</small><span id="tt"></span></span>${reloj.tipo === 'descanso' ? '<button class="btn" data-a="mas15">+15 s</button><button class="btn" data-a="parar">Saltar</button>' : '<button class="btn" data-a="parar">Parar</button>'}</div>`;
  latido();
}
function latido() {
  if (!reloj) return;
  if (reloj.tipo === 'intervalo') return latidoIntervalo();
  if (reloj.tipo === 'libre') return latidoLibre();
  const q = Math.max(0, Math.ceil((reloj.fin - Date.now()) / 1000));
  $('#tt').textContent = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`;
  $('#tp').style.transform = `scaleX(${Math.min(1, q / reloj.total)})`;
  if (q) return;
  const r = reloj; pararReloj(); pitar();
  if (r.tipo === 'descanso') return avisar('Descanso terminado');
  if (!db.activa || actual().id !== r.id) return;
  if (r.tipo === 'trabajo' && porId(r.id).lado) return iniciarReloj('lado2', r.seg, { id: r.id, seg: r.seg });
  marcarHecha();
}
function prepararAudio() { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* sin sonido */ } }
function tono(hz, t, dur) { if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(), i = audio.currentTime + t; o.frequency.value = hz; g.gain.setValueAtTime(.25, i); g.gain.exponentialRampToValueAtTime(.001, i + dur); o.connect(g).connect(audio.destination); o.start(i); o.stop(i + dur + .02); }
function pitar() {
  navigator.vibrate?.([200, 100, 200]);
  tono(880, 0, .2); tono(880, .25, .2);
}
async function mantenerPantalla() { try { bloqueo = await navigator.wakeLock?.request('screen'); } catch { /* no disponible */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && (vista === 'sesion' && db.activa || vista === 'hiitSesion' && db.hiitActiva?.desde)) mantenerPantalla(); });

async function terminar() {
  if (db.activa.items.some(i => i.desde)) { db.activa.items.forEach(cerrarLibre); pintar(); }
  const a = db.activa, faltan = a.items.flatMap(i => i.hechas).filter(s => !s.ok).length;
  const items = a.items.map(i => ({ id: i.id, ...(i.formato ? { formato: i.formato } : {}), series: i.hechas.filter(s => s.ok).map(({ kg, reps }) => ({ kg, reps })) })).filter(i => i.series.length);
  if (!items.length) return descartar('No has registrado ninguna serie. Si sales ahora, la sesión no se guarda.');
  if (faltan && !await preguntar('¿Terminar la sesión?', faltan === 1 ? 'Queda 1 serie sin hacer. Se guardará lo que has registrado.' : `Quedan ${faltan} series sin hacer. Se guardará lo que has registrado.`, 'Terminar y guardar')) return;
  if (db.activa !== a) return;
  const s = { nombre: a.nombre, dia: a.dia, ...(a.suelta ? { suelta: true } : {}), inicio: a.inicio, fin: Math.max(Date.now(), a.inicio), items }, nuevos = recordsNuevos(s, db.sesiones);
  db.sesiones.push(s); cerrarSesion();
  navigator.storage?.persist?.();
  const sig = db.plan.dias[proximo()].nombre;
  abrirHoja(`${cabHoja('Sesión guardada')}<dl class="cifras" style="margin:0 0 20px"><div><dt>minutos</dt><dd>${Math.max(1, Math.round((s.fin - s.inicio) / 60000))}</dd></div><div><dt>series</dt><dd>${items.reduce((t, i) => t + i.series.length, 0)}</dd></div><div><dt>kg movidos</dt><dd>${num(Math.round(volumen(s)))}</dd></div></dl>
  ${nuevos.length ? `<h3 style="margin-bottom:8px">Récords nuevos</h3><ul class="caja" style="margin-bottom:18px">${nuevos.map(r => `<li><div class="fila"><span class="nom"><b>${esc(porId(r.id).nombre)}</b></span><span class="dato">${marcaTexto(porId(r.id), r.valor)}</span></div></li>`).join('')}</ul>` : ''}
  <p style="margin-bottom:18px">La próxima sesión ${a.suelta ? 'de tu plan ' : ''}es <b>${esc(sig)}</b>.</p><div class="pila"><button class="btn pri" data-a="cerrar">Listo</button><button class="btn" data-a="editarSesion" data-v="${s.fin}">Corregir algo</button></div>`);
}
function cerrarSesion() { db.activa = null; diaElegido = null; editando = null; pararReloj(); bloqueo?.release?.(); bloqueo = null; salvar(); vista = 'hoy'; pintar(true); }
async function descartar(t = 'Se borrarán las series de esta sesión. Tu historial no cambia.') { if (await preguntar('¿Descartar la sesión?', t, 'Descartar sesión', true)) cerrarSesion(); }

/* ---------- Gráficas ---------- */
function grafica(el, pts, unidad, vacioTxt) {
  if (!pts.length) { el.innerHTML = `<p class="suave">${vacioTxt}</p>`; return; }
  const W = 340, H = 180, L = 40, R = 14, T = 34, B = 24, ys = pts.map(p => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const bruto = Math.max((hi - lo) / 2, 1), mag = 10 ** Math.floor(Math.log10(bruto)), st = [1, 2, 2.5, 5, 10].map(m => m * mag).find(x => x >= bruto);
  lo = Math.max(0, Math.floor(lo / st) * st); hi = Math.ceil(hi / st) * st; if (hi === lo) hi = lo + st;
  const x0 = pts[0].x, x1 = pts.at(-1).x, X = x => x1 === x0 ? (L + W - R) / 2 : L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => H - B - (y - lo) / (hi - lo) * (H - T - B);
  let rej = ''; for (let v = lo; v <= hi + 1e-9; v += st) rej += `<line class="rej" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text>`;
  const ult = pts.at(-1);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="Último valor: ${num(ult.y)} ${unidad}, ${fecha(ult.x)}. ${pts.length} registros. Usa las flechas para recorrerlos.">${rej}
  <text x="${L}" y="${H - 5}">${fecha(x0)}</text>${x1 !== x0 ? `<text x="${W - R}" y="${H - 5}" text-anchor="end">${fecha(x1)}</text>` : ''}
  <line class="guia" y1="${T}" y2="${H - B}" visibility="hidden"/><polyline class="lin" points="${pts.map(p => `${X(p.x)},${Y(p.y)}`).join(' ')}"/>${(pts.length <= 25 ? pts : [ult]).map(p => `<circle class="pt" cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5"/>`).join('')}</svg><div class="tip"></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), guia = el.querySelector('.guia'); let sel = pts.length - 1;
  const ver = i => { sel = Math.max(0, Math.min(pts.length - 1, i)); const p = pts[sel], x = X(p.x); tip.textContent = `${num(p.y)} ${unidad}, ${fecha(p.x)}`; tip.style.left = `${Math.min(78, Math.max(22, x / W * 100))}%`; guia.setAttribute('x1', x); guia.setAttribute('x2', x); guia.setAttribute('visibility', 'visible'); };
  const mover = ev => { const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W; ver(pts.reduce((b, p, i) => Math.abs(X(p.x) - x) < Math.abs(X(pts[b].x) - x) ? i : b, 0)); };
  svg.onpointermove = mover; svg.onpointerdown = mover;
  svg.onkeydown = ev => { const d = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (d) { ev.preventDefault(); ver(sel + d); } };
  ver(sel);
}
function montarGraficas() {
  if (graficaDe) { const ej = porId(graficaDe); grafica($('#g1'), historial(graficaDe, db.sesiones).map(h => ({ x: h.fecha, y: marca(ej, h.series) })), ej.k ? (ej.asistido ? 'kg de ayuda' : 'kg') : ej.unidad === 'seg' ? 's' : 'rep.', ''); }
  grafica($('#g2'), db.pesos.map(p => ({ x: p.fecha, y: p.kg })), 'kg', 'Apunta tu peso para ver cómo cambia.');
  if ($('#g3')) grafica($('#g3'), db.pesos.filter(p => p.cintura).map(p => ({ x: p.fecha, y: p.cintura })), 'cm', '');
}

/* ---------- Copia ---------- */
function exportar() {
  const u = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' })), a = document.createElement('a'), d = new Date();
  a.href = u; a.download = `mi-rutina-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
async function importar(f) {
  try {
    const nuevo = validarCopia(await f.text());
    if (db.perfil && !await preguntar('¿Recuperar esta copia?', `Tiene ${nuevo.sesiones.length + nuevo.hiits.length} sesiones. Sustituirá todos los datos que hay ahora en este dispositivo.`, 'Recuperar copia')) return;
    db = nuevo; alDia(); clearInterval(ticHiit); asentarHiit(); pararReloj(); salvar(); vista = 'hoy'; diaElegido = null; pintar(true); avisar('Copia recuperada');
  } catch (e) { avisar(e.message); }
}

/* ---------- Eventos ---------- */
const acciones = {
  hEmpezar: () => { db.hiitActiva = { c: structuredClone(db.hiit), base: 0, desde: null, i: 0, trabajado: 0, hechos: 0, inicio: Date.now() }; cuenta = ''; vista = 'hiitSesion'; pintar(true); correrHiit(); },
  hContinuar: () => { vista = 'hiitSesion'; pintar(true); },
  hDescartar: async () => { if (await preguntar('¿Descartar el entrenamiento?', 'Se borrará lo que llevas hecho. Tu historial no cambia.', 'Descartar entrenamiento', true)) cerrarHiit(); },
  apuntar: (v, d) => {
    const dep = db.perfil.deporte, x = d.t === 'deporte' ? { tipo: 'deporte', nombre: dep.nombre, min: dep.min, factor: dep.intensidad } : { tipo: 'caminata', nombre: 'Caminata', min: +v, factor: 1 };
    db.actividad.push({ ...x, fecha: Date.now() }); salvar(); pintar(); avisar(`${x.nombre}: ${x.min} minutos apuntados`); $(`[data-a=apuntar][data-t=${d.t}]${v ? `[data-v="${v}"]` : ''}`)?.focus({ preventScroll: true });
  },
  desapuntar: () => { const x = db.actividad.pop(); salvar(); pintar(); if (x) avisar(`Quitado: ${x.nombre}, ${x.min} minutos`); },
  hOtro: () => { db.hiit = crearHiit({ ...db.hiit, semilla: db.hiit.semilla + 1 }, db.perfil); salvar(); pintar(); avisar('Entrenamiento nuevo listo'); },
  hMas: (v, d) => { const [a, b] = LIMITES[d.c]; cambiarHiit(d.c, Math.min(b, Math.max(a, db.hiit[d.c] + +v))); $(`[data-a=hMas][data-c=${d.c}][data-v="${v}"]`)?.focus(); },
  hFicha: v => fichaHiit(+v),
  hCambiar: v => cambioHiit({ hiit: true, k: +v }),
  hCambiarSesion: () => { pausarHiit(); const a = db.hiitActiva; cambioHiit({ hiit: true, sesion: true, k: pasos(a.c)[a.i].k }); },
  hElegir: id => { const x = hojaCtx; (x.sesion ? db.hiitActiva.c : db.hiit).ids[x.k] = id; salvar(); hoja.close(); if (x.sesion) pintarPaso(); else pintar(); avisar(`Cambiado por ${porId(id).nombre}`); },
  hPausa: () => db.hiitActiva.desde ? pausarHiit() : correrHiit(),
  hSaltar: () => moverHiit(1),
  hAnterior: () => moverHiit(-1),
  hSalir: () => { pausarHiit(); bloqueo?.release?.(); bloqueo = null; vista = 'hiit'; pintar(true); },
  hTerminar: terminarHiit,
  borrarHiit: async v => { if (await preguntar('¿Borrar este entrenamiento?', 'Desaparecerá del historial. No se puede deshacer.', 'Borrar entrenamiento', true)) { db.hiits = db.hiits.filter(h => h.fin !== +v); salvar(); pintar(); } },
  ir: v => { vista = v; pintar(true); },
  cerrar: () => hoja.close(),
  dia: v => { diaElegido = +v; pintar(true); },
  ficha: (v, d) => abrirFicha(v, d.dia, d.k),
  cambiar: (_, d) => abrirCambio({ dia: +d.dia, k: +d.k, motivo: d.m }),
  cambiarSesion: (_, d) => abrirCambio({ sesion: true, motivo: d.m }),
  elegir, elegirNuevo, exportar, terminar,
  masPlan: (v, d) => ponerMinutosPlan(+d.dia, +d.k, db.plan.dias[d.dia].items[d.k].max + +v),
  editarSesion: v => editarSesion(+v),
  edCancelar: cancelarEdicion,
  edGuardar: guardarEdicion,
  edAnadir: () => { leerEdicion(); abrirAnadir({ edicion: true }); },
  edSerie: (_, d) => { if (edicion.items[d.i].series.length >= 10) return avisar('El máximo son 10 series.'); cambiarEdicion(l => { const s = l[d.i].series; s.push({ ...s.at(-1) }); }); },
  edQuitarSerie: (_, d) => cambiarEdicion(l => { l[d.i].series.splice(d.s, 1); if (!l[d.i].series.length) l.splice(d.i, 1); }),
  edQuitar: (_, d) => cambiarEdicion(l => l.splice(d.i, 1)),
  anadir: (_, d) => abrirAnadir(d.dia == null ? { sesion: true } : { dia: +d.dia }),
  quitarEjercicio: quitarDeSesion,
  quitarDelPlan: (_, d) => quitarDelPlan(+d.dia, +d.k),
  libre: () => { actual().desde = Date.now(); salvar(); pintar(); },
  apuntarLibre: () => { cerrarLibre(actual()); pintar(); },
  cancelarLibre: () => { delete actual().desde; pararReloj(); salvar(); pintar(); },
  suelto: v => abrirSuelto(v, Math.floor(Math.random() * 1e6)),
  empezarSuelto: v => { const d = hojaCtx.suelto; hoja.close(); empezar(0, v === 'casa', d); },
  empezar: v => empezar(+v, false),
  empezarCasa: v => empezar(+v, true),
  continuar: () => { prepararAudio(); mantenerPantalla(); vista = 'sesion'; pintar(true); },
  descartar: () => descartar(),
  salir: () => { pararReloj(); vista = 'hoy'; pintar(true); },
  pos: v => { db.activa.pos = Math.min(db.activa.items.length - 1, Math.max(0, +v)); editando = null; if (reloj && reloj.tipo !== 'descanso') pararReloj(); salvar(); pintar(true); },
  editar: v => { editando = +v; pintarSeries(); },
  hecha: () => { if (reloj && reloj.tipo !== 'descanso') pararReloj(); marcarHecha(); },
  mas: (v, d) => { const s = actual().hechas[indiceSerie()], ej = porId(actual().id); ponerValor(d.c, (s[d.c] ?? 0) + +v * (d.c === 'kg' ? paso(ej) : ej.unidad === 'seg' ? 5 : 1)); },
  otraSerie: () => { const it = actual(); if (it.hechas.length >= 10) return avisar('El máximo son 10 series.'); it.hechas.push({ ...it.hechas.at(-1), ok: false }); salvar(); pintarSeries(); },
  quitarSerie: () => { actual().hechas.pop(); editando = null; salvar(); pintarSeries(); },
  crono: () => { const it = actual(), ej = porId(it.id), s = it.hechas[indiceSerie()], seg = s.reps * (ej.unidad === 'min' ? 60 : 1); if (seg) iniciarReloj('trabajo', seg, { id: it.id, seg }); },
  intervalos: iniciarIntervalos,
  mas15: () => { reloj.fin += 15000; reloj.total += 15; latido(); },
  parar: pararReloj,
  muneco: () => { quieto = !quieto; document.querySelectorAll('.muneco .ver').forEach(x => { x.textContent = textoMuneco(); x.classList.toggle('pausa', !quieto); }); },
  video: (v, d, b) => { const c = document.createElement('div'); c.className = 'video'; c.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?autoplay=1&playsinline=1&rel=0&hl=es" title="Vídeo del ejercicio" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`; if (navigator.onLine) b.replaceWith(c); else avisar('Necesitas conexión para ver el vídeo.'); },
  regenerar: async () => { if (await preguntar('¿Generar otro plan?', 'Se sustituyen los ejercicios actuales, también los que cambiaste a mano. Tu historial se conserva.', 'Generar otro plan')) { db.plan = generarPlan(db.perfil, db.plan.semilla + 1); diaElegido = null; salvar(); pintar(true); avisar('Plan nuevo listo'); } },
  importar: () => $('#archivo').click(),
  borrarTodo: async () => { if (await preguntar('¿Borrar todos los datos?', 'Se borran tu perfil, tu plan y tu historial de este dispositivo. No se puede deshacer.', 'Borrar todo', true)) { db = vacio(); pararReloj(); salvar(); vista = 'hoy'; graficaDe = null; pintar(true); } },
  borrarSesion: async v => { if (await preguntar('¿Borrar esta sesión?', 'Desaparecerá del historial y de las gráficas. No se puede deshacer.', 'Borrar sesión', true)) { db.sesiones = db.sesiones.filter(s => s.fin !== +v); salvar(); pintar(); } },
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b) acciones[b.dataset.a]?.(b.dataset.v, b.dataset, b); });
document.addEventListener('focusin', ev => { if (ev.target.matches('.rueda input,.ed input')) ev.target.select(); });
document.addEventListener('input', ev => { if (ev.target.id === 'buscaAnadir') pintarAnadir(); else if (ev.target.id === 'busca') { filtro = ev.target.value; $('#lista').innerHTML = listaEjercicios(); } });
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'i-plan') ponerMinutosPlan(+t.dataset.dia, +t.dataset.k, numero(t.value));
  else if (t.matches('.rueda input')) { const v = numero(t.value); if (Number.isFinite(v)) ponerValor(t.dataset.c, v); else { t.value = String(actual().hechas[indiceSerie()][t.dataset.c] ?? 0).replace('.', ','); avisar('Escribe un número.'); } }
  else if (t.name === 'grupoAnadir') pintarAnadir();
  else if (t.name === 'musculo') { musculo = t.value; $('#lista').innerHTML = listaEjercicios(); }
  else if (t.id === 'grafEj') { graficaDe = t.value; montarGraficas(); }
  else if (t.id === 'archivo' && t.files[0]) { importar(t.files[0]); t.value = ''; }
  else if (t.name === 'formato') {
    if (t.dataset.dia != null) {
      const { dia, k } = t.dataset, l = db.plan.dias[dia].items;
      l[k] = conFormato(l[k], t.value, db.perfil); salvar(); pintar(); abrirFicha(l[k].id, dia, k);
    } else {
      const a = db.activa; if (reloj && reloj.tipo !== 'descanso') pararReloj();
      a.items[a.pos] = preparar(conFormato(actual(), t.value, db.perfil)); editando = null; salvar(); pintar();
    }
    document.querySelector(`${t.dataset.dia != null ? '#hoja ' : ''}[name=formato]:checked`)?.focus();
  }
  else if (t.name.startsWith('h-')) { const k = t.name.slice(2); cambiarHiit(k, t.value); $(`[name=h-${k}]:checked`)?.focus({ preventScroll: true }); }
  else if (t.name === 'hsin') cambioHiit({ ...hojaCtx, sin: t.checked });
  else if (t.name === 'motivo') abrirCambio({ ...hojaCtx, motivo: t.value });
  else if (t.name === 'matcasa') { db.perfil.material = [...hoja.querySelectorAll('[name=matcasa]:checked')].map(x => x.value); salvar(); abrirCambio({ ...hojaCtx }); }
});
document.addEventListener('error', ev => { if (ev.target.matches?.('.video img')) ev.target.remove(); }, true);
document.addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = new FormData(ev.target);
  if (ev.target.id === 'fpeso') {
    const kg = numero(f.get('kg')), mal = erroresPerfil({ ...db.perfil, peso: kg }).peso;
    const ct = String(f.get('cintura')).trim(), cintura = ct ? numero(ct) : null, malC = cintura !== null && !(cintura >= CINTURA[0] && cintura <= CINTURA[1]) ? `La cintura debe estar entre ${CINTURA[0]} y ${CINTURA[1]} cm.` : null;
    $('#epeso').textContent = [mal, malC].filter(Boolean).join(' ');
    if (mal || malC) return;
    const hoy = new Date().toDateString();
    const previa = db.pesos.find(p => new Date(p.fecha).toDateString() === hoy)?.cintura, cm = cintura ?? previa;
    db.pesos = [...db.pesos.filter(p => new Date(p.fecha).toDateString() !== hoy), { fecha: Date.now(), kg, ...(cm ? { cintura: cm } : {}) }];
    db.perfil.peso = kg; salvar(); pintar(); avisar('Medidas guardadas');
  }
  if (ev.target.id === 'fperfil') {
    const p = { objetivo: f.get('objetivo'), edad: numero(f.get('edad')), altura: numero(f.get('altura')), peso: numero(f.get('peso')), sexo: f.get('sexo'), nivel: +f.get('nivel'), dias: +f.get('dias'), minutos: +f.get('minutos'), lugar: f.get('lugar'), material: f.getAll('material'), molestias: f.getAll('molestias'), salud: f.getAll('salud'), deporte: null };
    const nom = f.get('depNombre').trim(), dd = f.getAll('depDias').map(Number);
    if (nom && dd.length) p.deporte = { nombre: nom, dias: dd, min: +f.get('depMin'), intensidad: +f.get('depInt') };
    if (f.get('reparto') === 'musculos') p.reparto = 'musculos';
    if (p.altura > 1 && p.altura < 2.5) p.altura = Math.round(p.altura * 100); // 1,70 m
    const e = erroresPerfil(p), faltaDep = !!nom !== !!dd.length;
    $('#edeporte').textContent = !faltaDep ? '' : nom ? 'Marca qué días lo practicas.' : 'Escribe el nombre del deporte.';
    for (const k of ['edad', 'altura', 'peso']) ev.target.elements[k].setAttribute('aria-invalid', !!e[k]);
    $('#emedidas').textContent = Object.values(e).join(' ');
    if (Object.keys(e).length) return ev.target.elements[Object.keys(e)[0]].focus();
    if (faltaDep) return (nom ? ev.target.elements.depDias[0] : ev.target.elements.depNombre).focus();
    const primera = !db.perfil;
    if (!primera && JSON.stringify(p) === JSON.stringify(db.perfil)) return avisar('No has cambiado nada');
    if (!primera && db.perfil.peso !== p.peso || primera) { const hoy = new Date().toDateString(); db.pesos = [...db.pesos.filter(x => new Date(x.fecha).toDateString() !== hoy), { fecha: Date.now(), kg: p.peso, ...(c => c ? { cintura: c } : {})(db.pesos.find(x => new Date(x.fecha).toDateString() === hoy)?.cintura) }]; }
    if (db.hiit) db.hiit = p.salud.includes('insulina') !== !!db.perfil?.salud?.includes('insulina') ? null : crearHiit(db.hiit, p); db.plan = generarPlan(p, db.plan?.semilla ?? Math.floor(Math.random() * 1e6)); diaElegido = null; db.perfil = p;
    salvar(); vista = 'hoy'; pintar(true); avisar(primera ? 'Tu rutina está lista' : 'Perfil guardado y plan actualizado');
  }
});

asentarHiit();
pintar();
// En el iPhone la app se queda abierta en segundo plano: al volver, busca mejoras y se recarga si no interrumpe nada.
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker; let pendiente = false, habia = !!sw.controller;
  const recargar = () => { if (pendiente && db.perfil && !hoja.open && !pregunta.open && !['sesion', 'hiitSesion', 'edicion', 'perfil'].includes(vista)) { pendiente = false; location.reload(); } };
  sw.addEventListener('controllerchange', () => { if (habia) pendiente = true; habia = true; recargar(); });
  document.addEventListener('click', () => setTimeout(recargar, 400));
  sw.register('sw.js').then(reg => document.addEventListener('visibilitychange', () => { if (!document.hidden) { recargar(); reg.update().catch(() => {}); } })).catch(() => {});
}
