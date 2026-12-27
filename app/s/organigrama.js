// Organigrama: quién es quién en el equipo. Lee las tarjetas de persona (atributos data-*) de la página publicada.
// Inventario de funciones que cumple: inventario/15_organigrama.md
import { h, ico, num, filtra, EMPRESA } from '../util.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, hayFiltro } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, datos, ficha as ventana, fechaCorta, plural, abre } from '../comun.js';

export const estilos = true;
const T = 'org';
const APPLUS = EMPRESA.split(' · ')[0];
const AREAS = ['ECOPETROL', 'ESTACIONES', 'EXTERIORES', 'MATERIALES', 'TRANSVERSAL', 'IDA'];
const ICO_AREA = { ECOPETROL: 'escudo', ESTACIONES: 'rayo', EXTERIORES: 'ruta', MATERIALES: 'caja', TRANSVERSAL: 'calendario', IDA: 'llave' };
const MESN = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };

// --- Texto: los datos vienen en mayúsculas y casi sin tildes --------------------------
const limpio = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const ENT = { amp: '&', quot: '"', lt: '<', gt: '>', nbsp: ' ', times: '×' };
const decod = s => String(s).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&([a-z]+);/g, (m, n) => ENT[n] ?? m);
const plano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const SIGLAS = new Set(['hse', 'kpi', 'ida', 'atip', 't1a', 'ecp', 'log', 'tec', 'exp', 'qa', 'qc', 'cse']);
const TILDES = { planeacion: 'planeación', certificacion: 'certificación', instrumentacion: 'instrumentación', perforacion: 'perforación', incorporacion: 'incorporación', coordinacion: 'coordinación', gestion: 'gestión',
  garantias: 'garantías', logistico: 'logístico', logistica: 'logística', tecnico: 'técnico', tecnicos: 'técnicos', mecanico: 'mecánico', mecanica: 'mecánica', estatico: 'estático', estatica: 'estática',
  electrico: 'eléctrico', electricos: 'eléctricos', lider: 'líder', 'caño': 'Caño', sur: 'Sur', ecopetrol: 'Ecopetrol' };
