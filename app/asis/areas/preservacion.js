// Lo que el asistente sabe del tablero de Preservación: equipos bajo control, sus rutinas, el riesgo, la carga del año y los cambios del corte.
// Las cifras salen de los mismos datos y funciones de `s/preservacion.js` y, como la pantalla, no cuentan los equipos entregados a operaciones (HC-1) salvo que se pidan.
import { num } from '../../util.js';
import { fechaCorta, mesCorto, diasEntre, masDias, plural, porc, millones, suma, agrupar } from '../../comun.js';
import { EST, ESTS, RIESGO, RIESGO_D, RET, esp, nomTipo, esOps, distintos, porMes, masMes, mesLargo, COMP } from '../../s/preservacion.js';
import { plano, palabras, utiles, raiz, elige, modulosDe, locsDe, quiere, COMPARA, DEFINE, CORTE, resp, enfrentar, definir, deltas, solo, comienzo } from './tracking.js';

const TAB = 'Preservación', SEC = 'suministro', CL = 'preservacion', T = 'pre', TE = 'pre-eq';
const a = (tab, mas = {}) => ({ sec: SEC, tab: CL, e: { tab, ...mas.e }, ...(mas.tabla ? { tabla: mas.tabla } : {}), ...(mas.ficha ? { ficha: mas.ficha } : {}), ...(mas.foco ? { foco: true } : {}) });
const cop = n => `${millones(n || 0, 1)} COP`, corte = D => fechaCorta(D.today), eqs_ = n => plural(n, 'equipo', 'equipos'), rut_ = n => plural(n, 'rutina', 'rutinas'), pc = n => `${num(n, 1)} %`, r1 = n => Math.round(n * 10) / 10;
const de = (rs, s) => rs.filter(x => x.estado === s), OPS = /entregad|\bhc-?1\b|operaciones/;
const base = (D, q) => quiere(q, OPS) ? { eq: D.equipos, act: D.actividades, ops: { ops: '1' } } : { eq: D.eqSin, act: D.actSin, ops: {} };
const cumpl = rs => { const e = de(rs, 'ejecutada').length, v = de(rs, 'vencida').length; return e + v ? 100 * e / (e + v) : null; };
const modN = m => m === '?' ? 'sin módulo' : `Módulo ${String(m).replace(/^M/, '')}`;
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const falta = (D, f) => { const n = diasEntre(D.today, f); return n === 0 ? 'hoy' : n > 0 ? `en ${plural(n, 'día', 'días')}` : `hace ${plural(-n, 'día', 'días')}`; };
const renR = r => ({ t: `${r.tag} · ${r.rut}`, s: `${EST[r.estado]} · programada ${fechaCorta(r.fecha_prog)}${r.fecha_ejec ? ` · ejecutada ${fechaCorta(r.fecha_ejec)}` : ''} · ${esp(r.esp)} · ${r.mod} · ${r.ubic}`, ficha: { id: String(r.i), tipo: 'rut' } });
const renE = e => ({ t: `${e.tag}${e.subtag ? ` · ${e.subtag}` : ''} · ${nomTipo(e.tipo)}`, s: `${e.mod} · ${e.ubic} · riesgo ${String(e.riesgo).toLowerCase()} · última ${e.ultima_ejec ? fechaCorta(e.ultima_ejec) : 'sin rutina'} · próxima ${fechaCorta(e.proxima)}`, ficha: { id: String(e.i), tipo: 'eq' } });

// Equipos por TAG, subequipo o locación. Un TAG puede estar en varios equipos: se responde por todos.
const junto = s => plano(s).replace(/[^a-z0-9]/g, '');
function porTag(D, q) {
  const s = plano(q), trozos = s.split(/[\s,;:¿?¡!()]+/).filter(Boolean), cand = new Set();
  // «EP 1150 2» y «skid case 0020» también son un TAG: se prueban de una a cuatro palabras seguidas.
  trozos.forEach((_, i) => { for (let n = 1; n <= 4 && i + n <= trozos.length; n++) { const j = junto(trozos.slice(i, i + n).join('')); if (j.length >= 4 && /\d/.test(j) && /[a-z]/.test(j)) cand.add(j); } });
  if (!cand.size) return [];
  const idx = D._tags || (D._tags = D.equipos.map(e => [e, junto(e.tag), e.subtag ? junto(e.subtag) : '']));
  const ex = idx.filter(([, t, b]) => cand.has(t) || b && cand.has(b)), largo = Math.max(0, ...ex.map(([, t, b]) => Math.max(cand.has(t) ? t.length : 0, b && cand.has(b) ? b.length : 0)));
  if (ex.length) return ex.filter(([, t, b]) => (cand.has(t) ? t.length : 0) === largo || (b && cand.has(b) ? b.length : 0) === largo).map(x => x[0]);
  return [];
}
function porLugar(D, q) { const ls = locsDe(q); return ls.length ? D.equipos.filter(e => ls.every(l => l.re.test(plano(`${e.tag} ${e.subtag || ''} ${e.destino || ''}`)))) : []; }
const NOSE = 'preservacion preservaciones preservar preservado mantenimiento rutina rutinas equipo equipos tag ejecutada ejecutadas programada programadas vencida vencidas ultima ultimo tablero toca hacerle hacer fecha riesgo ficha'.split(' ');
function porNombre(D, q) {
  const ps = utiles(q, NOSE).map(raiz).filter(p => !/^m[345]$/.test(p)); if (!ps.length) return [];
  return D.equipos.filter(e => ps.every(p => (e._as || (e._as = plano([e.tag, e.subtag, e.tipo, e.desc, e.fabricante, e.destino].filter(Boolean).join(' ')))).includes(p)));
}
function deEquipo(es, q, D) {
  const vivos = es.filter(e => !esOps(e.ubic)), e = [...(vivos.length ? vivos : es)].sort((x, y) => (x.proxima || '9') < (y.proxima || '9') ? -1 : 1)[0], pr = es.flatMap(x => x.acts).filter(r => r.estado === 'pendiente').sort((x, y) => x.fecha_prog < y.fecha_prog ? -1 : 1), ve = es.flatMap(x => x.acts).filter(r => r.estado === 'vencida'), ej = es.flatMap(x => x.acts).filter(r => r.fecha_ejec).sort((x, y) => x.fecha_ejec < y.fecha_ejec ? 1 : -1);
  const tags = [...new Set(es.map(x => x.tag))], nom = tags.length === 1 ? tags[0] : `${tags.length} TAG`, b = { tablero: TAB, corte: corte(D), filas: es.length, destino: es.length === 1 ? a('equipos', { e: esOps(e.ubic) ? { ops: '1' } : {}, ficha: { id: String(e.i), tipo: 'eq' } }) : a('equipos', { foco: true, e: es.some(x => esOps(x.ubic)) ? { ops: '1' } : {}, tabla: { id: T, q: tags.length === 1 ? tags[0] : '' } }) };
  const varios = es.length > 1 ? `${tags.length === 1 ? 'Ese TAG agrupa' : 'Coinciden'} ${eqs_(es.length)}.` : '', p = pr[0], u = ej[0];
  if (quiere(q, /ultima|ultimo|cuando se (?:hizo|preservo|ejecuto)|ejecutad/) && !quiere(q, /proxim/)) return resp({ ...b, valor: u ? u.fecha_ejec : '', dato: u ? `${nom}: la última rutina ejecutada fue el ${fechaCorta(u.fecha_ejec)} (${u.rut}, ${esp(u.esp).toLowerCase()}).` : `${nom} no tiene rutinas ejecutadas en el anexo.`, detalle: [varios, u && u.reporte ? `Reporte: ${u.reporte}.` : '', p ? `Próxima: ${fechaCorta(p.fecha_prog)}.` : 'No tiene más rutinas programadas.'], lista: ej.slice(0, 8).map(renR), total: ej.length });
  if (quiere(q, /almacenad|almacenamiento|dias (?:lleva )?en bodega/)) { const c = es.filter(x => x.dias_alm != null).sort((x, y) => y.dias_alm - x.dias_alm); return resp({ ...b, valor: c[0] ? c[0].dias_alm : 0, sinDatos: !c.length, dato: c.length ? `${nom}: ${plural(c[0].dias_alm, 'día', 'días')} de almacenamiento${c[0].fecha_ingreso ? `, desde el ${fechaCorta(c[0].fecha_ingreso)}` : ''}.` : `${nom} no tiene días de almacenamiento registrados.`, detalle: [varios] }); }
  if (quiere(q, /cuanto (?:vale|valen|cuesta)|\bvalor\b|\bprecio\b/)) return resp({ ...b, valor: Math.round(suma(es, x => x.valor || 0)), dato: `${nom} vale ${cop(suma(es, x => x.valor || 0))}.`, detalle: [varios, `${nomTipo(e.tipo)} · ${modN(e.mod)} · ${e.ubic}.`], lista: es.length > 1 ? es.map(renE) : [], total: es.length });
  if (quiere(q, /rutinas|historial|cuantas/)) { const xs = es.flatMap(x => x.acts).sort((x, y) => x.fecha_prog < y.fecha_prog ? 1 : -1); return resp({ ...b, valor: xs.length, dato: `${nom} tiene ${rut_(xs.length)}: ${num(de(xs, 'ejecutada').length)} ejecutadas, ${plural(ve.length, 'vencida', 'vencidas')} y ${num(pr.length)} proyectadas.`, detalle: [varios], lista: xs.map(renR), total: xs.length }); }
  const cab = ve.length ? `${nom} tiene ${plural(ve.length, 'rutina vencida', 'rutinas vencidas')} desde el ${fechaCorta(ve.map(r => r.fecha_prog).sort()[0])}${p ? `; la próxima es el ${fechaCorta(p.fecha_prog)}` : ''}.` : p ? `${nom}: la próxima preservación es el ${fechaCorta(p.fecha_prog)}, ${falta(D, p.fecha_prog)} (${p.rut}, ${esp(p.esp).toLowerCase()}).` : `${nom} no tiene rutinas programadas${vivos.length ? '' : ': ya se entregó a operaciones (HC-1)'}.`;
  return resp({ ...b, valor: p ? p.fecha_prog : '', dato: cab, lista: es.length > 1 ? es.map(renE) : [], total: es.length,
    detalle: [varios, `${nomTipo(e.tipo)}${e.fabricante ? ` · ${e.fabricante}` : ''} · ${modN(e.mod)} · ${e.ubic} · destino ${e.destino || '—'}.`, es.length === 1 ? `Última rutina ${e.ultima_ejec ? fechaCorta(e.ultima_ejec) : 'sin registrar'} · ${e.dias_sin == null ? '—' : plural(e.dias_sin, 'día', 'días')} sin rutina · riesgo ${String(e.riesgo).toLowerCase()} · ${num(e.n_ejec)} de ${num(e.n_act)} rutinas ejecutadas · ${cop(e.valor)}.` : ''],
    sugerencias: [`¿Cuál fue la última preservación de ${tags[0]}?`, `¿Cuántas rutinas tiene ${tags[0]}?`] });
}

