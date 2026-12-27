// Lo que el asistente sabe del tablero de Asistencias técnicas: qué le falta a cada una, cuándo ingresa cada vendor, los días, las ODS y la bitácora.
// Las cifras salen de los mismos datos y funciones de `s/asistencias.js`. «Hoy» es la fecha del control, no la del computador.
import { num } from '../../util.js';
import { fechaCorta, mesCorto, diasEntre, masDias, plural, porc, millones, suma, agrupar } from '../../comun.js';
import { ETAPAS, GRUPOS, SEM, SEM_O, DCAT, VIG, semDe, catDe, frente, esExt, listo, lunes, rangos, proximos } from '../../s/asistencias.js';
import { plano, palabras, utiles, raiz, elige, modulosDe, locsDe, quiere, COMPARA, DEFINE, resp, enfrentar, definir, solo, comienzo } from './tracking.js';

const TAB = 'Asistencias técnicas', SEC = 'asistencias', CL = 'asistencias', T = 'asi', TC = 'asi-con', TB = 'asi-bit';
const a = (tab, mas = {}) => ({ sec: SEC, tab: CL, e: { tab, ...mas.e }, ...(mas.tabla ? { tabla: mas.tabla } : {}), ...(mas.ficha ? { ficha: mas.ficha } : {}), ...(mas.foco ? { foco: true } : {}) });
const cop = n => `${millones(n || 0, 1)} COP`, corte = D => fechaCorta(D.meta.hoy), as_ = n => plural(n, 'asistencia', 'asistencias'), dia_ = n => `${num(n, 1)} ${n === 1 ? 'día' : 'días'}`, r1 = n => Math.round(n * 10) / 10;
const abiertas = D => D.ats.filter(x => x.ei < 6), quePend = (x, CK) => CK.filter((_, j) => !listo(x.chk[j]));
const ren = x => ({ t: `${x.id} · ${x.ven} · ${x.ubic}`, s: `${x.eq} · ${ETAPAS[x.ei]} · ${semDe(x.sem)[0]}${x.pend && x.ei < 6 ? ` · Falta: ${x.pend.slice(0, 160)}` : ''}`, ficha: { id: String(x.i) } });
const urg = xs => [...xs].sort((x, y) => SEM_O.indexOf(x.sem) - SEM_O.indexOf(y.sem) || (x.prox || x.freq || '9').localeCompare(y.prox || y.freq || '9'));
const VENS = D => D._vens || (D._vens = [...new Set([...D.ats.map(x => x.ven), ...D.contratos.map(k => k.ven)])]);
const vensDe = (D, q) => elige(q, VENS(D));
const primera = v => plano(v).split(' ')[0].replace(/[()]/g, '');
const mismo = (v, ps) => ps.some(p => p === v || primera(p) === primera(v));
const conId = (D, q) => { const ns = [...plano(q).matchAll(/\bat[\s-]*0*(\d{1,3})\b/g)].map(m => +m[1]); return ns.length ? D.ats.filter(x => ns.includes(+String(x.id).replace(/\D/g, ''))) : []; };
const odsClave = s => plano(s).replace(/[^a-z0-9]/g, '');
const conOds = (D, q) => { const s = odsClave(q); return D.contratos.filter(k => { const c = odsClave(k.ods); return c.length >= 5 && /\d/.test(c) && s.includes(c); }); };
const verLista = (f = {}, q = '') => a('lista', { foco: true, tabla: { id: T, q, f } });