const frase = s => { const r = limpio(s).toLowerCase().split(' ').map(w => SIGLAS.has(w) ? w.toUpperCase() : TILDES[w] || w).join(' '); return r ? r[0].toUpperCase() + r.slice(1) : ''; };
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
const nombrePropio = s => limpio(s).toLowerCase().split(' ').map((w, i) => i && PARTICULAS.has(w) ? w : w.replace(/(^|[-'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())).join(' ');
const iniciales = s => limpio(s).split(' ').filter(w => !PARTICULAS.has(w.toLowerCase())).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
const cuantas = n => plural(n, 'persona', 'personas');

// --- Datos ------------------------------------------------------------------------
// Cada persona está escrita como tarjeta en las dos vistas de la página: se lee una vez y se cuenta una vez.
export async function cargar({ texto: leer, tablero }) {
  const t = await leer(tablero.href), plana = t.indexOf('id="flatView"'), fin = plana < 0 ? t.length : plana;
  const equiposEn = [...t.matchAll(/<div class="tname">([^<]*)</g)].filter(m => m.index < fin).map(m => ({ i: m.index, v: frase(limpio(decod(m[1])).replace(/^equipo\s+/i, '')) }));
  const jefeDe = t.indexOf('class="ecp-head"'), jefeA = t.indexOf('class="ecp-leaders-label"');
  const reTarjeta = /<div class="(m?card)" data-area="/g, reFoto = /data:image\/(?:jpe?g|png|webp|gif);base64,[A-Za-z0-9+/=]+/y;
  const personas = [], porClave = new Map();
  let m;
  while ((m = reTarjeta.exec(t))) {
    const ini = m.index, f = t.indexOf('data-foto="', ini), conFoto = f > ini && f - ini < 3000, cab = t.slice(ini, conFoto ? f : t.indexOf('>', ini) + 1 || ini + 3000);
    const a = k => { const x = cab.match(new RegExp(`\\sdata-${k}="([^"]*)"`)); return x ? limpio(decod(x[1])) : ''; };
    const nombre = a('nombre');
    if (!nombre) continue;
    // Solo vale la foto de verdad; quien no tiene lleva sus iniciales.
    let foto = '';
    if (conFoto) { reFoto.lastIndex = f + 11; const x = reFoto.exec(t); if (x) foto = x[0]; }
    const clave = `${nombre}|${a('cc')}`, ya = porClave.get(clave);
    if (ya) { if (!ya.foto && foto) ya.foto = foto; continue; }
    const area = plano(a('area')), espec = a('espec'), arbol = ini < fin, mini = m[1] === 'mcard';
    const equipo = mini && arbol ? (equiposEn.filter(e => e.i < ini).pop() || { v: '' }).v : '';
    const nivel = area === 'ECOPETROL' ? (jefeDe >= 0 && ini > jefeDe && (jefeA < 0 || ini < jefeA) ? 'jefe' : 'lider') : (!mini && arbol) || plano(espec) === 'COORDINADOR' ? 'coord' : 'equipo';
    const turno = a('turno').replace(/^-$/, ''), ruta = a('ruta').replace(/^-$/, ''), cc = a('cc');
    const p = { i: personas.length, nombre, nom: nombrePropio(nombre), ini: iniciales(nombre), cargo: a('cargo'), car: frase(a('cargo')), espec, esp: frase(espec), area, ar: frase(area),
      extra: a('extra-areas').split(',').map(x => plano(x.trim())).filter(Boolean), turno, ruta: area === 'ECOPETROL' && plano(ruta) === 'ECOPETROL' ? '' : ruta, foto, nivel, equipo };
    p.grupo = nivel === 'equipo' ? equipo || 'Sin equipo' : nivel === 'coord' ? 'Coordinación ATIP' : 'Ecopetrol';
    porClave.set(clave, p); personas.push(p);
  }
  if (!personas.length) throw new Error('No se encontraron personas en la página');
  const subs = {};
  for (const x of t.matchAll(/<div class="lbl">([^<]*)<\/div><div class="val"[^>]*>[^<]*<\/div><div class="sub">([^<]*)<\/div>/g)) subs[plano(limpio(decod(x[1])))] = limpio(decod(x[2]));
  const areas = [...AREAS.filter(k => personas.some(p => p.area === k)), ...new Set(personas.map(p => p.area).filter(k => !AREAS.includes(k)))].map(k => ({ k, nombre: frase(k), sub: subs[k] || '' }));
  const grupos = [...(personas.some(p => p.grupo === 'Ecopetrol') ? ['Ecopetrol'] : []), ...(personas.some(p => p.nivel === 'coord') ? ['Coordinación ATIP'] : []), ...new Set(personas.filter(p => p.nivel === 'equipo').map(p => p.grupo))];
  const mc = t.match(/corte\s+(\d{1,2})\s+de\s+([a-zñ]+)\s+de\s+(\d{4})/i), mg = t.match(/Generado\s+(\d{2})-(\d{2})-(\d{4})/), ms = t.match(/<div class="hero">[\s\S]{0,4000}?<div class="sub">([^<]*)</), mi = t.match(/<div class="tree-int">(?:<span[^>]*>[^<]*<\/span>)?([^<]*)</);
  return { personas, areas, grupos,
    corte: mc && MESN[mc[2].toLowerCase()] ? `${mc[3]}-${String(MESN[mc[2].toLowerCase()]).padStart(2, '0')}-${mc[1].padStart(2, '0')}` : '', generado: mg ? `${mg[3]}-${mg[2]}-${mg[1]}` : '',
    proyecto: ms ? limpio(decod(ms[1])).split(' · ')[0] : '', integrador: mi ? frase(decod(mi[1])) : '' };
}

// La fecha de corte va una sola vez; la de generación de la página, en su etiqueta.
export const cabecera = c => `${c.D.proyecto ? `<span class="eti">${ico('equipo')}${h(c.D.proyecto)}</span>` : ''}${c.D.corte ? `<span class="eti"${c.D.generado ? ` data-tip="Página generada el ${h(fechaCorta(c.D.generado))}"` : ''}>${ico('reloj')}Corte ${h(fechaCorta(c.D.corte))}</span>` : ''}`;

// --- Tabla y filtros ---------------------------------------------------------------
const nombreArea = (D, k) => (D.areas.find(a => a.k === k) || { nombre: frase(k) }).nombre;
const TURNOS = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true });
function def(c) {
  const D = c.D, P = D.personas, de = (k, texto = x => x) => [...new Set(P.map(p => p[k]).filter(Boolean))].sort(TURNOS).map(v => [v, texto(v)]);
  return {
    id: T, cosa: 'personas', titulo: 'Personas', icono: 'lista', filas: P, por: 25, sinBarra: true, orden: ['nom', 1],
    cols: [
      { k: 'nom', t: 'Persona', val: p => p.nom, html: p => `<span class="org-c">${avatar(p)}<button class="enl-f" ${abre(p.i)}>${h(p.nom)}</button></span>` },
      { k: 'esp', t: 'Especialidad y cargo', clase: 'ancha', val: p => `${p.esp} ${p.car}`, html: p => `${h(p.esp) || '—'}${p.car && p.car !== p.esp ? `<small class="bl">${h(p.car)}</small>` : ''}` },
      { k: 'ar', t: 'Área', clase: 'ancha', val: p => p.ar, html: p => `${h(p.ar)}${p.extra.length ? `<small class="bl">también ${h(p.extra.map(k => nombreArea(D, k)).join(', '))}</small>` : ''}` },
      { k: 'grupo', t: 'Equipo', val: p => p.grupo, html: p => h(p.grupo) },
      { k: 'turno', t: 'Turno', val: p => p.turno, html: p => p.turno ? `Turno ${h(p.turno)}` : '—' },
      { k: 'ruta', t: 'Ruta', val: p => p.ruta, html: p => h(p.ruta) || '—' },
    ],
    filtros: [
      // Quien atiende varias áreas (Ecopetrol) aparece en cada una de ellas.
      { k: 'area', t: 'Área', ops: D.areas.map(a => [a.k, a.nombre]), test: (p, x) => p.area === x || p.extra.includes(x) },
      { k: 'grupo', t: 'Equipo', ops: D.grupos.map(g => [g, g]), test: (p, x) => p.grupo === x },
      { k: 'car', t: 'Cargo', ops: de('car'), test: (p, x) => p.car === x },
      { k: 'turno', t: 'Turno', ops: de('turno', v => `Turno ${v}`), test: (p, x) => p.turno === x },
    ],
    // La búsqueda de tabla.js ignora tildes y mayúsculas.
    busca: p => p._b || (p._b = [p.nombre, p.espec, p.esp, p.cargo, p.car, p.area, p.grupo, p.ruta].join(' ')),
    fila: p => `class="clic" ${abre(p.i)}`,
    vacio: 'Ninguna persona con este filtro',
  };
}

// --- Piezas ---------------------------------------------------------------------
// Foto pequeña y redonda; debajo, las iniciales, que se ven mientras llega la foto o si no hay.
// En la pantalla la imagen se pone después de pintar (ver `despues`): así el HTML no carga con megas de fotos en cada repintado.
const avatar = (p, clase = '') => `<span class="org-a ${clase}">${h(p.ini)}${p.foto || p.mini ? `<img data-f="${p.i}" alt="" loading="lazy" decoding="async"${p.mini ? ` src="${h(p.mini)}"` : ''}>` : ''}</span>`;
function persona(p, { sub, clase = '', turno = false } = {}) {
  return `<button class="org-p ${clase}" ${abre(p.i)} data-tip="${h([p.esp, p.car, p.ar, turno && p.ruta ? `ruta ${p.ruta}` : ''].filter(Boolean).join(' · '))}">${avatar(p)}<span class="org-n"><b>${h(p.nom)}</b><small>${h(sub ?? `${p.esp} · ${p.ar}`)}</small></span>${turno && p.turno ? `<span class="ins">Turno ${h(p.turno)}</span>` : ''}</button>`;
}
const cuenta = (n, total) => `<span class="eti">${n === total ? cuantas(n) : `${num(n)} de ${cuantas(total)}`}</span>`;
const vacio = `<section class="card c12">${nada('Ninguna persona con este filtro')}</section>`;

// Jerarquía: cliente, coordinación y equipos por especialidad.
function organigrama(D, ve) {
  const P = D.personas, de = (...niveles) => P.filter(p => niveles.includes(p.nivel)), vis = ps => ps.filter(p => ve.has(p));
  const ecp = de('jefe', 'lider'), coord = de('coord'), hayE = vis(ecp).length > 0, hayC = vis(coord).length > 0, ancho = hayE && hayC ? 'c6' : 'c12';
  const equipos = D.grupos.map(g => [g, P.filter(p => p.nivel === 'equipo' && p.grupo === g)]).filter(([, ps]) => vis(ps).length);
  if (!hayE && !hayC && !equipos.length) return vacio;
  return `
    ${hayE ? tarjeta({ ancho, titulo: 'Cliente · Ecopetrol', icono: 'escudo', extra: cuenta(vis(ecp).length, ecp.length), cuerpo: `<div class="org-g">${vis(ecp).map(p => persona(p, { sub: `${p.esp} · ${p.car === p.esp ? p.ar : p.car}`, clase: p.nivel === 'jefe' ? 'cabeza' : '' })).join('')}</div>` }) : ''}
    ${hayC ? tarjeta({ ancho, titulo: 'Coordinación ATIP', icono: 'equipo', extra: `${D.integrador ? `<span class="eti">${h(D.integrador)}</span>` : ''}${cuenta(vis(coord).length, coord.length)}`, cuerpo: `<div class="org-g">${vis(coord).map(p => persona(p)).join('')}</div>` }) : ''}
    ${equipos.length ? `<div class="c12 org-eq">${equipos.map(([g, ps]) => `<section class="card"><header class="cab-c"><h2>${h(g)}</h2>${cuenta(vis(ps).length, ps.length)}</header><div class="org-l">${vis(ps).map(p => persona(p)).join('')}</div></section>`).join('')}</div>` : ''}`;
}

// Una tarjeta por área, con Ecopetrol incluido; primero quien coordina.
function porArea(D, ve) {
  const orden = { jefe: 0, coord: 0, lider: 1, equipo: 2 };
  return D.areas.map(a => {
    const todos = D.personas.filter(p => p.area === a.k), ps = todos.filter(p => ve.has(p)).sort((x, y) => orden[x.nivel] - orden[y.nivel] || x.i - y.i);
    return ps.length ? tarjeta({ ancho: 'c12', titulo: a.nombre, icono: ICO_AREA[a.k] || 'equipo', extra: `${a.sub ? `<span class="eti">${h(a.sub)}</span>` : ''}${cuenta(ps.length, todos.length)}`,
      cuerpo: `<div class="org-g ancha">${ps.map(p => persona(p, { sub: p.car === p.esp ? p.esp : `${p.esp} · ${p.car}`, turno: true, clase: orden[p.nivel] ? '' : 'cabeza' })).join('')}</div>` }) : '';
  }).join('') || vacio;
}

export function vista(c) {
  const D = c.D, P = D.personas, d = def(c), f = estadoTabla(c.v, T).f, x = filtrar(c.v, d), sinArea = filtrar(c.v, d, ['area']), tab = c.e.tab || 'org', ve = new Set(x);
  const ecp = x.filter(p => p.area === 'ECOPETROL').length;
  return `${pestanas('tab', tab, [['org', 'Organigrama'], ['area', 'Por área'], ['lista', 'Lista']])}
  ${barraFiltros(c.v, d)}
  <div class="bento">
    <div class="c12 mosaico org-cifras">
      ${cifra({ titulo: 'Integrantes', icono: 'equipo', valor: num(x.length), sufijo: x.length === P.length ? '' : `de ${num(P.length)}`, attr: hayFiltro(c.v, T) ? `data-a="tlim" data-t="${T}"` : '', tip: hayFiltro(c.v, T) ? 'Quitar filtros' : '',
        pie: `<span><b>${num(x.length - ecp)}</b> ${h(APPLUS)}</span><span><b>${num(ecp)}</b> Ecopetrol</span>` })}
      ${D.areas.map(a => { const propios = sinArea.filter(p => p.area === a.k), n = propios.length, mas = sinArea.filter(p => p.area !== a.k && p.extra.includes(a.k)).length, co = propios.filter(p => p.nivel === 'coord').length;
        return cifra({ titulo: a.nombre, icono: ICO_AREA[a.k] || 'equipo', valor: num(n), sufijo: n === 1 ? 'persona' : 'personas', sel: f.area === a.k, attr: filtra(T, 'area', a.k), pie: a.sub ? `<span>${h(a.sub)}</span>` : '',
          tip: [a.sub, co ? plural(co, 'coordinador', 'coordinadores') : '', mas ? `más ${mas} de Ecopetrol que ${mas === 1 ? 'atiende' : 'atienden'} el área` : ''].filter(Boolean).join(' · ') }); }).join('')}
    </div>
    ${tab === 'lista' ? tarjetaTabla(c.v, d) : tab === 'area' ? porArea(D, ve) : organigrama(D, ve)}
  </div>`;
}

// --- Ventana: la ficha de una persona ---------------------------------------------
export function ficha(d, c) {
  const D = c.D, p = D.personas[+d.id];
  if (!p) return '';
  const src = p.mini || (typeof document === 'undefined' ? '' : p.foto);
  return ventana({ titulo: p.nom, sub: [p.esp, p.car].filter(Boolean).join(' · '), insignias: `<span class="ins">${h(p.ar)}</span>`, cuerpo: `<div class="org-f"><span class="org-a grande">${h(p.ini)}${src ? `<img src="${h(src)}" alt="${h(p.nom)}">` : ''}</span>
    ${datos([['Cargo', h(p.car) || '—'], ['Especialidad', h(p.esp) || '—'], ['Área de trabajo', h(p.ar) || '—'], p.extra.length ? ['También atiende', h(p.extra.map(k => nombreArea(D, k)).join(', '))] : null,
      ['Equipo', h(p.grupo)], p.turno ? ['Turno', h(p.turno)] : null, p.ruta ? ['Ruta', h(p.ruta)] : null])}</div>` });
}

// --- Fotos -----------------------------------------------------------------------
// Las fotos de la página pesan hasta 2 MB cada una. Con la pantalla ya pintada, cada una se reduce una sola vez
// a una miniatura y esa es la que usan las tarjetas; si el navegador no puede reducirla, se usa la foto tal cual.
const cola = [];
let enCurso = 0;
async function miniatura(p) {
  const blob = await (await fetch(p.foto)).blob();
  if (blob.size < 40000) return URL.createObjectURL(blob);
  const bmp = await createImageBitmap(blob, { resizeWidth: 192, resizeQuality: 'medium' }), lienzo = document.createElement('canvas');
  lienzo.width = bmp.width; lienzo.height = bmp.height;
  lienzo.getContext('2d').drawImage(bmp, 0, 0);
  if (bmp.close) bmp.close();
  return URL.createObjectURL(await new Promise((ok, no) => lienzo.toBlob(b => b ? ok(b) : no(new Error('sin miniatura')), 'image/jpeg', .86)));
}
function atender() {
  while (enCurso < 3 && cola.length) {
    const p = cola.shift();
    enCurso++;
    miniatura(p).catch(() => p.foto).then(url => {
      p.mini = url; enCurso--;
      if (url !== p.foto) p.foto = '';   // la miniatura reemplaza a la foto pesada
      document.querySelectorAll(`#vista img[data-f="${p.i}"]`).forEach(img => { img.src = url; });
      atender();
    });
  }
}
export function despues(c, el) {
  el.querySelectorAll('img[data-f]:not([src])').forEach(img => {
    const p = c.D.personas[+img.dataset.f];
    if (p && p.foto && !p.pedida) { p.pedida = true; cola.push(p); }
  });
  atender();
}
