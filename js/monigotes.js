// Muñeco animado para los ejercicios sin vídeo de ese estilo. Cada postura fija cadera, tronco, pies y manos;
// rodillas y codos se calculan. Escena de 340 × 191 con origen en (-10, -20) y suelo en y = 162.
const MUSLO = 36, PIERNA = 36, TRONCO = 46, BRAZO = 25, SUELO = 162, RAD = Math.PI / 180;
const C = { fondo: '#eef2f3', cuerpo: '#bac6cd', lejos: '#92a1aa', borde: '#566670', rojo: '#d3282f', obj: '#26323b', obj2: '#7d8d97', piso: '#cbd5da' };

/* ---------- Posturas ----------
   h cadera, t inclinación del tronco (0 de pie, 90 boca abajo, -90 boca arriba), a/b pie cercano/lejano,
   m/n mano cercana/lejana, S(x, y) = mano respecto al hombro, c giro de cabeza, g = -1 codos al otro lado, p/q punta del pie, e quieto (s) */
const S = (x, y) => ({ s: [x, y] });
const PIE = { h: [160, 86], t: 0, a: [162, 157], b: [156, 157] };
const curl = [{ ...PIE, m: S(3, 48) }, { ...PIE, m: S(19, 5) }];
const rumano = [{ ...PIE, m: S(4, 48) }, { h: [138, 91], t: 74, a: [162, 157], b: [156, 157], m: [172, 125], c: -14 }];
const zancada = [{ h: [158, 90], a: [186, 157], b: [122, 152], q: 55, m: S(0, 48) }, { h: [158, 119], a: [186, 157], b: [122, 152], q: 55, m: S(0, 48) }];
const puenteA = { h: [141, 149], t: -90, a: [190, 157], b: [186, 157], m: [142, 156] }, puenteB = { h: [139, 127], t: -119, a: [190, 157], b: [186, 157], m: [142, 156], c: 29 };
const alterna = (x, y) => [x, y, x, espejo(y)];
const espejo = o => ({ ...o, a: o.b, b: o.a, m: o.n ?? o.m, n: o.m, p: o.q, q: o.p });
const paso = (o, l) => l.map((_, i) => { const f = l[i], g = l[(i + l.length / 2) % l.length]; return { ...o, a: f.f, p: f.p, m: S(...f.m), b: g.f, q: g.p, n: S(...g.m) }; });
const pedal = i => { const g = i * 45 * RAD; return [174 + 15 * Math.cos(g), 127 + 15 * Math.sin(g)]; };
const plancha = { h: [157, 137], t: 78, a: [92, 151], b: [88, 151], p: 70, q: 70, m: [224, 155] };
const alta = { h: [157, 125], t: 68, a: [90, 151], b: [86, 151], p: 70, q: 70, m: [203, 155], n: [199, 155] };

const cerca = (d, x, y, w, h, c = C.obj2) => { d.fillStyle = c; d.beginPath(); d.roundRect(x, y, w, h, 3); d.fill(); };
const raya = (d, c, g, ...pts) => { d.strokeStyle = c; d.lineWidth = g; d.lineCap = d.lineJoin = 'round'; d.beginPath(); pts.forEach(([x, y], i) => i ? d.lineTo(x, y) : d.moveTo(x, y)); d.stroke(); };
const bola = (d, [x, y], r, c) => { d.fillStyle = c; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill(); };
const mancuerna = (d, [x, y]) => { cerca(d, x - 9, y - 3, 18, 6, C.obj2); cerca(d, x - 12, y - 7, 7, 14, C.obj); cerca(d, x + 5, y - 7, 7, 14, C.obj); };
const mancuernas = (d, j) => { mancuerna(d, j.mano); if (j.frente) mancuerna(d, j.mano2); };
const disco = (d, p, r = 18) => { bola(d, p, r, C.obj); bola(d, p, r - 4, '#3c4b55'); bola(d, p, 4, C.obj2); };
const banda = (d, ...p) => raya(d, '#1f5fd0', 3, ...p);
const cable = (d, x, y, p) => { raya(d, C.obj2, 2, [x, y], p); bola(d, [x, y], 5, C.obj); };