const enPanorama = x => locsDe(x.ubic).slice(0, 1).map(l => `¿Qué le falta a ${l.texto} y quién es el responsable?`);
function deId(x, q, D) {
  const CK = D.meta.chk, p = quePend(x, CK), b = { tablero: TAB, corte: corte(D), filas: 1, destino: a('lista', { ficha: { id: String(x.i) } }) }, det = `${x.ven} · ${x.eq} · ${x.ubic} · ${frente(x.fr)}${x.mod ? ` ${x.mod}` : ''}.`;
  if (quiere(q, /respons|encargad|quien/)) return resp({ ...b, valor: x.resp || '', dato: x.resp ? `Responsable de ${x.id}: ${x.resp}.` : `${x.id} no tiene responsable registrado.`, detalle: [det, x.resp ? '' : 'El Panorama trae los responsables de los pendientes de cada clúster.'], sugerencias: x.resp ? [] : [`¿Qué le falta a ${x.id}?`, ...enPanorama(x)] });
  if (quiere(q, /bitacora|nota|novedad|que ha pasado|ultimo movimiento|seguimiento|historia/)) return resp({ ...b, valor: x.notas.length, total: x.notas.length, dato: `${x.id} tiene ${plural(x.notas.length, 'nota', 'notas')} en la bitácora${x.notas[0] ? `; la última es del ${fechaCorta(x.notas[0].f)}` : ''}.`, detalle: [det], lista: x.notas.map(n => ({ t: fechaCorta(n.f), s: n.t })) });
  if (quiere(q, /equipo|\bodb\b/) && quiere(q, /estado|lleg|donde|\besta\b|\bodb\b/)) return resp({ ...b, valor: x.esteq || '', sinDatos: !x.esteq && !x.lleg && !x.odb, dato: `Equipo de ${x.id}: ${x.esteq || 'sin estado registrado'}${x.lleg ? ` · llegada ${fechaCorta(x.lleg)}` : ''}.`, detalle: [det, x.odb ? `ODB: ${x.odb}.` : '', `Construcción: ${x.cons == null ? 'sin dato' : `${num(x.cons * 100)} %`}.`], sugerencias: [`¿Qué le falta a ${x.id}?`] });
  if (quiere(q, /cuando|fecha|ingres|programad|dias/)) return resp({ ...b, valor: x.prox || x.freq || '', dato: x.prox ? `${x.id}: el próximo día programado es el ${fechaCorta(x.prox)}.` : `${x.id} no tiene días programados${x.freq ? `; se requiere para el ${fechaCorta(x.freq)}` : ''}.`, detalle: [det, `Días contratados ${num(x.dias, 1)} · ejecutados ${num(x.dejec, 1)} · programados ${num(x.dpend, 1)}${x.pas ? ` · ${num(x.pas, 1)} ya pasaron sin registrar` : ''}.`, x.freq ? `Fecha requerida por la ruta del taladro: ${fechaCorta(x.freq)}.` : '', x.ei < 4 && x.pend ? `Antes de ingresar falta: ${x.pend}.` : ''] });
  return resp({ ...b, valor: p.length, dato: x.ei === 6 ? `${x.id} está cerrada.` : x.pend ? `A ${x.id} le falta: ${x.pend}.` : `${x.id} no tiene nada pendiente.`,
    detalle: [det, `${ETAPAS[x.ei]} · ${semDe(x.sem)[0]}${x.mot ? ` (${x.mot})` : ''}.`, p.length && x.ei < 6 ? `Checklist ${x.listos} de ${CK.length}; sin cumplir: ${p.join(', ')}.` : `Checklist ${x.listos} de ${CK.length}.`, `ODS ${x.ods || '—'} · requerida ${fechaCorta(x.freq)} · próximo día ${fechaCorta(x.prox)} · construcción ${x.cons == null ? '—' : `${num(x.cons * 100)} %`}.`, x.odb ? `ODB del equipo: ${x.odb}.` : ''], sugerencias: [`¿Cuándo ingresa ${x.id}?`, `¿Qué dice la bitácora de ${x.id}?`] });
}
// Las asistencias de un filtro (vendor, locación, frente, módulo, etapa, semáforo) y qué le falta a cada una.
function filtro(D, q) {
  const s = plano(q), f = {}, txt = [], tests = [], ven = vensDe(D, q), ls = locsDe(q), ms = modulosDe(q);
  if (ven.length) { const vs = [...new Set(D.ats.filter(x => mismo(x.ven, ven)).map(x => x.ven))]; tests.push(x => mismo(x.ven, ven)); if (vs.length === 1) f.ven = vs[0]; txt.push(`de ${vs.length ? vs.join(' y ') : ven.join(' y ')}`); }
  if (ls.length) { tests.push(x => ls.some(l => l.re.test(plano(`${x.ubic} ${x.eq}`)))); const us = [...new Set(D.ats.filter(x => ls.some(l => l.re.test(plano(x.ubic)))).map(x => x.ubic))]; if (us.length === 1) f.ubic = us[0]; txt.push(`en ${ls.map(l => l.texto).join(' y ')}`); }
  if (ms.length) { tests.push(x => ms.includes(x.mod)); if (ms.length === 1) f.mod = ms[0]; txt.push(`en ${ms.join(' y ')}`); }
  if (/exterior/.test(s)) { tests.push(esExt); f.fr = 'Exteriores'; txt.push('de Exteriores'); } else if (/estacion|centauros|facilidades/.test(s)) { tests.push(x => !esExt(x)); f.fr = 'Centauros'; txt.push('de Estaciones'); }
  const et = /sin solicitud/.test(s) ? 0 : /solicitud enviada/.test(s) ? 1 : /en tramite|ods creada/.test(s) && !/cuantas .*ods creada/.test(s) ? 2 : /listas? para (?:ingres|entrar)/.test(s) ? 3 : /en ejecucion|ejecutandose/.test(s) ? 4 : /falta (?:el )?cierre|por cerrar|sin cerrar/.test(s) ? 5 : /cerrad/.test(s) ? 6 : null;
  if (et != null) { tests.push(x => x.ei === et); f.etapa = String(et); txt.push(`en «${ETAPAS[et]}»`); }
  const sm = /atender hoy|\broj[oa]s?\b|urgente|critic/.test(s) ? 2 : /esta semana|amarill/.test(s) && !/ingres|program|dias/.test(s) ? 3 : /al dia|\bverdes?\b/.test(s) ? 4 : null;
  if (sm) { tests.push(x => x.sem === sm); f.sem = String(sm); txt.push(`en «${SEM[sm][0]}»`); }
  return { xs: D.ats.filter(x => tests.every(t => t(x))), f, txt: txt.join(' '), n: tests.length, ven, et };
}
function dePendientes(q, D) {
  const F = filtro(D, q), CK = D.meta.chk, todas = F.et === 6, xs = urg(todas ? F.xs : F.xs.filter(x => x.ei < 6)), falt = CK.map((t, j) => [t, xs.filter(x => !listo(x.chk[j])).length]).filter(z => z[1]).sort((x, y) => y[1] - x[1]);
  if (F.n && F.xs.length && quiere(q, /respons|encargad|\bquien/)) { const g = [...agrupar(F.xs.filter(x => x.resp), x => x.resp)].sort((x, y) => y[1].length - x[1].length); return resp({ tablero: TAB, corte: corte(D), valor: g.length, filas: g.length, total: g.length, dato: g.length ? `Las asistencias ${F.txt} tienen ${plural(g.length, 'responsable', 'responsables')}: ${g.slice(0, 4).map(x => x[0]).join(', ')}.` : `Las asistencias ${F.txt} no tienen responsable registrado.`, detalle: [g.length ? (F.xs.some(x => !x.resp) ? `Sin responsable registrado: ${F.xs.filter(x => !x.resp).map(x => x.id).slice(0, 8).join(', ')}.` : '') : F.xs.length ? `Lo que sí hay: ${as_(F.xs.length)} de ${[...new Set(F.xs.map(x => x.ven))].slice(0, 4).join(', ')}. El Panorama trae los responsables de los pendientes de cada clúster.` : ''], lista: g.length ? g.map(([k, x]) => ({ t: k, s: `${as_(x.length)}: ${x.map(y => y.id).slice(0, 8).join(', ')}` })) : F.xs.map(ren), sugerencias: F.xs.some(x => !x.resp) ? enPanorama(F.xs.find(x => !x.resp)) : [], destino: verLista(F.f) }); }
  if (!F.n || quiere(q, /por (?:proveedor|vendor)|cada (?:proveedor|vendor)/) && !F.ven.length) {
    const g = [...agrupar(xs, x => x.ven)].sort((x, y) => y[1].length - x[1].length);
    return resp({ tablero: TAB, corte: corte(D), valor: xs.length, filas: g.length, total: g.length, dato: `Hay ${as_(xs.length)} sin cerrar${F.txt ? ` ${F.txt}` : ''}, de ${plural(g.length, 'vendor', 'vendors')}.`, detalle: [`${SEM_O.slice(0, 3).map(s => `${SEM[s][0].toLowerCase()} ${num(xs.filter(x => x.sem === s).length)}`).join(' · ')}.`, falt.length ? `Lo que más falta: ${falt.slice(0, 3).map(([t, n]) => `${t} (${num(n)})`).join(', ')}.` : ''],
      lista: g.map(([v, rs]) => { const m = CK.map((t, j) => [t, rs.filter(x => !listo(x.chk[j])).length]).filter(z => z[1]).sort((x, y) => y[1] - x[1]).slice(0, 4); return { t: `${v}: ${as_(rs.length)}`, s: `${rs.map(x => x.id).slice(0, 6).join(', ')}${rs.length > 6 ? '…' : ''}${m.length ? ` · falta ${m.map(([t, n]) => `${t} (${n})`).join(', ')}` : ''}` }; }), destino: verLista(F.f), sugerencias: g.slice(0, 2).map(([v]) => `¿Qué le falta a ${v}?`) });
  }
  if (!F.xs.length) return resp({ tablero: TAB, corte: corte(D), sinDatos: true, valor: 0, filas: 0, dato: `No tengo asistencias ${F.txt}.`, destino: a('lista') });
  return resp({ tablero: TAB, corte: corte(D), valor: xs.length, filas: xs.length, total: xs.length, lista: xs.map(ren), destino: xs.length === 1 ? a('lista', { ficha: { id: String(xs[0].i) } }) : verLista(F.f), dato: xs.length ? `${as_(xs.length)} ${todas ? '' : 'sin cerrar '}${F.txt}.` : `Todas las asistencias ${F.txt} están cerradas (${num(F.xs.length)}).`,
    detalle: [falt.length && !todas ? `Falta en el checklist: ${falt.map(([t, n]) => `${t} (${num(n)})`).join(', ')}.` : ''], sugerencias: xs[0] ? [`¿Qué le falta a ${xs[0].id}?`, `¿Cuándo ingresa ${xs[0].id}?`] : [] });
}
function chkDe(D, q) { const s = plano(q), al = { 'Pólizas': /poliza/, 'Acta inicio': /acta(?: de)? inicio/, 'Equipo sitio': /equipo (?:ya )?en sitio|equipo sitio/, 'ODS creada': /ods creada|sin (?:la )?ods|con ods|no tienen (?:la )?ods/, Suscrita: /suscrit|sin firmar|firmada/, Solicitud: /\bsolicitud\b/, KOM: /\bkom\b|kick/, RSPA: /\brspa\b/, HSE: /\bhse\b/ }; return D.meta.chk.findIndex(t => al[t] ? al[t].test(s) : s.includes(plano(t))); }
function deChecklist(q, D) {
  const j = chkDe(D, q), CK = D.meta.chk, ab = abiertas(D), F = filtro(D, q.replace(/solicitud|ods creada/ig, ' ')), en = ab.filter(x => F.xs.includes(x)), si = quiere(q, /\b(?:con|tienen|ya)\b/) && !quiere(q, /sin |no tienen|falta|pendient/);
  if (j < 0) return resp({ tablero: TAB, corte: corte(D), valor: ab.length, filas: CK.length, total: 9, dato: `Avance del checklist en ${as_(ab.length)} abiertas:`, lista: CK.map((t, i) => [t, ab.filter(x => listo(x.chk[i])).length]).sort((x, y) => x[1] - y[1]).map(([t, n]) => ({ t: `${t}: ${porc(n, ab.length)}`, s: `${num(n)} de ${num(ab.length)} en Sí o N.A.` })), destino: a('resumen') });
  const xs = urg(en.filter(x => listo(x.chk[j]) === si));
  return resp({ tablero: TAB, corte: corte(D), valor: xs.length, filas: xs.length, total: xs.length, lista: xs.map(ren), destino: a('resumen'), dato: `${plural(xs.length, 'asistencia abierta', 'asistencias abiertas')} ${si ? 'con' : 'sin'} «${CK[j]}»${F.n ? ` ${F.txt}` : ''}, de ${num(en.length)}.`, detalle: [`Avance de ese ítem: ${porc(en.filter(x => listo(x.chk[j])).length, en.length)}.`] });
}
// Días programados: por defecto los próximos 21, como la pantalla; o la semana, el mes o el día que se diga.
function deIngresos(q, D, t = {}) {
  const hoy = D.meta.hoy, s = plano(q), F = filtro(D, q.replace(/esta semana|cerrad\w*|en ejecucion/ig, ' ')), lu = lunes(hoy), n = (s.match(/proximos? (\d+) dias/) || [])[1];
  const [d1, d2, cuando] = /\bhoy\b/.test(s) ? [hoy, hoy, `hoy (${fechaCorta(hoy)})`] : /\bmanana\b/.test(s) ? [masDias(hoy, 1), masDias(hoy, 1), `mañana (${fechaCorta(masDias(hoy, 1))})`] : /proxima semana|semana que viene/.test(s) ? [masDias(lu, 7), masDias(lu, 13), 'la próxima semana'] : /esta semana/.test(s) ? [hoy, masDias(lu, 6), 'lo que queda de esta semana'] : !n && t.fecha && t.fecha.hasta && t.fecha.hasta >= hoy ? [t.fecha.desde && t.fecha.desde > hoy ? t.fecha.desde : hoy, t.fecha.hasta, t.fecha.texto] : [hoy, masDias(hoy, n ? +n : 21), `los próximos ${n || 21} días`];
  const m = new Map(); F.xs.forEach(x => x.cal.forEach(p => { if (p.cod === 'P' && p.d >= d1 && p.d <= d2) (m.get(x) || m.set(x, []).get(x)).push(p.d); }));
  const g = [...m].sort((x, y) => x[1][0].localeCompare(y[1][0]));
  return resp({ tablero: TAB, corte: corte(D), valor: g.length, filas: g.length, total: g.length, dato: g.length ? `En ${cuando} hay ${as_(g.length)} con días programados${F.n ? ` ${F.txt}` : ''}; la primera, ${g[0][0].id} de ${g[0][0].ven}, el ${fechaCorta(g[0][1][0])}.`.replace('En hoy', 'Hoy').replace('En mañana', 'Mañana') : `No hay días programados en ${cuando}${F.n ? ` ${F.txt}` : ''}.`.replace('en hoy', 'hoy').replace('en mañana', 'mañana'),
    lista: g.map(([x, ds]) => ({ t: `${x.id} · ${x.ven} · ${x.ubic}`, s: `${rangos(ds)} · ${ETAPAS[x.ei]}${x.ei < 3 && x.pend ? ` · falta: ${x.pend.slice(0, 120)}` : ''}`, ficha: { id: String(x.i) } })), destino: a('dias', { tabla: { id: T, f: F.f } }), sugerencias: g[0] ? [`¿Qué le falta a ${g[0][0].id}?`] : [] });
}
const renK = k => ({ t: `ODS ${k.ods} · ${k.ven}`, s: `${k.est}${k.fin ? ` · hasta ${fechaCorta(k.fin)}` : ''} · ${k.val ? cop(k.val) : 'sin valor registrado'}${k.dc ? ` · ${num(k.hechos, 1)} de ${dia_(k.dc)}` : ''} · ${as_(k.nat || 0)}`, ficha: { id: String(k.i), tipo: 'ods' } });
function deContratos(q, D, t = {}) {
  const s = plano(q), o = conOds(D, q), ven = vensDe(D, q), b = { tablero: TAB, corte: corte(D) };
  if (o.length) { const k = o[0]; return resp({ ...b, filas: o.length, valor: Math.round(k.val), destino: a('contratos', { ficha: { id: String(k.i), tipo: 'ods' } }), dato: `ODS ${k.ods} de ${k.ven}: ${k.est.toLowerCase()}${k.fin ? `, hasta el ${fechaCorta(k.fin)}` : ''}${k.val ? `, por ${cop(k.val)}` : ''}.`,
    detalle: [`${k.obj ? `${String(k.obj).slice(0, 160)} · ` : ''}${frente(k.fr)}${k.marco ? ` · marco ${k.marco}` : ''}${k.adm ? ` · administrador ECP ${k.adm}` : ''}.`, k.dc ? `Días: contratados ${num(k.dc, 1)} · ejecutados ${num(k.hechos, 1)} · programados ${num(k.dpro || 0, 1)} · saldo ${num(k.saldo || 0, 1)}.` : '', k.ejec ? `Ejecutado estimado ${cop(k.ejec)} (${porc(k.ejec, k.val)}).` : '', k.notas ? `Notas: ${String(k.notas).slice(0, 220)}` : ''], lista: D.ats.filter(x => x.ods === k.ods).map(ren) }); }
  const rg = t.fecha && /venc|termin|acab/.test(s) ? t.fecha : null, e = rg ? '' : /por vencer|vencen|proxim\w* a vencer|30 dias/.test(s) ? 'Vence en ≤30 días' : /sin vigencia/.test(s) ? 'Sin vigencia registrada' : /vencid/.test(s) ? 'Vencida' : /suspendid/.test(s) ? 'Suspendida' : /vigente/.test(s) ? 'Vigente' : '', anio = (s.match(/\b20\d\d\b/) || [])[0], ext = /exterior/.test(s) ? true : /estacion|centauros/.test(s) ? false : null;
  const xs = D.contratos.filter(k => (!e || k.est === e) && (rg ? k.fin && (!rg.desde || k.fin >= rg.desde) && (!rg.hasta || k.fin <= rg.hasta) : !anio || k.anio === anio) && (!ven.length || mismo(k.ven, ven)) && (ext == null || esExt(k) === ext)).sort((x, y) => y.val - x.val), v = suma(xs, k => k.val), v0 = suma(xs, k => k.v0), ej = suma(xs, k => k.ejec), cv = xs.filter(k => k.val).length, que = [ven.length ? `de ${ven.join(' y ')}` : '', e ? `en estado «${e}»` : '', rg ? `con fin de vigencia en ${rg.texto}` : anio ? `de ${anio}` : '', ext == null ? '' : ext ? 'de Exteriores' : 'de Estaciones'].filter(Boolean).join(' '), plata = /valor|vale|cuanto|plata|monto|saldo|adicion/.test(s) && !/cuant[oa]s/.test(s);
  return resp({ ...b, valor: plata ? Math.round(/saldo/.test(s) ? v - ej : /adicion/.test(s) ? v - v0 : /ejecutado/.test(s) ? ej : v) : xs.length, filas: xs.length, total: xs.length, lista: xs.map(renK), sinDatos: !xs.length, dato: !xs.length ? `No hay ODS ${que}.` : plata && !v ? `Las ODS ${que} no tienen valor registrado en el control (${num(xs.length)}).` : plata ? `Las ODS ${que} valen ${cop(v)} (${num(cv)} de ${num(xs.length)} con valor registrado).`.replace('  ', ' ') : `${plural(xs.length, 'ODS', 'ODS')} ${que}${que ? '' : 'en el control'}${v ? `, por ${cop(v)}` : ''}.`,
    detalle: [v ? `Valor inicial ${cop(v0)} · adiciones ${cop(v - v0)} · ejecutado estimado ${cop(ej)} (${porc(ej, v)}) · saldo estimado ${cop(v - ej)}.` : '', !e && !plata && xs.length ? VIG.map(([t]) => [t, xs.filter(k => k.est === t).length]).filter(z => z[1]).map(([t, n]) => `${t.toLowerCase()} ${num(n)}`).join(' · ') : ''], destino: anio && !e && !rg && !ven.length ? a('contratos', { ficha: { id: anio, tipo: 'anio' } }) : a('contratos', { foco: true, tabla: { id: TC, q: ven[0] ? String(ven[0]).split(' ')[0] : '' } }) });
}
const MIDE = [[/sin registrar/, 'pas', 'sin registrar'], [/ejecutad|hecho|realizad/, 'dejec', 'ejecutados'], [/programad|por ejecutar|quedan|faltan/, 'dpend', 'programados'], [/contratad/, 'dias', 'contratados']];
function deDias(q, D) {
  const F = filtro(D, q.replace(/en ejecucion/ig, ' ')), [, k, t] = MIDE.find(x => x[0].test(plano(q))), n = r1(suma(F.xs, x => x[k])), xs = F.xs.filter(x => x[k]).sort((x, y) => y[k] - x[k]), otros = MIDE.filter(x => x[1] !== k).map(x => `${x[2]} ${num(suma(F.xs, y => y[x[1]]), 1)}`).join(' · ');
  return resp({ tablero: TAB, corte: corte(D), valor: n, filas: xs.length, total: xs.length, dato: `Las asistencias ${F.txt} tienen ${dia_(n)} ${t}.`, detalle: [`Además: ${otros}.`], lista: xs.map(x => ({ t: `${x.id} · ${x.ven} · ${x.ubic}`, s: `${dia_(x[k])} ${t} · ${x.eq}`, ficha: { id: String(x.i) } })), destino: a('dias', { tabla: { id: T, f: F.f } }) });
}
// Días del calendario por categoría (ejecutados, stand-by, cancelados…), con rango de fechas o agrupados por mes o semana.
const CATS = [[/stand/, ['S'], 'en stand-by'], [/cancelad/, ['C'], 'cancelados'], [/reprogramad/, ['R'], 'reprogramados'], [/sin informe/, ['X'], 'ejecutados sin informe'], [/con informe/, ['E'], 'ejecutados con informe'], [/sin registrar/, ['PV'], 'programados ya pasados sin registrar'], [/ejecutad|realizad|hecho/, ['E', 'X'], 'ejecutados'], [/programad|por ejecutar/, ['P', 'PV'], 'programados']];
const PERIODO = /por mes|cada mes|mes a mes|mensual|por semana|cada semana|semanal/, ajenoCal = /preservaci|rutina|taladro|turno|descanso|personal|inventario|\bodb\b|venc|requer|requier|\bods\b|bitacora|nota|movimiento/;
const pideCal = (q, t) => { const s = plano(q); return /asistenc|vendor/.test(s) && !ajenoCal.test(s) && !quiere(q, COMPARA) && !conId(t.D, q).length && (/dias?\b/.test(s) && (/stand|cancelad|reprogramad|(?:con|sin) informe/.test(s) || PERIODO.test(s) || t.fecha && !/proxim|esta semana|\bhoy\b|manana|ultimos/.test(s)) || t.fecha && /semana del/.test(s)); };
function deCalendario(q, D, t) {
  const s = plano(q), F = filtro(D, q.replace(/(?:esta )?semana|cancelad\w*|en ejecucion/ig, ' ')), cat = CATS.find(x => x[0].test(s)), fe = PERIODO.test(s) && !t.fecha ? null : t.fecha, sem = fe && /semana del/.test(s) ? lunes(fe.desde) : '';
  const d1 = sem || fe && fe.desde || '', d2 = sem ? masDias(sem, 6) : fe && fe.hasta || '', cuando = sem ? ` en la semana del ${fechaCorta(sem)}` : fe ? ` en ${fe.texto}` : '';
  const ps = F.xs.flatMap(x => x.cal.filter(p => (!cat || cat[1].includes(p.g)) && (!d1 || p.d >= d1) && (!d2 || p.d <= d2)).map(p => ({ x, d: p.d, g: p.g }))), porCat = xs => DCAT.map(([g, n]) => [n, xs.filter(p => p.g === g).length]).filter(z => z[1]).map(([n, k]) => `${n.toLowerCase()} ${num(k)}`).join(' · ');
  const b = { tablero: TAB, corte: corte(D), valor: ps.length, destino: a('dias', { tabla: { id: T, f: F.f } }), dato: ps.length ? `Hay ${dia_(ps.length)}${cat ? ` ${cat[2]}` : ' en el calendario'}${cuando}${F.n ? `, ${F.txt}` : ''}, en ${as_(new Set(ps.map(p => p.x)).size)}.` : `No hay días${cat ? ` ${cat[2]}` : ' marcados'} en el calendario de asistencias${cuando}${F.n ? `, ${F.txt}` : ''}.` };
  if (PERIODO.test(s) && ps.length) { const wk = /seman/.test(s), g = [...agrupar(ps, p => wk ? lunes(p.d) : p.d.slice(0, 7))].sort((x, y) => x[0] < y[0] ? -1 : 1), hoyK = wk ? lunes(D.meta.hoy) : D.meta.hoy.slice(0, 7), i = Math.max(0, Math.min(g.length - 8, g.findIndex(x => x[0] >= hoyK) - 4)), ven = g.findIndex(x => x[0] >= hoyK) < 0 ? g.slice(-8) : g.slice(i, i + 8); return resp({ ...b, filas: g.length, total: g.length, lista: ven.map(([k, xs]) => ({ t: `${wk ? `Semana del ${fechaCorta(k)}` : mesCorto(k)}: ${dia_(xs.length)}`, s: porCat(xs) })) }); }
  const g = [...agrupar(ps, p => p.x)].sort((x, y) => y[1].length - x[1].length);
  return resp({ ...b, filas: g.length, total: g.length, detalle: [!cat && ps.length ? `Por estado: ${porCat(ps)}.` : ''], lista: g.map(([x, xs]) => ({ t: `${x.id} · ${x.ven} · ${x.ubic}`, s: `${dia_(xs.length)}: ${rangos(xs.map(p => p.d).sort())}${cat ? '' : ` · ${porCat(xs)}`}`, ficha: { id: String(x.i) } })) });
}
// Cuadro «Estatus de asistencias técnicas»: frente contra etapa y semáforo.
function deEstatus(q, D) {
  const g = [['Exteriores', D.ats.filter(esExt)], ['Estaciones', D.ats.filter(x => !esExt(x))]], ren1 = xs => `${ETAPAS.map((t, i) => [t, xs.filter(x => x.ei === i).length]).filter(z => z[1]).map(([t, n]) => `${t.toLowerCase()} ${num(n)}`).join(' · ')} · semáforo: ${SEM_O.slice(0, 3).map(s => `${SEM[s][0].toLowerCase()} ${num(xs.filter(x => x.sem === s).length)}`).join(', ')}`;
  return resp({ tablero: TAB, corte: corte(D), valor: D.ats.length, filas: 2, total: 2, dato: `${as_(D.ats.length)}: ${g.map(([k, xs]) => `${num(xs.length)} de ${k}`).join(' y ')}.`, lista: g.map(([k, xs]) => ({ t: `${k}: ${as_(xs.length)} de ${plural(new Set(xs.map(x => x.ven)).size, 'vendor', 'vendors')}`, s: ren1(xs) })), destino: a('resumen') });
}
function deSaldoDias(q, D) {
  const ven = vensDe(D, q), xs = D.contratos.filter(k => k.dc && (!ven.length || mismo(k.ven, ven))).sort((x, y) => (y.saldo || 0) - (x.saldo || 0)), n = r1(suma(xs, k => k.saldo || 0));
  return resp({ tablero: TAB, corte: corte(D), valor: n, filas: xs.length, total: xs.length, sinDatos: !xs.length, dato: xs.length ? `Las ODS${ven.length ? ` de ${ven.join(' y ')}` : ''} tienen un saldo de ${dia_(n)}: ${num(suma(xs, k => k.dc), 1)} contratados y ${num(suma(xs, k => k.hechos), 1)} ejecutados.` : 'No hay ODS con días contratados para eso.', lista: xs.map(k => ({ t: `ODS ${k.ods} · ${k.ven}: ${dia_(r1(k.saldo || 0))}`, s: `contratados ${num(k.dc, 1)} · ejecutados ${num(k.hechos, 1)} · programados ${num(k.dpro || 0, 1)}`, ficha: { id: String(k.i), tipo: 'ods' } })), destino: a('contratos', { foco: true, tabla: { id: TC, q: ven[0] ? String(ven[0]).split(' ')[0] : '' } }) });
}
function deBitacora(q, D) {
  const s = plano(q), F = filtro(D, q), ids = new Set(F.xs.map(x => x.id)), n = (s.match(/ultimos? (\d+) dias/) || [])[1], ps = utiles(q, 'bitacora nota notas movimiento movimientos ultimo ultimos ultima ultimas gestion novedad novedades registrado registrados asistencia asistencias tecnicas tecnica vendor vendors proveedor'.split(' ')).filter(p => !/^\d+$/.test(p)).map(raiz);
  let xs = (D.hitos || []).filter(x => (!F.n || ids.has(x.at)) && (!n || diasEntre(x.f, D.meta.hoy) <= +n)); if (!F.n && ps.length) xs = xs.filter(x => ps.every(p => plano(`${x.at} ${x.ven} ${x.ubic} ${x.t}`).includes(p)));
  xs = [...xs].sort((x, y) => String(y.f).localeCompare(String(x.f)));
  return resp({ tablero: TAB, corte: corte(D), valor: xs.length, filas: xs.length, total: xs.length, sinDatos: !xs.length, dato: xs.length ? `${plural(xs.length, 'nota', 'notas')} en la bitácora${F.n ? ` ${F.txt}` : ps.length ? ` sobre «${ps.join(' ')}»` : ''}${n ? ` en los últimos ${n} días` : ''}; la más reciente es del ${fechaCorta(xs[0].f)}.` : 'No tengo notas de bitácora con eso.', lista: xs.map(x => ({ t: `${fechaCorta(x.f)} · ${x.at} · ${x.ven}`, s: String(x.t).slice(0, 220) })), destino: a('bitacora', { foco: true, tabla: { id: TB, q: F.ven.length ? String(F.ven[0]).split(' ')[0] : F.n ? '' : ps.join(' ') } }) });
}
const MED = [['Asistencias', r => r.length], ['Sin cerrar', r => r.filter(x => x.ei < 6).length], ['Atender hoy', r => r.filter(x => x.sem === 2).length], ['Checklist cumplido', r => { const b = r.filter(x => x.ei < 6); return b.length ? 100 * suma(b, x => x.listos) / (b.length * 9) : null; }, n => `${num(n)} %`], ['Días contratados', r => suma(r, x => x.dias), n => num(n, 1)], ['Días ejecutados', r => suma(r, x => x.dejec), n => num(n, 1)], ['Días programados', r => suma(r, x => x.dpend), n => num(n, 1)], ['Días sin registrar', r => suma(r, x => x.pas), n => num(n, 1)]];
function lados(D, q) {
  const s = plano(q), m = modulosDe(q); if (/exterior/.test(s) && /estacion|centauros|facilidades/.test(s)) return [['Exteriores', esExt], ['Estaciones', x => !esExt(x)]]; if (m.length > 1) return m.slice(0, 2).map(k => [k, x => x.mod === k]);
  const v = s.split(/\s(?:vs|versus|contra|con|y|e)\s|\bcompar\w*/).map(z => vensDe(D, z)[0]).filter(Boolean); return new Set(v).size > 1 ? [...new Set(v)].slice(0, 2).map(k => [k, x => mismo(x.ven, [k])]) : null;
}

