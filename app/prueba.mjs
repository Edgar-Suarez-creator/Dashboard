// Prueba de un tablero sin navegador: carga sus datos del disco, lo pinta y recorre sus pestañas, filtros y fichas.
// Uso, desde la raíz del repositorio:  node app/prueba.mjs garantias
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { constante } from './datos.js';
import { tableroDe } from './secciones.js';
import { estadoTabla } from './tabla.js';

const clave = process.argv[2], raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!clave) { console.error('Falta la clave del tablero'); process.exit(2); }
const texto = async r => fs.readFileSync(path.join(raiz, decodeURIComponent(r)), 'utf8');
const M = await import(`./s/${clave}.js`);
const D = await M.cargar({ texto, constante, json: async r => JSON.parse(await texto(r)), P: null, tablero: tableroDe(clave) });
const S = { ver: { t: {}, s: {} } };
const ctx = () => ({ S, clave, D, P: null, v: S.ver, e: S.ver.s[clave] || (S.ver.s[clave] = {}), tabla, pintar() {}, dialogo() {}, cerrar() {}, aviso() {}, ir() {}, preguntar() {} });
function tabla(id, cambios) { const e = estadoTabla(S.ver, id); S.ver = { ...S.ver, t: { ...S.ver.t, [id]: { ...e, pag: 0, ...(typeof cambios === 'function' ? cambios(e) : cambios) } } }; }
let avisos = 0, pintadas = 0;
const revisar = (html, donde) => { pintadas++; for (const mal of ['undefined', 'NaN', '[object Object]', 'null</']) if (String(html).includes(mal)) { avisos++; const i = html.indexOf(mal); console.log(`  ⚠ «${mal}» en ${donde}: …${html.slice(Math.max(0, i - 90), i + 40).replace(/\s+/g, ' ')}…`); } return html; };
const pintar = donde => revisar((M.cabecera ? M.cabecera(ctx()) : '') + M.vista(ctx()), donde);
const attrs = (html, a) => [...html.matchAll(new RegExp(`data-a="${a}"([^>]*)>`, 'g'))].map(m => Object.fromEntries([...m[1].matchAll(/data-([\w-]+)="([^"]*)"/g)].map(x => [x[1], x[2].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')])));
const unicos = (xs, de) => [...new Map(xs.map(x => [de(x), x])).values()];

let html = pintar('inicio');
console.log(`${clave}: ${html.length} caracteres · ${(html.match(/<section class="card/g) || []).length} tarjetas · ${(html.match(/<table/g) || []).length} tablas`);
// Estado propio: cada pestaña, modo o selector (data-a="pon")
const vistos = new Set();
for (let ronda = 0; ronda < 3; ronda++) for (const p of unicos(attrs(html, 'pon'), p => p.k + '=' + p.val)) {
  if (vistos.has(p.k + '=' + p.val)) continue; vistos.add(p.k + '=' + p.val);
  ctx().e[p.k] = p.val; html = pintar(`${p.k}=${p.val}`);
  // Filtros por clic de esta pantalla (data-a="tfil"): se pone y se quita cada uno
  for (const f of unicos(attrs(html, 'tfil'), f => f.t + f.k).slice(0, 12)) { tabla(f.t, e => ({ f: { ...e.f, [f.k]: f.val } })); pintar(`${p.k}=${p.val} + ${f.k}=${f.val}`); tabla(f.t, e => ({ f: { ...e.f, [f.k]: '' } })); }
  for (const f of unicos(attrs(html, 'tch'), f => f.t + f.k)) { tabla(f.t, e => ({ f: { ...e.f, [f.k]: true } })); pintar(`${p.k}=${p.val} + ${f.k}`); tabla(f.t, e => ({ f: { ...e.f, [f.k]: '' } })); }
}
console.log(`  estado propio probado: ${[...vistos].join(', ') || '(ninguno)'}`);
// Fichas
let fichas = 0;
if (M.ficha) for (const f of unicos(attrs(html + pintar('fichas'), 'ficha'), f => (f.tipo || '') + (f.tipo ? f.id : '')).concat(attrs(html, 'ficha').slice(0, 6))) { const r = M.ficha(f, ctx()); if (r) { revisar(r.html || r, `ficha ${f.tipo || ''} ${f.id}`); fichas++; } }
// Búsqueda en cada tabla
for (const id of Object.keys(S.ver.res || {})) { tabla(id, { q: 'a' }); pintar(`búsqueda en ${id}`); tabla(id, { q: 'zzzzqq' }); pintar(`búsqueda vacía en ${id}`); tabla(id, { q: '' }); }
console.log(`  ${pintadas} pantallas pintadas · ${fichas} fichas · ${avisos} avisos`);
process.exit(avisos ? 1 : 0);
