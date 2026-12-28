// Asistente · Estaciones: avance programado y ejecutado de los aliados, actividades con atraso, lo que vence, ruta crítica e hitos.
// Las cifras salen de s/estaciones.js. Inventario: inventario/05_timeline_estaciones.md
import { num } from '../../util.js';
import { fechaCorta, diasEntre, masDias, plural } from '../../comun.js';
import { PARADA, EST, media } from '../../s/estaciones.js';
import { nor, conocida, umbral, cumpleU, DATO_DE, PASO, enPantalla, deTaladro, PIDE, periodo, area, arma, lst, filtrosDe, hoyDe, enDias } from './ruta.js';

const TAB = 'Estaciones';
const ir = (e, tabla, ficha) => ({ sec: 'planeacion', tab: 'estaciones', e: { tab: 'resumen', ...e }, ...(tabla ? { tabla: { id: 'est', ...tabla }, foco: tabla.foco !== false } : {}), ...(ficha ? { ficha } : {}) });
const irAl = s => ir({}, null, { id: s.al, tipo: 'aliado' }), irAct = a => ir({}, null, { id: String(a.i), tipo: '' }), irF = (f, q = '', x = {}) => ir({}, { q, f, ...x });
const R = (D, x) => arma({ tablero: TAB, corte: D.corte, ...x });
const p1 = v => `${num((v || 0) * 100, 1)} %`, p0 = v => `${num(Math.round((v || 0) * 100))} %`, pp = d => `${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d), 1)} puntos`;
const uno = v => Math.round((v || 0) * 1000) / 10;
const bajo = s => EST[s.est].toLowerCase();
const despues = a => a.est !== 'comp' && a.pronostico && a.fin ? diasEntre(a.fin, a.pronostico) : 0;
const contexto = a => `${a.al}${a.mad ? ` · ${a.mad.descripcion}` : ''}`;
const abierta = a => (a.pctEjec || 0) < .995;
const linea = a => ({ t: a.descripcion, d: p0(a.pctEjec), s: `${contexto(a)} · ${a.hito ? `hito ${fechaCorta(a.fin)}` : `${fechaCorta(a.comienzo)} → ${fechaCorta(a.fin)}`} · programado ${p0(a.pctProg)}${despues(a) > 0 ? ` · pronóstico ${fechaCorta(a.pronostico)}` : ''}` });

// Aliados nombrados en la pregunta: por el nombre («petrolabin», «gtc 010») o por el número cuando el nombre se repite.
const COMUN = new Set('andinos aliado union consorcio'.split(' '));
function aliadosEn(q, D) {
  const n = nor(q), xs = D.aliados.map(al => { const ps = nor(al).trim().split(' '); return { al, let: ps.filter(p => /[a-z]{3}/.test(p)), num: ps.filter(p => /^\d+$/.test(p)) }; });
  const van = xs.filter(x => x.let.some(p => n.includes(` ${p} `) && (!COMUN.has(p) || x.let.length === 1)) || (x.let.includes('andinos') && /\bpyc|andinos\b/.test(n)));
  // Con varios del mismo nombre gana el que además trae su número.
  const conNum = van.filter(x => x.num.some(k => new RegExp(` 0*${+k} `).test(n)));
  const pos = x => Math.min(...x.let.map(p => n.indexOf(` ${p} `)).filter(i => i >= 0), 999);
  const fin = van.filter(x => !conNum.length || conNum.includes(x) || !conNum.some(y => y.let[0] === x.let[0]));
  return fin.sort((a, b) => pos(a) - pos(b)).map(x => D.A[x.al]);
}
// Un aliado que no existe: «el aliado Montajes del Llano». Se dice, en vez de responder por todos.
const NO_NOMBRE = /^(?:mas|menos|que|con|sin|de|del|a|en|y|o|mejor|peor|critic\w*|atrasad\w*|adelantad\w*|avanzad\w*|va|van|esta|estan|tiene|tienen|es|son|para|por|principal|actual|anterior|siguiente|trabaj\w*|hace|hacen|lleva|llevan|termin\w*|entreg\w*|constru\w*|se|no|ya|sigue|cumpl\w*|responde|quien|cual|cuanto|cuando|como|frente|segun)$/;
// Solo si la pregunta habla de un aliado o de la obra: con Estaciones abierto también se pregunta por personas y empresas de otros tableros.
const DE_OBRA = /\b(aliados?|contratistas?|constructora|obras?|actividad(es)?|avances?|ejecutad\w*|programad\w*|atras(o|os|ad\w*)|ruta critica|pdt|pronostico)\b/, DE_PERSONA = /\b(personas?|gente|quien(es)?|fotos?|cargos?|campo|turnos?|descans\w*|vuelos?|viaj\w*|hotel(es)?|habitacion(es)?|reemplaz\w*|jefes?|especialidad(es)?|organigrama|schedule)\b/;
export function otroAliado(q, D, t) {
  const nq = nor(q); if (!DE_OBRA.test(nq) || DE_PERSONA.test(nq) && !/\b(aliado|contratista|constructora)\b/.test(nq) || aliadosEn(q, D).length || lugarEn(q)) return '';
  const nuevo = w => { const p = nor(w).trim(); return p && !NO_NOMBRE.test(p) && !SIN.has(p) && (!conocida(p) || /^(?:hitachi|schneider|slacol)$/.test(p)); };
  const m = String(q).match(/(?<!\b(?:qu[eé]|cu[aá]l|cu[aá]les|cada|alg[uú]n|por|un|otro|los|todos|cu[aá]ntos)\s)\b(?:aliado|contratista|constructora|empresa)\s+(?:llamad[oa]\s+)?([^?¿!.,;]+)/i) || (enPantalla(t || {}, 'estaciones') || DE_EST.test(nor(q))) && !actsEn(q, D).max && String(q).match(/(?:va|van|de|lleva|termina|vence|para)\s+(?:el\s+|la\s+)?([A-ZÁÉÍÓÚÑ][\wÁ-ú&-]{3,}(?:\s+(?:[A-ZÁÉÍÓÚÑ&][\wÁ-ú&.-]*|del?|la|y|\d+))*)/);
  if (!m) return '';
  const ws = m[1].trim().split(/\s+/); if (!nuevo(ws[0])) return '';
  const r = [ws[0]]; for (const w of ws.slice(1, 5)) { if (nuevo(w) || /^(?:del?|la|el|los|y|\d+)$/i.test(w)) r.push(w); else break; }
  while (/^(?:del?|la|el|los|y)$/i.test(r.at(-1))) r.pop();
  return r.join(' ');
}
// Obras y lugares que la gente nombra en vez del aliado: se buscan en el alcance y en las actividades.
const LUGARES = [[/\b(centauros|ep ?1)\b/, 'Centauros', /\bcentauros\b|\bep ?1\b/], [/\b(pad ?3)\b/, 'PAD 3', /\bpad ?0*3\b/], [/\b(pad ?2|pad mito ?2)\b/, 'PAD 2', /\bpad ?0*2\b|\bpad mito ?2\b/], [/\b(campamento|mito ?1|mito)\b/, 'Campamento', /\bcampamento\b/], [/\bparada de planta\b/, 'Parada de planta', /\bparada\b/], [/\btroncales\b/, 'Troncales', /\btroncal/]];
const lugarEn = q => LUGARES.find(([re]) => re.test(nor(q)));
const deLugar = (D, L) => D.aliados.map(al => D.A[al]).map(s => ({ s, esc: L[2].test(nor(s.desc)), acts: s.acts.filter(a => L[2].test(nor(a.descripcion))) })).filter(x => x.esc || x.acts.length);

// Actividades por nombre parcial: las que comparten más palabras con la pregunta.
const SIN = new Set('actividad actividades estacion estaciones cual cuales como cuando donde esta estan este para por que con del las los una uno sus tiene tienen hay avance avanza ejecutado ejecutada ejecucion programado programada estado fecha fin comienzo inicio inicia empieza termina terminan terminar pronostico atraso atrasada atrasadas atrasado critica ruta vence vencen dias proximos proximas buscar busque muestre muestreme dame lista listado completa completas completada completadas terminada terminadas pendiente pendientes progreso curso vigente vigentes cerradas mas mayor menor menos peor mejor va van cuanto cuantas cuantos lleva llevan aliado aliados linea tiempo tablero nivel segun entre'.split(' '));
function actsEn(q, D, base = D.vivas) {
  const al = aliadosEn(q, D), quita = new Set(al.flatMap(s => nor(s.al).trim().split(' '))), ps = nor(q).trim().split(' ').filter(p => p.length > 2 && !SIN.has(p) && !quita.has(p) && !/^\d{1,2}$/.test(p));
  if (!ps.length) return { ps, xs: [] };
  const raizP = p => p.length > 5 ? p.replace(/(es|s)$/, '') : p, r = base.filter(a => !al.length || al.some(s => s.al === a.al)).map(a => { const t = nor(a.descripcion); return { a, n: ps.filter(p => t.includes(` ${raizP(p)}`)).length }; }).filter(x => x.n), max = Math.max(0, ...r.map(x => x.n));
  return { ps, max, xs: r.filter(x => x.n === max).map(x => x.a).sort((a, b) => a.nivel - b.nivel || a.fin.localeCompare(b.fin)) };
}
const sinOficial = D => D.aliados.map(al => D.A[al]).filter(s => !s.oficial).map(s => s.al);

