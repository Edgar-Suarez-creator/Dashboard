// Asistente · Panorama 3 meses: qué le falta a cada clúster antes de que entre el taladro, quién responde, asistencias cercanas y equipos por llegar.
// Las cifras salen de s/panorama.js. Inventario: inventario/04_panorama.md
import { num } from '../../util.js';
import { fechaCorta, diasEntre, masDias, plural, suma } from '../../comun.js';
import { NIVEL, REGLA, SEC, PLAZO, LLEGA, cumple, abierto } from '../../s/panorama.js';
import { nor, DATO_DE, enPantalla as abierta, umbral, PIDE, periodo, area, canon, locsEn, talEn, arma, lst, filtrosDe, hoyDe, hoyReal, enDias } from './ruta.js';

const TAB = 'Panorama 3 meses';
const ir = (tab = 'clusters', tabla, ficha) => ({ sec: 'planeacion', tab: 'panorama', e: { tab }, ...(tabla ? { tabla, foco: true } : {}), ...(ficha ? { ficha } : {}) });
const irCl = (f = {}, q = '') => ir('clusters', { id: 'pan', q, f }), irAt = (f = {}, q = '') => ir('ats', { id: 'pan-at', q, f }), irLl = (f = {}, q = '') => ir('equipos', { id: 'pan-lleg', q, f });
const irFalta = () => ir('clusters', null, { id: 'faltan', tipo: 'lista' });
const irK = (k, key = '') => ir('clusters', null, { id: String(k.i), tipo: key });
const R = (D, x) => arma({ tablero: TAB, corte: D.meta.hoy, ...x });
const junta = (...xs) => xs.map(x => String(x ?? '').trim()).filter(Boolean).join(' · ');
const unicos = xs => [...new Set(xs.map(x => String(x ?? '').trim()).filter(Boolean))];
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const bajo = s => String(s || '').toLowerCase().replace(/\b(odb|ods|hc1|ac1|qa|sap|ncr)\b/g, x => x.toUpperCase());
const pesos = n => `$ ${num(Math.round(n || 0))}`;
const nivel = k => bajo(NIVEL[k.nivel] || 'sin estado');
const entrada = k => k.dentro ? `taladro en sitio hasta el ${fechaCorta(k.fin)}` : `el taladro entra el ${fechaCorta(k.ini)}, ${enDias(k.dias)} del corte`.replace(', en ', ', a ');

const MAPA = new WeakMap();
const mapa = D => MAPA.get(D) || (MAPA.set(D, new Map(D.clusters.flatMap(k => [[canon(k.loc), k], [canon(k.nombre), k]].filter(x => x[0])))), MAPA.get(D));
const locs = (q, D) => locsEn(q, mapa(D));
// Una locación que solo aparece en asistencias, llegadas o equipos que faltan.
const otras = new WeakMap();
const mapaO = D => otras.get(D) || (otras.set(D, new Map([...D.ats.map(a => a.ubic), ...D.ats.map(a => a.loc), ...D.llegadas.map(l => l.sp)].filter(x => canon(x)).map(x => [canon(x), { k: canon(x), n: x }]))), otras.get(D));

// Palabras que nombran cada uno de los nueve detalles.
const PAL = {
  at: /\b(asistencias?|visitas? tecnicas?|vendors?)\b/, cert: /\b(certificados? pendientes?|certificados|punch|pendientes (abiertos|punch)|listas? de pendientes)\b/, hc1: /\bhc ?1\b|\bdossier(es)?\b|\bentrega a operaciones\b/, ac1: /\bac ?1\b/, gar: /\bgarantias?\b/, ncr: /\b(ncr|no conformidad(es)?|qa|calidad)\b/,
  inv: /\b(inventario|en bodega|materiales en bodega|valor)\b/, trk: /\b(tracking|por llegar|por recibir|sin recibir|sin orden de compra|materiales)\b/, req: /\b(equipos?|skids?|variador(es)?|trafos?|transformador(es)?)\b/,
};
const detalleEn = n => ['at', 'cert', 'hc1', 'ac1', 'gar', 'ncr', 'inv', 'trk', 'req'].find(k => PAL[k].test(n));
const REQ = { entregado: 'entregado', bodega: 'en bodega', odb: 'con ODB sin llegar', comprar: 'pendiente comprar' };

// Renglones de un detalle: { t, d, s, mal (sigue pendiente), quien }
function renglones(k, key, D) {
  if (key === 'req') return k.req.map(r => ({ t: r.eq, d: REQ[r.est] || 'sin estado', s: junta(r.pozo && `pozo ${r.pozo}`, r.prov), mal: r.est !== 'entregado', quien: r.prov }));
  if (key === 'at') return k.d_at.map(a => { const f = D.chkn.filter((n, i) => !cumple((a.chk || [])[i])); return { t: `${a.id} · ${a.ven}`, d: a.prox ? fechaCorta(a.prox) : a.etapa, s: junta(a.eq, a.prox ? a.etapa : '', String(a.falta || '').replace(/^[✔✓]\s*/, ''), f.length ? `checklist sin ${f.join(', ')}` : 'checklist completo', a.resp && `responde ${a.resp}`), mal: !/^[67]\./.test(a.etapa), quien: a.resp }; });
  if (key === 'trk') return [...k.trk_maj.map(x => ({ t: x.ti, d: x.eta ? fechaCorta(x.eta) : bajo(x.ll), s: junta(x.tag, `cantidad ${num(+x.q || 0)}`, x.odb && `ODB ${x.odb}`, x.pv, x.eta ? x.ll : ''), mal: true, quien: x.pv })), ...k.trk_men.map(x => ({ t: x.g, d: plural(x.n, 'ítem', 'ítems'), s: `materiales menores · ${x.ll}`, mal: true, quien: '' }))];
  if (key === 'inv') return [...k.inv_eq.map(x => ({ t: x.desc, d: `${num(x.cant, 2)} un`, s: junta('equipo', x.det, x.odb && `ODB ${x.odb}`), mal: true })), ...k.inv_it.map(x => ({ t: x.desc, d: `${num(x.cant, 2)} ${x.u}`, s: junta(x.mat, pesos(x.val), x.alm), mal: true }))];
  if (key === 'cert') return k.d_hc1.filter(x => (x.cert || 0) + (x.pend || 0) + (x.pa || 0) + (x.pb || 0) > 0).map(x => ({ t: x.sis, d: num((x.cert || 0) + (x.pend || 0)), s: junta(x.id, x.cert && `${plural(x.cert, 'certificado', 'certificados')} (eléctrica ${num(x.ce)}, instrumentación ${num(x.ci)}, tubería ${num(x.ct)})`, x.pend && `${plural(x.pend, 'pendiente', 'pendientes')} (civil ${num(x.pc)}, eléctrica ${num(x.pe)}, instrumentación ${num(x.pi)}, tubería ${num(x.pt)})`, x.resp && `responde ${x.resp}`), mal: true, quien: x.resp }));
  if (key === 'hc1') return k.d_hc1.map(x => ({ t: x.sis, d: bajo(x.ent), s: junta(x.id, x.fprog && `programado ${fechaCorta(x.fprog)}`, x.dos && `dossier ${bajo(x.dos)}`, x.com, x.resp && `responde ${x.resp}`), mal: x.ent !== 'ENTREGADO' || x.dos !== 'ENTREGADO', quien: x.resp }));
  if (key === 'ac1') return k.d_ac1.map(x => ({ t: x.sub, d: bajo(x.venc === 'VENCIDO' ? x.venc : x.est), s: junta(x.id, `${num(x.cer)} de ${num(x.req)} certificados`, x.fprog && `programado ${fechaCorta(x.fprog)}`), mal: x.est !== 'CERRADO' }));
  if (key === 'gar') return k.d_gar.map(x => ({ t: junta(x.prov, x.tipo), d: bajo(x.est), s: junta(x.rep, x.fa && `desde el ${fechaCorta(x.fa)}`, x.nivel && !/^n\/a$/i.test(x.nivel) && `nivel ${bajo(x.nivel)}`, x.desc), mal: x.est === 'ABIERTA', quien: x.prov }));
  return k.d_ncr.map(x => ({ t: x.cod, d: bajo(x.est), s: junta(x.ejec, x.disc, x.desc), mal: abierto(x.est), quien: x.ejec }));
}
const quienes = (k, key, D) => unicos(renglones(k, key, D).filter(x => x.mal).map(x => x.quien));
const FALTA_REQ = k => k.req.filter(r => r.est !== 'entregado');

