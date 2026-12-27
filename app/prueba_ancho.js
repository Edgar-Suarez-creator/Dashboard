// Revisión de anchos en pantalla. Se usa desde la consola del navegador con la app abierta (nuevo.html):
//   const { revisar } = await import('./app/prueba_ancho.js');
//   await revisar(['ruta', 'planeacion/panorama', 'garantias']);
// Recorre cada ruta y cada pestaña y devuelve, en texto, lo que se sale de su tarjeta, las tablas con desplazamiento
// lateral, las tarjetas vacías, los textos cortados sin puntos suspensivos y los textos rotos (undefined, NaN…).
// Solo mira y pulsa pestañas: no ejecuta acciones de los tableros. Para Schedule, abrir la app con ?sinbase=1.
export async function revisar(rutas) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vista = () => document.getElementById('vista');
  const listo = async () => { for (let i = 0; i < 80; i++) { await sleep(150); const v = vista(); if (v && !v.querySelector('.cargando')) return true; } return false; };
  const corto = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 50);
  const mirar = nombre => {
    const v = vista(), r = [], vw = v.clientWidth;
    if (v.scrollWidth > vw + 1) r.push(`desborde horizontal de la vista: ${v.scrollWidth - vw}px`);
    const err = v.querySelector('.cargando'); if (err) r.push('ERROR: ' + corto(err.textContent));
    v.querySelectorAll('.card').forEach(c => {
      const cr = c.getBoundingClientRect(), tit = corto((c.querySelector('h2, .eti') || {}).textContent);
      if (cr.width < 4 || cr.height < 4) return;
      const cuerpo = [...c.children].filter(x => !x.matches('header'));
      if (!cuerpo.length || cuerpo.every(x => !x.textContent.trim() && !x.querySelector('svg, i, canvas, img, input'))) r.push(`tarjeta vacía: «${tit}»`);
      if (cr.right > v.getBoundingClientRect().right + 1) r.push(`tarjeta fuera por la derecha ${Math.round(cr.right - v.getBoundingClientRect().right)}px: «${tit}»`);
      let peor = 0, quien = '';
      c.querySelectorAll('*').forEach(x => {
        if (x.closest('.rollo, .gg, .tl-g, [style*="overflow"]') && !x.matches('.rollo, .gg')) return;
        const cs = getComputedStyle(x); if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return;
        const b = x.getBoundingClientRect(); if (!b.width) return;
        for (let p = x.parentElement; p && p !== c; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return;   // recortado por su caja: no se sale
        const d = b.right - cr.right;
        if (d > peor + 0.5) { peor = d; quien = x.tagName.toLowerCase() + '.' + String(x.className && x.className.baseVal != null ? x.className.baseVal : x.className).split(' ').join('.') + ' «' + corto(x.textContent) + '»'; }
      });
      if (peor > 2) r.push(`se sale ${Math.round(peor)}px de «${tit}»: ${quien}`);
      c.querySelectorAll('.rollo').forEach(x => { if (x.scrollWidth > x.clientWidth + 1) r.push(`tabla con desplazamiento lateral ${x.scrollWidth - x.clientWidth}px en «${tit}»`); });
    });
    let cort = 0; const ej = [];
    v.querySelectorAll('h1, h2, h3, p, span, b, small, em, td, th, dt, dd, button, li').forEach(x => {
      const cs = getComputedStyle(x);
      if (cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis' && x.children.length === 0 && x.scrollWidth > x.clientWidth + 2 && x.clientWidth > 0 && cs.display !== 'inline') { cort++; if (ej.length < 3) ej.push(corto(x.textContent)); }
    });
    if (cort) r.push(`${cort} textos cortados sin puntos suspensivos: ${ej.join(' | ')}`);
    const und = v.innerText.match(/undefined|NaN|\[object Object\]|Invalid Date/g); if (und) r.push('texto roto: ' + [...new Set(und)].join(','));
    return r.length ? `${nombre}\n   - ` + r.join('\n   - ') : null;
  };
  const out = [];
  for (const ruta of rutas) {
    location.hash = '#' + ruta; await sleep(200);
    if (!(await listo())) { out.push(ruta + ': no cargó'); continue; }
    await sleep(300);
    const n = vista().querySelectorAll('.tabs:not(.sub) [role=tab]').length;
    if (!n) { const x = mirar(ruta); if (x) out.push(x); }
    for (let i = 0; i < n; i++) {
      const b = vista().querySelectorAll('.tabs:not(.sub) [role=tab]')[i], t = corto(b.textContent); b.click(); await sleep(350);
      const x = mirar(`${ruta} › ${t}`); if (x) out.push(x);
    }
  }
  return out.join('\n') || 'sin hallazgos';
}