const REGLAS = [
  [/\b(ruta critica|rc)\b/, () => 'La **ruta crítica** son las actividades sin holgura: si una se corre, se corre el fin del proyecto. En la línea de tiempo llevan la marca RC.'],
  [/\b(atraso|atrasad\w+|diferencia|puntos|pp)\b/, () => 'Hay **atraso** cuando lo ejecutado está más de 5 puntos por debajo de lo programado al corte; a partir de ahí cuenta como atrasada. La diferencia es ejecutado menos programado, en puntos porcentuales.'],
  [/\bpronostico\b/, () => 'El **pronóstico** es la fecha en la que el aliado espera terminar con el ritmo actual; el fin del plan es la comprometida.'],
  [/\bavance\b/, D => `El **avance** de cada aliado es el oficial de su PDT.${sinOficial(D).length ? ` ${lst(sinOficial(D))} no ${sinOficial(D).length === 1 ? 'lo trae' : 'lo traen'}: el suyo sale de sus actividades madre, ponderadas por duración.` : ''} El general es el promedio simple de los ${num(D.aliados.length)} aliados.`],
  [/\b(pdt|madre|madres|nivel|niveles|hito|hitos)\b/, () => 'El **PDT** es el plan de trabajo del aliado. Las actividades **madre** agrupan a las demás; las de **último nivel** son las que se ejecutan, y un **hito** es una fecha sin duración.'],
  [/\b(estado|estados|colores?|completa|pendiente|progreso)\b/, () => 'Una actividad está **completa** con 99,5 % o más, **con atraso** si va más de 5 puntos por debajo de lo programado, **en progreso** si ya empezó y **pendiente** si no.'],
];
const DE_EST = /\b(estacion|estaciones|aliados?|pdt|contratistas?)\b/;