const DEFS = [
  [/\bkom\b/, 'KOM: reunión de inicio con el vendor (kick-off meeting), uno de los pasos del checklist antes de ingresar.', a('lista')],
  [/\brspa\b/, 'RSPA: uno de los nueve pasos del checklist antes de ingresar. El tablero no trae el significado de la sigla.', a('lista')],
  [/\bhse\b/, 'HSE: salud, seguridad y medio ambiente. Último paso del checklist antes de ingresar.', a('lista')],
  [/\bods\b/, 'ODS: orden de servicio con la que se contratan los días de asistencia del vendor, dentro de un contrato marco.', a('contratos')],
  [/semaforo|\broj|amarill|verde|atender hoy/, 'Semáforo: rojo, atender hoy; amarillo, esta semana; verde, al día. El color y su motivo vienen del control.', a('resumen')],
  [/ejecutado estimado|valor ejecutado/, 'Ejecutado estimado = valor actual de la ODS × días ejecutados ÷ días contratados, sin pasar del 100 %.', a('contratos')],
  [/sin registrar/, 'Días sin registrar: días programados que ya pasaron y siguen sin marcarse como ejecutados.', a('dias')],
  [/stand/, 'Stand-by: día en que el vendor estuvo disponible sin ejecutar la asistencia.', a('dias')],
  [/checklist/, D => `Checklist antes de ingresar: ${D.meta.chk.join(' · ')}. Un paso cuenta como cumplido si está en Sí o en N.A.`, a('lista')],
  [/etapa/, `Etapas de una asistencia: ${ETAPAS.map((t, i) => `${i}. ${t}`).join(' · ')}.`, a('resumen')],
  [/saldo/, 'Saldo de una ODS: días contratados menos los ejecutados y los programados. En dinero, valor actual menos ejecutado estimado.', a('contratos')],
  [/asistencia/, 'Asistencia técnica: visita del vendor para instalar, probar o poner en marcha su equipo. Se controla en tres pasos: checklist, calendario de días y cierre.', a('resumen')],
];
const AQUI = /asisten|\bvendors?\b|\bods\b|bitacora|checklist|\bkom\b|\brspa\b|poliza|acta de inicio/, uno = solo;
const verEn = (f = {}) => { const fs = {}, q = []; Object.entries(f).forEach(([k, v]) => { v = k === 'id' || k === 'eq' ? comienzo(v) : uno(v); if (typeof v !== 'string') return; if (k === 'fr') fs.fr = v === 'Estaciones' ? 'Centauros' : v; else if (k === 'etapa') fs.etapa = String(ETAPAS.indexOf(v)); else if (k === 'sem') fs.sem = Object.keys(SEM).find(z => SEM[z][0] === v) || ''; else if (['mod', 'ubic', 'ven', 'ods', 'marco'].includes(k)) fs[k] = v; else if (k === 'id' || k === 'eq') q.push(v); }); return verLista(fs, q.join(' ')); };
const verCon = (f = {}) => a('contratos', { foco: true, tabla: { id: TC, q: ['ven', 'ods', 'marco', 'adm'].map(k => comienzo(f[k])).filter(x => typeof x === 'string').join(' ') } });
const MODV = { M3: ['modulo 3', 'm3'], M4: ['modulo 4', 'm4'], M5: ['modulo 5', 'm5'] };