// f: fotogramas; ciclo: van en bucle (si no, ida y vuelta); s: segundos por tramo; atras/delante: objetos; v: frontal
const M = {
  hack: { f: [{ h: [153, 84], t: -25, a: [184, 149], b: [180, 150], m: S(12, 0) }, { h: [170, 121], t: -25, a: [184, 149], b: [180, 150], m: S(12, 0) }],
    atras: (d, j) => { raya(d, C.obj2, 5, [112, 20], [180, 160]); const [x, y] = j.hombro, [u, w] = j.cadera; raya(d, C.obj, 9, [x - 13, y - 2], [u - 15, w - 2]); raya(d, C.obj, 7, [172, 158], [208, 148]); } },
  'rumano-barra': { f: rumano, delante: (d, j) => disco(d, j.mano) },
  'rumano-mancuernas': { f: rumano, delante: mancuernas },
  'buenos-dias-banda': { f: [{ ...PIE, m: S(9, 8) }, { h: [138, 91], t: 74, a: [162, 157], b: [156, 157], m: S(6, 12), c: -14 }], delante: (d, j) => banda(d, [162, 160], j.mano, j.hombro) },
  zancadas: { f: zancada, delante: mancuernas },
  bulgara: { f: [{ h: [156, 90], a: [178, 157], b: [108, 116], q: 150, m: S(0, 48) }, { h: [154, 120], t: 8, a: [178, 157], b: [108, 116], q: 150, m: S(0, 48) }], atras: d => { cerca(d, 82, 121, 42, 9, C.obj); cerca(d, 88, 130, 5, 32); cerca(d, 113, 130, 5, 32); }, delante: mancuernas },
  'step-up': { f: [{ h: [158, 91], t: 10, a: [190, 135], b: [148, 157], m: S(0, 47) }, { h: [188, 65], a: [190, 135], b: [184, 135], m: S(0, 48) }], atras: d => cerca(d, 168, 140, 70, 22, C.obj), delante: mancuernas },
  'hip-thrust': { f: [{ h: [150, 144], t: -56, a: [204, 157], b: [200, 157], m: [154, 131], c: -10 }, { h: [156, 113], t: -90, a: [204, 157], b: [200, 157], m: [156, 101], c: 25 }], atras: d => { cerca(d, 72, 122, 44, 40, C.obj2); cerca(d, 70, 120, 48, 8, C.obj); }, delante: (d, j) => disco(d, [j.cadera[0] + (j.cadera[1] > 130 ? 8 : 3), j.cadera[1] - 13], 17) },
  'patada-polea': { f: [{ h: [160, 86], t: 12, a: [166, 156], b: [160, 157], m: [205, 62] }, { h: [160, 86], t: 20, a: [103, 128], b: [160, 157], m: [205, 62], p: 70 }], atras: (d, j) => { cerca(d, 226, -10, 12, 172, C.obj); raya(d, C.obj, 5, [205, 62], [230, 62]); cable(d, 226, 152, j.tobillo); } },
  puente: { f: [puenteA, puenteB] },
  'puente-una': { f: [{ ...puenteA, a: [205, 121], p: -40 }, { ...puenteB, a: [198, 88], p: -60 }] },
  'curl-femoral': { f: [{ h: [150, 100], t: 90, a: [79, 104], b: [79, 106], m: [214, 124], c: -15, p: 100 }, { h: [150, 100], t: 90, a: [116, 62], b: [114, 62], m: [214, 124], c: -15, p: 190 }], atras: d => { cerca(d, 108, 109, 108, 9, C.obj); cerca(d, 122, 118, 6, 44); cerca(d, 194, 118, 6, 44); }, delante: (d, j) => { raya(d, C.obj2, 4, [114, 112], j.tobillo); bola(d, j.tobillo, 7, C.obj); } },
  'femoral-toalla': { f: [{ ...puenteB, a: [182, 156], b: [178, 156] }, { h: [142, 143], t: -98, a: [212, 156], b: [208, 156], m: [142, 156], c: 8 }], delante: (d, j) => raya(d, '#1f5fd0', 4, [j.tobillo[0] - 10, 161], [j.tobillo[0] + 16, 161]) },
  pike: { f: [{ h: [150, 92], t: 125, a: [117, 151], b: [113, 151], p: 60, q: 60, m: [205, 157] }, { h: [153, 103], t: 128, a: [117, 151], b: [113, 151], p: 60, q: 60, m: [205, 157] }] },
  'laterales-polea': { v: 1, f: [{ h: [160, 86], a: [174, 157], b: [146, 157], m: S(4, 48), n: S(-10, 40) }, { h: [160, 86], a: [174, 157], b: [146, 157], m: S(48, 0), n: S(-10, 40) }], atras: (d, j) => cable(d, 92, 154, j.mano) },
  ytw: { v: 1, ciclo: 1, s: 1.1, desde: 'Visto desde arriba', f: [[34, -36], [49, -2], [30, -8]].flatMap(([x, y], i) => { const o = { h: [160, 90], a: [168, 162], b: [152, 162], e: .6 }, q = i === 2 ? { m: S(x, y), n: S(-x, y), g: -1 } : { m: S(x, y), n: S(-x, y) }; return [{ ...o, ...q }]; }), atras: d => cerca(d, 108, -14, 104, 184, '#cfdbe8') },
  dominadas: { f: [{ h: [152, 99], t: 6, a: [116, 143], b: [112, 141], p: 110, q: 110, m: [162, 4] }, { h: [148, 64], t: 4, a: [112, 108], b: [108, 106], p: 110, q: 110, m: [162, 4] }], atras: d => { cerca(d, 60, -14, 5, 176); cerca(d, 255, -14, 5, 176); }, delante: d => { raya(d, C.obj, 6, [62, 3], [257, 3]); } },
  'dominada-asistida': { f: [{ h: [152, 99], t: 6, a: [116, 133], b: [114, 133], p: 170, q: 170, m: [162, 4] }, { h: [148, 64], t: 4, a: [112, 98], b: [110, 98], p: 170, q: 170, m: [162, 4] }], atras: (d, j) => { cerca(d, 226, -14, 10, 176, C.obj); raya(d, C.obj, 6, [140, 3], [230, 3]); const y = j.rodilla[1] + 9; cerca(d, 108, y, 62, 8, C.obj); raya(d, C.obj2, 5, [165, y + 4], [230, y + 4]); } },
  'curl-mancuernas': { f: curl, delante: mancuernas },
  'curl-mochila': { f: curl, delante: (d, j) => { const [x, y] = j.mano; raya(d, C.obj, 3, [x - 6, y + 10], [x, y], [x + 6, y + 10]); cerca(d, x - 13, y + 8, 26, 30, '#1f5fd0'); cerca(d, x - 8, y + 22, 16, 11, '#174a9f'); } },
  'curl-toalla': { s: .8, f: [{ ...PIE, a: [186, 128], m: S(22, 26), e: .2 }, { ...PIE, a: [186, 124], m: S(23, 19), e: 1 }], delante: (d, j) => banda(d, [j.tobillo[0] + 5, j.tobillo[1] + 5], j.mano) },
  'triceps-cabeza': { f: [{ ...PIE, m: S(-15, -10) }, { ...PIE, m: S(5, -49) }], delante: (d, j) => mancuerna(d, j.mano) },
  'triceps-banda': { f: [{ ...PIE, t: 8, m: S(20, 4) }, { ...PIE, t: 8, m: S(4, 48) }], atras: (d, j) => { cerca(d, 212, -14, 8, 176); banda(d, [214, -6], j.mano); } },
  'gemelo-maquina': { s: .8, f: [{ h: [160, 82], a: [160, 152], b: [156, 152], p: 12, q: 12, m: S(16, 6) }, { h: [163, 68], a: [163, 138], b: [159, 138], p: 48, q: 48, m: S(16, 6) }], atras: (d, j) => { cerca(d, 168, 154, 44, 8, C.obj); cerca(d, 222, -14, 9, 176); raya(d, C.obj2, 5, [j.hombro[0] + 8, j.hombro[1] - 9], [226, j.hombro[1] - 9]); }, delante: (d, j) => cerca(d, j.hombro[0] - 12, j.hombro[1] - 14, 26, 8, C.obj) },
  'gemelo-pie': { s: .8, f: [{ h: [160, 86], a: [162, 157], b: [157, 157], m: [204, 58] }, { h: [164, 73], a: [165, 144], b: [160, 144], p: 48, q: 48, m: [204, 52] }], atras: d => cerca(d, 207, -14, 10, 176) },
  plancha: { s: 1.6, f: [plancha, { ...plancha, h: [157, 134], t: 80 }] },
  'dead-bug': { ciclo: 1, f: (o => [o, { ...o, b: [226, 138], q: -70, m: [64, 134] }, o, { ...o, a: [226, 138], p: -70, n: [60, 134] }])({ h: [156, 150], t: -90, a: [191, 115], b: [188, 113], p: -60, q: -60, m: [112, 101], n: [108, 101] }) },
  'crunch-polea': { f: [{ h: [140, 118], t: 14, a: [112, 154], b: [109, 154], p: 170, q: 170, m: [164, 54] }, { h: [138, 121], t: 84, a: [112, 154], b: [109, 154], p: 170, q: 170, m: [199, 128], c: 32 }], atras: (d, j) => { cerca(d, 222, -14, 9, 176); raya(d, C.obj2, 5, [196, -10], [226, -10]); cable(d, 196, -8, j.mano); } },
  crunch: { f: [{ h: [156, 150], t: -90, a: [204, 157], b: [200, 157], m: [90, 143] }, { h: [156, 150], t: -60, a: [204, 157], b: [200, 157], m: [101, 111], c: 14 }] },
  'elevacion-piernas': { f: [{ h: [150, 150], t: -90, a: [221, 148], b: [220, 150], p: -70, q: -70, m: [148, 157] }, { h: [150, 150], t: -90, a: [156, 79], b: [153, 79], p: 0, q: 0, m: [148, 157] }] },
  'crunch-bici': { ciclo: 1, s: .8, f: (o => [o, espejo(o)])({ h: [156, 150], t: -62, a: [181, 116], b: [223, 128], p: -50, q: -60, m: [100, 112], n: [97, 114], c: 12 }) },
  'toques-talon': { ciclo: 1, s: .7, f: (o => [{ ...o, m: [180, 152] }, { ...o, n: [180, 152] }])({ h: [152, 150], t: -72, a: [186, 157], b: [182, 157], m: [152, 146], n: [150, 146], c: 10 }) },
  cinta: { ciclo: 1, lin: 1, s: .28, f: paso({ h: [158, 78], t: 8 }, [{ f: [186, 142], p: -20, m: [-20, 40] }, { f: [160, 147], p: -7, m: [2, 46] }, { f: [132, 146], p: 30, m: [22, 38] }, { f: [152, 130], p: 25, m: [2, 46] }]), atras: d => { raya(d, C.obj, 9, [92, 160], [226, 144]); raya(d, C.obj2, 6, [222, 146], [232, 48], [212, 52]); } },
  bici: { ciclo: 1, lin: 1, s: .13, f: Array.from({ length: 8 }, (_, i) => ({ h: [140, 82], t: 28, a: pedal(i), b: pedal(i + 4), p: 12, q: 12, m: [201, 66] })), atras: d => { raya(d, C.obj2, 7, [136, 160], [148, 96]); raya(d, C.obj2, 7, [174, 127], [150, 130]); raya(d, C.obj2, 7, [206, 160], [204, 68]); raya(d, C.obj, 6, [198, 68], [212, 64]); raya(d, C.obj, 9, [126, 95], [150, 95]); raya(d, C.obj, 6, [120, 160], [222, 160]); bola(d, [174, 127], 11, C.obj2); } },
  ergometro: { f: [{ h: [178, 138], t: 24, a: [220, 132], b: [218, 132], p: -50, q: -50, m: [224, 112] }, { h: [151, 138], t: -16, a: [220, 132], b: [218, 132], p: -50, q: -50, m: [160, 113] }], s: 1, atras: (d, j) => { raya(d, C.obj2, 6, [96, 154], [252, 154]); cerca(d, j.cadera[0] - 14, 147, 28, 6, C.obj); bola(d, [252, 128], 20, C.obj); raya(d, C.obj, 5, [212, 154], [228, 126]); raya(d, C.obj2, 2, [246, 113], j.mano); } },
  marcha: { ciclo: 1, s: .6, f: alterna({ ...PIE, m: S(6, 46), n: S(2, 46) }, { ...PIE, a: [184, 128], p: 15, m: S(-10, 36), n: S(30, 14) }) },
  'rodillas-altas': { ciclo: 1, s: .22, f: alterna({ ...PIE, h: [160, 80], a: [166, 146], b: [154, 146], p: 30, q: 30, m: S(16, 26), n: S(12, 26) }, { ...PIE, h: [160, 85], a: [192, 118], p: 25, m: S(-8, 34), n: S(30, 6) }) },
  'talones-gluteo': { ciclo: 1, s: .22, f: alterna({ ...PIE, h: [160, 80], a: [160, 148], b: [154, 148], p: 35, q: 35, m: S(16, 26), n: S(12, 26) }, { ...PIE, h: [160, 85], a: [128, 109], p: 150, m: S(30, 8), n: S(-8, 34) }) },
  'paso-lateral': { v: 1, ciclo: 1, s: .5, f: [{ h: [140, 86], a: [148, 157], b: [132, 157], m: S(8, 46), n: S(-8, 46) }, { h: [160, 89], a: [188, 157], b: [132, 157], m: S(36, 20), n: S(-36, 20) }, { h: [180, 86], a: [188, 157], b: [172, 157], m: S(8, 46), n: S(-8, 46) }, { h: [160, 89], a: [188, 157], b: [132, 157], m: S(36, 20), n: S(-36, 20) }] },
  golpes: { ciclo: 1, s: .35, f: (o => [o, { ...o, t: 10, m: S(49, 0) }, o, { ...o, t: 14, n: S(49, 1) }])({ h: [156, 90], t: 6, a: [180, 157], b: [132, 155], q: 25, m: S(20, -4), n: S(15, -2) }) },
  'sentadilla-salto': { ciclo: 1, s: .4, f: (q => [q, { h: [161, 70], a: [162, 141], b: [157, 141], p: 45, q: 45, m: S(-8, 47) }])({ h: [139, 118], t: 36, a: [162, 157], b: [156, 157], m: S(24, 16), e: .25 }) },
  'zancada-salto': { ciclo: 1, s: .4, f: (z => alterna({ h: [158, 76], a: [170, 143], b: [146, 143], p: 40, q: 40, m: S(16, 26), n: S(14, 26) }, z))({ h: [158, 118], a: [186, 157], b: [122, 152], q: 55, m: S(-8, 36), n: S(28, 8), e: .2 }) },
  patinador: { v: 1, ciclo: 1, s: .45, f: (o => [o, { h: [160, 82], a: [176, 146], b: [144, 146], m: S(20, 36), n: S(-20, 36) }, espejoV(o), { h: [160, 82], a: [176, 146], b: [144, 146], m: S(20, 36), n: S(-20, 36) }])({ h: [206, 104], t: -10, a: [218, 157], b: [172, 148], m: S(26, 30), n: S(18, 40), e: .2 }) },
  jacks: { v: 1, s: .38, f: [{ h: [160, 86], a: [167, 157], b: [153, 157], m: S(9, 47), n: S(-9, 47) }, { h: [160, 86], a: [190, 154], b: [130, 154], m: S(12, -46), n: S(-12, -46) }] },
  'toques-hombro': { ciclo: 1, s: .6, f: [alta, { ...alta, m: S(3, 14) }, alta, { ...alta, n: S(5, 14) }] },
  oso: { f: [{ h: [150, 118], t: 86, a: [116, 153], b: [113, 153], p: 75, q: 75, m: [198, 157], n: [194, 157] }, { h: [150, 109], t: 90, a: [116, 150], b: [113, 150], p: 65, q: 65, m: [198, 157], n: [194, 157], e: 1.2 }] },
  swing: { s: .7, f: [{ h: [136, 97], t: 62, a: [162, 157], b: [156, 157], m: [146, 124], c: -14 }, { ...PIE, m: S(48, 2) }], delante: (d, j) => mancuerna(d, j.mano) },
};
function espejoV(o) { const g = p => p && (p.s ? S(-p.s[0], p.s[1]) : [320 - p[0], p[1]]); return { ...o, h: g(o.h), t: -(o.t ?? 0), a: g(o.b), b: g(o.a), m: g(o.n), n: g(o.m) }; }
export const MONIGOTES = Object.keys(M);
export const vista = id => M[id]?.desde ?? (M[id]?.v ? 'Visto de frente' : 'Visto de lado');