const ESPECIALES = [
  { id: 'no-existe',
    puntaje: (q, t) => otroAliado(q, t.D, t) ? 2.4 : 0,
    responde: (q, t) => { const D = t.D; return R(D, { t: `No tengo un aliado **${otroAliado(q, D, t)}** en Estaciones.`, sinDatos: true, mas: [`Los ${num(D.aliados.length)} aliados son ${lst(D.aliados)}.`], destino: { ...ir({}), tabla: { id: 'est-al' }, foco: true }, sugerencias: [`¿Cómo va ${D.aliados[0]}?`, '¿Cómo van las estaciones?'] }); } },
  { id: 'lista-aliados',   // quiénes son, sin pedir ninguna medida
    puntaje: q => { const n = nor(q); return /\b(aliados|contratistas)\b/.test(n) && /\b(cuales|quienes|cuantos|que|nombres?|lista|liste|listado|dame|muestre\w*)\b/.test(n) && !n.replace(/\b(aliados?|contratistas|constructor\w*|empresas?|cuales|quienes|cuantos|que|nombres?|lista|liste|listado|dame|muestre\w*|son|hay|los|las|el|la|de|del|en|con|se|tiene|tienen|tenemos|estan|trabajan?|participan?|construccion|obras?|estacion(es)?|proyecto|cano|sur|este|todos|y)\b/g, '').trim() ? 1.8 : 0; },
    responde: (q, t) => { const D = t.D, S = D.aliados.map(al => D.A[al]); return R(D, { t: `**${num(S.length)}** aliados de construcción: ${lst(D.aliados)}.`, valor: S.length, filas: S.length, lista: S.map(s => ({ t: s.al, d: p1(s.ej), s: `${s.desc || 'sin alcance en el PDT'} · ${bajo(s)}` })), destino: { ...ir({}), tabla: { id: 'est-al' }, foco: true } }); } },
  { id: 'vigentes',   // lo que se cerró antes de la ventana no cuenta, salvo que se pida
    puntaje: q => { const n = nor(q); return /\bactividad(es)?\b/.test(n) && (/\bvigentes?\b/.test(n) || /\b(cerradas|cerraron|terminadas|terminaron)\b/.test(n) && /\bjulio\b/.test(n)) && !/\b(critica|atras\w*|vencen?|hitos?|pronostico)\b/.test(n) && !PIDE.explica.test(n) ? 1.8 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), al = aliadosEn(q, D), S = al.length ? al : D.aliados.map(x => D.A[x]), tot = S.reduce((s, x) => s + x.acts.length, 0), viv = S.reduce((s, x) => s + x.acts.filter(a => !a.oc).length, 0), sin = /\b(vigentes?|sin|quit\w*|exclu\w*|menos|salvo|excepto|no (cuente|incluya|tenga|se (han )?(cerr|termin)\w*|cerr\w*)|descont\w*)\b/.test(n), de = al.length ? ` de ${lst(al.map(s => s.al))}` : '';
      const md = /\bmadres?\b/.test(n), xs = S.flatMap(x => x.acts).filter(a => (sin ? !a.oc : a.oc) && (!md || !a.mad));
      return R(D, { t: sin ? `**${num(xs.length)}** actividades${md ? ' madre' : ''} vigentes${de}, sin contar las ${num(tot - viv)} cerradas antes de julio de 2026.` : `**${num(xs.length)}** actividades${de} se cerraron antes de julio de 2026; ${num(viv)} siguen vigentes.`, valor: xs.length, filas: xs.length, mas: [sin ? `De las vigentes: ${lst(Object.keys(EST).map(k => `${num(xs.filter(a => a.est === k).length)} ${{ atr: 'con atraso', prog: 'en progreso', pend: 'pendientes', comp: 'completas' }[k]}`))}.` : ''], destino: irF({ cerr: !sin, ...(al.length === 1 ? { aliado: al[0].al } : {}) }) });
    } },
  { id: 'comparar',
    puntaje: (q, t) => aliadosEn(q, t.D).length >= 2 ? (PIDE.compara.test(nor(q)) ? .96 : .75) : /\b(compar\w+|ranking)\b/.test(nor(q)) && /\baliados\b/.test(nor(q)) ? .9 : 0,
    responde: (q, t) => {
      const D = t.D, L = aliadosEn(q, D).slice(0, 4), S = L.length >= 2 ? L : D.aliados.map(al => D.A[al]), m = [...S].sort((a, b) => b.d - a.d), e = [...S].sort((a, b) => b.ej - a.ej)[0], fila = (r, de) => [r, ...S.map(de)];
      if (L.length < 2) return R(D, { t: `El aliado que va mejor frente a lo programado es **${m[0].al}** (${pp(m[0].d)}) y el que va peor, **${m.at(-1).al}** (${pp(m.at(-1).d)}).`, valor: m[0].al, filas: S.length, lista: m.map(s => ({ t: s.al, d: p1(s.ej), s: `programado ${p1(s.pg)} · ${pp(s.d)} · ${bajo(s)}` })), destino: { ...ir({}), tabla: { id: 'est-al', col: 'd', dir: -1 }, foco: true } });
      return R(D, { t: `**${e.al}** lleva más ejecutado (${p1(e.ej)}); frente a lo programado va mejor **${m[0].al}** (${pp(m[0].d)}).`, valor: e.al, filas: S.length, tabla: { cab: ['', ...S.map(s => s.al)], filas: [fila('Ejecutado', s => `**${p1(s.ej)}**`), fila('Programado', s => p1(s.pg)), fila('Diferencia', s => pp(s.d)), fila('Fin del plan', s => fechaCorta(s.fin)), fila('Pronóstico', s => fechaCorta(s.pron)), fila('Actividades', s => num(s.total)), fila('Con atraso', s => num(s.cta.atr)), fila('Ruta crítica', s => num(s.rc))] }, destino: { ...ir({}), tabla: { id: 'est-al' }, foco: true } });
    } },
  { id: 'vencen', cede: true,
    puntaje: (q, t) => { const n = nor(q), v = /\b(vencen?|vencimientos?|terminan?|acaban?|cierran?|finalizan?|empiezan?|inician?|comienzan?|hitos?|que hay|programad[oa]s?)\b/.test(n), p = periodo(q, hoyDe(t, t.D)), a = aliadosEn(q, t.D).length || lugarEn(q); return enPantalla(t, 'estaciones') && /\bhitos?\b/.test(n) && !/\b(panorama|taladros?|ruta)\b/.test(n) ? 1.9 : enPantalla(t, 'estaciones') && /\b(vencen?|vencimientos?)\b/.test(n) && p ? 1.2 : !v || /\baliados? (que |se )*(terminan?|acaban?|finalizan?|empiezan?|inician?)\b/.test(n) && !/\bactividad/.test(n) ? 0 : (DE_EST.test(n) || a) && (p || /\bhitos?\b/.test(n)) ? .96 : /\bactividades?\b/.test(n) && p ? .88 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), h0 = hoyDe(t, D), p = periodo(q, h0) || { a: h0, b: masDias(h0, 30), t: 'en los próximos 30 días' }, al = aliadosEn(q, D), L = !al.length && lugarEn(q), hito = /\bhitos?\b/.test(n), ini = /\b(empieza|empiezan|inicia|inician|comienza|comienzan)\b/.test(n), rc = /\bcritica\b/.test(n), k = ini ? 'comienzo' : 'fin';
      const xs = D.vivas.filter(a => (hito ? a.hito : a.hoja) && (hito || ini || abierta(a)) && a[k] >= p.a && a[k] <= p.b && (!al.length || al.some(s => s.al === a.al)) && (!rc || a.rc) && (!L || L[2].test(nor(a.descripcion)) || a.anc.some(m => L[2].test(nor(m.descripcion))) || L[2].test(nor(D.A[a.al].desc)))).sort((a, b) => a[k].localeCompare(b[k])), de = `${al.length ? ` de ${lst(al.map(s => s.al))}` : L ? ` de ${L[1]}` : ' de los aliados'}`, es30 = p.dias === 30 && !ini && !hito;
      return R(D, { t: xs.length ? `**${plural(xs.length, hito ? 'hito' : 'actividad', hito ? 'hitos' : 'actividades')}**${de} ${hito ? '' : ini ? (xs.length === 1 ? 'empieza ' : 'empiezan ') : (xs.length === 1 ? 'vence ' : 'vencen ')}${p.t}${rc ? ', de ruta crítica' : ''}.` : `No hay ${hito ? 'hitos' : `actividades abiertas que ${ini ? 'empiecen' : 'venzan'}`}${de} ${p.t}.`, valor: xs.length, filas: xs.length, lista: xs.map(a => ({ t: a.descripcion, d: fechaCorta(a[k]), s: `${contexto(a)} · ${p0(a.pctEjec)} ejecutado${a.est === 'atr' ? ', con atraso' : ''} · ${enDias(diasEntre(h0, a[k]))}` })),
        mas: [PARADA >= p.a && PARADA <= p.b ? `La parada de planta fue el ${fechaCorta(PARADA)}.` : ''], destino: irF({ ...(es30 ? { v30: true } : {}), ...(al.length === 1 ? { aliado: al[0].al } : {}), ...(rc ? { rc: true } : {}) }, '', { col: 'fin', dir: 1 }) });
    } },
  { id: 'atraso',
    puntaje: (q, t) => { const n = nor(q), a = /\b(atras\w+|retras\w+|demorad\w+|mas despacio|peor)\b/.test(n) && !/\b(nada|ningun\w*|sin|algo|algun\w*|menos)\b/.test(n), e = DE_EST.test(n) || aliadosEn(q, t.D).length || lugarEn(q); return PIDE.explica.test(n) || /\b(promedio|no llegan?|menos de)\b/.test(n) ? 0 : a && e ? .95 : a && /\bactividad(es)?\b/.test(n) ? .9 : /\bcorte (anterior|pasado)\b/.test(n) && e ? .96 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), u = umbral(q), al = aliadosEn(q, D), L = !al.length && lugarEn(q), ant = /\bcorte (anterior|pasado)\b/.test(n), pre = ant ? `No tengo el corte anterior de estaciones: solo está publicado el del ${D.corte}. Frente a lo programado: ` : '', soloAl = !al.length && !L && /\baliados?|contratistas?\b/.test(n) && !/\bactividad/.test(n);
      if (soloAl) { const xs = D.aliados.map(x => D.A[x]).filter(s => s.est === 'atr').sort((a, b) => a.d - b.d); return R(D, { t: `${pre}**${num(xs.length)} de ${num(D.aliados.length)}** aliados van con atraso${xs[0] ? `; el mayor es **${xs[0].al}**, ${pp(xs[0].d)}` : ''}.`, valor: xs.length, filas: xs.length, lista: xs.map(s => ({ t: s.al, d: pp(s.d), s: `ejecutado ${p1(s.ej)} · programado ${p1(s.pg)}` })), destino: { ...ir({}), tabla: { id: 'est-al', col: 'd', dir: 1 }, foco: true } }); }
      if (!al.length && !L && /\b(que|cual) (es el )?aliado\b|\baliado con mas\b|\bpor aliado\b/.test(n) && /\bactividad/.test(n)) { const c = D.aliados.map(x => ({ x, k: D.vivas.filter(a => a.hoja && a.est === 'atr' && a.al === x).length })).sort((a, b) => b.k - a.k); return R(D, { t: `**${c[0].x}** es el aliado con más actividades de último nivel con atraso: **${num(c[0].k)}**.`, valor: c[0].x, filas: c.length, lista: c.map(y => ({ t: y.x, d: num(y.k), s: `${pp(D.A[y.x].d)} en conjunto` })), destino: irF({ estado: 'atr', hoja: true, aliado: c[0].x }, '', { col: 'd', dir: 1 }) }); }
      const xs = D.vivas.filter(a => a.hoja && a.est === 'atr' && (!al.length || al.some(s => s.al === a.al)) && (!L || L[2].test(nor(a.descripcion)) || a.anc.some(m => L[2].test(nor(m.descripcion))) || L[2].test(nor(D.A[a.al].desc))) && cumpleU(u, Math.abs(a.d))).sort((a, b) => a.d - b.d), de = al.length ? ` de ${lst(al.map(s => s.al))}` : L ? ` de ${L[1]}` : '';
      const w = !ant && !u && xs[0] && /\b(cual|que)\b/.test(n) && /\b(mas|mayor|peor)\b/.test(n) && !/\b(cuantas|cuales)\b/.test(n) && xs[0], ig = w ? xs.filter(a => Math.round(a.d) === Math.round(w.d)).length : 0;
      return R(D, { t: w ? `La de mayor atraso${de} es **${w.descripcion}** (${w.al}), con **${pp(w.d)}**${ig > 1 ? `; ${num(ig)} están en ese mismo punto` : ''}. En total hay ${plural(xs.length, 'actividad', 'actividades')} de último nivel con atraso.` : `${pre}**${plural(xs.length, 'actividad', 'actividades')}** de último nivel${de} con ${u ? `${u.dice} puntos de ` : ''}atraso${xs[0] ? `; la mayor diferencia es de ${pp(xs[0].d)}` : ''}.`, valor: xs.length, filas: xs.length, lista: xs.map(a => ({ t: a.descripcion, d: pp(a.d), s: `${contexto(a)} · ejecutado ${p0(a.pctEjec)}, programado ${p0(a.pctProg)} · fin ${fechaCorta(a.fin)}` })), mas: [al.length === 1 ? `${al[0].al} en conjunto: ${p1(al[0].ej)} ejecutado, ${p1(al[0].pg)} programado (${pp(al[0].d)}).` : ''], destino: irF({ estado: 'atr', hoja: true, ...(al.length === 1 ? { aliado: al[0].al } : {}) }, '', { col: 'd', dir: 1 }) });
    } },
  { id: 'critica', cede: true, manda: true,
    puntaje: q => { const n = nor(q); return /\bruta critica\b/.test(n) && !PIDE.explica.test(n) ? .94 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), al = aliadosEn(q, D), T = D.acts.filter(a => a.rc && (!al.length || al.some(s => s.al === a.al))), ab = T.filter(abierta), todas = /\bcuant/.test(n) && !/\b(abiert\w*|siguen?|quedan?|falta\w*|pendientes?|atras\w*|vencen?|sin)\b/.test(n), atr = /\batras/.test(n), xs = (atr ? ab.filter(a => a.est === 'atr') : ab).sort((a, b) => a.fin.localeCompare(b.fin));
      const ls = todas && !xs.length ? T : xs; return R(D, { t: `${todas ? `**${num(T.length)}** actividades de ruta crítica${al.length ? ` de ${lst(al.map(s => s.al))}` : ''}; ` : ''}**${num(xs.length)}${todas ? '' : ` de ${num(T.length)}`}**${todas ? '' : ` actividades de ruta crítica${al.length ? ` de ${lst(al.map(s => s.al))}` : ''}`} ${atr ? 'van con atraso' : 'siguen abiertas'}.`, valor: todas ? T.length : xs.length, filas: ls.length, lista: ls.map(linea), destino: irF({ rc: true, ...(atr ? { estado: 'atr' } : {}), ...(al.length === 1 ? { aliado: al[0].al } : {}) }) });
    } },
  { id: 'pronostico',
    puntaje: (q, t) => { const n = nor(q); return !PIDE.explica.test(n) && /\bpronostico\b/.test(n) && /\b(despues|tarde|pasan?|posterior|supera\w*|mas alla|plan)\b/.test(n) && !/\b(taladro|ryc)\b/.test(n) ? .92 : /\bcuando (termina\w*|acaba\w*|finaliza\w*|entrega\w*)\b/.test(n) && (aliadosEn(q, t.D).length || lugarEn(q)) ? .93 : 0; },
    responde: (q, t) => {
      const D = t.D, al = aliadosEn(q, D), L = !al.length && lugarEn(q), S = al.length ? al : L ? deLugar(D, L).filter(x => x.esc).map(x => x.s) : [];
      if (S.length && /\bcuando\b/.test(nor(q))) { const s = S[0]; return R(D, { t: `**${s.al}** termina, según el plan, el **${fechaCorta(s.fin)}**${s.pron && s.pron !== s.fin ? `, y su pronóstico es el **${fechaCorta(s.pron)}** (${plural(Math.abs(diasEntre(s.fin, s.pron)), 'día', 'días')} ${s.pron > s.fin ? 'después' : 'antes'})` : ', igual que su pronóstico'}. Va en ${p1(s.ej)}.`, valor: s.fin, lista: S.slice(1).map(x => ({ t: x.al, d: fechaCorta(x.fin), s: `pronóstico ${fechaCorta(x.pron)} · ${p1(x.ej)}` })), destino: irAl(s) }); }
      const xs = D.vivas.filter(a => a.hoja && despues(a) > 0 && (!al.length || al.some(s => s.al === a.al))).sort((a, b) => despues(b) - despues(a));
      return R(D, { t: `**${plural(xs.length, 'actividad', 'actividades')}** de último nivel${al.length ? ` de ${lst(al.map(s => s.al))}` : ''} ${xs.length === 1 ? 'tiene' : 'tienen'} el pronóstico después del fin del plan.`, valor: xs.length, filas: xs.length, lista: xs.map(a => ({ t: a.descripcion, d: plural(despues(a), 'día', 'días'), s: `${contexto(a)} · plan ${fechaCorta(a.fin)}, pronóstico ${fechaCorta(a.pronostico)}` })), destino: irF({ hoja: true, ...(al.length === 1 ? { aliado: al[0].al } : {}) }, '', { col: 'pron', dir: -1 }) });
    } },
  { id: 'aliado', cede: true, manda: true,
    puntaje: (q, t) => { const n = nor(q), al = aliadosEn(q, t.D); if (al.length !== 1 || PIDE.explica.test(n)) return 0; const otra = actsEn(q, t.D); if (otra.ps.length >= 2 && otra.max === otra.ps.length) return .3; return /\bactividad(es)?\b/.test(n) && !/\bcuant/.test(n) && otra.max ? .6 : /\b(avance|como va|cuanto (lleva|va)|estado|ejecutad\w+|programad\w+|resumen|que hace|alcance|cuant[oa]s|va|ficha|falta|ya (termino|acabo|finalizo|esta))\b/.test(n) ? .93 : n.trim().split(' ').length <= 3 ? .85 : .55; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), s = aliadosEn(q, D)[0], cu = /\bcuantas\b/.test(n) && /\bactividad|pendient|complet/.test(n) ? (/\bcomplet/.test(n) ? ['comp', 'completas'] : /\bpendient/.test(n) ? ['pend', 'pendientes'] : /\bprogreso|curso/.test(n) ? ['prog', 'en progreso'] : ['', '']) : null;
      if (cu) return R(D, { t: cu[0] ? `**${s.al}** tiene **${num(s.cta[cu[0]])}** de ${num(s.total)} actividades ${cu[1]}.` : `**${s.al}** tiene **${num(s.total)}** actividades, ${plural(s.madres, 'madre', 'madres')} entre ellas.`, valor: cu[0] ? s.cta[cu[0]] : s.total, destino: irF({ aliado: s.al, ...(cu[0] ? { estado: cu[0] } : {}), cerr: true }) });
      return R(D, { t: `${/\b(ya|termino|acabo|finalizo)\b/.test(n) && /\b(termin\w*|acab\w*|finaliz\w*|list[oa])\b/.test(n) && !/\bcuando\b/.test(n) ? (s.est === 'comp' ? 'Sí. ' : 'Todavía no. ') : ''}**${s.al}** va en **${p1(s.ej)}** ejecutado, contra ${p1(s.pg)} programado (${pp(s.d)}): ${bajo(s)}.`, valor: uno(s.ej), ficha: true, seguir: false, mas: [s.desc ? `Alcance: ${s.desc}.` : 'Sin avance oficial del PDT: sale de sus actividades madre, ponderadas por duración.', `Fin del plan ${fechaCorta(s.fin)}${s.pron && s.pron !== s.fin ? `, pronóstico ${fechaCorta(s.pron)}` : ''}. ${num(s.total)} actividades: ${num(s.cta.comp)} completas, ${num(s.cta.prog)} en curso, ${num(s.cta.pend)} pendientes y ${num(s.cta.atr)} con atraso.`], destino: irAl(s), sugerencias: [`Actividades con atraso de ${s.al}`, `¿Qué vence en 30 días de ${s.al}?`] });
    } },
  { id: 'vista',   // órdenes sobre la línea de tiempo abierta
    puntaje: (q, t) => { const n = nor(q), mio = enPantalla(t, 'estaciones') || /\bestaciones\b/.test(n); return mio && !PIDE.explica.test(n) && (PASO(n) || /\b(solo|hasta|despliegue|desplegar|expand\w*|contra(er|iga)|pliegue|muestre\w*|ver)\b/.test(n) && /\b(madres?|nivel [123]|todos los niveles|todo)\b/.test(n) || /\b(oculte|ocultar|esconda|quite|muestre\w*|ver)\b.*\bcerradas\b/.test(n) || /^ (ir|vaya|lleveme|vamos|pase|vuelva) (a|al|hasta) (dia de )?hoy\b/.test(n)) ? 1.5 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), z = PASO(n), R = (D2, x) => arma({ tablero: TAB, corte: D.corte, mover: true, ...x }); if (/\bhoy\b/.test(n)) return R(D, { t: `La línea de tiempo de estaciones, en **hoy**, ${fechaCorta(D.hoy)}.`, valor: D.hoy, destino: ir({ tab: 'tiempo', sc: null }) }); if (z) return R(D, { t: `La línea de tiempo de estaciones, por **${z}**.`, destino: ir({ tab: 'tiempo', px: { mes: '4', quincena: '7', semana: '13' }[z] }) });
      if (/\bcerradas\b/.test(n)) { const no = /\b(oculte|ocultar|esconda|quite)\b/.test(n), k = D.aliados.reduce((s, al) => s + D.A[al].acts.length, 0) - D.vivas.length; return R(D, { t: no ? `**${num(D.vivas.length)}** actividades, sin las ${num(k)} cerradas antes de julio de 2026.` : `Con las **${num(k)}** actividades cerradas antes de julio de 2026.`, valor: no ? D.vivas.length : k, destino: irF({ cerr: !no }) }); }
      const v = /\bmadres?\b|\bnivel 1\b|\b(contra|pliegue)/.test(n) ? '1' : /\bnivel 2\b/.test(n) ? '2' : '3'; return R(D, { t: `La línea de tiempo de estaciones ${{ 1: 'solo con las actividades **madre**', 2: 'hasta el **nivel 2**', 3: 'con **todos los niveles**' }[v]}.`, destino: ir({ tab: 'tiempo', hasta: v }) });
    } },
  deTaladro('por-que-cruce', n => PIDE.porque.test(n) && /\bconstruccion\b/.test(n) && /\b(tarde|temprano|atras\w*|retras\w*|adelant\w*)\b/.test(n) && !DE_EST.test(n) && !/\bactividad/.test(n)),
  { id: 'cero',
    puntaje: (q, t) => { const n = nor(q); return /\b(en cero|en 0|al? 0 ?%|en 0%|sin (iniciar|arrancar|empezar)|no han? (iniciado|empezado|arrancado))/.test(n) && !/\b(cuant[oa]s|que|cuales) aliados\b/.test(n) && (/\bactividad(es)?\b/.test(n) || aliadosEn(q, t.D).length) ? .98 : 0; },
    responde: (q, t) => { const D = t.D, n = nor(q), al = aliadosEn(q, D).map(s => s.al), deb = /\b(debian|deberian|ya|atras\w*)\b/.test(n), xs = D.vivas.filter(a => a.hoja && !(a.pctEjec > 0) && (!al.length || al.includes(a.al)) && (!deb || a.comienzo <= D.corte)).sort((a, b) => String(a.comienzo).localeCompare(String(b.comienzo))), tar = xs.filter(a => a.est === 'atr').length; return R(D, { t: `**${plural(xs.length, 'actividad', 'actividades')}** de último nivel en 0 %${al.length ? ` de ${lst(al)}` : ''}${deb ? ' que ya debían haber empezado' : ''}; ${num(tar)} con atraso.`, valor: xs.length, filas: xs.length, lista: xs.map(linea), destino: irF({ hoja: true, ...(al.length === 1 ? { aliado: al[0] } : {}) }, '', { col: 'ej', dir: 1 }) }); } },
  { id: 'linea',
    puntaje: (q, t) => /\b(cronograma|linea de tiempo|gantt)\b/.test(nor(q)) && aliadosEn(q, t.D).length === 1 ? .95 : 0,
    responde: (q, t) => { const D = t.D, s = aliadosEn(q, D)[0]; return R(D, { t: `Línea de tiempo de **${s.al}**: del ${fechaCorta(s.comienzo)} al **${fechaCorta(s.fin)}**, ${num(s.total)} actividades y ${p1(s.ej)} ejecutado.`, valor: s.fin, destino: ir({ tab: 'tiempo' }, { q: '', f: { aliado: s.al }, foco: false }) }); } },
  { id: 'lugar', cede: true,
    puntaje: (q, t) => { const n = nor(q), L = lugarEn(q); return L && !aliadosEn(q, t.D).length && !PIDE.explica.test(n) && deLugar(t.D, L).length ? (/\bparada de planta\b/.test(n) ? .9 : /\b(avance|como va|cuanto (lleva|va)|quien (construye|trabaja|hace)|aliados?|contratistas?|obra)\b/.test(n) ? .9 : .4) : /\bparada de planta\b/.test(n) ? .85 : 0; },
    responde: (q, t) => {
      const D = t.D, L = lugarEn(q), X = deLugar(D, L), S = X.filter(x => x.esc).length ? X.filter(x => x.esc) : X, A = X.flatMap(x => x.acts).filter(a => !a.oc);
      if (L[1] === 'Parada de planta') return R(D, { t: `La parada de planta ${PARADA < hoyDe(t, D) ? 'fue' : 'es'} el **${fechaCorta(PARADA)}**.${A.length ? ` En los PDT hay ${plural(A.length, 'actividad relacionada', 'actividades relacionadas')}.` : ''}`, valor: PARADA, filas: A.length, lista: A.map(linea), destino: ir({ tab: 'tiempo' }) });
      const e = media(S.map(x => x.s.ej)), p = media(S.map(x => x.s.pg));
      return R(D, { t: S.length === 1 ? `En **${L[1]}** trabaja **${S[0].s.al}**, que va en **${p1(e)}** ejecutado contra ${p1(p)} programado (${pp((e - p) * 100)}).` : `En **${L[1]}** trabajan ${plural(S.length, 'aliado', 'aliados')}, con un promedio de **${p1(e)}** ejecutado contra ${p1(p)} programado.`, valor: uno(e), filas: S.length, lista: S.length > 1 ? S.map(({ s }) => ({ t: s.al, d: p1(s.ej), s: `programado ${p1(s.pg)} · ${bajo(s)}${s.desc ? ` · ${s.desc}` : ''}` })) : [], mas: [S.length > 1 ? 'El promedio es simple: el PDT no trae un avance único de esa estación.' : S[0].s.desc ? `Alcance: ${S[0].s.desc}.` : ''], destino: S.length === 1 ? irAl(S[0].s) : { ...ir({}), tabla: { id: 'est-al' }, foco: true } });
    } },
  { id: 'certificacion',   // «avance de las estaciones en certificación» es de Dossieres Facilidades
    puntaje: (q, t) => { const n = nor(q); return DE_EST.test(n) && /\bcertificacion\b/.test(n) && /\b(avance|como van?|cuanto (llevan?|van?))\b/.test(n) && !aliadosEn(q, t.D).length && !lugarEn(q) && !PIDE.explica.test(n) ? 1.6 : 0; },
    responde: async (q, t) => { const a = t.area && await t.area('facilidades'); if (!a) return null; const t2 = { ...t, D: a.D, abierto: '' }, sirve = e => { try { return +e.puntaje(q, t2) || 0; } catch { return 0; } }, o = a.m.especiales.map(e => [sirve(e), e]).sort((x, y) => y[0] - x[0])[0]; return o && o[0] > .5 ? o[1].responde(q, t2) : null; } },
  { id: 'general', cede: /\b(adelantad|atrasad|avanzad)\w*/,
    puntaje: (q, t) => { const n = nor(q); return enPantalla(t, 'estaciones') && /^ (el |cual es el |como va el )?avance( general| total| global)? $/.test(n) ? 1.2 : DE_EST.test(n) && !aliadosEn(q, t.D).length && !lugarEn(q) && !PIDE.explica.test(n) && /\b(avance|como van?|cuanto (llevan?|van?)|ejecutado|programado|mas avanzad\w+|menos avanzad\w+)\b/.test(n) && !/\b(construccion|certificaci\w*|certificados?|dossier(es)?|facilidades|hc ?1|ac ?1|ida|calidad|qa|preservacion|preparacion)\b/.test(n) ? .92 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), S = D.aliados.map(al => D.A[al]), e = media(S.map(s => s.ej)), p = media(S.map(s => s.pg)), o = [...S].sort((a, b) => b.ej - a.ej), mas = /\bmas avanzad|mayor avance|mejor\b/.test(n), men = /\bmenos avanzad|menor avance\b/.test(n), x = mas ? o[0] : men ? o.at(-1) : null;
      return R(D, { t: x ? `El aliado ${mas ? 'más' : 'menos'} avanzado es **${x.al}**, con ${p1(x.ej)} ejecutado (programado ${p1(x.pg)}).` : `Las estaciones van en **${p1(e)}** ejecutado contra ${p1(p)} programado (${pp((e - p) * 100)}), promedio de ${num(S.length)} aliados.`, valor: x ? x.al : uno(e), filas: S.length, lista: (men ? [...o].reverse() : o).map(s => ({ t: s.al, d: p1(s.ej), s: `programado ${p1(s.pg)} · ${pp(s.d)} · ${bajo(s)}` })), destino: { ...ir({}), tabla: { id: 'est-al', col: 'ej', dir: men ? 1 : -1 }, foco: true } });
    } },
  { id: 'actividad', cede: true,
    puntaje: (q, t) => { const n = nor(q); if (PIDE.explica.test(n)) return 0; const { ps, max, xs } = actsEn(q, t.D); return !max ? 0 : /\bactividad(es)?\b/.test(n) ? (max === ps.length ? (ps.length >= 3 ? 1.9 : ps.length === 2 ? 1.3 : .9) : max > 1 ? .6 : .4) : max === ps.length && ps.length >= 2 && xs.length <= 12 ? (ps.length >= 3 ? enPantalla(t, 'estaciones') ? 2.2 : .93 : aliadosEn(q, t.D).length ? .93 : .62) : 0; },
    responde: (q, t) => {
      const D = t.D, { ps, xs } = actsEn(q, D), al = aliadosEn(q, D), q0 = ps.filter(p => xs.every(a => nor(a.descripcion).includes(p))).join(' ');
      if (xs.length === 1) { const a = xs[0]; return R(D, { t: `**${a.descripcion}** (${a.al}) va en **${p0(a.pctEjec)}** ejecutado contra ${p0(a.pctProg)} programado: ${EST[a.est].toLowerCase()}.`, valor: Math.round((a.pctEjec || 0) * 100), filas: 1, ficha: true, mas: [`${a.hito ? `Hito el ${fechaCorta(a.fin)}` : `Del ${fechaCorta(a.comienzo)} al ${fechaCorta(a.fin)}`}, pronóstico ${fechaCorta(a.pronostico)}${a.rc ? ' · ruta crítica' : ''}${a.anc.length ? `. Dentro de ${a.anc.map(m => m.descripcion).join(' › ')}` : ''}.`, a.kids.length ? `Tiene ${plural(a.kids.length, 'subactividad', 'subactividades')}.` : ''], destino: irAct(a) }); }
      return R(D, { t: `**${plural(xs.length, 'actividad', 'actividades')}** con «${ps.join(' ')}» en el nombre.`, valor: xs.length, filas: xs.length, lista: xs.map(linea), destino: irF(al.length === 1 ? { aliado: al[0].al } : {}, q0) });
    } },
  { id: 'explica',
    puntaje: (q, t) => { const n = nor(q), i = REGLAS.findIndex(([re]) => re.test(n)); return enPantalla(t, 'estaciones') && PIDE.explica.test(n) && i >= 0 && !aliadosEn(q, t.D).length && (n.trim().split(' ').length <= 5 || /\b(actividad(es)?|cuando|criterio)\b/.test(n)) ? 1.6 : !PIDE.explica.test(n) || i < 0 ? 0 : DE_EST.test(n) || i === 0 ? .94 : /\b(pdt|madres?|pronostico)\b/.test(n) ? .8 : .4; },
    responde: (q, t) => { const n = nor(q); return R(t.D, { t: REGLAS.find(([re]) => re.test(n))[1](t.D), destino: ir({}) }); } },
  { id: 'fuentes',
    puntaje: q => { const n = nor(q); return DATO_DE.test(n) && DE_EST.test(n) && !/\b(ruta|arranque|panorama)\b/.test(n) || !PIDE.explica.test(n) && /\b(corte|fuentes?|de cuando|actualizad\w+)\b/.test(n) && DE_EST.test(n) && !/\b(ruta|arranque)\b/.test(n) && !/\bcorte (anterior|pasado)\b/.test(n) ? .95 : 0; },
    responde: (q, t) => { const D = t.D; return R(D, { t: `Estaciones tiene corte **${D.corte}** y se actualizó el **${D.actualizado}**. Fuente: ${D.fuente}.`, valor: D.corte, destino: ir({}) }); } },
];