export default {
  clave: CL, nombre: 'Asistencias técnicas de vendors',
  sinonimos: ['asistencias', 'asistencia técnica', 'asistencias técnicas', 'vendors', 'ods', 'checklist de ingreso', 'bitácora', 'contratos de vendors', 'asistensias', 'visitas de vendors', 'proveedores ingresan', 'proveedor ingresa', 'ingreso de proveedores', 'visitas de proveedores', 'vienen proveedores'],
  corte,
  tablas: D => [
    { id: 'asistencias', uno: 'asistencia', varios: 'asistencias', sinonimos: ['asistencia', 'asistencias', 'asistencias técnicas', 'visitas'], filas: D.ats, titulo: x => `${x.id} · ${x.ven} · ${x.ubic}`,
      campos: [
        { k: 'id', nombre: 'ID', sinonimos: ['número'], tipo: 'texto', valor: x => x.id }, { k: 'ven', nombre: 'Vendor', sinonimos: ['vendors', 'proveedor', 'proveedores', 'fabricante', 'contratista', 'empresa'], tipo: 'cat', valor: x => x.ven }, { k: 'eq', nombre: 'Equipo o alcance', sinonimos: ['equipo', 'alcance'], tipo: 'texto', valor: x => x.eq },
        { k: 'ubic', nombre: 'Ubicación', sinonimos: ['locación', 'locaciones', 'clúster', 'sitio'], tipo: 'cat', valor: x => x.ubic }, { k: 'fr', nombre: 'Frente', sinonimos: ['frentes'], tipo: 'cat', valor: x => frente(x.fr), valores: { Estaciones: ['estación', 'centauros', 'estacion centauros'], Exteriores: ['exterior'] } }, { k: 'mod', nombre: 'Módulo', sinonimos: ['modulos'], tipo: 'cat', valor: x => x.mod || '', valores: MODV },
        { k: 'etapa', nombre: 'Etapa', sinonimos: ['etapas', 'estado', 'estados'], tipo: 'cat', valor: x => ETAPAS[x.ei], valores: { 'ODS creada · en trámites': ['en trámite', 'en trámites'], 'Lista para ingresar': ['listas para ingresar', 'listas'], 'En ejecución': ['ejecutándose'], 'Ejecutada · falta cierre': ['falta cierre', 'por cerrar', 'ejecutadas'], Cerrada: ['cerradas'] } },
        { k: 'sem', nombre: 'Semáforo', sinonimos: ['color', 'prioridad'], tipo: 'cat', valor: x => semDe(x.sem)[0], valores: { 'Atender hoy': ['rojo', 'rojas', 'en rojo', 'urgentes'], 'Esta semana': ['amarillo', 'amarillas'], 'Al día': ['verde', 'verdes'] } }, { k: 'abi', nombre: 'Sin cerrar', sinonimos: ['abiertas', 'pendientes', 'pendiente', 'activas'], tipo: 'si', valor: x => x.ei < 6 },
        { k: 'ods', nombre: 'ODS', sinonimos: ['orden de servicio'], tipo: 'cat', valor: x => x.ods || '' }, { k: 'marco', nombre: 'Contrato marco', sinonimos: ['marco'], tipo: 'cat', valor: x => x.marco || '' }, { k: 'resp', nombre: 'Responsable', sinonimos: ['encargado', 'responsables'], tipo: 'cat', valor: x => x.resp || '' }, { k: 'odb', nombre: 'ODB', sinonimos: ['orden de compra'], tipo: 'texto', valor: x => x.odb ? String(x.odb) : '' },
        { k: 'falta', nombre: 'Qué falta', sinonimos: ['falta', 'pendiente de'], tipo: 'texto', valor: x => x.pend }, { k: 'esteq', nombre: 'Estado del equipo', sinonimos: [], tipo: 'cat', valor: x => x.esteq || '' }, { k: 'inff', nombre: 'Informe final', sinonimos: [], tipo: 'cat', valor: x => x.inff || '' }, { k: 'acta', nombre: 'Acta de cierre', sinonimos: [], tipo: 'cat', valor: x => x.acta || '' },
        { k: 'listos', nombre: 'Pasos del checklist cumplidos', sinonimos: ['checklist', 'pasos cumplidos'], tipo: 'num', valor: x => x.listos }, { k: 'dias', nombre: 'Días contratados', sinonimos: ['contratados'], tipo: 'num', suma: true, unidad: 'días', decimales: 1, valor: x => x.dias }, { k: 'dejec', nombre: 'Días ejecutados', sinonimos: [], tipo: 'num', suma: true, unidad: 'días', decimales: 1, valor: x => x.dejec }, { k: 'dpend', nombre: 'Días programados', sinonimos: ['días por ejecutar'], tipo: 'num', suma: true, unidad: 'días', decimales: 1, valor: x => x.dpend }, { k: 'pas', nombre: 'Días sin registrar', sinonimos: ['días pasados sin registrar'], tipo: 'num', suma: true, unidad: 'días', decimales: 1, valor: x => x.pas }, { k: 'infp', nombre: 'Informes pendientes', sinonimos: ['informes diarios pendientes'], tipo: 'num', suma: true, valor: x => x.infp },
        { k: 'cons', nombre: 'Avance de construcción', sinonimos: ['construcción', 'avance'], tipo: 'num', unidad: '%', valor: x => x.cons == null ? null : Math.round(x.cons * 100) },
        { k: 'freq', nombre: 'Fecha requerida', sinonimos: ['requerida', 'requeridas', 'se requiere', 'requiere', 'requieren'], tipo: 'fecha', valor: x => x.freq || '' }, { k: 'prox', nombre: 'Próximo día', sinonimos: ['próximo ingreso', 'ingresa', 'ingresan'], tipo: 'fecha', valor: x => x.prox || '' }, { k: 'ult', nombre: 'Último día', sinonimos: [], tipo: 'fecha', valor: x => x.ult || '' }, { k: 'lleg', nombre: 'Llegada del equipo', sinonimos: ['llegada a sitio'], tipo: 'fecha', valor: x => x.lleg || '' }, { k: 'vig', nombre: 'Vigencia de la ODS', sinonimos: ['vigencia'], tipo: 'fecha', valor: x => x.vig || '' }],
      columnas: ['eq', 'etapa', 'sem', 'freq', 'falta'], ficha: x => a('lista', { ficha: { id: String(x.i) } }), verEn },
    { id: 'contratos', uno: 'ODS', varios: 'ODS', sinonimos: ['ods', 'contratos', 'contrato', 'órdenes de servicio'], filas: D.contratos, titulo: k => `ODS ${k.ods} · ${k.ven}`,
      campos: [
        { k: 'ods', nombre: 'ODS', sinonimos: ['número'], tipo: 'texto', valor: k => k.ods }, { k: 'ven', nombre: 'Vendor', sinonimos: ['vendors', 'proveedor', 'proveedores', 'empresa'], tipo: 'cat', valor: k => k.ven }, { k: 'marco', nombre: 'Contrato marco', sinonimos: ['marco'], tipo: 'cat', valor: k => k.marco || '' }, { k: 'fr', nombre: 'Frente', sinonimos: [], tipo: 'cat', valor: k => frente(k.fr), valores: { Estaciones: ['estación', 'centauros'] } }, { k: 'adm', nombre: 'Administrador ECP', sinonimos: ['administrador', 'administradores', 'administran', 'administra', 'administrador de contrato'], tipo: 'cat', valor: k => k.adm || '' },
        { k: 'est', nombre: 'Vigencia', sinonimos: ['estado', 'estado de vigencia'], tipo: 'cat', valor: k => k.est, valores: { Vigente: ['vigentes'], Vencida: ['vencidas', 'vencidos'], Suspendida: ['suspendidas'], 'Sin vigencia registrada': ['sin vigencia'], 'Vence en ≤30 días': ['por vencer', 'próximas a vencer'] } }, { k: 'anio', nombre: 'Año', sinonimos: ['años'], tipo: 'cat', valor: k => k.anio },
        { k: 'val', nombre: 'Valor actual', sinonimos: ['valor', 'vale', 'valen', 'monto'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: k => k.val || null }, { k: 'v0', nombre: 'Valor inicial', sinonimos: [], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: k => k.v0 || null }, { k: 'ejec', nombre: 'Ejecutado estimado', sinonimos: ['valor ejecutado'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: k => k.ejec }, { k: 'dc', nombre: 'Días contratados', sinonimos: ['días'], tipo: 'num', suma: true, unidad: 'días', decimales: 1, valor: k => k.dc }, { k: 'hechos', nombre: 'Días ejecutados', sinonimos: [], tipo: 'num', suma: true, unidad: 'días', decimales: 1, valor: k => k.hechos }, { k: 'saldo', nombre: 'Saldo de días', sinonimos: ['saldo', 'días disponibles'], tipo: 'num', suma: true, unidad: 'días', decimales: 1, valor: k => k.saldo }, { k: 'nat', nombre: 'Asistencias', sinonimos: ['número de asistencias'], tipo: 'num', suma: true, valor: k => k.nat },
        { k: 'ini', nombre: 'Inicio', sinonimos: ['inicia', 'inician'], tipo: 'fecha', valor: k => k.ini || '' }, { k: 'fin', nombre: 'Fin de la vigencia', sinonimos: ['vence', 'vencen', 'hasta cuándo', 'fin'], tipo: 'fecha', valor: k => k.fin || '' }],
      columnas: ['est', 'fin', 'val', 'dc', 'saldo'], orden: { k: 'val', dir: -1 }, ficha: k => a('contratos', { ficha: { id: String(k.i), tipo: 'ods' } }), verEn: verCon },
    { id: 'notas', uno: 'nota de bitácora', varios: 'notas de bitácora', sinonimos: ['notas', 'bitácora', 'movimientos de gestión'], filas: D.hitos || [], titulo: n => `${n.at} · ${n.ven}`,
      campos: [{ k: 'f', nombre: 'Fecha', sinonimos: ['registradas'], tipo: 'fecha', valor: n => n.f || '' }, { k: 'ven', nombre: 'Vendor', sinonimos: ['proveedor'], tipo: 'cat', valor: n => n.ven }, { k: 'at', nombre: 'Asistencia', sinonimos: [], tipo: 'cat', valor: n => n.at }, { k: 'ubic', nombre: 'Ubicación', sinonimos: ['locación'], tipo: 'cat', valor: n => n.ubic }, { k: 't', nombre: 'Nota', sinonimos: ['texto'], tipo: 'texto', valor: n => n.t }],
      columnas: ['f', 'ubic', 't'], orden: { k: 'f', dir: -1 }, ficha: n => n.a ? a('bitacora', { ficha: { id: String(n.a.i) } }) : a('bitacora'), verEn: (f = {}) => a('bitacora', { foco: true, tabla: { id: TB, q: comienzo(f.ven) || comienzo(f.at) || '' } }) },
  ],
  cifras: D => {
    const A = D.ats, K = D.contratos, ab = abiertas(D), hoy = D.meta.hoy, s = n => A.filter(x => x.sem === n).length, dc = suma(A, x => x.dias), dj = suma(A, x => x.dejec), dp = suma(A, x => x.dpend), ps = suma(A, x => x.pas), v = suma(K, k => k.val), v0 = suma(K, k => k.v0), ej = suma(K, k => k.ejec), px = proximos(A, hoy), nPx = new Set(px.flatMap(p => p[1].map(x => x.id))).size, nk = e => K.filter(k => k.est === e).length, si = j => A.filter(x => x.chk[j] === 'Sí').length, n30 = (D.hitos || []).filter(n => diasEntre(n.f, hoy) <= 30).length, ext = A.filter(esExt).length;
    return [
      { id: 'total', nombres: ['cuántas asistencias hay', 'total de asistencias', 'asistencias técnicas en control'], valor: A.length, texto: `Hay ${as_(A.length)} en control: ${num(ext)} de Exteriores y ${num(A.length - ext)} de Estaciones; ${num(ab.length)} sin cerrar.`, como: 'Asistencias de la hoja Control.', destino: a('lista') },
      { id: 'hoy', nombres: ['asistencias para atender hoy', 'atender hoy', 'asistencias en rojo'], valor: s(2), texto: `${as_(s(2))} para atender hoy (rojo), ${num(s(3))} para esta semana y ${num(s(4))} al día.`, como: DEFS[4][1], destino: verLista({ sem: '2' }) },
      { id: 'ingresos', nombres: ['ingresos en 21 días', 'próximos ingresos de vendors'], valor: nPx, texto: `${as_(nPx)} con días programados en los próximos 21 días${px.length ? `; el próximo es el ${fechaCorta(px[0][0])}` : ''}.`, como: 'Asistencias con días programados desde hoy hasta dentro de 21 días.', destino: a('dias') },
      { id: 'djec', nombres: ['días de asistencia ejecutados', 'días ejecutados de asistencias'], valor: r1(dj), texto: `Se han ejecutado ${dia_(dj)} de ${num(dc, 1)} contratados (${porc(dj, dc)}).`, como: 'Días ejecutados frente a los contratados de todas las asistencias.', destino: a('dias') },
      { id: 'dpro', nombres: ['días de asistencia programados', 'días programados de asistencias'], valor: r1(dp), texto: `Hay ${dia_(dp)} programados por ejecutar y ${num(ps, 1)} que ya pasaron sin registrar.`, como: 'Días marcados como programados en el calendario.', destino: a('dias') },
      { id: 'pas', nombres: ['días sin registrar', 'días pasados sin registrar'], valor: r1(ps), texto: `${dia_(ps)} programados ya pasaron y siguen sin registrar${ps ? `, en ${as_(A.filter(x => x.pas).length)}: ${A.filter(x => x.pas).slice(0, 8).map(x => x.id).join(', ')}` : ''}.`, como: DEFS[6][1], destino: a('dias') },
      { id: 'infp', nombres: ['informes pendientes de asistencias', 'informes diarios pendientes', 'informes pendientes'], valor: suma(A, x => x.infp || 0), texto: `Hay ${plural(suma(A, x => x.infp || 0), 'informe diario pendiente', 'informes diarios pendientes')} en ${as_(A.filter(x => x.infp).length)}${A.some(x => x.infp) ? `: ${A.filter(x => x.infp).slice(0, 8).map(x => `${x.id} (${num(x.infp)})`).join(', ')}` : ''}.`, como: 'Informes diarios pendientes de cada asistencia en la hoja Control.', destino: a('lista') },
      { id: 'valor', nombres: ['valor de las ods', 'cuánto valen las ods', 'valor total de los contratos de vendors'], valor: Math.round(v), texto: `Las ODS valen ${cop(v)} (${num(K.filter(k => k.val).length)} de ${num(K.length)} con valor): inicial ${cop(v0)}, adiciones ${cop(v - v0)} y ejecutado estimado ${cop(ej)} (${porc(ej, v)}).`, como: DEFS[5][1], destino: a('contratos') },
      { id: 'ejec', nombres: ['ejecutado estimado de las ods', 'valor ejecutado de las ods'], valor: Math.round(ej), texto: `El ejecutado estimado de las ODS es ${cop(ej)}, el ${porc(ej, v)} del valor actual.`, como: DEFS[5][1], destino: a('contratos') },
      { id: 'saldo', nombres: ['saldo estimado de las ods', 'saldo de las ods'], valor: Math.round(v - ej), texto: `El saldo estimado de las ODS es ${cop(v - ej)}.`, como: DEFS[10][1], destino: a('contratos') },
      { id: 'vigentes', nombres: ['ods vigentes', 'contratos vigentes', 'cuántas ods vigentes'], valor: nk('Vigente'), texto: `De ${num(K.length)} ODS: ${VIG.map(([t]) => `${t.toLowerCase()} ${num(nk(t))}`).join(' · ')}.`, como: 'Estado de vigencia de la hoja Contratos.', destino: a('contratos') },
      { id: 'odscreada', nombres: ['asistencias con ods creada'], valor: si(1), texto: `${as_(si(1))} con la ODS creada, de ${num(A.length)}.`, como: 'Paso «ODS creada» del checklist en Sí.', destino: a('resumen') },
      { id: 'acta', nombres: ['asistencias con acta de inicio', 'asistencias con acta de inicio firmada'], valor: si(6), texto: `${as_(si(6))} con acta de inicio firmada, de ${num(A.length)}.`, como: 'Paso «Acta inicio» del checklist en Sí.', destino: a('resumen') },
      { id: 'sitio', nombres: ['asistencias con el equipo en sitio'], valor: si(7), texto: `${as_(si(7))} con el equipo ya en sitio, de ${num(A.length)}.`, como: 'Paso «Equipo sitio» del checklist en Sí.', destino: a('resumen') },
      { id: 'vendors', nombres: ['vendors en seguimiento', 'cuántos vendors hay'], valor: new Set(A.map(x => x.ven)).size, texto: `Hay ${num(new Set(A.map(x => x.ven)).size)} vendors en seguimiento.`, como: 'Vendors distintos con asistencia.', destino: a('resumen') },
      { id: 'mov30', nombres: ['movimientos en los últimos 30 días', 'notas de los últimos 30 días'], valor: n30, texto: `En los últimos 30 días se registraron ${plural(n30, 'movimiento', 'movimientos')} en la bitácora.`, como: 'Notas con fecha de los 30 días anteriores al control.', destino: a('bitacora') },
    ];
  },
  destinos: D => [
    { nombres: ['asistencias', 'asistencias técnicas', 'resumen de asistencias'], texto: 'Asistencias · Resumen', ir: a('resumen') },
    { nombres: ['lista de asistencias', 'tabla de asistencias', 'checklist de asistencias', 'checklist'], texto: 'Asistencias · Lista con checklist', ir: a('lista') },
    { nombres: ['calendario de asistencias', 'días de asistencia', 'próximos ingresos', 'calendario de vendors'], texto: 'Asistencias · Calendario', ir: a('dias') },
    ...[['sem', 'por semana'], ['mes', 'por mes'], ['at', 'por asistencia'], ['ods', 'por ODS']].map(([k, t]) => ({ nombres: [`días de asistencia ${t}`, `calendario de asistencias ${t}`], texto: `Asistencias · Días ${t}`, ir: a('dias', { e: { dv: k } }) })),
    { nombres: ['contratos de asistencias', 'contratos', 'ods', 'contratos de vendors'], texto: 'Asistencias · Contratos (ODS)', ir: a('contratos') },
    { nombres: ['bitácora', 'bitácora de asistencias', 'bitácora de gestión'], texto: 'Asistencias · Bitácora', ir: a('bitacora') },
    ...ETAPAS.map((t, i) => ({ nombres: [`asistencias ${t.toLowerCase()}`, `etapa ${t.toLowerCase()}`], texto: `Asistencias · ${t}`, ir: verLista({ etapa: String(i) }) })),
    ...SEM_O.map(s => ({ nombres: [`asistencias ${SEM[s][0].toLowerCase()}`, ...(s === 2 ? ['asistencias en rojo'] : s === 3 ? ['asistencias en amarillo'] : s === 4 ? ['asistencias en verde'] : [])], texto: `Asistencias · ${SEM[s][0]}`, ir: verLista({ sem: String(s) }) })),
    { nombres: ['asistencias de exteriores'], texto: 'Asistencias · Exteriores', ir: verLista({ fr: 'Exteriores' }) }, { nombres: ['asistencias de estaciones', 'asistencias de centauros'], texto: 'Asistencias · Estaciones', ir: verLista({ fr: 'Centauros' }) },
    ...[...new Set(D.ats.map(x => x.ven))].map(v => ({ nombres: [`asistencias de ${v.toLowerCase()}`], texto: `Asistencias · ${v}`, ir: verLista({ ven: v }) })),
    ...[...new Set(D.contratos.filter(k => k.v0 || k.v1).map(k => k.anio))].filter(y => /^\d/.test(y)).map(y => ({ nombres: [`ods de ${y}`, `contratos de ${y}`], texto: `Asistencias · ODS de ${y}`, ir: a('contratos', { ficha: { id: y, tipo: 'anio' } }) })),
  ],
  especiales: [
    { ...definir(DEFS, TAB, corte), puntaje: (qn, t) => { const q = t.q || qn; const s = plano(q), d = DEFS.findIndex(x => x[0].test(s)); return d < 0 || !DEFINE.test(s) || /inventario|tracking|\bodb\b|preservaci|taladro|dossier|que son los? pendient/.test(s) ? 0 : AQUI.test(s) || d < 3 || d === 5 || d === 7 ? .95 : /semaforo/.test(s) ? .7 : 0; } },
    { id: 'id', puntaje: (qn, t, q = t.q || qn) => conId(t.D, q).length ? quiere(q, /respons|encargad|\bquien/) ? 1.25 : .98 : 0, responde: (q, t) => deId(conId(t.D, q)[0], q, t.D) },
    { id: 'id-no', puntaje: (qn, t, q = t.q || qn) => /\bat[\s-]*\d{1,4}\b/.test(plano(q)) && !conId(t.D, q).length ? .95 : 0, responde: (q, t) => resp({ tablero: TAB, corte: corte(t.D), sinDatos: true, valor: 0, dato: `No tengo la asistencia ${plano(q).match(/\bat[\s-]*\d{1,4}\b/)[0].toUpperCase()}.`, detalle: [`Van de ${t.D.ats[0].id} a ${t.D.ats[t.D.ats.length - 1].id}.`], destino: a('lista') }) },
    { id: 'ods', puntaje: (qn, t, q = t.q || qn) => conOds(t.D, q).length ? .96 : 0, responde: (q, t) => deContratos(q, t.D, t) },
    { id: 'comparar', puntaje: (qn, t, q = t.q || qn) => quiere(q, COMPARA) && quiere(q, AQUI) && lados(t.D, q) ? .95 : 0, responde: (q, t) => { const [x, y] = lados(t.D, q).map(([nombre, f]) => ({ nombre, filas: t.D.ats.filter(f) })); return resp({ tablero: TAB, corte: corte(t.D), valor: x.filas.length - y.filas.length, filas: x.filas.length + y.filas.length, total: MED.length, dato: `${x.nombre}: ${as_(x.filas.length)}. ${y.nombre}: ${as_(y.filas.length)}.`, lista: enfrentar(x, y, MED), destino: a('resumen') }); } },
    { id: 'bitacora', puntaje: (qn, t, q = t.q || qn) => quiere(q, /bitacora|ultim[oa]s? (?:movimiento|nota|gestion)|notas de/) && !quiere(q, /preserva|tracking|\bodb\b|movimientos? de (?:material|inventario)|cuantos movimientos/) ? .93 : 0, responde: (q, t) => deBitacora(q, t.D) },
    { id: 'checklist', puntaje: (qn, t) => { const q = t.q || qn; if (!quiere(q, /asistenc|vendor|checklist|\bkom\b|\brspa\b|poliza/) || quiere(q, COMPARA)) return 0; const j = chkDe(t.D, q); return quiere(q, /checklist/) && !vensDe(t.D, q).length ? .92 : j >= 0 && quiere(q, /\bsin\b|falta|no tienen|pendient/) && !quiere(q, /sin solicitud|que (?:le )?falta/) ? .97 : 0; }, responde: (q, t) => deChecklist(q, t.D) },
    { id: 'ingresos', puntaje: (qn, t) => { const q = t.q || qn; const s = plano(q), v = vensDe(t.D, q).length, l = locsDe(q).length; return /taladro|turno|descanso|bodega|inventario|personal|odb|material/.test(s) || !/ingres|entra\b|entran|viene|vienen|llega\w*|programad|visita|calendario|proxim/.test(s) || /cuantos dias|falta|dias (?:de asistencias? )?(?:programad|ejecutad|contratad)/.test(s) ? 0 : /asistenc|vendor|proveedor.*ingres/.test(s) ? /ingres|entra|viene|visita|llega|programad|proxim/.test(s) && !/listas? para/.test(s) ? .99 : .3 : v && /ingres|entra|viene|visita/.test(s) ? .97 : /ingres/.test(s) && l ? .6 : 0; }, responde: (q, t) => deIngresos(q, t.D, t) },
    { id: 'contratos', puntaje: (qn, t) => { const q = t.q || qn; const s = plano(q); if (!/\bods\b|contrato/.test(s) || /por (?:vendor|proveedor|ano|frente|vigencia|estado|administrador)|ods creada|sin ods|top|mayor|mas (?:cara|costosa)|\b(?:las|los) \d+\b|asistenc|que falta/.test(s)) return 0; return vensDe(t.D, q).length || /vigente|vencid|venc|suspendid|sin vigencia|valor|vale|saldo|adicion|20\d\d/.test(s) ? .98 : 0; }, responde: (q, t) => deContratos(q, t.D, t) },
    { id: 'dias', puntaje: (qn, t, q = t.q || qn) => quiere(q, /dias/) && MIDE.some(x => x[0].test(plano(q))) && !quiere(q, COMPARA) && !quiere(q, /\bpor (?!ejecut)|preservaci|taladro|turno|\bods\b|mas dias|mayor/) && filtro(t.D, q).n ? .98 : 0, responde: (q, t) => deDias(q, t.D) },
    { id: 'calendario', puntaje: (qn, t, q = t.q || qn) => pideCal(q, t) ? .99 : 0, responde: (q, t) => deCalendario(q, t.D, t) },
    { id: 'estatus', puntaje: (qn, t, q = t.q || qn) => quiere(q, /asistenc/) && (quiere(q, /frente/) && quiere(q, /semaforo|etapa/) || quiere(q, /\bestatus\b/) && !filtro(t.D, q).n) ? .98 : 0, responde: (q, t) => deEstatus(q, t.D) },
    { id: 'saldo-dias', puntaje: (qn, t, q = t.q || qn) => quiere(q, /dias/) && quiere(q, /\bods\b|contrato/) && quiere(q, /saldo|quedan|sobran|disponib/) && !conOds(t.D, q).length ? .99 : 0, responde: (q, t) => deSaldoDias(q, t.D) },
    { id: 'pendientes', puntaje: (qn, t) => { const q = t.q || qn; const s = plano(q), v = vensDe(t.D, q).length, l = locsDe(q).length, asi = /asistenc/.test(s); if (/inventario|\bodb\b|preservaci|dossier|informes?|\bods\b.*(?:valor|vigen)|cuantos dias|dias (?:contrat|ejecut|program)/.test(s) || quiere(q, COMPARA)) return 0; if (/atender hoy/.test(s)) return /asistenc|vendor/.test(s) ? .98 : .7; const pide = /falta|pendient|sin cerrar|abiert|que (?:tiene|necesita)|como va|estado|resumen/.test(s); if (asi && (v || l) && /respons|encargad|\bquien/.test(s)) return .98; return asi && pide && !/por (?:etapa|semaforo|modulo|frente|ubicacion|responsable)/.test(s) ? .95 : asi && (v || l) && !/cuantas .*por/.test(s) ? .9 : /vendor/.test(s) && pide ? .93 : v && /que (?:le )?(?:falta|necesita)/.test(s) ? .93 : 0; }, responde: (q, t) => dePendientes(q, t.D) },
  ],
  ejemplos: ['¿Qué asistencias están pendientes por proveedor y qué les falta?', '¿Qué le falta a Hitachi para ingresar?', '¿Qué vendors ingresan esta semana?', '¿Cuáles asistencias hay que atender hoy?', '¿Qué le falta a la AT-008?', '¿Cuánto valen las ODS y cuánto se ha ejecutado?', '¿Qué ODS están vencidas?', 'Compare las asistencias de exteriores y estaciones'],
  pruebas: D => {
    const A = D.ats, K = D.contratos, ab = abiertas(D), CK = D.meta.chk, hoy = D.meta.hoy, des = { sec: SEC, tab: CL }, n = f => A.filter(f).length, k = e => K.filter(x => x.est === e).length, hit = A.find(x => /HITACHI/i.test(x.ven)).ven, sl = A.find(x => /SLACOL/i.test(x.ven)).ven, x1 = A.find(x => x.pend && x.ei < 6), xp = A.find(x => x.prox), xn = A.find(x => x.notas.length), xr = A.find(x => x.resp), o1 = K.find(x => /\d{4,}/.test(x.ods) && x.val) || K[0], px = new Set(proximos(A, hoy).flatMap(p => p[1].map(x => x.id))).size, man = masDias(hoy, 1), j = t => CK.indexOf(t), sin = t => ab.filter(x => !listo(x.chk[j(t)])).length, may = [...agrupar(ab, x => x.ven)].sort((x, y) => y[1].length - x[1].length)[0][0], v = suma(K, x => x.val), y26 = K.filter(x => x.anio === '2026').length;
    return [
      { q: '¿Qué asistencias técnicas están pendientes por proveedor y qué le falta a cada una?', espera: { valor: ab.length, contiene: [may], destino: des } },
      { q: 'que le falta a hitachi para ingresar', espera: { valor: n(x => x.ven === hit && x.ei < 6), contiene: [hit] } },
      { q: 'asistencias pendientes de slacol', espera: { valor: n(x => x.ven === sl && x.ei < 6) } },
      { q: `qué le falta a la ${x1.id}`, espera: { contiene: [x1.pend.slice(0, 25)], destino: des } },
      { q: `que falta para la ${x1.id.toLowerCase().replace('-', ' ')}`, espera: { contiene: [x1.id] } },
      { q: `cuando ingresa la ${xp.id}`, espera: { valor: xp.prox, contiene: [fechaCorta(xp.prox)] } },
      { q: `que dice la bitacora de ${xn.id}`, espera: { valor: xn.notas.length } },
      { q: `quien es el responsable de la ${xr.id}`, espera: { contiene: [xr.id] } },
      { q: 'qué le falta a la AT-999', espera: { sinDatos: true } },
      { q: 'cuántas asistencias hay', espera: { valor: A.length } },
      { q: 'cuantas asistencias hay para atender hoy', espera: { valor: n(x => x.sem === 2) } },
      { q: 'asistencias en rojo', espera: { valor: n(x => x.sem === 2) } },
      { q: 'asistencias por etapa', espera: { contiene: [ETAPAS[1]] } },
      { q: 'asistencias por vendor', espera: { contiene: ['HITACHI'] } },
      { q: 'asistensias por semaforo', espera: { contiene: ['Atender hoy'] } },
      { q: 'cuantas asistencias hay en M4', espera: { valor: n(x => x.mod === 'M4') } },
      { q: 'cuántas asistencias están sin solicitud', espera: { valor: n(x => x.ei === 0) } },
      { q: 'asistencias listas para ingresar', espera: { valor: n(x => x.ei === 3) } },
      { q: 'que asistencias estan en ejecucion', espera: { valor: n(x => x.ei === 4) } },
      { q: 'cuantas asistencias cerradas hay', espera: { valor: n(x => x.ei === 6) } },
      { q: 'asistencias pendientes de exteriores', espera: { valor: n(x => esExt(x) && x.ei < 6) } },
      { q: '¿qué vendors ingresan en los próximos 21 días?', espera: { valor: px, destino: des } },
      { q: 'que vendors ingresan mañana', espera: { valor: n(x => x.cal.some(p => p.cod === 'P' && p.d === man)) } },
      { q: 'cuándo ingresa hitachi a la asistencia técnica', espera: { destino: des } },
      { q: 'asistencias sin pólizas', espera: { valor: sin('Pólizas') } },
      { q: 'que asistencias no tienen KOM', espera: { valor: sin('KOM') } },
      { q: 'avance del checklist de asistencias', espera: { contiene: ['KOM', 'HSE'] } },
      { q: 'cuantos dias de asistencia se han ejecutado', espera: { valor: r1(suma(A, x => x.dejec)) } },
      { q: 'días de asistencia programados', espera: { valor: r1(suma(A, x => x.dpend)) } },
      { q: 'dias sin registrar en asistencias', espera: { valor: r1(suma(A, x => x.pas)) } },
      { q: 'cuantos dias contratados tiene hitachi en asistencias', espera: { valor: r1(suma(A.filter(x => x.ven === hit), x => x.dias)) } },
      { q: 'quien es el responsable de las asistencias de hitachi', espera: { valor: new Set(A.filter(x => x.ven === hit && x.resp).map(x => x.resp)).size } },
      { q: 'cuantos informes pendientes hay en asistencias', espera: { valor: suma(A, x => x.infp || 0) } },
      ...A.filter(x => !x.resp).slice(0, 1).map(x => ({ q: `quien es el responsable de ${x.id}`, espera: { contiene: ['no tiene responsable registrado'] } })),
      { q: 'dias de standby de asistencias', espera: { valor: A.flatMap(x => x.cal).filter(p => p.g === 'S').length } },
      { q: 'dias de asistencia en enero de 2027', espera: { valor: A.flatMap(x => x.cal).filter(p => p.d.startsWith('2027-01')).length } },
      { q: 'dias programados de asistencias por mes', espera: { valor: A.flatMap(x => x.cal).filter(p => p.g === 'P' || p.g === 'PV').length } },
      { q: 'saldo de dias por ods', espera: { valor: r1(suma(D.contratos.filter(k => k.dc), k => k.saldo || 0)) } },
      { q: 'asistencias por frente y semaforo', espera: { valor: A.length, contiene: ['Exteriores', 'Estaciones'] } },
      { q: 'que asistencias no tienen ods', espera: { valor: sin('ODS creada') } },
      { q: 'explique el semáforo de asistencias', espera: { contiene: ['atender hoy'] } },
      { q: 'cuánto valen las ODS', espera: { valor: Math.round(v) } },
      { q: 'ejecutado estimado de las ods', espera: { valor: Math.round(suma(K, x => x.ejec)) } },
      { q: 'saldo de las ods', espera: { valor: Math.round(v - suma(K, x => x.ejec)) } },
      { q: 'que ods estan vencidas', espera: { valor: k('Vencida') } },
      { q: 'cuántas ODS vigentes hay', espera: { valor: k('Vigente') } },
      { q: 'ods sin vigencia registrada', espera: { valor: k('Sin vigencia registrada') } },
      { q: `como va la ods ${o1.ods}`, espera: { valor: Math.round(o1.val), contiene: [o1.ven] } },
      { q: 'ods de 2026', espera: { valor: y26 } },
      { q: 'las 3 ods de mayor valor', espera: { contiene: [[...K].sort((x, y) => y.val - x.val)[0].ods] } },
      { q: 'compare las asistencias de exteriores y estaciones', espera: { valor: n(esExt) - n(x => !esExt(x)) } },
      { q: 'compare asistencias de hitachi con slacol', espera: { contiene: [hit, sl] } },
      { q: 'últimos movimientos de la bitácora de asistencias', espera: { valor: (D.hitos || []).length } },
      { q: 'que es una ODS en asistencias', espera: { contiene: ['orden de servicio'] } },
      { q: 'qué significa el semáforo de asistencias', espera: { contiene: ['rojo'] } },
      { q: 'de cuando son los datos de asistencias', espera: { contiene: [corte(D)] } },
      { q: 'lléveme al calendario de asistencias', espera: { destino: des } },
      { q: 'abra la bitacora de asistencias', espera: { destino: des } },
      { q: 'MUESTREME LOS CONTRATOS DE VENDORS', espera: { destino: des } },
    ];
  },
};