// Meses que nombra la pregunta («en enero», «febrero de 2027»). Sin año: el mes que sigue al corte o, si hablan en pasado, el anterior.
function mesDe(D, q) {
  const s = plano(q), i = MES.findIndex(m => new RegExp(`\\b${m}\\b`).test(s)), y = (s.match(/\b20\d\d\b/) || [])[0];
  if (/\b(?:este|presente) mes\b|mes en curso/.test(s)) return D.TM; if (/proximo mes|mes que viene|mes entrante|siguiente mes/.test(s)) return masMes(D.TM, 1); if (/mes pasado|mes anterior/.test(s)) return masMes(D.TM, -1);
  if (i < 0) return ''; const mm = String(i + 1).padStart(2, '0'); if (y) return `${y}-${mm}`;
  const an = +D.TM.slice(0, 4), aqui = `${an}-${mm}`; return /ejecut|hicieron|hizo|cumpli|pasado/.test(s) ? aqui <= D.TM ? aqui : `${an - 1}-${mm}` : aqui >= D.TM ? aqui : `${an + 1}-${mm}`;
}
function deMes(q, D) {
  const m = mesDe(D, q), B = base(D, q), ms = modulosDe(q), xs = B.act.filter(r => r.mes === m && (!ms.length || ms.includes(r.mod))).sort((x, y) => x.fecha_prog < y.fecha_prog ? -1 : 1), ej = de(xs, 'ejecutada').length, ve = de(xs, 'vencida').length, pe = de(xs, 'pendiente').length;
  return resp({ tablero: TAB, corte: corte(D), valor: xs.length, filas: xs.length, total: xs.length, lista: xs.map(renR), destino: a('rutinas', { foco: true, e: B.ops, tabla: { id: T, f: { mes: m, ...(ms.length === 1 ? { mod: ms[0] } : {}) } } }), dato: `${mesLargo(m)}: ${rut_(xs.length)} ${xs.length === 1 ? 'programada' : 'programadas'}${ms.length ? ` en ${ms.join(' y ')}` : ''}, en ${eqs_(distintos(xs))}.`,
    detalle: [`Ejecutadas ${num(ej)} · vencidas ${num(ve)} · proyectadas ${num(pe)}.`, xs.length ? [...agrupar(xs, r => r.esp)].map(([k, rs]) => `${esp(k)} ${num(rs.length)}`).join(' · ') : ''] });
}
// Control mensual del horizonte, igual que la pestaña Programación.
function control(D, act) {
  const meses = D.meses.filter(m => m >= D.desde), cerr = meses.filter(m => m < D.TM), n = (m, k) => act.filter(r => r[k] === m).length, prog = cerr.map(m => n(m, 'mes')), ejec = cerr.map(m => n(m, 'mesEj')), media = xs => xs.length ? suma(xs, x => x) / xs.length : 0;
  const rz = cerr.map((m, i) => ({ m, p: prog[i], e: act.filter(r => r.mes === m && r.estado === 'ejecutada').length })).filter(o => o.p >= 3).map(o => ({ ...o, r: o.e / o.p })), mejor = rz.length ? rz.reduce((x, y) => y.r >= x.r ? y : x) : null, peor = rz.length ? rz.reduce((x, y) => y.r < x.r ? y : x) : null;
  const af = act.filter(r => r.fecha_prog && r.fecha_prog <= D.today).length, he = act.filter(r => r.fecha_ejec).length;
  return { meses, cerr, mp: media(prog), me: media(ejec), mejor, peor: peor && peor.r < 1 ? peor : null, af, he, brecha: af - he };
}
function deCurva(q, D) {
  const B = base(D, q), s = plano(q), y = (s.match(/\b20\d\d\b/) || [])[0] || (/proximo ano|ano que viene|ano entrante/.test(s) ? String(+D.TM.slice(0, 4) + 1) : ''), futuro = !y && /carga|proyecta|vienen|futur|adelante|falta/.test(s), ms = D.meses.filter(m => futuro ? m >= D.TM : m.startsWith(y || D.TM.slice(0, 4))), g = porMes(B.act, ms, D.equipos), C = control(D, B.act);
  const f = ms.map(m => ({ m, o: g.get(m) })).filter(x => x.o.na), tot = k => suma(f, x => x.o.n[k]), n = futuro ? tot('pendiente') : suma(f, x => x.o.na), med = x => futuro ? x.o.n.pendiente : x.o.na, mx = f.length ? f.reduce((x, z) => med(z) > med(x) ? z : x) : null;
  const xs = f.map(({ m, o }) => ({ t: `${mesCorto(m)}: ${futuro ? `${rut_(o.n.pendiente)} en ${eqs_(o.e.pendiente)}` : `${num(o.na)} programadas · ${num(o.n.ejecutada)} ejecutadas`}`, s: futuro ? Object.entries(o.pesp).map(([k, v]) => `${esp(k)} ${num(v)}`).join(' · ') : [o.n.vencida ? `${num(o.n.vencida)} vencidas` : '', o.n.pendiente ? `${num(o.n.pendiente)} proyectadas` : ''].filter(Boolean).join(' · ') }));
  return resp({ tablero: TAB, corte: corte(D), valor: n, filas: f.length, total: xs.length, lista: xs, destino: a('programacion', { e: B.ops }), dato: futuro ? `Desde el corte hay ${rut_(n)} proyectadas${mx ? `; el mes más cargado es ${mesCorto(mx.m)} con ${num(med(mx))}` : ''}.` : `En ${y || D.TM.slice(0, 4)}: ${num(n)} rutinas programadas, ${num(tot('ejecutada'))} ejecutadas, ${plural(tot('vencida'), 'vencida', 'vencidas')} y ${num(tot('pendiente'))} proyectadas.`,
    detalle: [mx && !futuro ? `Mes más cargado: ${mesCorto(mx.m)} con ${num(med(mx))}.` : '', `Acumulado al corte: ${num(C.af)} con fecha hasta hoy y ${num(C.he)} ejecutadas; brecha de ${rut_(C.brecha)}.`], sugerencias: ['¿Cuál es el mes crítico de preservación?', '¿Cuántas rutinas hay en los próximos 30 días?'] });
}
const lista = x => Array.isArray(x) ? x : [];
function deCambios(q, D) {
  const P = D.prev, s = plano(q), b = { tablero: TAB, corte: corte(D), destino: a('cambios') }; if (!P) return resp({ ...b, sinDatos: true, dato: 'El tablero no trae el corte anterior.' });
  const A = P.tot_ant || {}, B = P.tot_act || {}, val = (n, t) => n == null ? '—' : t === 'm' ? cop(n) : t === 'p' ? pc(n) : num(n), ren = ([t, k, f]) => ({ t, s: `${val(A[k], f)} → ${val(B[k], f)} (${Math.abs((B[k] || 0) - (A[k] || 0)) < .05 ? 'sin cambio' : deltas(A[k] || 0, B[k] || 0, n => f === 'p' ? `${num(n, 1)} pp` : f === 'm' ? millones(n, 1) : num(n))})` });
  const uno = (n, dato, xs, ficha) => resp({ ...b, valor: n, filas: n, total: n, dato: `${dato}, entre el ${P.corte_ant} y el ${P.corte_act}.`, lista: xs, destino: a('cambios', { ficha }) });
  if (/ejecut|hicieron/.test(s)) return uno(P.ejec_nuevas || 0, `${plural(P.ejec_nuevas || 0, 'rutina ejecutada', 'rutinas ejecutadas')} desde el corte anterior`, D.actividades.filter(r => r.ejec_nueva).map(renR), { id: 'ejecnuevas', tipo: 'lrut' });
  if (/reprogram|aplaz/.test(s)) return uno(lista(P.reprogramadas).length, plural(lista(P.reprogramadas).length, 'rutina reprogramada', 'rutinas reprogramadas'), lista(P.reprogramadas).map(r => ({ t: r.tag, s: `${fechaCorta(r.de)} → ${fechaCorta(r.a)} · ${esp(r.esp)}` })), { id: 'reprog', tipo: 'cmp' });
  if (/recodific/.test(s)) return uno(lista(P.recodificados).length, plural(lista(P.recodificados).length, 'equipo recodificado', 'equipos recodificados'), lista(P.recodificados).map(r => ({ t: `${r.tag_de} → ${r.tag_a}`, s: nomTipo(r.tipo) })), { id: 'recod', tipo: 'cmp' });
  if (/rutinas? (?:nuev|que ya no|retirad)|ya no aparecen/.test(s) && !/equipo/.test(s)) return /nuev/.test(s) ? uno(P.act_nuevas || 0, `${plural(P.act_nuevas || 0, 'rutina nueva', 'rutinas nuevas')} en el anexo`, D.actividades.filter(r => r.nueva).map(renR), { id: 'nuevas', tipo: 'lrut' }) : uno(P.act_retiradas || 0, `${plural(P.act_retiradas || 0, 'rutina ya no aparece', 'rutinas ya no aparecen')} en el anexo`, lista(P.act_retiradas_lista).map(r => ({ t: r.tag, s: `${esp(r.esp)} · programada ${fechaCorta(r.fecha_prog)}` })), { id: 'retiradas', tipo: 'cmp' });
  if (/equipos? (?:nuev|retirad|que (?:entr|sal))/.test(s)) { const nv = /nuev|entr/.test(s), xs = lista(nv ? P.nuevos : P.retirados); return uno(xs.length, nv ? plural(xs.length, 'equipo nuevo', 'equipos nuevos') : plural(xs.length, 'equipo retirado', 'equipos retirados'), nv ? D.equipos.filter(e => e.nuevo).map(renE) : xs.map(e => ({ t: `${e.tag} · ${nomTipo(e.tipo)}`, s: `${e.mod} · ${e.ubic} · ${cop(e.valor)}` })), nv ? { id: 'nuevos', tipo: 'leq' } : { id: 'retirados', tipo: 'cmp' }); }
  if (/valor/.test(s) && /actualiz|cambi/.test(s)) { const xs = [...lista(P.cambios_valor)].sort((x, y) => Math.abs(y.a - y.de) - Math.abs(x.a - x.de)), neto = suma(xs, x => (x.a || 0) - (x.de || 0)); return uno(xs.length, `${plural(xs.length, 'equipo', 'equipos')} con el valor actualizado${xs.length ? ` (${neto < 0 ? '−' : '+'}${millones(Math.abs(neto), 1)} COP netos)` : ''}`, xs.map(x => ({ t: `${x.tag} · ${nomTipo(x.tipo)}`, s: `${cop(x.de)} → ${cop(x.a)}` })), { id: 'valor', tipo: 'cmp' }); }
  if (/cambi\w*.*ubicacion|ubicacion.*cambi/.test(s)) { const xs = lista(P.cambios_ubic); return uno(xs.length, `${plural(xs.length, 'equipo cambió', 'equipos cambiaron')} de ubicación`, xs.map(x => ({ t: `${x.tag} · ${nomTipo(x.tipo)}`, s: `${x.de} → ${x.a}` })), undefined); }
  const mv = COMP.filter(x => Math.abs((B[x[1]] || 0) - (A[x[1]] || 0)) >= .05);
  return resp({ ...b, valor: mv.length, filas: COMP.length, total: Math.min(8, COMP.length), dato: `Del ${P.corte_ant} al ${P.corte_act}: ${num(P.ejec_nuevas || 0)} rutinas ejecutadas, ${num(P.act_nuevas || 0)} nuevas, ${num(P.act_retiradas || 0)} que ya no aparecen, ${num(lista(P.nuevos).length)} equipos nuevos y ${num(lista(P.retirados).length)} retirados.`,
    detalle: [mv.length ? '' : 'Los totales no cambiaron.'], lista: [...mv, ...COMP.filter(x => x[3] && !mv.includes(x))].slice(0, 8).map(ren), sugerencias: ['¿Qué rutinas se ejecutaron desde el corte anterior?', '¿Qué rutinas son nuevas?'] });
}
const MED = [['Equipos', x => x.eq.length], ['Valor', x => suma(x.eq, e => e.valor), cop], ['Cumplimiento', x => cumpl(x.act), pc], ['Rutinas ejecutadas', x => de(x.act, 'ejecutada').length], ['Vencidas', x => de(x.act, 'vencida').length], ['Proyectadas', x => de(x.act, 'pendiente').length], ['Equipos en riesgo alto', x => x.eq.filter(e => e.riesgo === 'Alto').length], ['Sin rutina ejecutada', x => x.eq.filter(e => e.sin_base === 'ingreso').length]];
function lados(D, q) { const m = modulosDe(q); if (m.length > 1) return { k: 'mod', v: m.slice(0, 2), n: modN }; const s = plano(q); return /bodega/.test(s) && /sitio/.test(s) ? { k: 'lug', v: ['Bodega', 'Sitio'], n: x => x } : /exterior/.test(s) && /estaci/.test(s) ? { k: 'area', v: ['Exteriores', 'Estación'], n: x => x } : null; }