// Entradas y salidas de taladro, llegadas de equipo mayor, paradas y asistencias entre dos fechas.
function hitosDe(D, a, b) {
  const xs = [...D.clusters.flatMap(k => [{ f: k.ini, t: `Entra ${k.taladro} a ${k.tit}`, c: 'Entrada de taladro', x: irK(k) }, { f: k.fin, t: `Sale ${k.taladro} de ${k.tit}`, c: 'Salida de taladro', x: irK(k) }]), ...D.hitos.map(x => ({ f: x.f, t: x.t, c: x.k === 'parada' ? 'Parada' : 'Llegada de equipo mayor', x: ir('equipos') })), ...D.ats.map(x => ({ f: x.f, t: `${x.id} · ${x.ven} · ${x.ubic}`, c: x.sin_ods ? 'Asistencia sin ODS' : 'Asistencia', x: irAt({}, x.id) }))];
  return xs.filter(x => x.f && x.f >= a && x.f <= b).sort((p, q) => p.f.localeCompare(q.f));
}

// Una locación con código que la frase nombra, esté o no en la ventana.
const TODA = { get: k => ({ k }) };
const fuera = (q, D) => { const n = nor(q); if (locs(q, D).length || !/\b(panorama|3 meses|tres meses)\b/.test(n)) return ''; const x = locsEn(q, TODA).filter(y => /^(?:CASE|CUMA|EMBR|WDCS)-/.test(y.k))[0]; return x && !(/\basistencias?\b/.test(n) && mapaO(D).has(x.k)) ? x.k : ''; };
const ESTADO = n => /\bbodega\b/.test(n) ? 'bodega' : /\b(comprar|sin compra|sin comprar)\b/.test(n) ? 'comprar' : /\bodb\b|\bsin llegar\b|\bpor llegar\b/.test(n) ? 'odb' : /\bentregad\w*\b/.test(n) && !/\b(sin|no|falta\w*)\b/.test(n) ? 'entregado' : '';
const ESPECIALES = [
  { id: 'fuera',
    puntaje: (q, t) => fuera(q, t.D) ? 2.2 : 0,
    responde: async (q, t) => {
      const D = t.D, k = fuera(q, D), [p, d] = k.split('-'), nom = `${p}-${d.padStart(4, '0')}`, h0 = hoyDe(t, D), a = t.area && await t.area('taladro'), g = a && (a.tablas || []).filter(X => X.T.id === 'clusteres').flatMap(X => X.T.filas).find(x => canon(x.cluster) === k), r = t.area && await t.area('ruta'), l = r && r.D.locs.find(x => canon(x.loc) === k);
      return R(D, { t: `**${nom}** no está en la ventana del panorama, que tiene ${plural(D.clusters.length, 'clúster', 'clústeres')} con taladro entre el ${fechaCorta(D.meta.hoy)} y el ${fechaCorta(D.meta.fin)}.`, sinDatos: true, mas: [g ? `En el RyC, el taladro ${g.fin < h0 ? 'terminó allí' : g.ini > h0 ? 'entra allí' : 'está allí hasta'} el **${fechaCorta(g.fin < h0 || g.ini <= h0 ? g.fin : g.ini)}**.` : l ? '' : 'Tampoco aparece en el RyC ni en la ruta al arranque.', l ? `En la ruta al arranque ${l.ready == null ? 'no tiene preparación calculada' : `va en **${num(l.ready)} %** de preparación`}, con ${plural(l.al.length, 'alerta', 'alertas')}.` : ''], destino: irCl(), sugerencias: [...(l ? [`¿Qué le falta a ${l.loc} para arrancar?`] : []), '¿Qué clústeres hay en el panorama?'] });
    } },
  { id: 'extremo', cede: /\b(pendientes?|motivos?|comprometid\w*|problemas?)\b/,   // el clúster con más (o sin) pendientes, asistencias, certificados…
    puntaje: (q, t) => { const n = nor(q); return (abierta(t, 'panorama') || /\b(panorama|3 meses|tres meses)\b/.test(n)) && /\b(clusters?|clusteres|locacion(es)?|entradas?)\b/.test(n) && !locs(q, t.D).length && !fuera(q, t.D) && !PIDE.explica.test(n) && !umbral(q) && (/\b(mas|mayor|menos|menor)\b/.test(n) && /\b(pendientes?|motivos?|comprometid\w*|problemas?)\b|\bmas\b/.test(n) && (detalleEn(n) || /\b(pendientes?|motivos?|comprometid\w*|problemas?)\b/.test(n)) || /\b(sin|no (tienen?|hay|traen?)|nunca|ningun\w*)\b/.test(n) && detalleEn(n)) ? 1.9 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), key = detalleEn(n), s = SEC.find(x => x[0] === key), nom = s ? bajo(s[1]) : 'pendientes', fr = k => SEC.filter(([x]) => ['r', 'y'].includes(k.cta[x].col)).length;
      if (/\b(sin|no (tienen?|hay|traen?)|nunca|ningun\w*)\b/.test(n) && key) { const o = D.clusters.filter(k => !renglones(k, key, D).length && !k.cta[key].n), w = D.clusters.filter(k => !k.cta[key].n); const xs = o.length ? o : w; return R(D, { t: `${o.length ? `**${num(o.length)} de ${num(D.clusters.length)}** clústeres del panorama no tienen registros de ${nom}: ${lst(o.map(k => k.tit))}` : `Ninguno: los **${num(D.clusters.length)}** clústeres del panorama tienen registros de ${nom}`}.${w.length > o.length ? ` ${num(w.length)} no tienen nada pendiente de ${nom}: ${lst(w.map(k => k.tit))}.` : ''}`, valor: o.length, filas: xs.length, lista: xs.map(k => ({ t: k.tit, d: k.cta[key].txt, s: `${entrada(k)} · ${nivel(k)}` })), destino: irCl() }); }
      const mot = /\bmotivos?\b/.test(n), v = k => key ? k.cta[key].n : mot ? k.motivos.length : fr(k), men = /\b(menos|menor)\b/.test(n), o = [...D.clusters].sort((a, b) => (v(b) - v(a) || b.motivos.length - a.motivos.length) * (men ? -1 : 1)), g = o.filter(k => v(k) === v(o[0])), que = key ? `pendientes de ${nom}` : mot ? 'motivos' : 'frentes con pendientes';
      return R(D, { t: `**${lst(g.slice(0, 3).map(k => k.tit))}** ${g.length > 1 ? 'son los que' : 'es el que'} ${men ? 'menos' : 'más'} ${g.length > 1 ? 'tienen' : 'tiene'}: **${num(v(o[0]))}** ${que}${g.length > 1 ? ' cada uno' : key || mot ? '' : `, por ${plural(o[0].motivos.length, 'motivo', 'motivos')}`}.`, valor: g[0].tit, filas: o.length, lista: o.map(k => ({ t: k.tit, d: num(v(k)), s: `${nivel(k)} · ${entrada(k)}` })), destino: irCl() });
    } },
  { id: 'equipos-ruta', cede: true,   // «cuántos equipos de la ruta están en bodega», con el dato de Taladros al lado para que no se confundan
    puntaje: (q, t) => { const n = nor(q); return /\bequipos?\b/.test(n) && ESTADO(n) && (abierta(t, 'panorama') || /\b(la ruta|panorama|3 meses|contratista)\b/.test(n)) && !/\b(construccion|arranque|mayor(es)?|valor|materiales|taladros?|ryc|criticos?)\b/.test(n) && !locs(q, t.D).length && !fuera(q, t.D) && !PIDE.explica.test(n) ? 1.7 : 0; },
    responde: async (q, t) => {
      const D = t.D, n = nor(q), st = ESTADO(n), reqs = D.clusters.flatMap(k => k.req.map(r => ({ ...r, k }))), xs = reqs.filter(r => r.est === st), v = st === 'bodega' ? D.kpi.bodega : xs.length, a = t.area && await t.area('taladro'), eq = a && a.D.ruta.todo.filter(r => r.tipo !== 'cl' && r.fin >= a.D.hoy && r.st === st).length, dice = { bodega: ['está', 'están', 'en bodega por entregar al contratista'], comprar: ['está', 'están', 'pendientes de comprar'], odb: ['tiene', 'tienen', 'ODB sin llegar a campo'], entregado: ['ya se entregó', 'ya se entregaron', 'al contratista'] }[st];
      return R(D, { t: `**${num(v)} de ${num(reqs.length)}** equipos de la ruta ${v === 1 ? dice[0] : dice[1]} ${dice[2]}, en los ${num(D.clusters.length)} clústeres de la ventana de 3 meses.`, valor: v, filas: xs.length, lista: xs.map(r => ({ t: r.eq, d: r.k.tit, s: junta(r.pozo && `pozo ${r.pozo}`, r.prov) })), mas: [eq != null && eq !== v ? `La ruta de Construcción completa, de hoy en adelante, tiene ${num(eq)} en ese estado.` : ''], destino: st === 'bodega' ? ir('clusters', null, { id: 'bodega', tipo: 'lista' }) : ir('clusters', null, { id: 'todos', tipo: 'req' }) });
    } },
  { id: 'comparar',
    puntaje: (q, t) => { const L = locs(q, t.D), n = nor(q); return L.length >= 2 ? (/\b(panorama|riesgo|asistencias?|pendientes)\b/.test(n) && PIDE.compara.test(n) ? .96 : .58) : 0; },
    responde: (q, t) => {
      const D = t.D, L = locs(q, D).slice(0, 3), p = [...L].sort((a, b) => b.nivel - a.nivel || b.motivos.length - a.motivos.length)[0];
      return R(D, { t: L.every(k => k.nivel === p.nivel) ? `${lst(L.map(k => `**${k.tit}**`))} están ${L.length === 2 ? 'ambos ' : ''}${nivel(p)}; **${p.tit}** tiene más motivos (${num(p.motivos.length)}).` : `**${p.tit}** está más comprometido: ${nivel(p)}, con ${plural(p.motivos.length, 'motivo', 'motivos')}.`, valor: p.tit, filas: L.length,
        tabla: { cab: ['', ...L.map(k => k.tit)], filas: [['Estado', ...L.map(k => `**${NIVEL[k.nivel]}**`)], ['Taladro', ...L.map(k => k.taladro)], ['Entra', ...L.map(k => fechaCorta(k.ini))], ['Sale', ...L.map(k => fechaCorta(k.fin))], ...SEC.map(([key, c]) => [c, ...L.map(k => k.cta[key].txt)])] }, mas: ['En «6/10», lo primero es lo pendiente y lo segundo el total.'], destino: irCl() });
    } },
  { id: 'hitos',
    puntaje: (q, t) => { const n = nor(q); return /\bhitos?\b/.test(n) && !/\b(taladro|estacion(es)?|aliados?|actividades|pdt)\b/.test(n) ? .95 : /\bque (viene|hay|pasa|tenemos|toca|se viene)\b/.test(n) && periodo(q, hoyDe(t, t.D)) && !/\b(pozos?|clusters?|clusteres|taladros?|asistencias?|equipos?|rutinas?|actividades)\b/.test(n) ? .8 : /\bpanorama\b/.test(n) && periodo(q, hoyDe(t, t.D)) ? .9 : 0; },
    responde: (q, t) => {
      const D = t.D, h0 = hoyDe(t, D), p = periodo(q, h0) || { a: h0, b: masDias(h0, 30), t: 'en los próximos 30 días' }, L = locs(q, D), xs = hitosDe(D, p.a, p.b).filter(x => !L.length || L.some(k => canon(x.t.replace(/^.*?(?=CASE|CUMA|WDCS)/, '')) === canon(k.tit))), n = c => xs.filter(x => c.test(x.c)).length;
      return R(D, { t: xs.length ? `**${plural(xs.length, 'hito', 'hitos')}** ${p.t}: ${lst([[n(/^Entrada/), 'entrada de taladro', 'entradas de taladro'], [n(/^Salida/), 'salida', 'salidas'], [n(/^Llegada/), 'llegada de equipo mayor', 'llegadas de equipo mayor'], [n(/^Asistencia/), 'asistencia', 'asistencias'], [n(/^Parada/), 'parada', 'paradas']].filter(x => x[0]).map(x => plural(...x)))}.` : `No hay hitos ${p.t} en el panorama.`, valor: xs.length, filas: xs.length, tope: 10,
        lista: xs.map(x => ({ t: x.t, d: fechaCorta(x.f), s: `${x.c} · ${enDias(diasEntre(h0, x.f))}` })), mas: [p.b > D.meta.fin ? `La ventana del panorama llega hasta el ${fechaCorta(D.meta.fin)}.` : ''], destino: ir(), sugerencias: ['Hitos del taladro en los próximos 30 días', 'Actividades de estaciones que vencen en 30 días'] });
    } },
  { id: 'falta',
    puntaje: (q, t) => { const n = nor(q), L = locs(q, t.D); if (L.length !== 1 || /\bconstru\w*/.test(n)) return 0; const d = detalleEn(n), f = PIDE.falta.test(n), w = PIDE.quien.test(n);
      return PIDE.porque.test(n) && /\b(atencion|amarill[oa]|roj[oa]|verde|con pendientes|color)\b/.test(n) && !/\balertas?\b/.test(n) ? 1.76 : PIDE.porque.test(n) && /\briesgo\b/.test(n) || /\bmotivos?\b/.test(n) ? .96 : w && !d ? (/\b(responden?|responsables?|encargad[oa]s?|a cargo)\b/.test(n) ? 1.76 : .955) : f && /\b(panorama|taladro)\b/.test(n) && !d ? .93 : f && w ? .955 : f && !d ? .86 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), k = locs(q, D)[0], pend = SEC.filter(([key]) => ['r', 'y'].includes(k.cta[key].col)).sort((a, b) => (k.cta[b[0]].col === 'r') - (k.cta[a[0]].col === 'r')), porque = PIDE.porque.test(n);
      if (porque) return R(D, { t: `**${k.tit}** está ${nivel(k)} por ${plural(k.motivos.length, 'motivo', 'motivos')}; ${entrada(k)}.`, valor: k.motivos.length, filas: k.motivos.length, lista: k.motivos.map(m => ({ t: m })), destino: irK(k), sugerencias: [`¿Quién responde por ${k.tit}?`] });
      if (!pend.length) return R(D, { t: `**${k.tit}** no tiene pendientes en el panorama; ${entrada(k)}.`, valor: 0, destino: irK(k) });
      return R(D, { t: `A **${k.tit}** le quedan pendientes en **${plural(pend.length, 'frente', 'frentes')}** antes de quedar listo: está ${nivel(k)} y ${entrada(k)}.`, valor: pend.length, filas: pend.length, tope: 9,
        lista: pend.map(([key, c]) => { const w = quienes(k, key, D); return { t: c, d: k.cta[key].col === 'r' ? 'en riesgo' : 'pendiente', s: junta(k.cta[key].tip, w.length ? `responde ${lst(w.slice(0, 4))}${w.length > 4 ? ' y otros' : ''}` : 'sin responsable en los datos') }; }), destino: irK(k), sugerencias: [`¿Por qué está en riesgo ${k.tit}?`, `Asistencias de ${k.tit}`, `Equipos que faltan en ${k.tit}`] });
    } },
  { id: 'detalle',
    puntaje: (q, t) => { const n = nor(q), L = locs(q, t.D), d = detalleEn(n); return L.length === 1 && d && !PIDE.explica.test(n) ? (d === 'req' && abierta(t, 'panorama') ? 1.9 : /\bpanorama\b/.test(n) ? 1.3 : PIDE.quien.test(n) ? .93 : d === 'at' ? .74 : d === 'req' ? (PIDE.falta.test(n) ? .86 : .7) : d === 'cert' ? (/\bcertificados?\b/.test(n) && PIDE.falta.test(n) ? 1.1 : .74) : d === 'inv' && /\bvalor\b/.test(n) ? .8 : PIDE.quien.test(n) ? .93 : .6) : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), k = locs(q, D)[0], key = detalleEn(n), s = SEC.find(x => x[0] === key), F = renglones(k, key, D), pend = F.filter(x => x.mal), todos = /\b(todos|todas|listado|entregados|cerrad\w+)\b/.test(n), quien = PIDE.quien.test(n), w = quienes(k, key, D), xs = todos || !pend.length ? F : pend;
      if (!F.length && !k.cta[key].n) return R(D, { t: `**${k.tit}** no tiene registros de ${bajo(s[1])} en el panorama.`, valor: 0, destino: irK(k, key) });
      const v = key === 'inv' ? k.inv_val : k.cta[key].n;
      return R(D, { t: quien ? (w.length ? `Por ${bajo(s[1])} de **${k.tit}** ${w.length === 1 ? 'responde' : 'responden'} **${lst(w)}**. ${cap(k.cta[key].tip)}.` : `Los datos no traen responsable de ${bajo(s[1])} para **${k.tit}**. ${cap(k.cta[key].tip)}.`) : key === 'inv' ? `**${k.tit}** tiene ${k.cta[key].tip}.` : `**${k.tit}** · ${bajo(s[1])}: **${k.cta[key].tip}**.`, valor: quien && w.length ? w.join(', ') : /\bvalor|cuanto vale\b/.test(n) ? v : k.cta[key].n, filas: xs.length, lista: xs,
        mas: [key === 'at' && k.ats[0] ? `La más cercana es ${k.ats[0].id}, el ${fechaCorta(k.ats[0].f)}${k.ats[0].sin_ods ? ', sin ODS' : ''}.` : ''], destino: irK(k, key) });
    } },
  { id: 'asistencias', cede: true,
    puntaje: (q, t) => { const n = nor(q); return !/\basistencias?\b/.test(n) || PIDE.explica.test(n) || locs(q, t.D).length || /\b(mas|menos|ultima|primera|por (vendor|cluster|estado|ubicacion|mes)|cada)\b/.test(n) ? 0 : /\b(proxim\w+|cercanas?|dias|semana|mes|riesgo|panorama|sin ods)\b/.test(n) || periodo(q, hoyDe(t, t.D)) ? (/\b(cercanas?|panorama)\b/.test(n) ? 1.8 : /\briesgo\b/.test(n) ? .98 : .66) : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), h0 = hoyDe(t, D), p = periodo(q, h0), lo = locsEn(q, mapaO(D))[0], sin = /\bsin ods\b/.test(n), rie = /\briesgo\b/.test(n), ven = unicos(D.ats.map(a => a.ven)).find(v => nor(v).trim().split(' ').some(w => w.length > 4 && n.includes(` ${w} `)));
      const xs = D.ats.filter(a => (!p || (a.f >= p.a && a.f <= p.b)) && (!sin || a.sin_ods) && (!rie || a.riesgo) && (!ven || a.ven === ven) && (!lo || canon(a.ubic) === lo.k || canon(a.loc) === lo.k)).sort((a, b) => a.f.localeCompare(b.f)), de = `${sin ? ' sin ODS' : ''}${rie ? ' en riesgo' : ''}${ven ? ` de ${ven}` : ''}${lo ? ` en ${lo.n}` : ''}${p ? ` ${p.t}` : ' en los próximos 90 días'}`;
      return R(D, { t: xs.length ? `**${plural(xs.length, 'asistencia cercana', 'asistencias cercanas')}**${de}.` : `No hay asistencias cercanas${de}.`, valor: xs.length, filas: xs.length, lista: xs.map(a => ({ t: `${a.id} · ${a.ven}`, d: fechaCorta(a.f), s: junta(a.ubic, a.eq, a.etapa, a.riesgo ? 'en riesgo' : '') })), destino: irAt({ ...(sin ? { sinods: true } : {}), ...(rie ? { riesgo: true } : {}), ...(ven ? { ven } : {}) }) });
    } },
  { id: 'faltan', cede: true,
    puntaje: (q, t) => { const n = nor(q), e = /\bequipos?\b/.test(n); return !locs(q, t.D).length && /\bfaltan? (por )?entregar\b/.test(n) && /\b(ruta|panorama|contratista)\b/.test(n) ? 1.1 : e && /\b(mayor(es)?)\b/.test(n) && /\b(lleg\w+|eta|odb|vencid\w+)\b/.test(n) ? (/\b(proveedor(es)?|vendor(es|s)?|estados?|modulo|para (el|la)?|hitachi|schneider|ectricol|yaskawa|baker|vigentes?)\b/.test(n) ? .5 : .8) : e && /\b(ruta|panorama|clusters?|clusteres)\b/.test(n) && /\b(sin entregar|faltan?|pendientes?)\b/.test(n) && !locs(q, t.D).length && !/\bconstruccion\b/.test(n) ? .82 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), h0 = hoyDe(t, D), p = periodo(q, h0);
      if (/\b(mayor(es)?)\b/.test(n)) { const ven = /\bvencid/.test(n), sin = /\bsin fecha\b/.test(n), xs = D.llegadas.filter(l => ven ? l.g === 0 : sin ? l.g === 3 : !p || (l.eta && l.eta >= p.a && l.eta <= p.b)).sort((a, b) => String(a.eta || '9').localeCompare(String(b.eta || '9')));
        return R(D, { t: xs.length ? `**${plural(xs.length, 'equipo mayor', 'equipos mayores')}** ${ven ? 'con la ETA vencida' : sin ? 'sin fecha de llegada' : p ? `${xs.length === 1 ? 'llega' : 'llegan'} ${p.t}` : 'con ODB abierta por llegar'}.` : `Ningún equipo mayor ${ven ? 'tiene la ETA vencida' : p ? `llega ${p.t}` : 'está por llegar'}.`, valor: xs.length, filas: xs.length, lista: xs.map(l => ({ t: l.tipo, d: l.eta ? fechaCorta(l.eta) : 'sin fecha', s: junta(l.prov, l.odb && `ODB ${l.odb}`, `para ${l.mod} · ${l.sp}`) })), destino: irLl(ven ? { g: '0' } : sin ? { g: '3' } : {}) }); }
      return R(D, { t: `**${plural(D.faltan.length, 'equipo', 'equipos')}** de la ruta sin entregar en los clústeres de la ventana.`, valor: D.faltan.length, filas: D.faltan.length, lista: D.faltan.map(x => ({ t: x.eq, d: bajo(x.est), s: junta(x.loc, x.pozo && `pozo ${x.pozo}`, x.prov, `taladro ${fechaCorta(x.ini)}`) })), mas: [`Aparte, ${plural(D.bodega.length, 'equipo está', 'equipos están')} en bodega por entregar.`], destino: irFalta() });
    } },
  { id: 'proxima',
    puntaje: q => { const n = nor(q); return /\b(proxima|siguiente) entrada\b/.test(n) || (/\b(cual|que|a que|donde)\b/.test(n) && /\b(proxim[oa]|siguiente) (cluster|locacion|plataforma)\b/.test(n) && !talEn(q).length) ? .94 : 0; },
    responde: (q, t) => {
      const D = t.D, h0 = hoyDe(t, D), xs = D.clusters.filter(k => k.ini > h0).sort((a, b) => a.ini.localeCompare(b.ini)), k = xs[0];
      if (!k) return R(D, { t: 'No hay más entradas de taladro en la ventana del panorama.', valor: 0, destino: irCl() });
      return R(D, { t: `La próxima entrada de taladro es a **${k.tit}**, el **${fechaCorta(k.ini)}** (${enDias(diasEntre(h0, k.ini))}), con ${k.taladro}. Está ${nivel(k)}.`, valor: k.tit, lista: xs.slice(1).map(x => ({ t: x.tit, d: fechaCorta(x.ini), s: `${x.taladro} · ${nivel(x)}` })), destino: irK(k), sugerencias: [`¿Qué le falta a ${k.tit} para arrancar?`] });
    } },
  { id: 'riesgo', cede: true,
    puntaje: q => { const n = nor(q); return /\bcuando (un|el) cluster\b/.test(n) ? 0 : /\b(clusters?|clusteres|locacion(es)?|plataformas?|entradas?)\b/.test(n) && /\b(riesgo|con pendientes|listos?|listas|panorama)\b/.test(n) && !/\basistencias?\b/.test(n) && !PIDE.explica.test(n) ? (/\b(riesgo|panorama)\b/.test(n) ? .93 : /\blist[oa]s\b/.test(n) && !/\btaladro\b/.test(n) ? .84 : .6) : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), vs = [[2, /\briesgo\b/], [1, /\b(con )?pendientes\b/], [0, /\blist[oa]s?\b/]].filter(x => x[1].test(n)).map(x => x[0]), v = vs.length === 1 ? vs[0] : null, ks = talEn(q), xs = D.clusters.filter(k => (v == null || k.nivel === v) && (!ks.length || ks.some(x => k.taladro.replace(/\D/g, '').includes(x.replace(/\D/g, '')))));
      if (locs(q, D).length === 1) { const k = locs(q, D)[0]; return R(D, { t: `**${k.tit}** está **${nivel(k)}**: ${plural(k.motivos.length, 'motivo', 'motivos')}; ${entrada(k)}.`, valor: NIVEL[k.nivel], filas: k.motivos.length, lista: k.motivos.map(m => ({ t: m })), destino: irK(k) }); }
      return R(D, { t: `**${num(xs.length)} de ${num(D.clusters.length)}** clústeres con entrada de taladro ${vs.length > 1 ? `en la ventana: ${lst(vs.map(x => `${num(D.clusters.filter(k => k.nivel === x).length)} de ellos ${x ? bajo(NIVEL[x]) : 'listos'}`))}` : v == null ? 'en la ventana' : v === 0 ? 'están listos' : `están ${bajo(NIVEL[v])}`}.`, valor: xs.length, filas: xs.length, lista: xs.map(k => ({ t: k.tit, d: k.dentro ? 'en sitio' : fechaCorta(k.ini), s: `${k.taladro} · ${v == null ? `${nivel(k)} · ` : ''}${plural(k.motivos.length, 'motivo', 'motivos')}${k.motivos[0] ? `: ${k.motivos[0]}` : ''}` })), destino: irCl(v == null ? {} : { nivel: String(v) }) });
    } },
  { id: 'persona',
    puntaje: (q, t) => personaEn(q, t.D) ? (/\b(panorama|clusters?|locacion(es)?)\b/.test(nor(q)) ? .85 : .5) : 0,
    responde: (q, t) => {
      const D = t.D, w = personaEn(q, D), xs = D.clusters.flatMap(k => ['at', 'hc1'].flatMap(key => renglones(k, key, D).filter(x => x.quien === w && x.mal).map(x => ({ ...x, k, key }))));
      return R(D, { t: `**${w}** responde por **${plural(xs.length, 'pendiente', 'pendientes')}** en ${plural(new Set(xs.map(x => x.k.i)).size, 'clúster', 'clústeres')} del panorama.`, valor: xs.length, filas: xs.length, lista: xs.map(x => ({ t: x.t, d: x.d, s: `${x.k.tit} · ${x.key === 'at' ? 'asistencia' : 'HC1'}` })), destino: xs.length ? irK(xs[0].k, xs[0].key) : irCl() });
    } },
  { id: 'explica',
    puntaje: q => { const n = nor(q); return (PIDE.explica.test(n) || /\bcuando (un cluster |el cluster )?(esta|se considera)\b/.test(n)) && /\b(en riesgo|riesgo|con pendientes|panorama|punch|ods|eta|kom|rspa|checklist)\b/.test(n) ? (/\b(riesgo|panorama|punch|checklist)\b/.test(n) ? .93 : .45) : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q);
      if (/\bchecklist|kom|rspa\b/.test(n)) return R(D, { t: `El **checklist de una asistencia** tiene ${num(D.chkn.length)} puntos: ${lst(D.chkn)}.`, destino: ir('ats') });
      if (/\bpunch\b/.test(n)) return R(D, { t: 'Un **punch** es un pendiente que se deja escrito al revisar un sistema. Los de tipo A impiden arrancar; los de tipo B se pueden cerrar después.', destino: ir() });
      if (/\b(ods|eta)\b/.test(n) && !/\briesgo\b/.test(n)) return R(D, { t: /\bods\b/.test(n) ? 'La **ODS** es la orden de servicio con la que se contrata la asistencia: sin ella el vendor no puede ir a campo.' : 'La **ETA** es la fecha en la que se espera el equipo en campo. Está vencida cuando ya pasó y no ha llegado.', destino: ir() });
      return R(D, { t: '**Estado de un clúster** en el panorama:', lista: [2, 1, 0].map(i => ({ t: NIVEL[i], s: REGLA[i] })), destino: ir('clusters', null, { id: 'fuentes', tipo: 'info' }) });
    } },
  { id: 'fuentes',
    puntaje: (q, t) => { const n = nor(q); return /\bpanorama\b/.test(n) && !locsEn(q, TODA).length && DATO_DE.test(n) ? 1.8 : (/\bpanorama\b/.test(n) || abierta(t, 'panorama') && /\bventana\b/.test(n)) && /\b(corte|fuentes?|de cuando|actualizad\w+|ventana|hasta (que|cual) (fecha|dia|mes)|hasta cuando|que (fechas|periodo|meses) (cubre|abarca|mira|trae))\b/.test(n) && !locsEn(q, TODA).length ? .97 : 0; },
    responde: (q, t) => { const D = t.D, F = D.meta.fuentes; return R(D, { t: `El panorama tiene corte **${fechaCorta(D.meta.hoy)}** y mira hasta el **${fechaCorta(D.meta.fin)}**.`, valor: D.meta.hoy, lista: [['Fechas de entrada (RyC)', F.ruta], ['Equipos (ruta de construcción)', F.ruta_eq], ['Tracking', fechaCorta(F.tracking)], ['Inventarios', fechaCorta(F.inventarios)], ['Asistencias técnicas', fechaCorta(F.asistencias)], ['Consolidado QA', fechaCorta(F.qa)]].map(([a, b]) => ({ t: a, s: b })), destino: ir('clusters', null, { id: 'fuentes', tipo: 'info' }) }); } },
  { id: 'cluster', cede: true,
    puntaje: (q, t) => { const n = nor(q), L = locs(q, t.D); return L.length !== 1 ? 0 : /\b(riesgo|panorama)\b/.test(n) ? .94 : /\b(como va|estado|situacion|resumen)\b/.test(n) ? .7 : .32; },
    responde: (q, t) => { const D = t.D, k = locs(q, D)[0]; return R(D, { t: `**${k.tit}** está **${nivel(k)}**; ${entrada(k)}, con ${k.taladro}.`, valor: NIVEL[k.nivel], ficha: true, tope: 9, lista: SEC.map(([key, c]) => ({ t: c, d: k.cta[key].txt, s: k.cta[key].tip })), destino: irK(k), sugerencias: [`¿Por qué está en riesgo ${k.tit}?`, `¿Quién responde por ${k.tit}?`] }); } },
];
// La persona que nombra la pregunta, entre quienes responden por asistencias y HC1 del panorama.
function personaEn(q, D) {
  const n = nor(q), W = unicos(D.clusters.flatMap(k => [...k.d_at, ...k.d_hc1].map(x => x.resp))).filter(w => w.length > 4 && !/definir/i.test(w));
  const pts = W.map(w => ({ w, p: nor(w).trim().split(' ').filter(x => x.length > 3 && n.includes(` ${x} `)).length })).sort((a, b) => b.p - a.p)[0];
  return pts && pts.p && (pts.p > 1 || /\b(responde|responsable|tiene|cargo|pendientes?)\b/.test(n)) ? pts.w : '';
}