function cifras(D) {
  const S = D.aliados.map(al => D.A[al]), e = media(S.map(s => s.ej)), p = media(S.map(s => s.pg)), H = D.vivas.filter(a => a.hoja), atr = H.filter(a => a.est === 'atr').length, v30 = H.filter(a => a.v30).length, rc = D.vivas.filter(a => a.rc), ab = rc.filter(abierta).length, sa = S.filter(s => s.est === 'atr'), c = (id, nombres, valor, texto, destino, como) => ({ id, nombres, valor, texto, destino, ...(como ? { como } : {}) });
  return [
    c('avance', ['avance ejecutado de estaciones', 'avance de los aliados', 'avance general de estaciones'], uno(e), `${p1(e)} ejecutado contra ${p1(p)} programado, promedio de ${num(S.length)} aliados.`, ir({}), 'Promedio simple del avance de los aliados.'),
    c('programado', ['avance programado de estaciones', 'programado de los aliados'], uno(p), `${p1(p)} programado al corte, promedio de ${num(S.length)} aliados.`, ir({}), 'Promedio simple de lo programado por aliado.'),
    c('diferencia', ['diferencia entre ejecutado y programado de estaciones'], Math.round((e - p) * 1000) / 10, `${pp((e - p) * 100)} entre ejecutado y programado.`, ir({}), 'Ejecutado menos programado.'),
    c('atraso', ['actividades con atraso', 'actividades atrasadas de estaciones'], atr, `${num(atr)} de ${num(H.length)} actividades de último nivel con atraso.`, irF({ estado: 'atr', hoja: true }, '', { col: 'd', dir: 1 }), 'Último nivel con lo ejecutado más de 5 puntos por debajo de lo programado.'),
    c('v30', ['actividades que vencen en 30 dias', 'vencen en los proximos 30 dias'], v30, `${plural(v30, 'actividad abierta vence', 'actividades abiertas vencen')} hasta el ${fechaCorta(masDias(D.hoy, 30))}.`, irF({ v30: true }, '', { col: 'fin', dir: 1 }), 'Último nivel sin terminar con el fin del plan en los próximos 30 días.'),
    c('rc', ['ruta critica abierta', 'actividades de ruta critica abiertas'], ab, `${num(ab)} de ${num(rc.length)} actividades de ruta crítica siguen abiertas.`, irF({ rc: true })),
    c('aliados', ['aliados', 'aliados de estaciones', 'cuantos aliados hay'], S.length, `${num(S.length)} aliados: ${lst(D.aliados)}.`, { ...ir({}), tabla: { id: 'est-al' }, foco: true }),
    c('actividades', ['actividades de estaciones', 'total de actividades de los aliados'], D.acts.length, `${num(D.acts.length)} actividades en ${num(S.length)} aliados; ${num(D.acts.length - D.vivas.length)} se cerraron antes de julio de 2026 y no se muestran al abrir.`, irF({ cerr: true })),
    ...Object.keys(EST).map(k => { const n = D.vivas.filter(a => a.est === k).length; return c('est-' + k, [`actividades ${{ atr: 'en atraso de cualquier nivel', prog: 'en progreso', pend: 'pendientes', comp: 'completas' }[k]} de estaciones`], n, `${num(n)} de ${num(D.vivas.length)} actividades vigentes: ${EST[k].toLowerCase()}.`, irF({ estado: k })); }),
    c('parada', ['parada de planta', 'fecha de la parada de planta'], PARADA, `La parada de planta está marcada el ${fechaCorta(PARADA)}.`, ir({ tab: 'tiempo' })),
  ];
}