const DEFS = [
  [/cumplimiento/, 'Cumplimiento a la fecha = rutinas ejecutadas ÷ (ejecutadas + vencidas). Las proyectadas no cuentan.', a('resumen')],
  [/riesgo/, 'Riesgo del equipo, por los días sin rutina: alto con más de 180, medio de 90 a 180 y bajo con menos de 90. Se cuenta desde la última rutina ejecutada o, si no hay, desde el ingreso al sistema.', a('riesgo')],
  [/brecha/, 'Brecha al corte = rutinas con fecha programada hasta el corte − rutinas con fecha de ejecución.', a('programacion')],
  [/\bhc-?1\b|entregad/, 'HC-1: equipos ya entregados a operaciones. Por defecto no entran en las cifras del tablero; se incluyen con el botón «Incluir entregados (HC-1)».', a('equipos', { e: { ops: '1' } })],
  [/puntual|a tiempo/, 'Puntualidad: días entre la fecha programada y la ejecución. A tiempo si no pasó de la fecha; luego, de 1 a 7, de 8 a 30 y más de 30 días de retraso.', a('rutinas')],
  [/mes critico|mayor cumplimiento/, 'Mes crítico: el de menor cumplimiento entre los meses cerrados con tres rutinas o más.', a('programacion')],
  [/proyectad|rutina pendiente/, 'Rutina proyectada: programada desde el corte en adelante y sin ejecutar.', a('resumen', { tabla: { id: T, f: { estado: 'pendiente' } } })],
  [/vencid/, 'Rutina vencida: programada antes del corte y sin fecha de ejecución.', a('rutinas', { tabla: { id: T, f: { estado: 'vencida' } } })],
  [/recodific/, 'Equipo recodificado: el mismo equipo con otro TAG y, por tanto, otro código único.', a('cambios')],
  [/hermano/, 'Ficha del equipo hermano: la rutina no tiene ficha propia y toma los datos del equipo de la misma ODB.', a('rutinas')],
];
const PORQ = [[/por especialidad|cada especialidad|por disciplina/, 'especialidad', r => esp(r.esp), 'resumen'], [/por modulo|cada modulo/, 'módulo', r => modN(r.mod), 'resumen'], [/por (?:tipo|clase)/, 'tipo de equipo', r => nomTipo(r.tipo), 'resumen'], [/por (?:ubicacion|lugar|sitio)/, 'ubicación', r => r.ubic, 'resumen'], [/por mes|mes a mes|mensual/, 'mes', r => mesCorto(r.mes || r.fecha_prog.slice(0, 7)), 'programacion']];
const AQUI = /preserva|rutina|mantenimiento|\bhc-?1\b/, uno = solo;
const real = (m, v) => Object.keys(m).find(k => m[k] === v) || v;
const ESPS = { Electrica: esp('Electrica'), Rotativa: esp('Rotativa'), 'Instrumentacion y Control': esp('Instrumentacion y Control') };
const verDe = (tab, D) => (f = {}) => {
  const fs = {}, q = []; let ops = {}; const tipos = D._tipos || (D._tipos = Object.fromEntries([...new Set(D.equipos.map(e => e.tipo).concat(D.actividades.map(r => r.tipo)))].map(t => [t, nomTipo(t)])));
  Object.entries(f).forEach(([k, v]) => { v = ['tag', 'destino', 'subtag', 'codigo'].includes(k) ? comienzo(v) : uno(v); if (typeof v !== 'string') return; if (k === 'ubic' && esOps(v)) ops = { ops: '1' }; if (['mod', 'ubic', 'area', 'riesgo', 'alm', 'fab', 'ret', 'causa', 'mes'].includes(k)) fs[k] = v; else if (k === 'tipo') fs.tipo = real(tipos, v); else if (k === 'esp') fs.esp = real(ESPS, v); else if (k === 'estado') fs.estado = real(EST, v); else if (k === 'rut') fs.tact = real(D.nomRut, v); else if (['tag', 'destino', 'subtag', 'codigo'].includes(k)) q.push(v); });
  return a(tab, { foco: true, e: ops, tabla: { id: T, q: q.join(' '), f: fs } });
};
const MODV = { M3: ['modulo 3', 'm3'], M4: ['modulo 4', 'm4'], M5: ['modulo 5', 'm5'] };
const UBV = { 'Bodega ECP': ['bodega ecopetrol', 'bodega de ecopetrol'], 'Bodega aliado construcción': ['bodega del aliado'], 'Sitio · construcción': ['sitio construcción', 'en construcción'], 'Sitio · comisionamiento': ['comisionamiento', 'en comisionamiento'], 'Entregado a operaciones (HC-1)': ['entregados', 'entregados a operaciones', 'hc-1', 'hc1'] };
const RIEV = { Alto: ['riesgo alto', 'alto riesgo', 'alto'], Medio: ['riesgo medio', 'medio'], Bajo: ['riesgo bajo', 'bajo'] };
const EQV = { 'Skid / plataforma': ['skid', 'skids', 'plataforma'], 'Variador (VFD)': ['variador', 'variadores', 'vfd'], Bomba: ['bombas'], Transformador: ['transformadores'], Gabinete: ['gabinetes'], Generador: ['generadores'] };

