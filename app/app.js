// ATIP CSE. Armazón, navegación y eventos. Cada tablero es un módulo de `s/` que se carga al entrar (ver GUIA.md).
import { $, h, ico, marca } from './util.js';
import { estadoTabla, ui } from './tabla.js';
import { activarTips } from './graficos.js';
import { portada, texto, constante, json } from './datos.js';
import { SECCIONES, tableroDe, porHref } from './secciones.js';
import { fechaCorta } from './comun.js';
import { apilar, vigilarAncho } from './apilar.js';
import { usuario, puede, permisos, rolTexto, iniciales, ingresar, salir, revalidar, alCambiar, modo, porEntrada } from './sesion.js';

function guardado(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }
const SALUDO = { de: 'bot', t: 'Pregunte por una persona, una locación, un taladro, una garantía, una ODB o un material. Pongo los filtros en el tablero y le doy la respuesta aquí.' };
// S.ver.t: estado de cada tabla · S.ver.s[tablero]: estado propio de cada tablero (pestaña interna, modo, zoom…)
const S = { sec: 'inicio', tab: 'inicio', ultimo: {}, ver: { t: {}, s: {} }, M: {}, D: {}, error: {}, P: null, chat: [SALUDO], panel: false, mini: guardado('cse-lado') === '1' };

// --- Módulos y datos -----------------------------------------------------------
const leer = { texto, constante, json };
async function preparar(clave) {
  if (S.D[clave] !== undefined || S.error[clave]) return;
  S.D[clave] = null;   // en curso
  try {
    if (!S.P) S.P = await portada();
    const M = S.M[clave] || (S.M[clave] = await import(`./s/${clave}.js`));
    if (M.estilos && !document.getElementById('css-' + clave)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'css-' + clave; l.href = `app/s/${clave}.css`; document.head.appendChild(l); }
    S.D[clave] = await M.cargar({ ...leer, P: S.P, tablero: tableroDe(clave) });
  } catch (e) { delete S.D[clave]; S.error[clave] = e.message || String(e); console.error(e); }
  if (S.tab === clave) pintarVista();
}
// Lo que recibe cada módulo: sus datos, su estado propio y lo que puede pedirle al armazón.
function ctx(clave = S.tab) {
  const e = S.ver.s[clave] || (S.ver.s[clave] = {});
  return { S, clave, D: S.D[clave], P: S.P, v: S.ver, e, tabla, pintar: pintarVista, dialogo, cerrar: () => $('#dlg').close(), aviso, ir: mover, preguntar, preparar };
}