const cat = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'cat', valor, ...x }), numero = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'num', valor, ...x }), fecha = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'fecha', valor: f => valor(f) || '', ...x });
const EV = { 'Con atraso': ['atrasadas', 'atrasados', 'con atraso'], 'En progreso': ['en curso', 'en progreso', 'en ejecucion'], Pendiente: ['pendientes', 'sin empezar'], Completa: ['completas', 'terminadas', 'listas'] };
const tablas = D => {
  const kE = t => Object.keys(EST).find(k => EST[k] === t);
  return [
    { id: 'aliados', uno: 'aliado', varios: 'aliados', sinonimos: ['aliado', 'aliados', 'contratista', 'contratistas'], filas: D.aliados.map(al => D.A[al]), titulo: s => s.al,
      campos: [{ k: 'al', nombre: 'Aliado', tipo: 'texto', valor: s => s.al }, { k: 'desc', nombre: 'Alcance', tipo: 'texto', valor: s => s.desc }, numero('ej', 'Ejecutado', s => uno(s.ej), { unidad: '%', decimales: 1, sinonimos: ['avance', 'ejecutado'] }), numero('pg', 'Programado', s => uno(s.pg), { unidad: '%', decimales: 1 }), numero('d', 'Diferencia', s => Math.round(s.d * 10) / 10, { unidad: 'puntos', decimales: 1 }), numero('atrp', 'Atraso', s => Math.max(0, Math.round(-s.d * 10) / 10), { unidad: 'puntos', decimales: 1, sinonimos: ['puntos de atraso', 'atraso frente a lo programado'] }), cat('est', 'Estado', s => EST[s.est], { valores: EV }), fecha('fin', 'Fin del plan', s => s.fin), fecha('pron', 'Pronóstico', s => s.pron), numero('total', 'Actividades', s => s.total, { suma: true }), numero('mad', 'Actividades madre', s => s.madres, { suma: true, sinonimos: ['madres', 'actividades madre'] }), numero('comp', 'Actividades completas', s => s.cta.comp, { suma: true, sinonimos: ['actividades completas', 'actividades terminadas', 'actividades cerradas'] }), numero('cur', 'Actividades en curso', s => s.cta.prog, { suma: true, sinonimos: ['actividades en curso', 'actividades en progreso'] }), numero('pen', 'Actividades pendientes', s => s.cta.pend, { suma: true, sinonimos: ['actividades pendientes', 'actividades sin empezar', 'actividades sin arrancar'] }), numero('atr', 'Actividades con atraso', s => s.cta.atr, { suma: true, sinonimos: ['actividades atrasadas', 'actividades con atraso', 'atrasos', 'tareas atrasadas'] }), numero('rc', 'Actividades de ruta crítica', s => s.rc, { suma: true, sinonimos: ['actividades de ruta critica', 'ruta critica', 'actividades criticas'] }),
        { k: 'algo', nombre: 'Con algo atrasado', tipo: 'si', valor: s => s.cta.atr > 0, sinonimos: ['algo atrasado', 'nada atrasado', 'algo con atraso', 'nada con atraso', 'alguna actividad atrasada', 'ninguna actividad atrasada', 'actividad atrasada'] }, { k: 'ofi', nombre: 'Con avance oficial', tipo: 'si', valor: s => s.oficial, sinonimos: ['avance oficial', 'avance oficial del pdt'] }],
      columnas: ['al', 'ej', 'pg', 'd'], orden: { k: 'ej', dir: -1 }, ficha: irAl, verEn: () => ({ ...ir({}), tabla: { id: 'est-al' }, foco: true }) },
    { id: 'actividades', uno: 'actividad', varios: 'actividades', sinonimos: ['actividad', 'actividades', 'tarea', 'tareas', 'tareas del pdt'], grupo: 'al', fecha: 'fin', filas: D.vivas, titulo: a => a.descripcion,
      campos: [{ k: 'desc', nombre: 'Actividad', tipo: 'texto', valor: a => a.descripcion }, cat('al', 'Aliado', a => a.al, { sinonimos: ['aliado', 'contratista', 'empresa'] }), { k: 'madre', nombre: 'Hace parte de', tipo: 'texto', valor: a => a.anc.map(m => m.descripcion).join(' › ') }, cat('est', 'Estado', a => EST[a.est], { valores: EV }), cat('arr', 'Arranque', a => a.hoja ? (a.pctEjec || 0) > 0 ? 'Ya arrancó' : 'Sin arrancar' : '', { valores: { 'Ya arrancó': ['arrancado', 'arrancadas', 'arrancaron', 'empezado', 'empezadas', 'empezaron', 'iniciado', 'iniciadas', 'iniciaron', 'comenzado', 'comenzaron'], 'Sin arrancar': ['no arrancado', 'no han arrancado', 'no arrancan', 'sin arrancar', 'no empezado', 'no han empezado', 'no empiezan', 'no iniciado', 'no han iniciado', 'sin iniciar', 'no comenzado', 'no han comenzado', 'sin comenzar', 'por arrancar'] } }), cat('niv', 'Nivel', a => `Nivel ${a.nivel}`, { valores: { 'Nivel 1': ['madres', 'actividades madre'] } }), { k: 'v30', nombre: 'Vence en 30 días', tipo: 'si', valor: a => !!a.v30 }, { k: 'rc', nombre: 'Ruta crítica', tipo: 'si', valor: a => a.rc, sinonimos: ['ruta critica'] }, { k: 'hoja', nombre: 'Último nivel', tipo: 'si', valor: a => a.hoja }, { k: 'hito', nombre: 'Hito', tipo: 'si', valor: a => a.hito }, fecha('ini', 'Comienzo', a => a.comienzo, { sinonimos: ['inicio', 'empieza'] }), fecha('fin', 'Fin del plan', a => a.fin, { sinonimos: ['fin', 'vence', 'vencimiento'] }), fecha('pron', 'Pronóstico', a => a.pronostico), numero('ej', 'Ejecutado', a => Math.round((a.pctEjec || 0) * 100), { unidad: '%', sinonimos: ['avance'] }), numero('pg', 'Programado', a => Math.round((a.pctProg || 0) * 100), { unidad: '%' }), numero('d', 'Diferencia', a => Math.round(a.d * 10) / 10, { unidad: 'puntos', decimales: 1 }), numero('atrp', 'Atraso', a => Math.max(0, Math.round(-a.d * 10) / 10), { unidad: 'puntos', decimales: 1, sinonimos: ['atraso', 'retraso', 'puntos de atraso', 'atraso frente a lo programado'] }), numero('dur', 'Duración', a => a.duracion || 0, { unidad: 'días', sinonimos: ['duracion', 'dura', 'duran', 'demora', 'dias'] }), numero('hij', 'Subactividades', a => a.kids.length, { suma: true, sinonimos: ['hijas', 'subactividades'] })],
      columnas: ['desc', 'al', 'ej', 'fin'], orden: { k: 'fin', dir: 1 }, ficha: irAct, verEn: f0 => { const f = filtrosDe(f0); return irF({ ...(f.al ? { aliado: f.al } : {}), ...(kE(f.est) ? { estado: kE(f.est) } : {}), ...(f.rc ? { rc: true } : {}), ...(f.hoja ? { hoja: true } : {}) }, f.desc || ''); } },
  ];
};