export default {
  clave: CL, nombre: 'Preservación de equipos',
  sinonimos: ['preservación', 'preservacion', 'rutinas de preservación', 'mantenimiento de equipos', 'preservar', 'rutinas', 'equipos preservados', 'equipos en riesgo', 'riesgo alto', 'preserbacion'],
  corte,
  tablas: D => [
    { id: 'equipos', uno: 'equipo en preservación', varios: 'equipos en preservación', sinonimos: ['equipos', 'equipo', 'equipos bajo control', 'equipos preservados', 'equipos bajo preservación'], filas: D.eqSin, titulo: e => `${e.tag}${e.subtag ? ` · ${e.subtag}` : ''} · ${nomTipo(e.tipo)}`,
      campos: [
        { k: 'tag', nombre: 'TAG', sinonimos: ['tags'], tipo: 'texto', valor: e => e.tag }, { k: 'subtag', nombre: 'Subequipo', sinonimos: ['serial'], tipo: 'texto', valor: e => e.subtag ? String(e.subtag) : '' }, { k: 'codigo', nombre: 'Código único', sinonimos: [], tipo: 'texto', valor: e => e.codigo },
        { k: 'mod', nombre: 'Módulo', sinonimos: ['modulos'], tipo: 'cat', valor: e => e.mod, valores: MODV },
        { k: 'riesgo', nombre: 'Riesgo', sinonimos: ['nivel de riesgo'], tipo: 'cat', valor: e => e.riesgo, valores: RIEV },
        { k: 'ubic', nombre: 'Ubicación', sinonimos: ['ubicaciones', 'dónde están'], tipo: 'cat', valor: e => e.ubic, valores: UBV },
        { k: 'lugar', nombre: 'Lugar', sinonimos: ['bodega o sitio'], tipo: 'cat', valor: e => e.ubic.startsWith('Bodega') ? 'En bodega' : e.ubic.startsWith('Sitio') ? 'En sitio' : 'Entregado', valores: { 'En bodega': ['bodega', 'bodegas'], 'En sitio': ['sitio', 'campo', 'en campo'] } },
        { k: 'tipo', nombre: 'Tipo de equipo', sinonimos: ['tipo', 'tipos de equipo'], tipo: 'cat', valor: e => nomTipo(e.tipo), valores: EQV },
        { k: 'fab', nombre: 'Fabricante', sinonimos: ['fabricantes', 'proveedor', 'marca', 'vendor'], tipo: 'cat', valor: e => e.fab },
        { k: 'area', nombre: 'Área', sinonimos: ['áreas'], tipo: 'cat', valor: e => e.area }, { k: 'alm', nombre: 'Almacén', sinonimos: ['almacén sap'], tipo: 'cat', valor: e => e.alm },
        { k: 'destino', nombre: 'Destino', sinonimos: ['clúster', 'locación', 'locaciones'], tipo: 'cat', valor: e => e.destino || '' }, { k: 'odb', nombre: 'ODB', sinonimos: ['orden de compra'], tipo: 'texto', valor: e => e.odb ? String(e.odb) : '' },
        { k: 'sinrut', nombre: 'Sin rutina ejecutada', sinonimos: ['sin rutina', 'sin rutinas ejecutadas', 'nunca preservados', 'sin preservar'], tipo: 'si', valor: e => e.sin_base === 'ingreso' },
        { k: 'conven', nombre: 'Con preservación vencida', sinonimos: ['preservación vencida', 'con rutinas vencidas', 'vencidos', 'vencida'], tipo: 'si', valor: e => e.n_venc > 0 },
        { k: 'sin', nombre: 'Días sin rutina', sinonimos: ['tiempo sin rutina', 'días sin preservar', 'tiempo sin preservar', 'días sin preservación'], tipo: 'num', unidad: 'días', valor: e => e.dias_sin },
        { k: 'dalm', nombre: 'Días almacenado', sinonimos: ['días de almacenamiento', 'tiempo almacenado'], tipo: 'num', unidad: 'días', valor: e => e.dias_alm },
        { k: 'valor', nombre: 'Valor', sinonimos: ['vale', 'valen', 'cuesta', 'costosos', 'caros'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: e => e.valor },
        { k: 'nact', nombre: 'Rutinas', sinonimos: ['número de rutinas'], tipo: 'num', suma: true, valor: e => e.n_act }, { k: 'nejec', nombre: 'Rutinas ejecutadas', sinonimos: [], tipo: 'num', suma: true, valor: e => e.n_ejec },
        { k: 'ult', nombre: 'Última rutina', sinonimos: ['última preservación'], tipo: 'fecha', valor: e => e.ultima_ejec || '' }, { k: 'prox', nombre: 'Próxima rutina', sinonimos: ['próxima preservación', 'próxima', 'toca'], tipo: 'fecha', valor: e => e.proxima || '' }, { k: 'ing', nombre: 'Ingreso al sistema', sinonimos: ['ingresaron', 'ingreso'], tipo: 'fecha', valor: e => e.fecha_ingreso || '' }],
      columnas: ['mod', 'ubic', 'riesgo', 'sin', 'prox'], orden: { k: 'valor', dir: -1 }, ficha: e => a('equipos', { ficha: { id: String(e.i), tipo: 'eq' } }), verEn: verDe('equipos', D) },
    { id: 'rutinas', uno: 'rutina', varios: 'rutinas', sinonimos: ['rutina', 'rutinas', 'actividades de preservación', 'mantenimientos'], filas: D.actSin, titulo: r => `${r.tag} · ${r.rut}`,
      campos: [
        { k: 'tag', nombre: 'TAG', sinonimos: ['equipo'], tipo: 'texto', valor: r => r.tag }, { k: 'estado', nombre: 'Estado', sinonimos: ['estado de la rutina'], tipo: 'cat', valor: r => EST[r.estado], valores: { Ejecutada: ['ejecutadas', 'hechas', 'realizadas'], Vencida: ['vencidas', 'atrasadas', 'sin ejecutar vencidas'], Proyectada: ['proyectadas', 'pendientes', 'pendiente', 'por ejecutar', 'por hacer'] } },
        { k: 'mod', nombre: 'Módulo', sinonimos: ['modulos'], tipo: 'cat', valor: r => r.mod === '?' ? 'Sin módulo' : r.mod, valores: MODV },
        { k: 'esp', nombre: 'Especialidad', sinonimos: ['especialidades', 'disciplina'], tipo: 'cat', valor: r => esp(r.esp), valores: { Eléctrica: ['eléctricas', 'electrica'], Rotativa: ['rotativas'], 'Instrumentación y control': ['instrumentación', 'instrumentos', 'control'] } },
        { k: 'rut', nombre: 'Tipo de rutina', sinonimos: ['tipos de rutina'], tipo: 'cat', valor: r => r.rut }, { k: 'tipo', nombre: 'Tipo de equipo', sinonimos: [], tipo: 'cat', valor: r => nomTipo(r.tipo), valores: EQV },
        { k: 'ubic', nombre: 'Ubicación', sinonimos: [], tipo: 'cat', valor: r => r.ubic, valores: UBV }, { k: 'area', nombre: 'Área', sinonimos: [], tipo: 'cat', valor: r => r.area }, { k: 'riesgo', nombre: 'Riesgo', sinonimos: [], tipo: 'cat', valor: r => r.riesgo, valores: RIEV }, { k: 'fab', nombre: 'Fabricante', sinonimos: ['fabricantes'], tipo: 'cat', valor: r => r.fab },
        { k: 'ret', nombre: 'Puntualidad', sinonimos: ['cumplimiento de fecha'], tipo: 'cat', valor: r => r.ret, valores: { 'A tiempo': ['a tiempo', 'puntuales'], 'Más de 30 días': ['más de 30 días de retraso'] } }, { k: 'causa', nombre: 'Causa', sinonimos: ['causas', 'causas de no ejecución', 'motivo'], tipo: 'cat', valor: r => r.causa }, { k: 'coment', nombre: 'Comentario', sinonimos: ['comentarios'], tipo: 'texto', valor: r => r.coment || '' }, { k: 'rep', nombre: 'Reporte', sinonimos: ['reportes'], tipo: 'texto', valor: r => r.reporte || '' },
        { k: 'mes', nombre: 'Mes programado', sinonimos: ['mes', 'meses'], tipo: 'cat', valor: r => r.mes || '' },
        { k: 'prog', nombre: 'Fecha programada', sinonimos: ['programada', 'programadas', 'toca', 'tocan', 'hay'], tipo: 'fecha', valor: r => r.fecha_prog || '' }, { k: 'ejec', nombre: 'Fecha de ejecución', sinonimos: ['ejecutadas el', 'se ejecutaron', 'se hicieron'], tipo: 'fecha', valor: r => r.fecha_ejec || '' },
        { k: 'retd', nombre: 'Días de retraso', sinonimos: ['retraso'], tipo: 'num', unidad: 'días', valor: r => r.ret_d }],
      columnas: ['estado', 'prog', 'ejec', 'esp', 'mod'], orden: { k: 'prog', dir: 1 }, ficha: r => a('rutinas', { ficha: { id: String(r.i), tipo: 'rut' } }), verEn: verDe('rutinas', D) },
    { id: 'entregados', uno: 'equipo entregado', varios: 'equipos entregados', sinonimos: ['equipos entregados', 'entregados a operaciones', 'entregados hc-1', 'equipos hc-1'], filas: D.eqOps, titulo: e => `${e.tag} · ${nomTipo(e.tipo)}`,
      campos: [{ k: 'tag', nombre: 'TAG', sinonimos: [], tipo: 'texto', valor: e => e.tag }, { k: 'mod', nombre: 'Módulo', sinonimos: [], tipo: 'cat', valor: e => e.mod, valores: MODV }, { k: 'tipo', nombre: 'Tipo de equipo', sinonimos: ['tipo'], tipo: 'cat', valor: e => nomTipo(e.tipo), valores: EQV }, { k: 'fab', nombre: 'Fabricante', sinonimos: [], tipo: 'cat', valor: e => e.fab }, { k: 'destino', nombre: 'Destino', sinonimos: ['clúster', 'locación'], tipo: 'cat', valor: e => e.destino || '' }, { k: 'valor', nombre: 'Valor', sinonimos: ['vale'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: e => e.valor }],
      columnas: ['mod', 'tipo', 'destino', 'valor'], orden: { k: 'valor', dir: -1 }, ficha: e => a('equipos', { e: { ops: '1' }, ficha: { id: String(e.i), tipo: 'eq' } }), verEn: () => a('equipos', { foco: true, e: { ops: '1' }, tabla: { id: T, f: { ubic: 'Entregado a operaciones (HC-1)' } } }) },
  ],
  cifras: D => {
    const E = D.eqSin, R = D.actSin, ej = de(R, 'ejecutada').length, ve = de(R, 'vencida'), pe = de(R, 'pendiente'), alto = E.filter(e => e.riesgo === 'Alto'), p30 = pe.filter(r => r.fecha_prog <= D.lim30), C = control(D, R), sr = E.filter(e => e.sin_base === 'ingreso'), val = suma(E, e => e.valor), bod = E.filter(e => e.ubic.startsWith('Bodega')).length, sit = E.filter(e => e.ubic.startsWith('Sitio')).length, cu = cumpl(R), nota = ` No cuenta los ${num(D.eqOps.length)} entregados a operaciones (HC-1).`;
    return [
      { id: 'equipos', nombres: ['equipos bajo control', 'cuántos equipos hay en preservación', 'equipos en preservación', 'total de equipos preservados'], valor: E.length, texto: `Hay ${eqs_(E.length)} bajo control: ${num(bod)} en bodega y ${num(sit)} en sitio, por ${cop(val)}.${nota}`, como: 'Equipos del anexo que no se han entregado a operaciones.', destino: a('resumen', { ficha: { id: 'control', tipo: 'leq' } }) },
      { id: 'valor', nombres: ['valor bajo preservación', 'cuánto valen los equipos en preservación', 'valor de los equipos preservados'], valor: Math.round(val), texto: `Los equipos bajo preservación valen ${cop(val)}: ${D.mods.map(m => `${m} ${cop(suma(E.filter(e => e.mod === m), e => e.valor))}`).join(' · ')}.${nota}`, como: 'Suma del valor total SAP de cada equipo.', destino: a('resumen', { ficha: { id: 'valor', tipo: 'leq' } }) },
      { id: 'cumplimiento', nombres: ['cumplimiento de preservación', 'cumplimiento a la fecha', 'porcentaje de cumplimiento de las rutinas', 'cumplimiento de las rutinas'], valor: cu == null ? null : r1(cu), texto: `El cumplimiento a la fecha es del ${pc(cu)}: ${num(ej)} rutinas ejecutadas de ${num(ej + ve.length)} con fecha hasta el corte.`, como: DEFS[0][1], destino: a('resumen') },
      { id: 'proyectadas', nombres: ['rutinas proyectadas', 'rutinas pendientes', 'preservaciones pendientes'], valor: pe.length, texto: `Hay ${rut_(pe.length)} proyectadas en ${eqs_(distintos(pe))}; ${num(p30.length)} en los próximos 30 días.`, como: DEFS[6][1], destino: a('resumen', { tabla: { id: T, f: { estado: 'pendiente' } } }) },
      { id: 'prox30', nombres: ['rutinas de los próximos 30 días', 'rutinas en los próximos 30 días', 'preservaciones de los próximos 30 días'], valor: p30.length, texto: `En los próximos 30 días hay ${rut_(p30.length)} en ${eqs_(distintos(p30))}.`, como: 'Rutinas sin ejecutar con fecha hasta 30 días después del corte.', destino: a('programacion', { ficha: { id: 'proyectadas', tipo: 'lrut' } }) },
      { id: 'vencidas', nombres: ['rutinas vencidas', 'preservaciones vencidas'], valor: ve.length, texto: ve.length ? `Hay ${plural(ve.length, 'rutina vencida', 'rutinas vencidas')} sin ejecutar: ${ve.slice(0, 5).map(r => `${r.tag}, programada el ${fechaCorta(r.fecha_prog)}`).join('; ')}.` : 'No hay rutinas vencidas.', como: DEFS[7][1], destino: a('rutinas', { ficha: { id: 'vencidas', tipo: 'lrut' } }) },
      { id: 'riesgoalto', nombres: ['equipos en riesgo alto', 'equipos con riesgo alto'], valor: alto.length, texto: `${plural(alto.length, 'equipo está', 'equipos están')} en riesgo alto (más de 180 días sin rutina), de ${num(E.length)}, por ${cop(suma(alto, e => e.valor))}.`, como: DEFS[1][1], destino: a('riesgo', { tabla: { id: T, f: { riesgo: 'Alto' } } }) },
      { id: 'sinrutina', nombres: ['equipos sin rutina ejecutada', 'equipos nunca preservados', 'equipos sin preservar'], valor: sr.length, texto: `${plural(sr.length, 'equipo no tiene', 'equipos no tienen')} ninguna rutina ejecutada en el anexo; su riesgo se cuenta desde el ingreso.`, como: 'Equipos sin fecha de ejecución en ninguna rutina.', destino: a('riesgo', { ficha: { id: 'sinrutina', tipo: 'leq' } }) },
      { id: 'brecha', nombres: ['brecha al corte', 'brecha de preservación', 'brecha entre programado y ejecutado'], valor: C.brecha, texto: `La brecha al corte es de ${rut_(C.brecha)}: ${num(C.af)} con fecha hasta el corte y ${num(C.he)} ejecutadas.`, como: DEFS[2][1], destino: a('programacion', { ficha: { id: 'brecha', tipo: 'lrut' } }) },
      { id: 'promprog', nombres: ['promedio mensual programado', 'rutinas programadas al mes en promedio'], valor: r1(C.mp), texto: `En promedio se programan ${num(C.mp, 1)} rutinas al mes (${plural(C.cerr.length, 'mes cerrado', 'meses cerrados')} desde ${mesCorto(D.desde)}).`, como: 'Meses cerrados del horizonte: el mes del corte no se cuenta.', destino: a('programacion') },
      { id: 'promejec', nombres: ['promedio mensual ejecutado', 'rutinas ejecutadas al mes en promedio', 'promedio de rutinas ejecutadas'], valor: r1(C.me), texto: `En promedio se ejecutan ${num(C.me, 1)} rutinas al mes (${plural(C.cerr.length, 'mes cerrado', 'meses cerrados')} desde ${mesCorto(D.desde)}).`, como: 'Rutinas con fecha de ejecución en cada mes cerrado.', destino: a('programacion') },
      { id: 'mejor', nombres: ['mes de mayor cumplimiento', 'mejor mes de preservación'], valor: C.mejor ? C.mejor.m : '', texto: C.mejor ? `El mes de mayor cumplimiento es ${mesCorto(C.mejor.m)}: ${porc(C.mejor.e, C.mejor.p)} (${num(C.mejor.e)} de ${num(C.mejor.p)} rutinas).` : 'No hay meses cerrados con tres rutinas o más.', como: 'Entre los meses cerrados con tres rutinas o más; si hay empate, el más reciente.', destino: a('programacion') },
      { id: 'critico', nombres: ['mes crítico', 'mes crítico de preservación', 'peor mes de preservación'], valor: C.peor ? C.peor.m : '', texto: C.peor ? `El mes crítico es ${mesCorto(C.peor.m)}: ${porc(C.peor.e, C.peor.p)} (${num(C.peor.e)} de ${num(C.peor.p)} rutinas).` : 'Ninguno: todos los meses cerrados están al 100 %.', como: DEFS[5][1], destino: a('programacion') },
      { id: 'entregados', nombres: ['equipos entregados a operaciones', 'entregados hc-1', 'cuántos equipos se han entregado a operaciones'], valor: D.eqOps.length, texto: `${eqs_(D.eqOps.length)} entregados a operaciones (HC-1), por ${cop(suma(D.eqOps, e => e.valor))}.`, como: DEFS[3][1], destino: a('equipos', { foco: true, e: { ops: '1' }, tabla: { id: T, f: { ubic: 'Entregado a operaciones (HC-1)' } } }) },
    ];
  },
  destinos: D => [
    { nombres: ['preservación', 'resumen de preservación'], texto: 'Preservación · Resumen', ir: a('resumen') },
    { nombres: ['programación de preservación', 'programación', 'carga proyectada', 'curva de preservación', 'curva acumulada'], texto: 'Preservación · Programación', ir: a('programacion') },
    { nombres: ['curva de todo el registro', 'todo el registro de preservación'], texto: 'Preservación · Programación con todo el registro', ir: a('programacion', { e: { hor: 'todo' } }) },
    { nombres: ['equipos de preservación', 'equipos en preservación', 'detalle de equipos de preservación'], texto: 'Preservación · Equipos', ir: a('equipos') },
    { nombres: ['equipos de preservación por valor', 'valor por ubicación'], texto: 'Preservación · Equipos medidos por valor', ir: a('equipos', { e: { wm: 'v' } }) },
    { nombres: ['rutinas', 'rutinas de preservación', 'detalle de rutinas'], texto: 'Preservación · Rutinas', ir: a('rutinas') },
    { nombres: ['puntualidad de ejecución', 'causas de no ejecución', 'comentarios de las rutinas'], texto: 'Preservación · Rutinas: puntualidad, causas y comentarios', ir: a('rutinas') },
    { nombres: ['riesgo', 'riesgo de preservación', 'equipos con más tiempo sin rutina'], texto: 'Preservación · Riesgo', ir: a('riesgo') },
    { nombres: ['cambios de preservación', 'cambios del corte de preservación'], texto: 'Preservación · Cambios del corte', ir: a('cambios') },
    { nombres: ['proyección mensual por equipos'], texto: 'Preservación · Proyección mensual por equipos', ir: a('resumen', { e: { pm: 'equipos' } }) },
    { nombres: ['proyección mensual por valor'], texto: 'Preservación · Proyección mensual por valor', ir: a('resumen', { e: { pm: 'valor' } }) },
    { nombres: ['equipos entregados', 'incluir entregados', 'entregados a operaciones'], texto: 'Preservación · Con los entregados (HC-1)', ir: a('equipos', { e: { ops: '1' } }) },
    ...Object.keys(EST).map(k => ({ nombres: [`rutinas ${ESTS[k].toLowerCase()}`, `preservaciones ${ESTS[k].toLowerCase()}`], texto: `Preservación · Rutinas ${ESTS[k].toLowerCase()}`, ir: a('rutinas', { foco: true, tabla: { id: T, f: { estado: k } } }) })),
    ...RIESGO.slice(0, 3).map(k => ({ nombres: [`riesgo ${k.toLowerCase()}`, `equipos en riesgo ${k.toLowerCase()}`], texto: `Preservación · Riesgo ${k.toLowerCase()} (${RIESGO_D[k]})`, ir: a('riesgo', { tabla: { id: T, f: { riesgo: k } } }) })),
    ...D.mods.map(m => ({ nombres: [`preservación del ${modN(m).toLowerCase()}`, `preservación ${m.toLowerCase()}`], texto: `Preservación · ${modN(m)}`, ir: a('resumen', { tabla: { id: T, f: { mod: m } } }) })),
    ...D.meses.filter(m => m >= D.desde).map(m => ({ nombres: [`rutinas de ${mesLargo(m).toLowerCase()}`, `preservación de ${mesLargo(m).toLowerCase()}`], texto: `Preservación · ${mesLargo(m)}`, ir: a('rutinas', { foco: true, tabla: { id: T, f: { mes: m } } }) })),
  ],
  especiales: [
    { ...definir(DEFS, TAB, corte), puntaje: q => { const s = plano(q), d = DEFS.findIndex(x => x[0].test(s)); return d >= 0 && quiere(q, /\bque (?:es|son|significa\w*|quiere decir)\b|\bsignific\w*|\bcomo se (?:calcula|mide|saca|cuenta|clasifica|define)\w*|\bdefin\w+/) && !/odb|inventario|asistencia|taladro/.test(s) ? AQUI.test(s) ? .97 : d < 6 && d !== 1 ? .9 : .7 : 0; } },
    { id: 'equipo', puntaje: (q, t) => { const n = porTag(t.D, q).length; if (n) return quiere(q, AQUI) ? .97 : quiere(q, /tracking|\bodb\b|inventario|dossier|ruta|taladro|asistencia/) ? .3 : quiere(q, /\btag\b|equipo|skid|bomba|transformador/) ? .85 : .6; return quiere(q, /preserva|rutina/) && quiere(q, /proxim|ultim|cuando|toca/) && (porLugar(t.D, q).length || !mesDe(t.D, q) && porNombre(t.D, q).length) ? .9 : 0; },
      responde: (q, t) => { const x = porTag(t.D, q); return deEquipo(x.length ? x : porLugar(t.D, q).length ? porLugar(t.D, q) : porNombre(t.D, q), q, t.D); } },
    { id: 'lugar', puntaje: (q, t) => quiere(q, AQUI) && locsDe(q).length && !porTag(t.D, q).length ? .9 : 0, responde: (q, t) => { const x = porLugar(t.D, q); return x.length ? deEquipo(x, q, t.D) : resp({ tablero: TAB, corte: corte(t.D), sinDatos: true, valor: 0, dato: `No tengo equipos en preservación para ${locsDe(q).map(l => l.texto).join(' y ')}.`, destino: a('equipos') }); } },
    { id: 'tag-no', puntaje: (q, t) => quiere(q, AQUI) && /\b[a-z]{2,6}-\d{2,5}[a-z0-9-]*\b/i.test(plano(q)) && !/hc-?1/i.test(q) && !porTag(t.D, q).length && !locsDe(q).length ? .9 : 0, responde: (q, t) => resp({ tablero: TAB, corte: corte(t.D), sinDatos: true, valor: 0, dato: `No tengo el TAG ${plano(q).match(/\b[a-z]{2,6}-\d{2,5}[a-z0-9-]*\b/)[0].toUpperCase()} en preservación.`, detalle: ['Revise el TAG o búsquelo por tipo de equipo o por locación.'], destino: a('equipos') }) },
    { id: 'cambios', puntaje: q => quiere(q, AQUI) && quiere(q, CORTE) || quiere(q, AQUI) && quiere(q, /reprogramad|recodificad|rutinas? nuevas?|ya no aparecen|equipos? (?:nuevos|retirados)|valor(?:es)? (?:actualiz|cambi)|cambi\w* (?:de|el|la) (?:valor|ubicacion)/) ? .94 : 0, responde: (q, t) => deCambios(q, t.D) },
    { id: 'comparar', puntaje: (q, t) => quiere(q, COMPARA) && quiere(q, AQUI) && lados(t.D, q) ? .95 : 0, responde: (q, t) => { const D = t.D, L = lados(D, q), es = (x, v) => L.k === 'lug' ? x.ubic.startsWith(v) : x[L.k] === v, g = v => ({ nombre: L.n(v), filas: { eq: D.eqSin.filter(e => es(e, v)), act: D.actSin.filter(r => es(r, v)) } }), x = g(L.v[0]), y = g(L.v[1]); return resp({ tablero: TAB, corte: corte(D), dato: `${x.nombre}: ${eqs_(x.filas.eq.length)} y ${pc(cumpl(x.filas.act) || 0)} de cumplimiento. ${y.nombre}: ${eqs_(y.filas.eq.length)} y ${pc(cumpl(y.filas.act) || 0)}.`, lista: enfrentar(x, y, MED), total: MED.length, valor: x.filas.eq.length - y.filas.eq.length, destino: a('resumen') }); } },
    { id: 'curva', puntaje: (q, t) => quiere(q, AQUI) && quiere(q, /curva|carga|del ano|en el ano|este ano|proximo ano|por mes|mes a mes|cada mes|mensual|en 20\d\d|acumulad/) && !quiere(q, /promedio|critico|mayor cumplimiento|ingresaron|por que/) && !mesDe(t.D, q) ? .93 : 0, responde: (q, t) => deCurva(q, t.D) },
    { id: 'mes', puntaje: (q, t) => quiere(q, AQUI) && mesDe(t.D, q) && !quiere(q, COMPARA) && !quiere(q, /vencid|electric|rotativ|instrument|riesgo|por (?:especialidad|tipo|modulo|fabricante|ubicacion)|ejecutaron/) ? .9 : 0, responde: (q, t) => deMes(q, t.D) },
    { id: 'vencidos', puntaje: q => quiere(q, /preservaci/) && quiere(q, /equipo/) && quiere(q, /vencid|atrasad/) && !modulosDe(q).length && !quiere(q, OPS) ? .9 : 0, responde: (q, t) => { const D = t.D, xs = de(D.actSin, 'vencida').sort((x, y) => x.fecha_prog < y.fecha_prog ? -1 : 1), n = distintos(xs); return resp({ tablero: TAB, corte: corte(D), valor: n, filas: xs.length, total: xs.length, dato: n ? `${plural(n, 'equipo tiene', 'equipos tienen')} la preservación vencida, con ${rut_(xs.length)} sin ejecutar.` : 'Ningún equipo tiene la preservación vencida.', detalle: [xs[0] && xs[0].coment ? `Comentario: ${String(xs[0].coment).slice(0, 200)}` : '', `Además, ${num(D.eqSin.filter(e => e.riesgo === 'Alto').length)} equipos llevan más de 180 días sin rutina (riesgo alto).`], lista: xs.map(r => ({ ...renR(r), s: `${renR(r).s} · ${falta(D, r.fecha_prog)}` })), destino: a('rutinas', { foco: true, tabla: { id: T, f: { estado: 'vencida' } } }), sugerencias: ['¿Qué equipos están en riesgo alto?'] }); } },
    { id: 'mastiempo', puntaje: q => quiere(q, /mas (?:tiempo|dias) sin (?:rutina|preserv)|llevan mas (?:tiempo|dias)|mas abandonad/) ? .98 : 0, responde: (q, t) => { const n = +(plano(q).match(/\b(\d{1,2})\b/) || [])[1] || 8, xs = t.D.eqSin.filter(e => e.dias_sin != null).sort((x, y) => y.dias_sin - x.dias_sin).slice(0, n); return resp({ tablero: TAB, corte: corte(t.D), valor: xs[0] ? xs[0].dias_sin : 0, filas: xs.length, total: xs.length, dato: `${xs[0].tag} es el que más tiempo lleva sin rutina: ${plural(xs[0].dias_sin, 'día', 'días')}.`, lista: xs.map(e => ({ t: `${e.tag} · ${plural(e.dias_sin, 'día', 'días')}`, s: `${nomTipo(e.tipo)} · ${e.mod} · ${e.ubic} · ${e.ultima_ejec ? `última ${fechaCorta(e.ultima_ejec)}` : `sin rutina, ingreso ${fechaCorta(e.fecha_ingreso)}`} · próxima ${fechaCorta(e.proxima)}` })), destino: a('riesgo') }); } },
    { id: 'cumplpor', puntaje: q => quiere(q, /cumplimiento/) && quiere(q, AQUI) && PORQ.some(x => x[0].test(plano(q))) && !quiere(q, COMPARA) ? .98 : 0, responde: (q, t) => { const D = t.D, [, que, de1, col] = PORQ.find(x => x[0].test(plano(q))), g = [...agrupar(D.actSin, de1)].map(([k, rs]) => [k, rs, cumpl(rs)]).filter(x => x[2] != null).sort((x, y) => x[2] - y[2] || y[1].length - x[1].length); return resp({ tablero: TAB, corte: corte(D), valor: r1(cumpl(D.actSin)), filas: g.length, total: g.length, dato: `Cumplimiento por ${que}: ${pc(cumpl(D.actSin))} en total.`, detalle: ['De menor a mayor. Cumplimiento = ejecutadas ÷ (ejecutadas + vencidas).'], lista: g.map(([k, rs, c]) => ({ t: `${k}: ${pc(c)}`, s: `${num(de(rs, 'ejecutada').length)} ejecutadas · ${plural(de(rs, 'vencida').length, 'vencida', 'vencidas')} · ${num(de(rs, 'pendiente').length)} proyectadas` })), destino: a(col) }); } },
    { id: 'causas', puntaje: q => quiere(q, AQUI) && quiere(q, /por que no se (?:ejecut|hiz|hic|realiz)|\bcausas?\b|motivos?\b/) && !quiere(q, DEFINE) ? .98 : 0, responde: (q, t) => { const D = t.D, xs = D.actSin.filter(r => r.causa), g = [...agrupar(xs, r => r.causa)].sort((x, y) => y[1].length - x[1].length); return resp({ tablero: TAB, corte: corte(D), valor: xs.length, filas: xs.length, total: g.length, sinDatos: !g.length, dato: g.length ? `${rut_(xs.length)} ${xs.length === 1 ? 'tiene' : 'tienen'} causa de no ejecución o reprogramación; la más repetida: ${g[0][0]} (${num(g[0][1].length)}).` : 'Ninguna rutina tiene registrada la causa de no ejecución.', lista: g.map(([k, rs]) => ({ t: `${k}: ${rut_(rs.length)}`, s: `${eqs_(distintos(rs))} · ${porc(rs.length, D.actSin.length)} de las rutinas` })), destino: a('rutinas') }); } },
    { id: 'prox30', puntaje: q => quiere(q, /proximos 30 dias/) && quiere(q, AQUI) && !modulosDe(q).length && !quiere(q, /electric|rotativ|instrument|riesgo|\bpor\b/) ? .98 : 0, responde: (q, t) => { const D = t.D, xs = de(D.actSin, 'pendiente').filter(r => r.fecha_prog <= D.lim30).sort((x, y) => x.fecha_prog < y.fecha_prog ? -1 : 1); return resp({ tablero: TAB, corte: corte(D), valor: xs.length, filas: xs.length, total: xs.length, dato: `En los próximos 30 días hay ${rut_(xs.length)} en ${eqs_(distintos(xs))}.`, detalle: [`Se cuentan desde el corte hasta el ${fechaCorta(D.lim30)}, como en el tablero.`], lista: xs.map(renR), destino: a('programacion', { ficha: { id: 'proyectadas', tipo: 'lrut' } }) }); } },
    { id: 'comentarios', puntaje: q => quiere(q, /comentario/) && quiere(q, /preserva|rutina/) ? .92 : 0, responde: (q, t) => { const g = [...agrupar(t.D.actSin.filter(r => r.coment), r => r.coment)].sort((x, y) => y[1].length - x[1].length); return resp({ tablero: TAB, corte: corte(t.D), valor: g.length ? g[0][1].length : 0, filas: g.length, total: 8, dato: g.length ? `El comentario más repetido está en ${rut_(g[0][1].length)}.` : 'Las rutinas no tienen comentarios.', lista: g.slice(0, 8).map(([k, rs]) => ({ t: String(k).slice(0, 160), s: `${rut_(rs.length)} · ${eqs_(distintos(rs))}` })), destino: a('rutinas') }); } },
    { id: 'protocolo', puntaje: q => quiere(q, /protocolo|que se (?:le )?hace|en que consiste|que incluye/) && quiere(q, AQUI) ? .93 : 0, responde: (q, t) => { const C = Object.values(t.D.tipos_act || {}), n = elige(q, C.map(x => x.nombre))[0], x = C.find(z => z.nombre === n); return resp({ tablero: TAB, corte: corte(t.D), dato: x ? `${x.nombre}: ${String(x.texto).replace(/\s+/g, ' ').slice(0, 420)}` : `Hay ${num(C.length)} protocolos de rutina: ${C.map(z => z.nombre).join(' · ')}.`, detalle: [x ? '' : 'Dígame cuál quiere ver.'], valor: C.length, destino: a('rutinas'), sugerencias: x ? [] : C.slice(0, 3).map(z => `¿Qué incluye el protocolo de ${z.nombre}?`) }); } },
  ],
  ejemplos: ['¿Qué equipos tienen la preservación vencida?', '¿Cuándo es la próxima preservación de EP-1150-2?', 'Muéstreme la curva de preservación del año', '¿Cuál es el cumplimiento de preservación?', '¿Qué equipos llevan más tiempo sin rutina?', 'Rutinas eléctricas de enero', '¿Cuál es el mes crítico de preservación?', 'Compare la preservación de M3 y M4'],
  pruebas: D => {
    const E = D.eqSin, R = D.actSin, C = control(D, R), des = { sec: SEC, tab: CL }, ne = f => E.filter(f).length, nr = f => R.filter(f).length, un = E.find(e => e.proxima && D.equipos.filter(x => junto(x.tag) === junto(e.tag)).length === 1 && e.acts.length > 2 && !locsDe(e.tag).length), pr = un.acts.filter(r => r.estado === 'pendiente').map(r => r.fecha_prog).sort()[0], ul = E.find(e => e.ultima_ejec && D.equipos.filter(x => junto(x.tag) === junto(e.tag)).length === 1), ent = D.eqOps.find(e => D.equipos.filter(x => junto(x.tag) === junto(e.tag)).length === 1), sig = masMes(D.TM, 1), an = D.TM.slice(0, 4), P = D.prev, max = [...E].filter(e => e.dias_sin != null).sort((x, y) => y.dias_sin - x.dias_sin)[0], may = (k, rs) => [...agrupar(rs, x => x[k])].sort((x, y) => y[1].length - x[1].length)[0][0];
    return [
      { q: '¿Qué equipos tienen la preservación vencida?', espera: { valor: distintos(de(R, 'vencida')), destino: des } },
      { q: 'cuantas rutinas vencidas hay', espera: { valor: de(R, 'vencida').length } },
      { q: `cuándo es la próxima preservación de ${un.tag}`, espera: { valor: pr, contiene: [fechaCorta(pr)] } },
      { q: `proxima preservacion del ${un.tag.toLowerCase().replace(/-/g, ' ')}`, espera: { valor: pr } },
      { q: `cual fue la ultima preservacion de ${ul.tag}`, espera: { contiene: [fechaCorta(ul.ultima_ejec)] } },
      { q: `cuantas rutinas tiene el equipo ${un.tag}`, espera: { valor: un.acts.length } },
      { q: `cuando le toca preservacion al ${ent.tag}`, espera: { contiene: [ent.tag] } },
      { q: 'proxima preservacion del tag ZZ-99999', espera: { sinDatos: true } },
      { q: 'cuántos equipos hay en preservación', espera: { valor: E.length } },
      { q: 'cuanto valen los equipos en preservacion', espera: { valor: Math.round(suma(E, e => e.valor)) } },
      { q: 'cumplimiento de preservacion', espera: { valor: r1(cumpl(R)) } },
      { q: '¿cuántas rutinas proyectadas hay?', espera: { valor: de(R, 'pendiente').length } },
      { q: 'rutinas de los próximos 30 días', espera: { valor: nr(r => r.estado === 'pendiente' && r.fecha_prog <= D.lim30) } },
      { q: 'cumplimiento de preservación por especialidad', espera: { valor: r1(cumpl(R)), contiene: [esp(R[0].esp)] } },
      { q: 'por qué no se ejecutaron las rutinas de preservación', espera: { valor: nr(r => r.causa) } },
      { q: 'que equipos estan en riesgo alto', espera: { valor: ne(e => e.riesgo === 'Alto') } },
      { q: 'equipos de preservacion por riesgo', espera: { contiene: ['Alto', 'Medio', 'Bajo'] } },
      { q: 'equipos sin rutina ejecutada', espera: { valor: ne(e => e.sin_base === 'ingreso') } },
      { q: 'qué equipos llevan más tiempo sin rutina', espera: { valor: max.dias_sin, contiene: [max.tag] } },
      { q: 'curva de preservacion del año', espera: { valor: nr(r => String(r.mes).startsWith(an)), destino: des } },
      { q: 'carga de preservacion que viene por mes', espera: { valor: nr(r => r.estado === 'pendiente') } },
      { q: `rutinas de preservación en ${MES[+sig.slice(5) - 1]}`, espera: { valor: nr(r => r.mes === sig) } },
      { q: 'preservaciones de este mes', espera: { valor: nr(r => r.mes === D.TM) } },
      { q: 'rutinas de preservacion del proximo mes en M4', espera: { valor: nr(r => r.mes === sig && r.mod === 'M4') } },
      { q: 'mes crítico de preservación', espera: { valor: C.peor ? C.peor.m : '' } },
      { q: 'mes de mayor cumplimiento de preservacion', espera: { valor: C.mejor.m } },
      { q: 'promedio mensual ejecutado de rutinas', espera: { valor: r1(C.me) } },
      { q: 'brecha de preservacion al corte', espera: { valor: C.brecha } },
      { q: 'equipos de preservacion por ubicacion', espera: { contiene: [may('ubic', E)] } },
      { q: 'equipos de preservación por fabricante', espera: { contiene: [may('fab', E)] } },
      { q: 'cuantos equipos en preservacion hay en M3', espera: { valor: ne(e => e.mod === 'M3') } },
      { q: 'cuantas bombas hay en preservacion', espera: { valor: ne(e => e.tipo === 'Bomba') } },
      { q: 'rutinas por especialidad', espera: { contiene: ['Eléctrica', 'Rotativa'] } },
      { q: 'cuántas rutinas eléctricas ejecutadas hay', espera: { valor: nr(r => r.esp === 'Electrica' && r.estado === 'ejecutada') } },
      { q: 'rutinas rotativas pendientes en M4', espera: { valor: nr(r => r.esp === 'Rotativa' && r.estado === 'pendiente' && r.mod === 'M4') } },
      { q: 'puntualidad de las rutinas ejecutadas', espera: { contiene: ['A tiempo'] } },
      { q: 'causas de no ejecucion de las rutinas', espera: { destino: des } },
      { q: 'comentarios mas frecuentes de las rutinas', espera: { destino: des } },
      { q: 'compare la preservación de M3 y M4', espera: { contiene: ['Módulo 3', 'Módulo 4', 'Cumplimiento'] } },
      { q: 'compare preservacion en bodega contra sitio', espera: { contiene: ['Bodega', 'Sitio'] } },
      { q: 'equipos entregados a operaciones', espera: { valor: D.eqOps.length } },
      { q: 'qué cambió en preservación frente al corte anterior', espera: { contiene: [P.corte_ant] } },
      { q: 'rutinas ejecutadas desde el corte anterior en preservacion', espera: { valor: P.ejec_nuevas || 0 } },
      { q: 'rutinas nuevas de preservación', espera: { valor: P.act_nuevas || 0 } },
      { q: 'qué significa HC-1 en preservación', espera: { contiene: ['entregados'] } },
      { q: 'como se calcula el riesgo de preservacion', espera: { contiene: ['180'] } },
      { q: 'de cuándo son los datos de preservación', espera: { contiene: [corte(D)] } },
      { q: 'preservacion del case 0020', espera: { contiene: ['0020'] } },
      { q: 'lléveme a la programación de preservación', espera: { destino: des } },
      { q: 'abra el riesgo de preservacion', espera: { destino: des } },
      { q: 'MUESTREME LAS RUTINAS VENCIDAS', espera: { destino: des } },
    ];
  },
};