/* ---------- Esqueleto ---------- */
const sumar = (p, l, g) => [p[0] + l * Math.cos(g), p[1] + l * Math.sin(g)];
/** Ángulos de los dos huesos para ir de o a d. lado = 1 dobla hacia delante; -1, hacia atrás. */
function angulos(o, d, l1, l2, lado) {
  const x = d[0] - o[0], y = d[1] - o[1], r = Math.min(l1 + l2 - .01, Math.max(Math.abs(l1 - l2) + 3, Math.hypot(x, y))), g = Math.atan2(y, x);
  const al = Math.acos((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r)), be = Math.acos((l2 * l2 + r * r - l1 * l1) / (2 * l2 * r));
  return [g - lado * al, g + lado * be];
}
function normal(o, v) {
  const t = o.t ?? 0, u = [Math.sin(t * RAD), -Math.cos(t * RAD)], hom = [o.h[0] + u[0] * TRONCO, o.h[1] + u[1] * TRONCO], w = [-u[1], u[0]];
  const at = (p, k) => [p[0] + w[0] * k, p[1] + w[1] * k], H = v ? [at(hom, 14), at(hom, -14)] : [hom, hom], K = v ? [at(o.h, 7), at(o.h, -7)] : [o.h, o.h];
  const mano = (m, i) => m.s ? [H[i][0] + m.s[0], H[i][1] + m.s[1]] : m, n = o.n ?? (v ? o.m : o.m.s ? S(o.m.s[0] - 3, o.m.s[1]) : [o.m[0] - 3, o.m[1]]);
  const manos = [mano(o.m, 0), mano(n, 1)], pies = [o.a, o.b];
  return { h: o.h, t, c: o.c ?? 0, manos, pies, puntas: [o.p, o.q].map(x => x ?? null), e: o.e,
    br: manos.map((m, i) => angulos(H[i], m, BRAZO, BRAZO, (v ? (i ? -1 : 1) : -1) * (o.g ?? 1))), pi: pies.map((p, i) => angulos(K[i], p, MUSLO, PIERNA, v && i ? -1 : 1)) };
}
const mix = (a, b, k) => a + (b - a) * k, mixP = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const mixG = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
const junto = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 5;