function cifras(D) {
  const K = D.kpi, reqs = D.clusters.flatMap(k => k.req), n = v => D.clusters.filter(k => k.nivel === v).length, c = (id, nombres, valor, texto, destino, como) => ({ id, nombres, valor, texto, destino, ...(como ? { como } : {}) }), val = suma(D.clusters, k => k.inv_val || 0);
  return [
    c('riesgo', ['clusteres en riesgo', 'entradas de taladro en riesgo'], n(2), `${num(n(2))} de ${num(D.clusters.length)} entradas de taladro en riesgo: ${lst(D.clusters.filter(k => k.nivel === 2).map(k => k.tit))}.`, irCl({ nivel: '2' }), REGLA[2] + '.'),
    c('pendientes', ['clusteres con pendientes'], n(1), `${num(n(1))} de ${num(D.clusters.length)} clústeres con pendientes.`, irCl({ nivel: '1' }), REGLA[1] + '.'),
    c('listos', ['clusteres listos', 'clusteres listos para el taladro'], n(0), `${num(n(0))} de ${num(D.clusters.length)} clústeres listos.`, irCl({ nivel: '0' }), 'Sin pendientes en ninguno de los nueve detalles.'),
    c('entradas', ['entradas de taladro en la ventana', 'clusteres del panorama'], D.clusters.length, `${num(D.clusters.length)} clústeres con taladro entre el ${fechaCorta(D.meta.hoy)} y el ${fechaCorta(D.meta.fin)}: ${lst(D.clusters.map(k => k.tit))}.`, irCl()),
    c('at30', ['asistencias en 30 dias', 'asistencias de los proximos 30 dias en el panorama'], K.at30, `${num(K.at30)} asistencias en los 30 días siguientes al corte, de ${num(D.ats.length)} a 90 días.`, irAt({ plazo: '0' })),
    c('atsin', ['asistencias cercanas sin ods', 'asistencias proximas sin ods'], K.at_sin, `${num(K.at_sin)} de ${num(D.ats.length)} asistencias cercanas siguen sin ODS.`, irAt({ sinods: true })),
    c('ats', ['asistencias cercanas', 'asistencias a 90 dias'], D.ats.length, `${num(D.ats.length)} asistencias en los próximos 90 días: ${PLAZO.map((t, g) => `${num(D.ats.filter(a => a.g === g).length)} en ${t.toLowerCase().replace('próximos ', '')}`).join(', ')}.`, irAt()),
    c('bodega', ['equipos en bodega por entregar', 'equipos en bodega del panorama'], K.bodega, `${num(K.bodega)} de ${num(reqs.length)} equipos de la ruta están en bodega por entregar al contratista.`, ir('clusters', null, { id: 'bodega', tipo: 'lista' })),
    c('faltan', ['equipos de la ruta sin entregar', 'equipos que faltan'], K.faltan ?? D.faltan.length, `${num(K.faltan ?? D.faltan.length)} equipos de la ruta sin entregar en los clústeres de la ventana.`, irFalta()),
    c('llegan', ['equipos mayores por llegar', 'equipos mayores que llegan'], K.llegan, `${num(K.llegan)} de ${num(D.llegadas.length)} equipos mayores con ODB abierta llegan dentro de la ventana.`, irLl()),
    c('vencidas', ['equipos mayores con eta vencida'], K.vencidas, `${num(K.vencidas)} de ${num(D.llegadas.length)} equipos mayores tienen la ETA vencida.`, irLl({ g: '0' })),
    c('entregados', ['equipos de la ruta entregados'], reqs.filter(r => r.est === 'entregado').length, `${num(reqs.filter(r => r.est === 'entregado').length)} de ${num(reqs.length)} equipos de la ruta ya se entregaron al contratista.`, ir('clusters', null, { id: 'todos', tipo: 'req' })),
    c('valor', ['valor de los materiales en bodega del panorama', 'valor del inventario de los clusteres'], val, `${pesos(val)} en materiales de bodega para los clústeres de la ventana.`, ir('clusters', null, { id: 'todos', tipo: 'inv' })),
  ];
}