// --- Sesión: el usuario se pide antes de entrar (puerta); adentro solo queda su nombre y su menú ------------
// Carga de datos por pestaña (cargas.js). Si el archivo falta o falla, la app sigue igual y solo no aparece el botón.
let CG = {};
import('./cargas.js').then(m => { CG = m; if (S.P) pintarVista(); }).catch(e => console.warn('Carga de datos no disponible:', e.message));
const botonCarga = c => { try { return CG.botonCarga ? CG.botonCarga(c) || '' : ''; } catch (e) { console.error(e); return ''; } };
// Publicada en Cloudflare, la página ya pidió usuario y clave (functions/_middleware.js) y deja aquí el nombre: no se vuelve a pedir.
const quienEntro = () => { try { return decodeURIComponent((/(?:^|; )cse-usuario=([^;]*)/.exec(document.cookie) || [])[1] || ''); } catch (e) { return ''; } };
function pintarSesion() {
  const el = $('#ses'), u = usuario();
  if (!el) return;
  const w = quienEntro(), cta = $('#cuenta');
  el.classList.toggle('con-cuenta', !u && !!w);   // en pantalla ancha la cuenta va abajo a la izquierda, como en Orinoco; en teléfono, arriba
  const adm = $('#badm'); if (adm) adm.hidden = !puede('usuarios');
  if (cta) { cta.hidden = !w || !!u;   // con sesión, el nombre, el perfil y las opciones van en el menú de arriba
    cta.innerHTML = w ? `<span class="avatar ses-av">${h(w.slice(0, 2).toUpperCase())}</span><p><b>${h(w)}</b></p><button class="icb" data-a="pag-salir" aria-label="Salir" data-tip="Salir">${ico('salir')}</button>` : ''; }
  el.innerHTML = !u && w ? `<button class="btn ses-b dentro" id="bses" data-a="ses-menu" aria-haspopup="true" aria-expanded="false" aria-controls="ses-m" aria-label="${h(`Sesión de ${w}`)}"><span class="avatar ses-av">${h(w.slice(0, 2).toUpperCase())}</span><span class="ses-t"><b>${h(w)}</b></span>${ico('abajo')}</button>
      <div class="ses-m" id="ses-m" hidden><div class="ses-a"><button data-a="ses-entrar">${ico('llave')}Clave para subir y editar</button><button data-a="pag-salir">${ico('salir')}Salir</button></div></div>`
    : !u ? ''   // solo pasa en ?sinbase=1, que se ve sin usuario
    : `<button class="btn ses-b dentro" id="bses" data-a="ses-menu" aria-haspopup="true" aria-expanded="false" aria-controls="ses-m" aria-label="${h(`Sesión de ${u.nombre}, ${rolTexto(u.rol)}`)}"><span class="avatar ses-av">${h(iniciales(u.nombre))}</span><span class="ses-t"><b>${h(u.nombre)}</b><small>${h(rolTexto(u.rol))}</small></span>${ico('abajo')}</button>
      <div class="ses-m" id="ses-m" hidden><header><b>${h(u.nombre)}</b><small>${h(u.usuario === u.nombre ? '' : u.usuario + ' · ')}${h(rolTexto(u.rol))}</small></header>
        <ul class="ses-p" aria-label="Permisos">${permisos(u).map(([si, t]) => `<li class="${si ? 'si' : 'no'}">${ico(si ? 'ok' : 'x')}<span>${h(t)}</span></li>`).join('')}</ul>
        <div class="ses-a">${puede('usuarios') ? `<button data-a="ses-usuarios">${ico('equipo')}Administración</button>` : ''}<button data-a="ses-clave">${ico('llave')}Cambiar mi clave</button><button data-a="ses-salir">${ico('salir')}Salir</button></div></div>`;
}
const verMenu = abierto => { const m = $('#ses-m'); if (!m || m.hidden === !abierto) return; m.hidden = !abierto; $('#bses').setAttribute('aria-expanded', abierto); };
// Al entrar o salir se repinta después de que todos los que escuchan hayan terminado (Schedule limpia antes sus datos protegidos).
alCambiar(() => { if (!usuario() && porEntrada()) { location.assign('/salir'); return; } if (!!$('.app') === sinEntrar()) { queueMicrotask(abrir); return; } pintarSesion(); queueMicrotask(pintarVista); });
const sinEntrar = () => modo !== 'sinbase' && !usuario() && !quienEntro();
function puerta() {
  const d = $('#dlg'); if (d.open) d.close();
  $('#raiz').innerHTML = `<main class="puerta"><section class="card">${marca}<div id="puerta"></div></section></main>`;
  const host = $('#puerta'); ingresar({ host, dialogo: x => { host.innerHTML = x; }, cerrar: () => {} });
}
// Muestra la entrada o, si ya hay quién, la app en la pantalla que dice la dirección.
function abrir() { if (sinEntrar()) { puerta(); return; } if ($('.app')) return; pintarApp(); vigilarAncho(); mover(...deHash()); }