/** Postura intermedia entre dos fotogramas, con todas las articulaciones colocadas. */
function esqueleto(A, B, k, v) {
  const h = mixP(A.h, B.h, k), t = mix(A.t, B.t, k), u = [Math.sin(t * RAD), -Math.cos(t * RAD)], w = [-u[1], u[0]], hombro = [h[0] + u[0] * TRONCO, h[1] + u[1] * TRONCO];
  const at = (p, d) => [p[0] + w[0] * d, p[1] + w[1] * d], lados = [0, 1].map(i => {
    const H = v ? at(hombro, i ? -14 : 14) : hombro, K = v ? at(h, i ? -7 : 7) : h;
    // Lo que apoya no se mueve: se recalcula. Lo que va por el aire gira en arco.
    const br = junto(A.manos[i], B.manos[i]) ? angulos(H, mixP(A.manos[i], B.manos[i], k), BRAZO, BRAZO, v ? (i ? -1 : 1) : -1) : A.br[i].map((g, x) => mixG(g, B.br[i][x], k));
    const pi = junto(A.pies[i], B.pies[i]) ? angulos(K, mixP(A.pies[i], B.pies[i], k), MUSLO, PIERNA, v && i ? -1 : 1) : A.pi[i].map((g, x) => mixG(g, B.pi[i][x], k));
    const codo = sumar(H, BRAZO, br[0]), mano = sumar(codo, BRAZO, br[1]), rodilla = sumar(K, MUSLO, pi[0]), tobillo = sumar(rodilla, PIERNA, pi[1]);
    const pf = P => P.puntas[i] ?? (P.pies[i][1] > 140 ? 0 : P.pi[i][1] / RAD - 90), g = mixG(pf(A) * RAD, pf(B) * RAD, k);
    return { H, K, codo, mano, rodilla, tobillo, punta: v ? [tobillo[0] + (i ? -6 : 6), tobillo[1] + 3] : sumar(tobillo, 13, g) };
  });
  const gc = (t + mix(A.c, B.c, k)) * RAD, cabeza = [hombro[0] + 19 * Math.sin(gc), hombro[1] - 19 * Math.cos(gc)];
  return { cadera: h, hombro, cabeza, lados, frente: v, mano: lados[0].mano, mano2: lados[1].mano, tobillo: lados[0].tobillo, rodilla: lados[0].rodilla };
}
export function postura(id, seg) {
  const x = M[id], P = x.pre ??= x.f.map(o => normal(o, x.v)), n = P.length, orden = x.ciclo ? P.map((_, i) => i) : [...P.keys(), ...[...P.keys()].slice(1, -1).reverse()];
  const s = x.s ?? 1.1, tramo = i => (P[orden[i]].e ?? (x.ciclo ? 0 : .35)) + s; let t = seg % orden.reduce((a, _, i) => a + tramo(i), 0), i = 0;
  while (t >= tramo(i)) t -= tramo(i++);
  const k = Math.max(0, t - (tramo(i) - s)) / s;
  return esqueleto(P[orden[i]], P[orden[(i + 1) % orden.length]], x.lin ? k : k * k * (3 - 2 * k), x.v);
}