const cat = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'cat', valor, ...x }), numero = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'num', valor, ...x }), fecha = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'fecha', valor: f => valor(f) || '', ...x });
// Cómo le dice la gente a cada columna de la tabla de clústeres.
const SIN_SEC = { req: ['equipos sin entregar', 'equipos por entregar', 'equipos faltan', 'equipos pendientes'], at: ['asistencias', 'asistencias pendientes', 'asistencias sin cerrar', 'asistencias abiertas', 'visitas de vendor'], trk: ['items sin recibir', 'materiales sin recibir', 'items por llegar', 'materiales por llegar', 'tracking'], inv: ['en bodega', 'inventario en bodega'], cert: ['certificados y punch', 'certificados y pendientes'], hc1: ['hc1', 'hc1 pendientes'], ac1: ['ac1', 'ac1 pendientes'], gar: ['garantias', 'garantias abiertas'], ncr: ['no conformidades', 'ncr', 'ncr abiertas', 'hallazgos'] };
const tablas = D => [
  { id: 'clusteres-panorama', uno: 'clúster del panorama', varios: 'clústeres del panorama', sinonimos: ['clusteres del panorama', 'entradas de taladro', 'clusteres de la ventana', 'clusteres de la ventana de 3 meses', 'clusteres de la ventana de tres meses', 'ventana de 3 meses', 'ventana de tres meses', 'clusteres de los proximos 3 meses'], grupo: 'nivel', fecha: 'ini', filas: D.clusters, titulo: k => k.tit,
    campos: [{ k: 'loc', nombre: 'Clúster', tipo: 'texto', valor: k => k.tit }, cat('nivel', 'Estado', k => NIVEL[k.nivel], { valores: { 'En riesgo': ['riesgo', 'en riesgo', 'rojo', 'en rojo', 'criticos'], 'Con pendientes': ['pendientes', 'con pendientes', 'amarillo', 'en amarillo', 'atencion', 'en atencion'], Listo: ['listos', 'verde', 'en verde'] } }), cat('taladro', 'Taladro', k => k.taladro), fecha('ini', 'Entrada del taladro', k => k.ini, { sinonimos: ['entrada'] }), fecha('fin', 'Salida del taladro', k => k.fin, { sinonimos: ['salida'] }), numero('dias', 'Días para la entrada', k => k.dentro ? 0 : k.dias, { unidad: 'días', sinonimos: ['dias para que entre', 'dias que faltan', 'lejana', 'lejano', 'lejos'] }), { k: 'dentro', nombre: 'Taladro en sitio', tipo: 'si', valor: k => !!k.dentro, sinonimos: ['taladro en sitio', 'taladro encima', 'con el taladro encima', 'con taladro hoy'] }, numero('motivos', 'Motivos', k => k.motivos.length, { suma: true }), { k: 'porque', nombre: 'Por qué', tipo: 'texto', valor: k => k.motivos.join(' · ') }, ...SEC.map(([key, c]) => numero(key, `Pendientes de ${c}`, k => k.cta[key].n, { suma: true, sinonimos: SIN_SEC[key] || [] })),
      numero('atsin', 'Asistencias sin ODS', k => D.ats.filter(a => a.ci === k.i && a.sin_ods).length, { suma: true, sinonimos: ['asistencias sin ods', 'asistencias que les falta la ods', 'asistencias les falta la ods', 'asistencias sin orden de servicio'] }), numero('ncomp', 'Ítems sin orden de compra', k => k.trk_n ? k.trk_sin || 0 : 0, { suma: true, sinonimos: ['items sin comprar', 'materiales sin comprar', 'sin orden de compra', 'sin comprar'] }), numero('val', 'Valor en bodega', k => k.inv_val || 0, { unidad: '$', suma: true, sinonimos: ['material guardado en plata', 'material en plata', 'materiales en plata', 'inventario en plata', 'bodega en plata', 'valor en bodega', 'valor del inventario', 'valor del material', 'valor', 'plata', 'plata en bodega', 'plata guardada', 'dinero en bodega'] }), numero('nmat', 'Materiales en bodega', k => k.inv_mat || 0, { suma: true, sinonimos: ['material guardado', 'materiales guardados', 'material en bodega', 'materiales en bodega', 'inventario'] }),
      numero('ncert', 'Certificados pendientes', k => k.d_hc1.reduce((a, x) => a + (+x.cert || 0), 0), { suma: true, sinonimos: ['certificados pendientes', 'certificados faltan', 'certificados que faltan'] }), numero('npun', 'Pendientes de punch abiertos', k => k.d_hc1.reduce((a, x) => a + (+x.pend || 0), 0), { suma: true, sinonimos: ['punch', 'punch abiertos', 'pendientes de punch', 'pendientes abiertos'] }), numero('neq', 'Equipos que requiere', k => k.req.length, { suma: true, sinonimos: ['equipos que requiere', 'equipos requeridos', 'equipos necesita'] }), numero('nent', 'Equipos entregados', k => k.req.filter(r => r.est === 'entregado').length, { suma: true, sinonimos: ['equipos entregados'] })],
    columnas: ['loc', 'nivel', 'ini'], orden: { k: 'ini', dir: 1 }, ficha: k => irK(k), verEn: f0 => { const f = filtrosDe(f0), v = NIVEL.indexOf(f.nivel); return irCl({ ...(v >= 0 ? { nivel: String(v) } : {}), ...(f.taladro ? { taladro: f.taladro } : {}) }, f.loc || ''); } },
  { id: 'asistencias-cercanas', uno: 'asistencia cercana', varios: 'asistencias cercanas', sinonimos: ['asistencias cercanas', 'asistencias proximas', 'asistencia', 'asistencias', 'asistencias del panorama', 'asistencias salen en el panorama'], grupo: 'plazo', fecha: 'f', filas: D.ats, titulo: a => `${a.id} · ${a.ven}`,
    campos: [{ k: 'id', nombre: 'AT', tipo: 'texto', valor: a => a.id }, cat('ven', 'Vendor', a => a.ven, { sinonimos: ['vendor', 'proveedor'] }), { k: 'eq', nombre: 'Equipo', tipo: 'texto', valor: a => a.eq }, cat('ubic', 'Ubicación', a => a.ubic), fecha('f', 'Fecha', a => a.f), cat('plazo', 'Plazo', a => PLAZO[a.g]), cat('etapa', 'Estado', a => a.etapa), { k: 'sin', nombre: 'Sin ODS', tipo: 'si', valor: a => !!a.sin_ods, sinonimos: ['sin ods', 'sin orden de servicio', 'falta la ods', 'falta ods', 'les falta la ods', 'no tienen ods'] }, { k: 'ods', nombre: 'ODS', tipo: 'texto', valor: a => String(a.ods || '') }, numero('d', 'Días que faltan', a => a.d, { unidad: 'días', sinonimos: ['dias que faltan', 'dias para la asistencia', 'lejana', 'lejanas', 'lejos'] }), cat('loc', 'Clúster', a => a.ci >= 0 ? D.clusters[a.ci].tit : '', { sinonimos: ['cluster'] }), { k: 'riesgo', nombre: 'En riesgo', tipo: 'si', valor: a => !!a.riesgo }],
    columnas: ['id', 'ven', 'ubic', 'f'], orden: { k: 'f', dir: 1 }, ficha: a => a.ci >= 0 ? irK(D.clusters[a.ci], 'at') : irAt({}, a.id), verEn: f0 => { const f = filtrosDe(f0), p = PLAZO.indexOf(f.plazo); return irAt({ ...(p >= 0 ? { plazo: String(p) } : {}), ...(f.ven ? { ven: f.ven } : {}), ...(f.ubic ? { ubic: f.ubic } : {}), ...(f.sin ? { sinods: true } : {}), ...(f.riesgo ? { riesgo: true } : {}) }); } },
  { id: 'llegadas', uno: 'equipo mayor por llegar', varios: 'equipos mayores por llegar', sinonimos: ['equipos mayores por llegar', 'llegadas de equipo mayor'], filas: D.llegadas, titulo: l => l.tipo,
    campos: [{ k: 'tipo', nombre: 'Equipo', tipo: 'texto', valor: l => l.tipo }, cat('prov', 'Proveedor', l => l.prov), { k: 'odb', nombre: 'ODB', tipo: 'texto', valor: l => String(l.odb || '') }, cat('sp', 'Para', l => l.sp), cat('mod', 'Módulo', l => l.mod), fecha('eta', 'ETA', l => l.eta, { sinonimos: ['llegada', 'eta'] }), cat('g', 'Llegada', l => LLEGA[l.g], { valores: { 'ETA vencida': ['vencidos', 'vencida'], 'Sin fecha de llegada': ['sin fecha'] } }), cat('est', 'Estado de la ODB', l => l.est), numero('d', 'Días para la llegada', l => l.eta ? l.d : null, { unidad: 'días' })], grupo: 'g', fecha: 'eta',
    columnas: ['tipo', 'prov', 'eta'], orden: { k: 'eta', dir: 1 }, ficha: l => irLl({}, String(l.odb || l.tipo)), verEn: f0 => { const f = filtrosDe(f0), g = LLEGA.indexOf(f.g); return irLl({ ...(g >= 0 ? { g: String(g) } : {}), ...(f.prov ? { prov: f.prov } : {}), ...(f.sp ? { sp: f.sp } : {}) }); } },
  { id: 'faltan', uno: 'equipo de la ruta sin entregar', varios: 'equipos de la ruta sin entregar', sinonimos: ['equipos de la ruta sin entregar'], filas: D.faltan, titulo: x => `${x.eq} · ${x.loc}`,
    campos: [{ k: 'eq', nombre: 'Equipo', tipo: 'texto', valor: x => x.eq }, cat('loc', 'Clúster', x => x.loc), cat('est', 'Estado', x => x.est, { valores: { comprar: ['por comprar', 'pendiente comprar', 'sin comprar'], odb: ['con odb', 'odb sin llegar'] } }), cat('prov', 'Proveedor', x => x.prov), cat('tal', 'Taladro', x => x.taladro), { k: 'pozo', nombre: 'Pozo', tipo: 'texto', valor: x => x.pozo || '' }, fecha('ini', 'Entrada del taladro', x => x.ini), numero('d', 'Días para la entrada', x => x.d, { unidad: 'días' })], grupo: 'loc', columnas: ['eq', 'loc', 'est'], ficha: x => x.ci >= 0 ? irK(D.clusters[x.ci], 'req') : irFalta(), verEn: () => irFalta() },
  { id: 'en-bodega', uno: 'equipo en bodega por entregar', varios: 'equipos en bodega por entregar', sinonimos: ['equipos en bodega por entregar'], filas: D.bodega, titulo: x => `${x.eq} · ${x.loc}`,
    campos: [{ k: 'eq', nombre: 'Equipo', tipo: 'texto', valor: x => x.eq }, cat('loc', 'Clúster', x => x.loc), cat('fuente', 'Fuente', x => x.fuente), fecha('ini', 'Entrada del taladro', x => x.ini)], columnas: ['eq', 'loc', 'fuente'], ficha: x => x.ci >= 0 ? irK(D.clusters[x.ci], 'req') : ir('clusters', null, { id: 'bodega', tipo: 'lista' }), verEn: () => ir('clusters', null, { id: 'bodega', tipo: 'lista' }) },
];