const destinos = D => {
  const d = (nombres, texto, x) => ({ nombres, texto, ir: x }), T = (x, t) => ir({ tab: 'tiempo', ...x }, t);
  return [
    d(['estaciones', 'timeline estaciones', 'resumen de estaciones', 'avance de estaciones'], 'Estaciones', ir({})), d(['linea de tiempo de estaciones', 'cronograma de estaciones', 'gantt de estaciones', 'cronograma de construccion de las estaciones', 'linea de tiempo de construccion de las estaciones', 'linea de tiempo', 'cronograma', 'gantt', 'linea de tiempo de los aliados', 'cronograma de los aliados'], 'Línea de tiempo de estaciones', T({})),
    d(['tabla de aliados', 'aliados de estaciones'], 'Aliados', { ...ir({}), tabla: { id: 'est-al' }, foco: true }), d(['tabla de actividades', 'actividades de estaciones'], 'Actividades', irF({})),
    d(['actividades con atraso', 'mayor atraso frente a lo programado'], 'Actividades con atraso', irF({ estado: 'atr', hoja: true }, '', { col: 'd', dir: 1 })), d(['vencen en los proximos 30 dias', 'actividades que vencen en 30 dias'], 'Vencimientos en 30 días', irF({ v30: true }, '', { col: 'fin', dir: 1 })), d(['ruta critica de estaciones', 'ruta critica'], 'Ruta crítica', irF({ rc: true })), d(['actividades de ultimo nivel'], 'Solo último nivel', irF({ hoja: true })), d(['actividades cerradas antes de julio', 'ver cerradas'], 'Con las cerradas antes de jul 2026', irF({ cerr: true })),
    // Órdenes sin nombre de tablero, para cuando Estaciones está abierto.
    d(['ir a hoy', 'linea de tiempo en hoy', 'estaciones en hoy', 'centrar en hoy'], 'La línea de tiempo en hoy', T({ sc: null })),
    ...[['4', 'mes'], ['7', 'quincena'], ['13', 'semana']].map(([v, t]) => d([`zoom por ${t}`, `zoom ${t}`, `escala por ${t}`, `linea de tiempo por ${t}`], `La línea de tiempo por ${t}`, T({ px: v }))),
    d(['expandir todo', 'expanda todo', 'desplegar todo', 'todos los niveles'], 'Línea de tiempo con todos los niveles', T({ hasta: '3' })), d(['contraer todo', 'contraiga todo', 'plegar todo', 'pliegue todo', 'solo madres', 'solo las madres'], 'Línea de tiempo solo con las madres', T({ hasta: '1' })), d(['hasta nivel 2', 'solo nivel 2'], 'Línea de tiempo hasta el nivel 2', T({ hasta: '2' })), d(['oculte las cerradas', 'quite las cerradas'], 'Sin las cerradas antes de jul 2026', irF({ cerr: false })),
    ...Object.keys(EST).map(k => d([`actividades de estaciones ${nor(EST[k]).trim()}`], `Actividades: ${EST[k].toLowerCase()}`, irF({ estado: k }))),
    ...[['0', 'solo aliados'], ['1', 'actividades madre'], ['2', 'nivel 2'], ['3', 'todos los niveles']].map(([v, t]) => d([`linea de tiempo de estaciones ${t}`, `estaciones hasta ${t}`], `Línea de tiempo: ${t}`, T({ hasta: v }))), ...[['4', 'mes'], ['7', 'quincena'], ['13', 'semana']].map(([v, t]) => d([`linea de tiempo de estaciones por ${t}`, `estaciones por ${t}`, `zoom de estaciones por ${t}`], `Línea de tiempo por ${t}`, T({ px: v }))),
    ...D.aliados.flatMap(al => [d([`actividades de ${nor(al).trim()}`], `Actividades de ${al}`, irF({ aliado: al })), d([`linea de tiempo de ${nor(al).trim()}`, `cronograma de ${nor(al).trim()}`], `Línea de tiempo de ${al}`, T({}, { q: '', f: { aliado: al }, foco: false })), d([`ficha de ${nor(al).trim()}`], al, irAl(D.A[al]))]),
  ];
};