/* ---------- Dibujo ---------- */
/** Miembro con dos grosores, como una pieza de maniquí. */
function miembro(d, p, q, r1, r2, color) {
  const g = Math.atan2(q[1] - p[1], q[0] - p[0]), n = g + Math.PI / 2;
  d.beginPath(); d.arc(p[0], p[1], r1, n, n + Math.PI); d.arc(q[0], q[1], r2, n + Math.PI, n + 2 * Math.PI); d.closePath();
  d.fillStyle = color; d.fill(); d.strokeStyle = C.borde; d.lineWidth = 1.1; d.stroke();
}
/** Músculo: huso rojo pegado a un hueso. lado 1 = delante, -1 = detrás, 0 = centro. */
function musculo(d, p, q, desde, hasta, lado, ancho) {
  const g = Math.atan2(q[1] - p[1], q[0] - p[0]), k = (desde + hasta) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]) * (hasta - desde) / 2;
  d.fillStyle = C.rojo; d.beginPath(); d.ellipse(mix(p[0], q[0], k) + Math.sin(g) * lado, mix(p[1], q[1], k) - Math.cos(g) * lado, l, ancho, g, 0, 7); d.fill();
}
const ZONA = {
  Cuádriceps: ['muslo', .1, .9, 3, 3.6], Isquios: ['muslo', .15, .92, -3.2, 3.4], Gemelo: ['pierna', .05, .6, -2.6, 3], Bíceps: ['brazo', .2, .95, 1.8, 2.8], Tríceps: ['brazo', .2, .95, -1.8, 2.8],
};
const EXTRA = { cinta: 'Gemelo', bici: 'Cuádriceps', ergometro: 'Espalda', golpes: 'Hombro', 'talones-gluteo': 'Isquios', patinador: 'Glúteo' };
export const resaltado = ej => ej.musculo === 'Cardio' ? EXTRA[ej.id] ?? 'Cuádriceps' : ej.musculo;

