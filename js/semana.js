import { porId } from './ejercicios.js';

export const SALUD = { insulina: 'Resistencia a la insulina o prediabetes' };
export const DIAS_SEMANA = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 7: 'Domingo' };
export const INTENSIDAD = { 1: 'Moderado', 2: 'Fuerte' };
export const DURACIONES = [30, 45, 60, 90, 120];
export const META = 150; // minutos semanales de actividad moderada (OMS 2020). Los de esfuerzo fuerte cuentan doble.

/** Reparte la fuerza en la semana: {dia 1-7: {fuerza, deporte}}. Evita días seguidos y los del deporte. */
export function repartir(p) {
  const dep = p.deporte?.dias ?? [], n = p.dias, circular = d => (d % 7) + 1;
  let mejor = null;
  for (let m = 0; m < 128; m++) {
    const f = [1, 2, 3, 4, 5, 6, 7].filter(d => m >> (d - 1) & 1);
    if (f.length !== n) continue;
    const activo = d => f.includes(d) || dep.includes(d);
    let nota = 0;
    for (const d of f) nota += (f.includes(circular(d)) ? 20 : 0) + (dep.includes(d) ? 14 : 0) + (d === 7 ? 1.5 : d === 6 ? 1 : 0) + d * .01;
    // El efecto del ejercicio sobre la insulina dura uno o dos días: no dejar tres seguidos sin nada.
    for (let d = 1; d <= 7; d++) if (![d, circular(d), circular(circular(d))].some(activo)) nota += 15;
    if (!mejor || nota < mejor.nota) mejor = { nota, f };
  }
  return Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(d => [d, { fuerza: mejor.f.includes(d), deporte: dep.includes(d) }]));
}

/** Minutos de la semana en equivalente moderado, sumando sesiones, circuitos, deporte y caminatas. */
export function minutosSemana(db, desde) {
  const cardio = db.sesiones.filter(s => s.fin >= desde).flatMap(s => s.items).filter(i => porId(i.id).unidad === 'min').flatMap(i => i.series).reduce((t, s) => t + s.reps, 0);
  const hiit = db.hiits.filter(h => h.fin >= desde).reduce((t, h) => t + h.trabajado / 60 * 2, 0);
  const otra = db.actividad.filter(x => x.fecha >= desde).reduce((t, x) => t + x.min * x.factor, 0);
  return Math.round(cardio + hiit + otra);
}

/** Decisiones del plan y el estudio que las apoya. `insulina`: solo se enseña si está marcada. */
export const FUENTES = [
  { insulina: true, titulo: 'Fuerza y cardio en la misma semana', texto: 'En un ensayo de 9 meses con 262 personas con diabetes tipo 2, solo mejoró claramente el control del azúcar quien combinó las dos cosas. En otro con 251 personas, cada una ayudó por separado y juntas ayudaron más. En personas sedentarias sin diabetes, combinarlas también redujo la resistencia a la insulina.', enlaces: [['Church, JAMA 2010', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3174102/'], ['Sigal, Annals of Internal Medicine 2007', 'https://doi.org/10.7326/0003-4819-147-6-200709180-00005'], ['24 ensayos, Scientific Reports 2024', 'https://doi.org/10.1038/s41598-024-51832-y']] },
  { insulina: true, titulo: 'La fuerza ayuda por sí sola', texto: 'Una revisión de 27 estudios en personas con sobrepeso y sin diabetes encontró menos insulina en ayunas y menos resistencia a la insulina al entrenar fuerza.', enlaces: [['Revisión de 2023', 'https://doi.org/10.1016/j.orcp.2023.06.002']] },
  { insulina: true, titulo: 'Dos o tres días de fuerza, no seguidos', texto: 'La guía para diabetes tipo 2 pide de 8 a 10 ejercicios de los músculos grandes, de 1 a 3 series de 10 a 15 repeticiones, y no pasar más de dos días seguidos sin actividad. El ensayo de 2010 usó de 10 a 12 repeticiones y subía el peso al completarlas, como hace tu plan.', enlaces: [['Consenso del ACSM, 2022', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8802999/']] },
  { titulo: 'Subir cargas poco a poco', texto: 'La revisión del ACSM reúne 137 revisiones. Para ganar fuerza destaca entrenar al menos dos veces por semana, y para ganar músculo, unas 10 series semanales por grupo. No hace falta llegar al fallo.', enlaces: [['Posición del ACSM, 2026', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/']] },
  { titulo: 'Primero lo grande, después lo específico', texto: 'Empezar por los ejercicios de varias articulaciones favorece la fuerza en ellos; para ganar músculo, el orden parece dar igual. Trabajar una zona concreta la fortalece, pero en 13 estudios no quitó grasa de esa zona.', enlaces: [['Orden de los ejercicios, revisión de 2021', 'https://pubmed.ncbi.nlm.nih.gov/32077380/'], ['Grasa localizada, revisión de 2022', 'https://doi.org/10.5114/HM.2022.110373']] },
  { titulo: 'Cuerpo completo o por músculos', texto: 'Una revisión de 2024 no encontró diferencias claras de fuerza ni de músculo entre los dos repartos cuando se hacen las mismas series por semana. Puedes elegir el que más te guste.', enlaces: [['Ramos-Campo, 2024', 'https://pubmed.ncbi.nlm.nih.gov/38595233/']] },
  { titulo: 'Al menos 150 minutos de actividad', texto: 'La OMS recomienda de 150 a 300 minutos moderados por semana, o la mitad si son fuertes. En 116 ensayos con personas con sobrepeso, cada 30 minutos semanales más se asociaron con medio kilo y medio centímetro de cintura menos, de media.', enlaces: [['OMS, 2020', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/'], ['116 ensayos, JAMA Network Open 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11672165/']] },
  { titulo: 'Caminar después de comer', texto: 'Caminar justo después de comer frena la subida del azúcar más que hacerlo antes. Son estudios pequeños que miden el efecto de ese día.', enlaces: [['Revisión de 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10036272/']] },
  { titulo: 'Levantarse a menudo', texto: 'Interrumpir las horas de silla con paseos cortos baja el azúcar y la insulina después de comer. Una pauta estudiada es moverse 3 minutos cada media hora.', enlaces: [['Revisión de 2022', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9325803/'], ['Consenso del ACSM, 2022', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8802999/']] },
  { insulina: true, titulo: 'HIIT con intervalos largos', texto: 'El HIIT breve mejoró el azúcar de forma parecida al cardio continuo, con más efecto en intervalos más largos. El formato más repetido son 10 intervalos de 60 segundos con 60 de pausa, casi siempre en bicicleta.', enlaces: [['20 estudios, Frontiers 2025', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11798773/']] },
  { insulina: true, titulo: 'Qué cambio de peso importa', texto: 'En personas con riesgo de diabetes, un programa con 150 minutos de actividad y el objetivo de perder un 7 % del peso redujo un 58 % los casos nuevos. Ese programa también incluía alimentación.', enlaces: [['Diabetes Prevention Program, 2002', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1370926/']] },
];
