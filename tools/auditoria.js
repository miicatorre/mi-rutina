// Auditoría rápida para la consola: contraste AA, zonas de toque de 44 px, nombres accesibles y desbordes.
export async function auditar() {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a.slice(0, 3)), lum(b.slice(0, 3))].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const fondo = e => { for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > .9) return c; } return rgba(getComputedStyle(document.body).backgroundColor); };
  const ver = raiz => {
    const p = new Set();
    for (const e of raiz.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('svg,.video,[aria-hidden=true]')) continue;
      const s = getComputedStyle(e), txt = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
      if (txt) { const px = parseFloat(s.fontSize), q = ratio(rgba(s.color), fondo(e)), min = px >= 24 ? 3 : 4.5; if (q < min) p.add(`contraste ${q.toFixed(2)} «${e.textContent.trim().slice(0, 25)}»`); if (px < 12) p.add(`texto ${px}px`); }
      if (e.matches('button,a,summary,select,input:not([type=radio],[type=checkbox],[hidden])')) {
        const n = e.getAttribute('aria-label') || e.textContent.trim() || e.labels?.[0]?.textContent; if (!n) p.add('sin nombre: ' + e.outerHTML.slice(0, 60));
        if (r.height < 43.5 || r.width < 24) p.add(`toque ${Math.round(r.width)}×${Math.round(r.height)} «${(n || '').slice(0, 25)}»`);
      }
    }
    if (document.documentElement.scrollWidth > innerWidth) p.add('desborda ' + document.documentElement.scrollWidth);
    return [...p];
  };
  const c = s => document.querySelector(s)?.click(), w = ms => new Promise(r => setTimeout(r, ms)), o = {};
  for (const v of ['hoy', 'plan', 'hiit', 'ejercicios', 'progreso', 'perfil']) { c(`[data-a=ir][data-v=${v}]`); document.querySelectorAll('main details').forEach(d => d.open = true); await w(30); o[v] = ver(document.body); }
  c('[data-a=ir][data-v=plan]'); c('[data-a=ficha]'); await w(500); o.ficha = ver(document.querySelector('#hoja')); document.querySelector('#hoja').close(); await w(300);
  c('[data-a=ir][data-v=hiit]'); c('[data-a=hCambiar]'); await w(500); o.cambioHiit = ver(document.querySelector('#hoja')); document.querySelector('#hoja').close(); await w(300);
  c('[data-a=hEmpezar]'); await w(200); o.hiitSesion = ver(document.body); c('[data-a=hSaltar]'); await w(100); o.hiitFuerte = ver(document.body); c('[data-a=hSaltar]'); await w(100); o.hiitPausa = ver(document.body); c('[data-a=hSalir]'); await w(50); o.hiitAMedias = ver(document.body);
  c('[data-a=ir][data-v=hoy]'); c('[data-a=empezar]'); c('[data-a=hecha]'); await w(200); o.sesion = ver(document.body); o.ancho = innerWidth; return o;
}