const destinos = D => {
  const d = (nombres, texto, x) => ({ nombres, texto, ir: x }), pl = s => nor(s).trim();
  return [
    d(['panorama 3 meses', 'panorama', 'panorama de los proximos tres meses', 'fichas por cluster'], 'Panorama 3 meses', ir()), d(['proximas 13 semanas', 'linea de tiempo del panorama', 'linea de tiempo', 'cronograma', 'gantt', 'proximas semanas'], 'Próximas semanas', ir()), d(['tabla de clusteres del panorama'], 'Clústeres del panorama', irCl()),
    d(['asistencias cercanas', 'asistencias tecnicas cercanas'], 'Asistencias cercanas', ir('ats')), d(['equipos que faltan', 'pestana de equipos que faltan', 'equipos por llegar del panorama'], 'Equipos por llegar', ir('equipos')), d(['equipos de la ruta sin llegar'], 'Equipos de la ruta sin llegar', irFalta()), d(['equipos mayores por llegar', 'equipos mayores con odb abierta'], 'Equipos mayores con ODB abierta', irLl()),
    d(['lista de equipos en bodega del panorama'], 'Equipos en bodega', ir('clusters', null, { id: 'bodega', tipo: 'lista' })), d(['fuentes y reglas del panorama', 'reglas del panorama', 'fuentes del panorama'], 'Fuentes y reglas', ir('clusters', null, { id: 'fuentes', tipo: 'info' })),
    ...NIVEL.map((t, i) => d([`clusteres ${pl(t)}`, `panorama ${pl(t)}`], `Clústeres: ${t.toLowerCase()}`, irCl({ nivel: String(i) }))), ...unicos(D.clusters.map(k => k.taladro)).map(t => d([`panorama del ${pl(t)}`], `Panorama · ${t}`, irCl({ taladro: t }))),
    ...PLAZO.map((t, i) => d([`asistencias ${pl(t)}`], `Asistencias: ${t.toLowerCase()}`, irAt({ plazo: String(i) }))), d(['asistencias cercanas sin ods'], 'Asistencias cercanas sin ODS', irAt({ sinods: true })), d(['asistencias en riesgo'], 'Asistencias en riesgo', irAt({ riesgo: true })),
    ...LLEGA.map((t, i) => d([`equipos mayores ${pl(t)}`], `Equipos mayores: ${t}`, irLl({ g: String(i) }))),
    ...SEC.map(([key, c, , b]) => d([`${pl(c)} de todos los clusteres`, `ver ${pl(b)} en todos`], `${b} en todos los clústeres`, ir('clusters', null, { id: 'todos', tipo: key }))), d(['ver todo de todos los clusteres'], 'Todos los detalles de todos los clústeres', ir('clusters', null, { id: 'todos', tipo: 'todo' })),
    ...D.clusters.flatMap(k => [d([`ficha de ${pl(k.tit)} en el panorama`], `Ficha de ${k.tit}`, irK(k)), d([`todos los detalles de ${pl(k.tit)}`], `Todos los detalles de ${k.tit}`, irK(k, 'todo'))]),
  ];
};