function pintar(d, id, seg, musc) {
  const x = M[id], j = postura(id, seg), z = ZONA[musc], v = x.v;
  d.fillStyle = C.fondo; d.fillRect(-10, -20, 340, 192);
  if (!x.desde) { d.fillStyle = C.piso; d.fillRect(-10, SUELO, 340, 12); }
  x.atras?.(d, j);
  const pierna = i => { const l = j.lados[i], c = i && !v ? C.lejos : C.cuerpo;
    miembro(d, l.tobillo, l.punta, 4, 3.2, c); miembro(d, l.rodilla, l.tobillo, 6, 4, c); miembro(d, l.K, l.rodilla, 9, 6.2, c);
    if (i && !v) return; if (z?.[0] === 'muslo') musculo(d, l.K, l.rodilla, z[1], z[2], v ? 0 : z[3], z[4]); if (z?.[0] === 'pierna') musculo(d, l.rodilla, l.tobillo, z[1], z[2], v ? 0 : z[3], z[4]); };
  const brazo = i => { const l = j.lados[i], c = i && !v ? C.lejos : C.cuerpo;
    miembro(d, l.H, l.codo, 5.8, 4.6, c); miembro(d, l.codo, l.mano, 4.6, 3.4, c); bola(d, l.mano, 4, c);
    if (i && !v) return; if (z?.[0] === 'brazo') musculo(d, l.H, l.codo, z[1], z[2], z[3], z[4]); if (musc === 'Hombro') bola(d, l.H, 5.6, C.rojo); };
  if (!v) brazo(1);
  pierna(1); if (v) pierna(0);
  const { cadera: a, hombro: b } = j;
  miembro(d, b, j.cabeza, 4.2, 4.2, C.cuerpo);
  if (v) { d.fillStyle = C.cuerpo; d.strokeStyle = C.borde; d.lineWidth = 1.1; d.lineJoin = 'round'; const [r, l] = j.lados; d.beginPath(); d.moveTo(...r.H); d.lineTo(r.K[0] + 3, r.K[1] + 4); d.lineTo(l.K[0] - 3, l.K[1] + 4); d.lineTo(...l.H); d.closePath(); d.lineWidth = 9; d.strokeStyle = C.borde; d.stroke(); d.lineWidth = 7; d.strokeStyle = C.cuerpo; d.stroke(); d.fill(); if (musc === 'Glúteo') j.lados.forEach(q => bola(d, [q.K[0], q.K[1] + 2], 6, C.rojo)); }
  else {
    miembro(d, b, a, 10.5, 9, C.cuerpo);
    if (musc === 'Abdomen') musculo(d, b, a, .38, .95, 5, 3.4); if (musc === 'Espalda') musculo(d, b, a, .02, .68, -5.5, 4); if (musc === 'Pecho') musculo(d, b, a, .05, .42, 5.5, 4.2);
  }
  bola(d, j.cabeza, 10.6, C.borde); bola(d, j.cabeza, 9.6, C.cuerpo);
  if (!v) { pierna(0); if (musc === 'Glúteo') { const u = [(b[0] - a[0]) / TRONCO, (b[1] - a[1]) / TRONCO]; bola(d, [a[0] + u[1] * 5, a[1] - u[0] * 5], 6, C.rojo); } }
  brazo(0); if (v) brazo(1);
  x.delante?.(d, j);
}
export function dibujar(lienzo, id, seg, musc) {
  const w = lienzo.clientWidth || 340, r = Math.min(3, globalThis.devicePixelRatio || 1), W = Math.round(w * r), H = Math.round(w * 9 / 16 * r);
  if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
  const d = lienzo.getContext('2d'), e = W / 340; d.setTransform(e, 0, 0, e, 10 * e, 20 * e); pintar(d, id, seg, musc);
}