function pruebas(D) {
  const S = D.aliados.map(al => D.A[al]), H = D.vivas.filter(a => a.hoja), PL = { sec: 'planeacion', tab: 'estaciones' }, e = media(S.map(s => s.ej)), p = media(S.map(s => s.pg)), nm = s => nor(s.al).trim(), a = S[0], b = S[1], at = S.filter(s => s.est === 'atr').sort((x, y) => x.d - y.d), h0 = D.hoy, A = +h0.slice(0, 4), M = +h0.slice(5, 7), ene = [`${M >= 8 ? A + 1 : A}-01-01`, `${M >= 8 ? A + 1 : A}-01-31`], en = (rs, k = 'fin') => rs.filter(x => x[k] >= ene[0] && x[k] <= ene[1]);
  const o = [...S].sort((x, y) => y.ej - x.ej), sin = S.find(s => !s.oficial), rc = D.vivas.filter(x => x.rc), unica = H.find(x => { const ps = nor(x.descripcion).trim().split(' ').filter(w => w.length > 2 && !SIN.has(w)); if (ps.length < 3 || ps.length > 6 || /\d/.test(x.descripcion)) return false; const r = actsEn(`actividad ${x.descripcion}`, D); return r.xs.length === 1 && r.xs[0] === x && r.max === r.ps.length; }), cent = deLugar(D, LUGARES[0]), pad = deLugar(D, LUGARES[1]);
  const lugar = X => { const y = X.filter(x => x.esc).length ? X.filter(x => x.esc) : X; return uno(media(y.map(x => x.s.ej))); };
  return [
    { q: '¿Cómo van las estaciones?', espera: { valor: uno(e), destino: PL } },
    { q: 'avance general de los aliados', espera: { valor: uno(e) } },
    { q: 'cual es el avance programado de estaciones', espera: { contiene: [p1(p)] } },
    { q: `¿Cuál es el avance de ${a.al}?`, espera: { valor: uno(a.ej), ficha: true } },
    { q: `como va ${nm(b)}`, espera: { valor: uno(b.ej) } },
    { q: `cuanto lleva ejecutado ${nm(S.at(-1))}`, espera: { valor: uno(S.at(-1).ej) } },
    ...(sin ? [{ q: `avance de ${nm(sin)}`, espera: { valor: uno(sin.ej), contiene: ['Sin avance oficial'] } }] : []),
    { q: 'que aliado va mas avanzado', espera: { valor: o[0].al } },
    { q: 'cual es el aliado menos avanzado', espera: { valor: o.at(-1).al } },
    { q: '¿Qué aliados van con atraso?', espera: { valor: at.length, contiene: at.slice(0, 1).map(s => s.al) } },
    { q: `actividades de ${nm(a)} en cero`, espera: { valor: D.vivas.filter(x => x.al === a.al && x.hoja && !(x.pctEjec > 0)).length } },
    { q: 'zoom por mes en estaciones', espera: { contiene: ['por mes'], destino: { sec: 'planeacion', tab: 'estaciones' } } },
    { q: 'despliegue todo en estaciones', espera: { contiene: ['niveles'], destino: { sec: 'planeacion', tab: 'estaciones' } } },
    { q: 'expanda todo en estaciones', espera: { contiene: ['niveles'], destino: { sec: 'planeacion', tab: 'estaciones' } } },
    { q: 'ir a hoy en estaciones', espera: { contiene: ['hoy'], destino: { sec: 'planeacion', tab: 'estaciones' } } },
    { q: 'estaciones solo madres', espera: { contiene: ['madre'] } },
    { q: 'vea las estaciones por semana', espera: { contiene: ['semana'] } },
    { q: 'que aliado tiene mas actividades atrasadas', espera: { filas: S.length } },
    { antes: [`como va ${nm(a)}`], q: `y ${nm(b)}?`, espera: { valor: uno(b.ej) } },
    { q: 'compare los aliados', espera: { filas: S.length } },
    { q: `compare ${nm(a)} con ${nm(b)}`, espera: { filas: 2, contiene: [a.al, b.al] } },
    { q: 'actividades con atraso en estaciones', espera: { valor: H.filter(x => x.est === 'atr').length } },
    { q: `actividades atrasadas de ${nm(b)}`, espera: { valor: H.filter(x => x.est === 'atr' && x.al === b.al).length } },
    { q: 'activdades atrazadas', espera: { valor: H.filter(x => x.est === 'atr').length } },
    { q: 'que se atraso en estaciones frente al corte anterior', espera: { contiene: ['corte anterior'] } },
    { q: 'que actividades de estaciones vencen en los proximos 30 dias', espera: { valor: H.filter(x => x.v30).length } },
    { q: 'actividades de estaciones que vencen en enero', espera: { valor: en(H.filter(abierta)).length } },
    { q: `que vence de ${nm(a)} en enero`, espera: { valor: en(H.filter(x => abierta(x) && x.al === a.al)).length } },
    { q: 'que actividades de estaciones empiezan en enero', espera: { valor: en(H, 'comienzo').length } },
    { q: 'hitos de estaciones en los proximos 30 dias', espera: { valor: D.vivas.filter(x => x.hito && x.fin >= h0 && x.fin <= masDias(h0, 30)).length } },
    { q: 'hitos de estaciones en enero', espera: { valor: en(D.vivas.filter(x => x.hito)).length } },
    { q: 'actividades de estaciones que terminan esta semana', espera: { destino: PL } },
    { q: '¿Cuántas actividades de ruta crítica están abiertas?', espera: { valor: rc.filter(abierta).length } },
    { q: `ruta critica de ${nm(b)}`, espera: { valor: rc.filter(x => abierta(x) && x.al === b.al).length } },
    { q: 'ruta critica con atraso', espera: { valor: rc.filter(x => x.est === 'atr' && abierta(x)).length } },
    { q: 'actividades con pronostico despues del plan', espera: { valor: H.filter(x => despues(x) > 0).length } },
    { q: `cuando termina ${nm(a)}`, espera: { valor: a.fin, contiene: [fechaCorta(a.fin)] } },
    { q: 'como va el avance de la estacion centauros', espera: { valor: lugar(cent) } },
    { q: 'avance de la obra del PAD 3', espera: { valor: lugar(pad) } },
    { q: 'que aliado trabaja en el campamento', espera: { destino: PL } },
    { q: 'cuando es la parada de planta', espera: { valor: PARADA } },
    { q: `cuantas actividades tiene ${nm(b)}`, espera: { valor: b.total } },
    { q: `cuantas actividades completas tiene ${nm(a)}`, espera: { valor: a.cta.comp } },
    ...(unica ? [{ q: `como va la actividad ${unica.descripcion}`, espera: { valor: Math.round((unica.pctEjec || 0) * 100), ficha: true } }] : []),
    { q: 'que es la ruta critica', espera: { contiene: ['holgura'] } },
    { q: 'como se calcula el atraso de los aliados', espera: { contiene: ['5 puntos'] } },
    { q: '¿Cómo se calcula el avance de las estaciones?', espera: { contiene: ['PDT'] } },
    { q: 'que es una actividad madre del pdt', espera: { contiene: ['madre'] } },
    { q: 'de cuando es el corte de estaciones', espera: { valor: D.corte } },
    { q: 'cuantos aliados hay', espera: { valor: S.length } },
    ...['cuales son los aliados de construccion', 'que contratistas hay en las estaciones', 'nombre de los aliados'].map(q => ({ q, espera: { valor: S.length, contiene: D.aliados } })),
    ...['actividades vigentes, sin contar las cerradas antes de julio', 'cuantas actividades vigentes tienen las estaciones', 'actividades de estaciones quitando las que se cerraron antes de julio'].map(q => ({ q, espera: { valor: D.vivas.length } })),
    { q: 'cuantas actividades de estaciones se cerraron antes de julio', espera: { valor: D.acts.length - D.vivas.length } },
    ...['como va el aliado Montajes del Llano?', 'actividades atrasadas del contratista Ferrovial', 'cuando termina el aliado Conalvias'].map(q => ({ q, espera: { sinDatos: true, contiene: [D.aliados[0], D.aliados.at(-1)] } })),
    ...['cuando se considera que una actividad de estaciones tiene atraso', 'con que criterio un aliado va atrasado', 'a que se le llama atraso en estaciones'].map(q => ({ q, espera: { contiene: ['5 puntos'] } })),
    { q: 'a partir de cuando una actividad de estaciones esta atrasada', espera: { contiene: ['5 puntos'] } },
    { q: 'cuantas actividades de estaciones completas y atrasadas hay', espera: { contiene: [num(D.vivas.filter(x => x.est === 'comp').length), num(H.filter(x => x.est === 'atr').length)] } },
    { q: 'actividades de estaciones que vencen antes de marzo de 2027', espera: { contiene: ['antes de marzo de 2027'] } },
    { q: `ya termino ${nm(a)}`, espera: { contiene: [a.est === 'comp' ? 'Sí' : 'Todavía no', a.al] } },
    { q: 'cuantos aliados hay y cual va peor', espera: { contiene: [`${num(S.length)} aliados`, [...S].sort((x, y) => x.d - y.d)[0].al] } },
    { q: 'actividades de estaciones con mas de 20 puntos de atraso', espera: { valor: H.filter(x => x.est === 'atr' && Math.abs(x.d) > 20).length } },
    ...['muestreme la linea de tiempo de las estaciones', 'quiero ver el cronograma de los aliados', 'ver el gantt de estaciones'].map(q => ({ q, espera: { destino: PL, contiene: ['Línea de tiempo'] } })),
    { q: `cuantas actividades tiene ${nm(a)} y cuantos aliados hay`, espera: { contiene: [num(a.total), `${num(S.length)} aliados`] } },
    { q: 'abra la linea de tiempo de estaciones', espera: { destino: PL } },
    { q: 'lleveme a estaciones', espera: { destino: PL } },
    { q: `muestreme el cronograma de ${nm(a)}`, espera: { destino: PL } },
  ];
}

export default area({
  clave: 'estaciones', nombre: TAB, sinonimos: ['estacion', 'estaciones', 'aliado', 'aliados', 'contratista', 'pdt', 'ruta critica', 'timeline estaciones', 'linea de tiempo', 'centauros', 'parada de planta', 'actividad', 'actividades', 'discon', 'gtc', 'diateco', 'petrolabin', 'tecnitanques', 'biocampamentos', 'mtz', 'pyc andinos'],
  tablas, cifras, destinos, pruebas, especiales: ESPECIALES,
  ejemplos: ['¿Cómo van las estaciones?', '¿Qué aliados van con atraso?', '¿Qué actividades vencen en 30 días?', '¿Cómo va el avance de la estación Centauros?', '¿Cuántas actividades de ruta crítica están abiertas?', '¿Cuándo termina GTC?'],
});
