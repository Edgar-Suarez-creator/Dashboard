// Inicio: todos los tableros con su fase, su corte y sus indicadores. Sale de la portada publicada (index.html).
import { h, ico, num, mu } from '../util.js';
import { partida, minicols } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, opciones, estadoTabla } from '../tabla.js';
import { cifra, fechaCorta, plural, diasEntre } from '../comun.js';
import { porHref, tableroDe } from '../secciones.js';
import { texto, constante } from '../datos.js';

// Dos tarjetas de la portada traen cifras que no son las de su tablero: Estaciones promedia solo los aliados con resumen oficial
// (6 de 8) y la de Panorama se escribió a mano y nadie la renueva. Aquí se calculan con el tablero; si no abre, queda lo publicado.
const PROPIAS = {
  estaciones: D => {
    const S = D.aliados.map(a => D.A[a]), pct = k => num(S.reduce((t, s) => t + s[k], 0) / S.length * 100, 1);
    return { con: /^Ejec/i, por: [`Ejec ${pct('ej')} % · Prog ${pct('pg')} %`] };
  },
  panorama: D => ({
    con: /entradas? de taladro|en riesgo|sin ODS/i, corte: D.meta.hoy,
    por: [plural(D.kpi.entradas, 'entrada de taladro', 'entradas de taladro'), `${plural(D.kpi.rojo, 'clúster', 'clústeres')} en riesgo`, `${plural(D.kpi.at_sin, 'asistencia', 'asistencias')} sin ODS`],
  }),
};
async function corregir(P, clave) {
  try {
    const t = P.tableros.find(x => (porHref(x.href) || {}).clave === clave);
    if (!t) return;
    const M = await import(`./${clave}.js`), r = PROPIAS[clave](await M.cargar({ texto, constante, P, tablero: tableroDe(clave) })), i = t.indicadores.findIndex(x => r.con.test(x));
    t.indicadores = t.indicadores.filter(x => !r.con.test(x));
    t.indicadores.splice(Math.max(i, 0), 0, ...r.por);
    if (r.corte > t.corte) t.corte = r.corte;
    if (r.corte > t.actualizado) t.actualizado = r.corte;
  } catch (e) { console.warn(`Portada: ${clave} queda como está publicado:`, e.message); }
}
let hecho = null;
export const alDia = P => hecho || (hecho = Promise.all(Object.keys(PROPIAS).map(k => corregir(P, k))).then(() => P));
export const cargar = ({ P }) => alDia(P);
export const cabecera = c => `<span class="eti">${ico('reloj')}Publicado el ${h(fechaCorta(c.D.publicado))}</span>`;

const hoy = (t, P) => !!t.actualizado && t.actualizado === P.publicado;
const edad = (t, P) => t.corte ? diasEntre(t.corte, P.publicado) : null;

function def(c) {
  const P = c.D, filas = P.tableros;
  return {
    id: 'inicio', cosa: 'tableros', titulo: 'Tableros', icono: 'lista', filas, por: 25, sinBarra: true, orden: ['fase', 1],
    cols: [
      { k: 'nombre', t: 'Tablero', clase: 'ancha', val: t => t.nombre, html: t => `<button class="enl-f" data-a="abrir" data-href="${h(t.href)}">${h(t.nombre)}</button>${t.ambito ? `<small class="bl">${h(t.ambito)}</small>` : ''}` },
      { k: 'fase', t: 'Fase', val: t => t.orden, html: t => h(t.fase) },
      { k: 'corte', t: 'Corte', val: t => t.corte, html: t => t.corte ? `${h(fechaCorta(t.corte))}<small class="bl">hace ${plural(edad(t, P), 'día', 'días')}</small>` : '—' },
      { k: 'actualizado', t: 'Actualizado', val: t => t.actualizado, html: t => !t.actualizado ? '—' : hoy(t, P) ? `<span class="ins e-ELEGIBLE">${ico('ok')}Hoy</span>` : h(fechaCorta(t.actualizado)) },
      { k: 'indicadores', t: 'Indicadores', html: t => `<span class="fichas">${t.indicadores.map(i => `<span class="ins">${h(i)}</span>`).join('') || '—'}</span>` },
    ],
    filtros: [{ k: 'fase', t: 'Fase', ops: opciones(filas, t => t.fase), test: (t, x) => t.fase === x }],
    chips: [{ k: 'hoy', t: 'Actualizados hoy', test: t => hoy(t, P) }],
    busca: t => `${t.nombre} ${t.fase} ${t.ambito} ${t.descripcion} ${t.indicadores.join(' ')}`,
    fila: t => `class="clic" data-a="abrir" data-href="${h(t.href)}"`,
  };
}

export function vista(c) {
  const P = c.D, d = def(c), f = estadoTabla(c.v, 'inicio').f, x = filtrar(c.v, d), sinHoy = filtrar(c.v, d, ['hoy']);
  const fases = [...new Set(P.tableros.map(t => t.fase))], hoyN = sinHoy.filter(t => hoy(t, P)).length;
  // Las cifras que la portada trae de otros tableros llevan a ese tablero.
  const destino = n => { const t = /preserv/i.test(n) ? 'Dashboard_Preservaci%C3%B3n/Ejecutable/Dashboard_Preservacion.html' : /inventar/i.test(n) ? 'Inventarios/Ejecutable/Dashboard_Inventarios.html' : ''; return t && porHref(t) ? `data-a="abrir" data-href="${t}"` : ''; };
  const otras = P.cifras.filter(k => !/dashboards|actualizados/i.test(k.nombre)).slice(0, 2);
  const frase = s => s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : '';
  return `${barraFiltros(c.v, d)}
  <div class="bento">
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Tableros', icono: 'resumen', valor: num(x.length), sufijo: x.length === P.tableros.length ? '' : `de ${P.tableros.length}`,
        grafico: minicols(fases.map(n => ({ valor: x.filter(t => t.fase === n).length, tip: `${n}: ${x.filter(t => t.fase === n).length}` }))), pie: `<span>${plural(fases.length, 'fase', 'fases')}</span>` })}
      ${cifra({ titulo: 'Actualizados hoy', icono: 'reloj', valor: num(hoyN), sufijo: `de ${sinHoy.length}`, sel: !!f.hoy, attr: 'data-a="tch" data-t="inicio" data-k="hoy"',
        grafico: partida([{ valor: hoyN, clase: 'on', tip: `Hoy: ${hoyN}` }, { valor: sinHoy.length - hoyN, clase: 'gris', tip: `Antes: ${sinHoy.length - hoyN}` }]), pie: `${mu('on', 'Hoy')}${mu('gris', 'Antes')}` })}
      ${otras.map(k => cifra({ titulo: frase(k.nombre), icono: /inventar/i.test(k.nombre) ? 'caja' : 'escudo', valor: h(k.valor), pie: `<span>${h(k.nota)}</span>`, attr: destino(k.nombre) })).join('')}
    </div>
    ${tarjetaTabla(c.v, d)}
  </div>`;
}