function pruebas(D) {
  const C = D.clusters, h0 = hoyReal(), K = D.kpi, PL = { sec: 'planeacion', tab: 'panorama' }, n = v => C.filter(k => k.nivel === v).length, r = C.find(k => k.nivel === 2) || C[0], o = C.find(k => k !== r), con = key => C.find(k => k.cta[key].n) || C[0], num0 = k => String(+k.tit.match(/\d+/)[0]);
  const a = con('at'), ct = con('cert'), hc = C.find(k => quienes(k, 'hc1', D).length) || C[0], ac = con('ac1'), ga = con('gar'), nc = con('ncr'), iv = con('inv'), tk = con('trk'), rq = C.find(k => k.req.length) || C[0], frentes = k => SEC.filter(([key]) => ['r', 'y'].includes(k.cta[key].col)).length, sig = C.filter(k => k.ini > h0).sort((x, y) => x.ini.localeCompare(y.ini))[0];
  const ene = `${+h0.slice(0, 4) + (+h0.slice(5, 7) >= 8 ? 1 : 0)}-01`, atE = D.ats.filter(x => x.f.startsWith(ene)).length;
  return [
    { q: '¿Qué clústeres están en riesgo?', espera: { valor: n(2), contiene: [r.tit], destino: PL } },
    { q: 'cuantos clusteres tienen pendientes en el panorama', espera: { destino: PL } },
    { q: 'cuantos clusteres listos hay en el panorama', espera: { valor: n(0) } },
    { q: `por que esta en riesgo ${r.tit}`, espera: { valor: r.motivos.length, contiene: [r.motivos[0]] } },
    { q: `¿Quién responde por ${hc.tit}?`, espera: { contiene: [quienes(hc, 'hc1', D)[0]] } },
    { q: `que le falta a ${o.tit} y quien es el responsable`, espera: { contiene: [o.tit] } },
    { q: `motivos de ${o.tit}`, espera: { valor: o.motivos.length } },
    { q: `como esta ${r.tit} en el panorama`, espera: { valor: NIVEL[r.nivel] } },
    { q: `Compare ${r.tit} con ${o.tit} en el panorama`, espera: { filas: 2, contiene: [r.tit, o.tit] } },
    { q: 'hitos de los próximos 30 días', espera: { valor: hitosDe(D, h0, masDias(h0, 30)).length, destino: PL } },
    { q: 'que hitos hay en enero', espera: { valor: hitosDe(D, `${ene}-01`, `${ene}-31`).length } },
    { q: 'hitos de la proxima semana', espera: { destino: PL } },
    { q: 'cual es el proximo cluster al que entra el taladro', espera: { valor: sig.tit, contiene: [fechaCorta(sig.ini)] } },
    { q: 'próxima entrada de taladro', espera: { valor: sig.tit } },
    { q: `asistencias de ${a.tit} en el panorama`, espera: { valor: a.cta.at.n } },
    { q: `quien responde por las asistencias de ${a.tit} segun el panorama`, espera: { contiene: quienes(a, 'at', D).slice(0, 1) } },
    { q: `certificados pendientes de ${ct.tit} en el panorama`, espera: { valor: ct.cta.cert.n } },
    { q: `quien responde por el hc1 de ${hc.tit}`, espera: { contiene: [quienes(hc, 'hc1', D)[0]] } },
    { q: `HC1 de la ${num0(hc)} en el panorama`, espera: { valor: hc.cta.hc1.n } },
    { q: `ac1 de ${ac.tit} en el panorama`, espera: { valor: ac.cta.ac1.n } },
    { q: `garantias abiertas de ${ga.tit} segun el panorama`, espera: { valor: ga.cta.gar.n } },
    { q: `no conformidades de ${nc.tit} en el panorama`, espera: { valor: nc.cta.ncr.n } },
    { q: `inventario de ${iv.tit} en el panorama`, espera: { valor: iv.cta.inv.n } },
    { q: `valor de los materiales en bodega de ${iv.tit} en el panorama`, espera: { valor: iv.inv_val } },
    { q: `tracking de ${tk.tit} en el panorama`, espera: { valor: tk.cta.trk.n } },
    { q: `que equipos faltan en ${rq.tit} segun el panorama`, espera: { valor: FALTA_REQ(rq).length } },
    { q: 'asistencias cercanas sin ODS', espera: { valor: K.at_sin } },
    { q: 'asistencias cercanas en riesgo', espera: { valor: D.ats.filter(x => x.riesgo).length } },
    { q: 'asistencias cercanas en enero', espera: { valor: atE } },
    { q: 'cuantas asistencias cercanas hay', espera: { valor: D.ats.length } },
    { q: 'equipos mayores con eta vencida', espera: { valor: K.vencidas } },
    { q: 'que equipos mayores estan por llegar', espera: { destino: PL } },
    { q: 'equipos de la ruta sin entregar', espera: { valor: D.faltan.length } },
    { q: 'equipos en bodega por entregar', espera: { valor: K.bodega } },
    { q: 'cuando un cluster esta en riesgo segun el panorama', espera: { destino: PL } },
    { q: '¿Qué significa en riesgo en el panorama?', espera: { contiene: ['Listo', 'En riesgo'] } },
    { q: 'que es un punch', espera: { contiene: ['punch'] } },
    { q: 'de cuando es el panorama, cual es el corte', espera: { valor: D.meta.hoy } },
    ...['cuantos equipos de la ruta estan en bodega', 'equipos de la ruta que siguen en bodega', 'equipos en bodega por entregar al contratista'].map(q => ({ q, espera: { valor: K.bodega } })),
    { q: 'cuantos equipos de la ruta estan por comprar segun el panorama', espera: { valor: C.flatMap(k => k.req).filter(x => x.est === 'comprar').length } },
    ...['como esta el CASE-9999 en el panorama', 'que le falta al CASE-9999 segun el panorama', 'el panorama tiene el CASE-9999?'].map(q => ({ q, espera: { sinDatos: true, contiene: ['CASE-9999', 'no está'] } })),
    ...['quiero ver las asistencias cercanas del panorama', 'muestreme las asistencias cercanas'].map(q => ({ q, espera: { valor: D.ats.length, destino: PL } })),
    { q: 'cuantos clusteres en riesgo y con pendientes hay en el panorama', espera: { contiene: [`${num(n(2))} de`, `${num(n(1))} de`] } },
    ...['hasta que fecha va el panorama', 'hasta que fecha va el panorama y cual es su corte', 'que fechas cubre el panorama'].map(q => ({ q, espera: { contiene: [fechaCorta(D.meta.fin), fechaCorta(D.meta.hoy)] } })),
    { q: 'y en que estado estan', antes: [`equipos que faltan en ${C[0].tit}`], espera: { contiene: [C[0].tit] } },
    { q: 'que cluster del panorama tiene mas pendientes', espera: { valor: [...C].sort((x, y) => frentes(y) - frentes(x) || y.motivos.length - x.motivos.length)[0].tit } },
    { q: 'que cluster del panorama tiene mas certificados pendientes', espera: { valor: [...C].sort((x, y) => y.cta.cert.n - x.cta.cert.n)[0].tit } },
    { q: 'que clusteres del panorama no tienen asistencias', espera: { contiene: ['clústeres del panorama', 'asistencias'] } },
    { q: 'lleveme al panorama', espera: { destino: PL } },
    { q: 'abra las asistencias cercanas', espera: { destino: PL } },
    { q: 'muestreme las fuentes y reglas del panorama', espera: { destino: PL } },
    { q: 'clustres en risgo', espera: { valor: n(2) } },
  ];
}

export default area({
  clave: 'panorama', nombre: TAB, sinonimos: ['panorama', 'panorama 3 meses', 'proximos tres meses', 'ventana de 3 meses', 'ventana de tres meses', 'clusteres en atencion', 'en atencion', 'clusteres en amarillo', 'clusteres en rojo', 'clusteres en verde', 'clusteres en riesgo', 'en riesgo', 'hitos', 'asistencias cercanas', 'equipos mayores', 'proxima entrada', 'linea de tiempo', 'equipos de la ruta', 'clusteres listos', 'locaciones listas'],
  tablas, cifras, destinos, pruebas, especiales: ESPECIALES,
  ejemplos: ['¿Qué clústeres están en riesgo?', '¿Quién responde por lo que le falta a CASE-0384?', 'Hitos de los próximos 30 días', '¿Por qué está en riesgo CASE-0566?', 'Asistencias cercanas sin ODS', '¿Cuál es la próxima entrada de taladro?'],
});