// --- Estado de la vista --------------------------------------------------------
function mover(sec, tab) {
  const s = SECCIONES.find(x => x.clave === sec) || SECCIONES.find(x => x.tableros.some(t => t.clave === sec)) || SECCIONES[0];
  const t = s.tableros.find(x => x.clave === (tab || sec)) || s.tableros.find(x => x.clave === S.ultimo[s.clave]) || s.tableros[0];
  S.sec = s.clave; S.tab = t.clave; S.ultimo[s.clave] = t.clave; S.ver = { ...S.ver, foco: null };
  const ruta = s.tableros.length > 1 ? `${s.clave}/${t.clave}` : s.clave;
  if (location.hash.slice(1) !== ruta) history.replaceState(null, '', '#' + ruta);
  pintarVista();
}
// Cambia el estado de una tabla (búsqueda, filtro, orden, página). Con `foco`, además la trae a la vista.
function tabla(id, cambios, foco) {
  const e = estadoTabla(S.ver, id);
  S.ver = { ...S.ver, foco: foco ? 't-' + id : null, t: { ...S.ver.t, [id]: { ...e, pag: 0, ...(typeof cambios === 'function' ? cambios(e) : cambios) } } };
  pintarVista();
}
function aviso(textoAviso, error) {
  const p = document.createElement('p');
  if (error) p.className = 'error';
  p.innerHTML = `${ico(error ? 'alerta' : 'ok')}${h(textoAviso)}`;
  $('#avisos').appendChild(p);
  setTimeout(() => p.remove(), 3200);
}

// Hasta 1.700 px de ancho, con el asistente abierto el menú se recoge a iconos: así el tablero se ve completo al lado del chat.
const recogido = () => S.mini || (S.panel && innerWidth > 860 && innerWidth <= 1700);
function ponerLado() {
  $('.app').classList.toggle('mini', recogido());
  const b = $('#blado'), t = S.mini ? 'Mostrar el menú' : 'Ocultar el menú';
  b.setAttribute('aria-label', t); b.dataset.tip = t; b.setAttribute('aria-expanded', !S.mini);
  document.querySelectorAll('.lado nav button').forEach(x => { if (recogido()) x.dataset.tip = x.textContent.trim(); else delete x.dataset.tip; });
}
function verTema(t) {
  document.documentElement.dataset.theme = t;
  const b = $('#btema');
  if (b) { b.innerHTML = ico(t === 'dark' ? 'sol' : 'luna'); b.setAttribute('aria-label', t === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'); b.dataset.tip = t === 'dark' ? 'Modo claro' : 'Modo oscuro'; }
}
const verSug = abierta => { const s = $('#sug'); if (!s) return; s.hidden = !abierta; $('#bsug').setAttribute('aria-expanded', abierta); };

// --- Armazón -------------------------------------------------------------------
function pintarApp() {
  $('#raiz').innerHTML = `<div class="app${S.panel ? ' con-panel' : ''}${S.mini ? ' mini' : ''}">
    <aside class="lado">
      <div class="lado-c">${marca}<button class="icb" id="blado" data-a="lado">${ico('panel')}</button></div>
      <nav aria-label="Secciones">${SECCIONES.map(s => `<button data-a="ir" data-s="${s.clave}">${ico(s.icono)}<span${s.corto ? ` data-c="${h(s.corto)}"` : ''}>${h(s.nombre)}</span></button>`).join('')}<button class="adm-b" id="badm" data-a="ses-usuarios" hidden>${ico('llave')}<span>Administración</span></button></nav>
      <div class="cuenta" id="cuenta" hidden></div>
    </aside>
    <div class="centro">
      <header class="tope"><p class="miga"><span class="solo-m"><b>ATIP CSE</b></span><b id="miga"></b></p>
        <div class="tope-a"><span class="ses" id="ses"></span><button class="icb" id="btema" data-a="tema"></button><button class="btn asis-b" data-a="panel">${ico('chat')}<span>Asistente</span></button></div></header>
      <main id="vista" tabindex="-1"></main>
    </div>
    <section class="asis" aria-label="Asistente">
      <header><span class="avatar bot">${ico('chat')}</span><h2>Asistente</h2><span class="ins" data-tip="Busca en los datos publicados, en su navegador: no llama a ningún modelo.">${ico('escudo')}Local</span><button class="icb" data-a="panel" aria-label="Cerrar el asistente">${ico('x')}</button></header>
      <div id="msgs" aria-live="polite"></div>
      <div class="sug" id="sug" hidden></div>
      <form id="fchat"><button type="button" class="icb" id="bsug" data-a="versug" aria-expanded="false" aria-controls="sug" aria-label="Preguntas de ejemplo" data-tip="Preguntas de ejemplo">${ico('foco')}</button><input id="q" placeholder="Pregunte algo" autocomplete="off" maxlength="200" aria-label="Pregunta"><button class="btn pri" aria-label="Enviar">${ico('flecha')}</button></form>
    </section></div>`;
  verTema(document.documentElement.dataset.theme || 'light');
  ponerLado(); pintarSesion();
  pintarVista(); pintarChat();
}

let pintada = '';
function pintarVista() {
  const el = $('#vista'); if (!el) return;
  if (!el) return;
  const act = document.activeElement, id = act && el.contains(act) ? act.id : '';
  const cursor = id && act.selectionStart != null ? [act.selectionStart, act.selectionEnd] : null;
  const sec = SECCIONES.find(s => s.clave === S.sec), M = S.M[S.tab], listo = M && S.D[S.tab] != null, c = ctx();
  document.querySelectorAll('.lado nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.s === S.sec));
  el.className = 's-' + S.tab + (S.tab === pintada ? ' quieto' : '');   // al filtrar no se repiten las animaciones
  const subs = sec.tableros.length > 1 ? `<div class="tabs sub" role="tablist">${sec.tableros.map(t => `<button role="tab" aria-selected="${t.clave === S.tab}" data-a="ir" data-s="${sec.clave}" data-t="${t.clave}">${h(t.nombre)}</button>`).join('')}</div>` : '';
  const dcha = (listo && M.cabecera ? M.cabecera(c) : '') + botonCarga(c);
  const cab = `<header class="cab"><h1>${h(sec.nombre)}</h1>${subs}${dcha ? `<span class="cab-d">${dcha}</span>` : ''}</header>`;
  let cuerpo;
  if (S.error[S.tab]) cuerpo = `<p class="cargando">No se pudieron leer los datos · ${h(S.error[S.tab])}</p>`;
  else if (!listo) { cuerpo = '<p class="cargando">Cargando…</p>'; preparar(S.tab); }
  else try { cuerpo = M.vista(c); } catch (e) { console.error(e); cuerpo = `<p class="cargando">No se pudo pintar esta pantalla · ${h(e.message)}</p>`; }
  el.innerHTML = cab + cuerpo;
  apilar(el);
  const sug = $('#sug');
  if (S.P && sug && !sug.childElementCount) sug.innerHTML = S.P.ejemplos.map(q => `<button data-a="sug" data-q="${h(q)}">${h(q)}</button>`).join('');
  if (S.tab !== pintada) el.scrollTo({ top: 0, behavior: 'instant' });
  pintada = listo ? S.tab : '';
  const antes = id && document.getElementById(id);
  if (antes) { antes.focus({ preventScroll: true }); if (cursor) try { antes.setSelectionRange(...cursor); } catch (e) { /* no es de texto */ } }
  if (S.ver.pulso) try { document.querySelectorAll(S.ver.pulso).forEach(x => x.classList.add('pulso')); } catch (e) { /* selector que no aplica */ }
  const foco = $('#vista .foco');
  if (foco) foco.scrollIntoView({ block: String(S.ver.foco).startsWith('t-') ? 'start' : 'nearest', behavior: 'smooth' });
  if (listo && M.despues) M.despues(c, el);   // para lo que necesita el DOM ya pintado (posición de un desplazamiento, por ejemplo)
}

// --- Asistente: el motor de `asis/` (motor.js y sus áreas), dentro del panel -----------------
// Si el motor falta o falla, responde el buscador de la portada (Buscador/buscador.js), como antes.
const ASIS = import('./asis/motor.js').catch(e => { console.warn('Asistente completo no disponible:', e.message); return null; });
async function sugerir() {
  const m = await ASIS, sug = $('#sug');
  if (m && sug) { const qs = m.sugerencias(ctx()); if (qs.length) sug.innerHTML = qs.map(q => `<button data-a="sug" data-q="${h(q)}">${h(q)}</button>`).join(''); }
}
// En una respuesta del buscador, un dato de texto largo (un seguimiento, una nota) ocupa todo el ancho en vez de una columna estrecha.
function anchar(r) {
  const marca = () => (r || document).querySelectorAll('#ask-modal .ask-kv > div, #msgs .ask-kv > div').forEach(d => d.classList.toggle('largo', (d.querySelector('b') || d).textContent.length > 60));
  marca(); setTimeout(marca, 60);   // la ventana de detalle puede pintarse un instante después
}
function pintarChat() {
  const m = $('#msgs');
  if (!m) return;
  m.innerHTML = S.chat.map((x, i) => x.de === 'yo' ? `<p class="yo">${h(x.t)}</p>` : `<div class="bot${x.html ? ' resp' : ''}">${(x.pasos || []).length ? `<ul class="cfg" aria-label="Filtros puestos">${x.pasos.map((t, n) => `<li${x.vivo && n === x.pasos.length - 1 ? ' class="nuevo"' : ''}>${ico('ok')}${h(t)}</li>`).join('')}</ul>` : ''}${x.html || (x.t ? `<p>${h(x.t)}</p>` : '')}
    ${x.hecho ? `<small class="hecho">${ico('ok')}<span>${h(x.hecho)}</span>${x.antes && i === S.chat.length - 1 ? '<button class="enl" data-a="deshacer">Deshacer</button>' : ''}</small>` : ''}</div>`).join('');
  anchar(m);
  const ult = m.lastElementChild;
  if (ult) m.scrollTop = ult.classList.contains('resp') ? ult.offsetTop - 60 : m.scrollHeight;
}

// --- El asistente configura la pantalla a la vista ---------------------------------------------
// Primero queda la pantalla con lo que responde; luego se compara con la de antes y los filtros nuevos se ponen uno a uno.
const copia = x => x == null ? x : JSON.parse(JSON.stringify(x));
const foto = () => ({ sec: S.sec, tab: S.tab, t: copia(S.ver.t || {}), s: copia(S.ver.s) });
const huella = f => JSON.stringify([f.tab, f.t, f.s[f.tab] || {}]);
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || innerWidth <= 860;   // en teléfono el panel tapa el tablero: no hay qué ver
function poner(f) { S.ver = { ...S.ver, foco: null, pulso: null, t: copia(f.t), s: copia(f.s) }; }
const rotulo = sel => { const el = document.querySelector(sel); return !el ? '' : el.matches('select.loc') ? el.selectedOptions[0].textContent.trim() : el.dataset.rot || [...el.childNodes].filter(x => x.nodeType === 3 || !x.classList || !x.classList.contains('cta')).map(x => x.textContent).join(' ').trim(); };
function pasosDe(a, fin) {
  const cambio = a.tab !== fin.tab, pasos = [], base = copia(fin), k = fin.tab, e = fin.s[k] || {}, e0 = a.s[k] || {};
  for (const x of Object.keys(e)) {   // lo propio del tablero: pestaña interna, modo, listas
    if (e[x] && typeof e[x] === 'object' || String(e[x] ?? '') === String(e0[x] ?? '')) continue;
    if (x in e0) base.s[k][x] = e0[x]; else delete base.s[k][x];
    const v = CSS.escape(String(e[x])), q = CSS.escape(x);
    pasos.push({ sel: `#vista [data-a=pon][data-k="${q}"][data-val="${v}"], #vista .loc[data-k="${q}"]`, pon: v => { v.s[k] = { ...v.s[k], [x]: e[x] }; } });
  }
  for (const [id, y] of Object.entries(fin.t || {})) {
    const y0 = cambio ? {} : a.t[id] || {}, f = y.f || {}, f0 = y0.f || {}, igual = x => String(f0[x] ?? '') === String(f[x]);
    if (JSON.stringify(y) === JSON.stringify(a.t[id])) continue;
    base.t[id] = { ...y, q: y.q && y.q === y0.q ? y.q : '', f: Object.fromEntries(Object.entries(f).filter(([x, v]) => v && igual(x))), col: y0.col ?? null, dir: y0.dir ?? 1 };
    const t = base.t[id], pon = g => v => { v.t = { ...v.t, [id]: { ...v.t[id], ...g(v.t[id]) } }; };
    if (y.q && y.q !== t.q) pasos.push({ filtro: 1, sel: `#q-${id}-c`, pon: pon(() => ({ q: y.q })) });
    for (const x of Object.keys(f).filter(x => f[x] && !igual(x))) pasos.push({ filtro: 1, sel: `#f-${id}-${x}, #c-${id}-${x}`, pon: pon(z => ({ f: { ...z.f, [x]: f[x] } })) });
    if (y.col && (y.col !== t.col || y.dir !== t.dir)) pasos.push({ orden: 1, sel: `[data-a=tor][data-t="${id}"][data-c="${y.col}"]`, pon: pon(() => ({ col: y.col, dir: y.dir })) });
  }
  return { pasos, base };
}
// Pone los filtros uno a uno, marcando cada control, y al final deja la respuesta. Otra acción en medio lo termina de una vez.
function reproducir({ pasos, base }, fin, m, msg) {
  const foco = S.ver.foco; let i = 0;
  const dar = () => {
    const p = pasos[i++];
    S.ver = { ...S.ver, s: { ...S.ver.s } }; p.pon(S.ver); S.ver.pulso = p.sel; pintarVista();
    const t = rotulo(p.sel); if (t) m.pasos.push(p.orden ? `Orden: ${t}` : t);
  };
  const acabar = () => {
    clearTimeout(S.rep.t); S.rep = null;
    try { while (i < pasos.length) dar(); } catch (e) { /* se queda con lo que alcanzó a mostrar */ }
    poner(fin); S.ver.foco = foco; Object.assign(m, msg, { vivo: false });
    try { pintarVista(); } finally { S.ver.foco = null; pintarChat(); }   // la respuesta se muestra aunque la pantalla falle
  };
  const paso = () => {
    if (i >= pasos.length) return acabar();
    try { dar(); } catch (e) { return acabar(); }
    pintarChat(); S.rep.t = setTimeout(paso, 560);
  };
  Object.assign(m, { t: '', pasos: [], vivo: true });
  poner(base); S.rep = { acabar, t: setTimeout(paso, 380) };
  try { pintarVista(); } catch (e) { return acabar(); }
  pintarChat();
}
const terminarPasos = () => { if (S.rep) S.rep.acabar(); };
document.addEventListener('click', terminarPasos, true);
document.addEventListener('input', e => { if (!e.target.closest || !e.target.closest('.asis')) terminarPasos(); }, true);
// Los filtros puestos en la pantalla abierta, con el texto que ella muestra.
const puestos = t => Object.keys(t).flatMap(id => [...document.querySelectorAll(`#vista .tf.on[data-t="${id}"], #vista .chip[aria-pressed=true][data-t="${id}"], #vista .chip.puesto[data-t="${id}"], #q-${id}-c`)].map(x => x.dataset.rot || '').filter(x => x && !/: $/.test(x)));

async function preguntar(q) {
  q = String(q || '').trim();
  if (!q) return;
  terminarPasos();
  if (!S.panel) A.panel();
  verSug(false);
  const m = { de: 'bot', t: 'Buscando…' }, antes = foto();
  S.chat.push({ de: 'yo', t: q }, m);
  pintarChat();
  let r, motor, n = 0, habla = null;
  try { motor = await ASIS; if (motor) { n = motor.historial.length; habla = motor.recuerdo(); r = await motor.responder(q, ctx()); } } catch (e) { r = null; console.warn('El asistente falló:', e.message); }
  if (!r) { try { await window.ATIP_ASK.load(); r = { html: window.ATIP_ASK.responder(q) }; } catch (e) { r = { t: `No se pudieron cargar los datos del buscador (${e.message}).` }; } Object.assign(m, { t: r.t || '', html: r.html }); return pintarChat(); }
  const fin = foto(), movio = huella(antes) !== huella(fin), msg = { t: '', html: r.html, hecho: '' };
  if (!r.fue && !movio) { Object.assign(m, msg); return pintarChat(); }
  let plan = null;
  try { plan = pasosDe(antes, fin); } catch (e) { console.warn('Pasos del asistente:', e.message); }
  const s = SECCIONES.find(x => x.clave === S.sec), t = tableroDe(S.tab), donde = !s ? '' : t && t.nombre !== s.nombre ? `${s.nombre} › ${t.nombre}` : s.nombre, ps = plan ? plan.pasos : [];
  msg.hecho = r.accion === 'volver' ? '' : !movio ? `En pantalla: ${donde}` : `${ps.some(x => x.filtro) ? 'Filtró' : antes.tab === S.tab && ps.some(x => x.orden) ? 'Ordenó' : 'Abrió'} ${donde}`;
  if (movio && r.accion !== 'volver') Object.assign(msg, { antes, n, habla });
  const dlg = $('#dlg');
  if (ps.length && r.accion !== 'volver' && !quieto() && !(dlg && dlg.open)) return reproducir(plan, fin, m, msg);
  Object.assign(m, msg, { pasos: ps.length ? puestos(fin.t) : [] });
  pintarChat();
}
async function deshacer() {
  const x = S.chat[S.chat.length - 1], motor = await ASIS;
  if (!x || !x.antes) return;
  if (motor) { motor.historial.length = Math.min(motor.historial.length, x.n); motor.recordarA(x.habla); }
  poner(x.antes); mover(x.antes.sec, x.antes.tab);
  S.chat.push({ de: 'bot', t: 'Deshecho: la pantalla volvió a como estaba.' }); pintarChat();
}

// --- Acciones ------------------------------------------------------------------
const A = {
  ir: d => mover(d.s, d.t),
  abrir: d => { const t = porHref(d.href); if (t) mover(t.seccion, t.clave); else location.href = d.href; },
  pon: d => { ctx().e[d.k] = d.val; pintarVista(); },
  alt: d => { const e = ctx().e; e[d.k] = !e[d.k]; pintarVista(); },
  ficha: d => { const M = S.M[S.tab], r = M && M.ficha && M.ficha(d, ctx()); if (r) dialogo(r.html || r, r.clase); },   // el módulo devuelve HTML o {html, clase: 'ancha'}
  cerrar: () => $('#dlg').close(),
  tch: d => tabla(d.t, e => ({ f: { ...e.f, [d.k]: !e.f[d.k] } })),
  tor: d => tabla(d.t, { col: d.c, dir: +d.d || 1 }, d.foco),
  tpg: d => tabla(d.t, { pag: +d.p }),
  tlim: d => tabla(d.t, { q: '', f: {} }, d.foco),
  tfil: d => tabla(d.t, e => ({ f: { ...e.f, [d.k]: String(e.f[d.k] ?? '') === d.val ? '' : d.val } }), d.foco),
  tquita: d => tabla(d.t, e => d.k ? { f: { ...e.f, [d.k]: '' } } : { q: '' }),
  tema: () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; guardar('cse-tema2', t); verTema(t); },
  lado: () => { S.mini = !S.mini; guardar('cse-lado', S.mini ? '1' : '0'); ponerLado(); },
  plegar: () => { ui.plegada = !ui.plegada; guardar('cse-filtros', ui.plegada ? '1' : '0'); pintarVista(); },
  panel: () => { S.panel = !S.panel; $('.app').classList.toggle('con-panel', S.panel); ponerLado(); apilar($('#vista')); if (S.panel) { pintarChat(); $('#q').focus(); ASIS.then(m => m && m.calentar(ctx()).then(sugerir)); } },
  versug: () => { const abre = $('#sug').hidden; verSug(abre); if (abre) sugerir(); },
  sug: d => preguntar(d.q),
  deshacer,
  'ses-entrar': () => { verMenu(false); ingresar(ctx()); },
  'pag-salir': () => location.assign('/salir'),
  'ses-menu': () => verMenu($('#ses-m').hidden),
  'ses-usuarios': () => { verMenu(false); import('./usuarios.js').then(m => m.abrirUsuarios(ctx())).catch(e => aviso(`No se pudo abrir la administración (${e.message}).`, true)); },
  'ses-clave': () => { verMenu(false); import('./usuarios.js').then(m => m.cambiarClave(ctx())).catch(e => aviso(`No se pudo abrir el cambio de clave (${e.message}).`, true)); },
  'ses-salir': () => { salir(); if (!porEntrada()) aviso('Sesión cerrada.'); },
};
function dialogo(html, clase = '') {
  const d = $('#dlg');
  d.className = 'ficha-d' + (clase ? ' ' + clase : '');
  d.innerHTML = html;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  apilar(d);
  if (CG.despuesCarga) try { CG.despuesCarga(ctx(), d); } catch (e) { console.error(e); }
}
// Una acción es del armazón, de la carga de datos (`cg-…`) o del tablero que está en pantalla (`acciones` del módulo).
function accion(nombre, d, el) {
  if (A[nombre]) return A[nombre](d, el);
  const M = S.M[S.tab], f = (CG.acciones && CG.acciones[nombre]) || (M && M.acciones && M.acciones[nombre]);
  if (f) return f(d, ctx(), el);
}

// --- Eventos -------------------------------------------------------------------
document.addEventListener('click', e => {
  const m = $('#msgs');
  if (m && m.contains(e.target)) {   // dentro de una respuesta: detalle en ventana o pregunta encadenada
    const pop = e.target.closest('[data-pop]'), a = e.target.closest('a[href^="#Q:"]'), chip = e.target.closest('.ask-chip[data-q]');
    if (chip) { preguntar(chip.dataset.q); return; }
    if (a) { e.preventDefault(); window.ATIP_ASK.popup(decodeURIComponent(a.getAttribute('href').slice(1))); anchar(); return; }
    if (pop && pop.dataset.pop) { e.preventDefault(); window.ATIP_ASK.popup(pop.dataset.pop); anchar(); return; }
  }
  if (!e.target.closest('#ses')) verMenu(false);   // clic fuera del menú de la sesión
  if (e.target === $('#dlg')) { $('#dlg').close(); return; }   // clic fuera de la ficha
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled || el.matches('select, input, textarea')) return;
  accion(el.dataset.a, el.dataset, el);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#ses-m') && !$('#ses-m').hidden) { verMenu(false); $('#bses').focus(); return; }
  const el = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && el.matches && el.matches('[role=button][data-a]')) { e.preventDefault(); el.click(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'fchat') { const q = $('#q'); preguntar(q.value); q.value = ''; return; }
  if (e.target.dataset.a) accion(e.target.dataset.a, e.target.dataset, e.target);   // formularios de un tablero
});
document.addEventListener('input', e => {
  const x = e.target;
  if (x.matches('.tq')) tabla(x.dataset.t, { q: x.value });
  else if (x.matches('input.loc[data-k]:not([type=checkbox])')) { ctx().e[x.dataset.k] = x.value; pintarVista(); }   // búsqueda propia de un tablero
});
document.addEventListener('change', e => {
  const s = e.target;
  if (s.matches('select.loc[data-k]')) { ctx().e[s.dataset.k] = s.value; pintarVista(); }   // lista propia de un tablero
  else if (s.matches('select.tf')) tabla(s.dataset.t, x => ({ f: { ...x.f, [s.dataset.k]: s.value } }));
  else if (s.matches('input.loc[type=checkbox][data-k]')) { ctx().e[s.dataset.k] = s.checked; pintarVista(); }
});
const deHash = () => { const [s, t] = location.hash.slice(1).split('/'); return [s || 'inicio', t]; };
window.addEventListener('hashchange', () => { if (!$('.app')) return; const [s, t] = deHash(); const ruta = SECCIONES.find(x => x.clave === S.sec).tableros.length > 1 ? `${S.sec}/${S.tab}` : S.sec; if (location.hash.slice(1) !== ruta) mover(s, t); });

abrir();
activarTips();
revalidar();   // con una sesión guardada, comprueba en segundo plano que la clave siga sirviendo
// Enlace directo a una pestaña interna: nuevo.html?e=tab:cierre,hor:12#garantias fija el estado propio del tablero al abrir.
const inicial = new URLSearchParams(location.search).get('e');
if (inicial) { Object.assign(ctx().e, Object.fromEntries(inicial.split(',').map(p => { const i = p.indexOf(':'); return [p.slice(0, i), p.slice(i + 1)]; }).filter(p => p[0]))); pintarVista(); }
