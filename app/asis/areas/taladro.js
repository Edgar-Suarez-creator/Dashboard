// Asistente · Taladros: dónde está cada taladro, a dónde sigue, qué entra en cada fecha, qué se atrasó y en qué difieren el RyC y la ruta de Construcción.
// Las cifras salen de s/taladro.js. Inventario: inventario/03_timeline_taladro.md
import { num } from '../../util.js';
import { fechaCorta, diasEntre, masDias, plural } from '../../comun.js';
import { EV, EST, ESTC, ST, CS, VEND, TOL, nomEv, cortoClu, nomTal, grupos, cruzar, filasClu } from '../../s/taladro.js';
import { nor, ANTES_DE, conocida, umbral, cumpleU, DATO_DE, PASO, enPantalla, pideLoc, PIDE, periodo, area, canon, locsEn, talEn, arma, lst, filtrosDe, hoyDe, enDias, diaCorto } from './ruta.js';

const TAB = 'Taladros';
const ir = (e, tabla, ficha) => ({ sec: 'planeacion', tab: 'taladro', e: { tab: 'ryc', ...e }, ...(tabla ? { tabla: { id: 'taladro-ryc', ...tabla }, foco: tabla.foco !== false } : {}), ...(ficha ? { ficha } : {}) });
const irClu = g => ir({ [`ab:${g.key}`]: '1' }, { q: '', f: { cl: g.cluster } });
const irTal = k => ({ ...ir({}, { q: '', f: { tal: k } }), foco: false });
const irPozo = r => ir({}, null, { id: String(r.id), tipo: '' });
const irCmp = f => ({ sec: 'planeacion', tab: 'taladro', e: { tab: 'cmp', ...(f.tol != null ? { tol: String(f.tol) } : {}) }, tabla: { id: 'taladro-pz', q: f.q || '', f: { ...(f.tal ? { tal: f.tal } : {}), ...(f.res ? { res: f.res } : {}) } }, foco: true });
const irRuta = (f = {}, q = '') => ({ sec: 'planeacion', tab: 'taladro', e: { tab: 'ruta' }, tabla: { id: 'taladro-ruta', q, f } });
const irRcl = c => ({ sec: 'planeacion', tab: 'taladro', e: { tab: 'ruta' }, ficha: { id: String(c.id), tipo: 'rcl' } });
const R = (D, x) => arma({ tablero: TAB, corte: D.corte, ...x });
const rango = (a, b) => `${fechaCorta(a)} → ${fechaCorta(b)}`;
const signo = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`;
const porIni = (a, b) => String(a.ini).localeCompare(String(b.ini));

// Los clústeres del RyC, los de Construcción y los pozos, una sola vez por carga de datos.
const IDX = new WeakMap();
function idx(D) {
  if (IDX.has(D)) return IDX.get(D);
  const gs = grupos(D.items), ryc = new Map(), con = new Map(), pozos = new Map();
  gs.forEach(g => {
    g.p1 = g.rows.filter(r => r.ek === 'PERF').map(r => r.ini).sort()[0] || ''; g.c1 = g.rows.filter(r => r.ek === 'COMP').map(r => r.fin).sort()[0] || '';
    if (!ryc.has(canon(g.cluster) || g.cluster)) ryc.set(canon(g.cluster) || g.cluster, g);
  });
  D.ruta.clus.forEach(c => { const k = canon(c.nombre) || c.corto; (con.get(k) || con.set(k, []).get(k)).push(c); });
  con.forEach(cs => cs.sort(porIni));
  D.items.forEach(r => { if (r.pozo) (pozos.get(r.pozo) || pozos.set(r.pozo, []).get(r.pozo)).push(r); });
  const lista = [...pozos].map(([pozo, ev]) => {
    ev.sort(porIni);
    const perf = ev.filter(r => r.ek === 'PERF'), comp = ev.filter(r => r.ek === 'COMP'), hechos = ev.filter(r => r.estado === 'ejecutado').length;
    return { pozo, sp: ev[0].sp, ev, tal: ev[0].tal, cluster: ev[0].cluster, mod: ev[0].mod, ini: ev[0].ini, fin: ev.map(r => r.fin).sort().at(-1), pi: perf.length ? perf[0].ini : '', pf: perf.length ? perf.at(-1).fin : '', ci: comp.length ? comp[0].ini : '', cf: comp.length ? comp.at(-1).fin : '',
      perfE: perf.length ? perf.every(r => r.estado === 'ejecutado') : false, est: hechos === ev.length ? 'Listo' : ev.some(r => r.estado !== 'proyectado') ? 'En ejecución' : 'Por iniciar', clas: ev[0].clasificacion || '', tipo: ev[0].tipoPozo || '', equipo: '' };
  });
  const porLlave = new Map();
  Object.values(D.RY).forEach(o => porLlave.set(o.k, lista.find(p => p.pozo === o.pozo)));
  Object.values(D.RU).forEach(o => { const p = porLlave.get(o.k); if (p) p.equipo = o.equipo || ''; });
  // Locaciones por las que se puede preguntar: las del RyC y, si no están, las de Construcción.
  const todas = new Map([...con].map(([k, cs]) => [k, { k, cs, g: null }]));
  ryc.forEach((g, k) => todas.set(k, { k, cs: con.get(k) || [], g }));
  const x = { gs, ryc, con, lista, porLlave, todas };
  IDX.set(D, x);
  return x;
}
const nomC = x => x.g ? x.g.cluster : x.cs[0].corto;
const locs = (q, D) => locsEn(q, idx(D).todas);
// El pozo que nombra la pregunta: «0623H», «pozo 623», «Cumanday 13H». → { k, p: pozo del RyC, c: pozo de Construcción }
function pozoEn(q, D) {
  const n = nor(q), m = n.match(/\b(?:(case|cano sur este|cse|cuma|cumanday|wdcs) ?)?0*(\d{1,4}) ?(?:st)?[hdv]\b/) || n.match(/\bpozo (?:n |no |numero |el )?(?:(case|cano sur este|cse|cuma|cumanday|wdcs) ?)?0*(\d{1,4})\b/) || (() => { const y = n.match(/\b(case|cuma|cumanday|wdcs) ?0*(\d{1,4})\b/); return y && !idx(D).todas.has(`${y[1] === 'cumanday' ? 'CUMA' : y[1].toUpperCase()}-${+y[2]}`) ? y : null; })();
  if (!m) return null;
  const pre = /cuma/.test(m[1] || '') ? ['CUMA'] : /wdcs/.test(m[1] || '') ? ['WDCS'] : m[1] ? ['CASE'] : ['CASE', 'CUMA', 'WDCS'], num4 = String(+m[2]).padStart(4, '0');
  for (const p of pre) { const k = `${p}-${num4}`, a = idx(D).porLlave.get(k), c = D.RU[k]; if (a || c) return { k, p: a || null, c: c || null }; }
  return { k: `${pre[0]}-${num4}`, p: null, c: null };
}

// Dónde está un taladro en una fecha según las fechas del RyC: el evento que la cubre, su clúster y el que sigue.
function posicion(D, k, f) {
  const gs = idx(D).gs.filter(g => g.tal === k), ev = D.deTal[k].filter(r => r.ini <= f && f <= r.fin).sort((a, b) => b.ini.localeCompare(a.ini))[0] || null;
  const g = ev ? gs.find(x => x.cluster === ev.cluster) : gs.filter(x => x.ini <= f && f <= x.fin).pop() || null, antes = gs.filter(x => x.fin < f).pop() || null;
  return { ev, g, antes, sig: gs.find(x => g ? x.ini > g.ini : x.ini > f) || null, curso: D.deTal[k].find(r => r.estado === 'curso') || null };
}
const evTxt = r => `${nomEv(r).toLowerCase()} del ${r.sp}`;
const cluT = g => `${plural(g.pozos.size, 'pozo', 'pozos')} · ${ESTC[g.st][0].toLowerCase()} · ${num(g.pct * 100)} % de avance`;
const TIPO = n => /\bperfor[ao]\w*/.test(n) ? 'PERF' : /\bcompleta\w*|\bse completo\b/.test(n) ? 'COMP' : /\b(movili\w+|mudanza|mueve|mueven)\b/.test(n) ? 'MOV' : /\bconexionad\w*/.test(n) ? 'CONX' : '';
const YA = /\b(se han|hemos|han|llevamos|llevan|van|ya)( \w+)? (perforad|completad|movilizad)\w*|\b(ya )?se (han )?(perforo|completo|movilizo|perforaron|completaron|movilizaron)\b|\b(perforados|completados|movilizados|perforaron|completaron|movilizaron)\b/;
const HECHO = { PERF: ['perforado', 'perforados', 'perforaciones'], COMP: ['completado', 'completados', 'completamientos'], MOV: ['movilizado', 'movilizados', 'movilizaciones'], CONX: ['conectado', 'conectados', 'conexionados'] };
const modEn = n => { const m = n.match(/\b(?:m|modulo) ?([345])\b/); return m ? `M${m[1]}` : ''; };
const tolEn = q => { const m = nor(q).match(/\btolerancia (?:de |en |a )?(\d+)|\b(\d+) dias de tolerancia\b/); return m ? +(m[1] || m[2]) : 2; };
const deCon = n => /\b(segun|en|de|para|por) (la )?(ruta de )?construccion\b|\bruta de construccion\b/.test(n) && !/\bryc\b/.test(n);

// «el taladro Nabors 45», «petroworks 200»: un taladro que no está en el RyC.
const otroTal = q => {
  const p = nor(q).match(/\b(petroworks|iesco|pw) ?(?:t ?)?(\d{2,4})\b/); if (p && !/^(?:147|157|645|1000)$/.test(p[2])) return `${p[1]} ${p[2]}`; if (talEn(q).length) return '';
  const m = String(q).match(/\btaladro\s+(?:el\s+)?([A-ZÁÉÍÓÚÑ][\wÁ-ú-]{2,}(?:\s+\d{1,4})?)/); return m && !conocida(nor(m[1]).trim().split(' ')[0]) && !/^(?:CASE|CUMA|WDCS|EMBR|RyC)/i.test(m[1]) ? m[1] : '';
};
// «cuándo entra Siemens a la 384»: quién entra, si no es el taladro ni un vendor conocido.
const otroVen = q => { const m = String(q).match(/\b(?:entra|llega|entrar[ií]a|llegar[ií]a|entrada de|llegada de)\s+([A-ZÁÉÍÓÚÑ][\wÁ-ú&-]{2,})/); const p = m && nor(m[1]).trim(); return p && !conocida(p) && !/^(?:case|cuma|wdcs|embr|ryc|taladro|pozo)/.test(p) ? m[1] : ''; };
const REGLAS = [
  [/\bryc\b/, D => `El **RyC** (Ruta y Conexionado) es la programación de taladros de Planeación Andina-Oriente. Aquí está el del corte ${fechaCorta(D.corte)}, archivo ${D.fuente}.`],
  [/\bplan tactico|desviacion\b/, () => 'El **plan táctico** es la fecha con la que se comprometió cada evento. La desviación es el fin real menos el fin del plan, en días: positiva es que terminó tarde.'],
  [/\btolerancia\b/, () => 'La **tolerancia** es la diferencia de días hasta la que el RyC y Construcción se dan por iguales. Se puede poner en 0, 2, 5 o 7 días; al abrir está en ± 2.'],
  [/\b(delta|comparacion|diferencias?|solo en ryc|taladro distinto|coincide\w*)\b/, () => 'La **comparación** resta las fechas de cada pozo: Δ = Construcción − RyC. En el RyC cuenta desde la primera perforación hasta el último completamiento; en Construcción, la barra del pozo. Positivo: Construcción lo programa más tarde.'],
  [/\bvendors?\b/, () => `La **entrada de vendors** se calcula hacia atrás desde la primera perforación del clúster: ${lst(VEND.map(([n, d]) => `${n.replace(' · ', ', ')}, ${d} días antes`))}.`],
  [/\bavance\b/, () => 'El **avance de un clúster** son sus eventos ejecutados más la mitad de los que están en curso, sobre el total de eventos.'],
  [/\b(odb|bodega|entregado|sin estado|estados? del? equipo)\b/, () => `El **estado del equipo** sale del color de la hoja de Construcción: ${lst(Object.values(ST).map(s => s[0].toLowerCase().replace('odb', 'ODB')))}.`],
  [/\bruta de construccion\b/, D => `La **ruta de construcción** ${D.ruta.version} es la programación del área de Construcción: clústeres, pozos y equipos eléctricos por taladro. Archivo ${D.ruta.fuente}, hoja ${D.ruta.hoja}.`],
  [/\b(movilizacion|perforacion|completamiento|conexionado|eventos?)\b/, () => 'Cada pozo pasa por **movilización** (llega el taladro), **perforación** y **completamiento** (queda listo para producir); el conexionado lo une a la red. Hoy el RyC no trae eventos de conexionado.'],
  [/\b(en curso|proyectado|ejecutado|estados?|colores?|terminado|proximo)\b/, () => 'Un evento está **ejecutado** (con fechas reales), **en curso** al corte o **proyectado**. Un clúster está terminado si todo está ejecutado, en ejecución si ya empezó y próximo si no.'],
  [/\b(kva|skid|vfd|ccp|sdt|sut|tbt|trafo|scc)\b/, () => '**CCP** es el centro de control de los pozos, **SDT** el transformador, **SUT/VFD** el variador con su transformador elevador, **SCC** el control del skid y **TBT** el tablero de baja tensión.'],
];

const ESPECIALES = [
  { id: 'antes-obra',   // «¿dónde llega el taladro antes que la obra?»: lo sabe la ruta al arranque
    puntaje: (q, t) => { const n = nor(q); return !locs(q, t.D).length && ANTES_DE(n) ? 1.8 : 0; },
    responde: async (q, t) => { const a = t.area && await t.area('ruta'), e = a && a.m.especiales.find(x => x.id === 'construccion'); return e ? e.responde(q, { ...t, D: a.D }) : null; } },
  { id: 'duracion',
    puntaje: (q, t) => { const n = nor(q); return /\b(clusters?|clusteres|locacion(es)?|plataformas?)\b/.test(n) && /\b(dura|duran|duracion|demoran?|tarda|tardan|dias|tiempo)\b/.test(n) && /\b(mas|mayor|menos|menor)\b/.test(n) && /\b(cual|cuales|que|donde)\b/.test(n) && !umbral(q) && !locs(q, t.D).length && !/\b(ventana|atras\w*|tarde|construccion|alertas?|equipos?|linea)\b/.test(n) ? 1.6 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), men = /\b(menos|menor)\b/.test(n), ks = talEn(q), md = modEn(n), o = idx(D).gs.filter(g => (!ks.length || ks.includes(g.tal)) && (!md || g.mods.has(md))).map(g => ({ g, d: diasEntre(g.ini, g.fin) })).sort((a, b) => (b.d - a.d) * (men ? -1 : 1)); if (!o.length) return null;
      return R(D, { t: `**${o[0].g.cluster}** es donde ${men ? 'menos' : 'más'} dura el taladro: **${num(o[0].d)} días**, del ${fechaCorta(o[0].g.ini)} al ${fechaCorta(o[0].g.fin)}.`, valor: o[0].g.cluster, filas: o.length, lista: o.map(({ g, d }) => ({ t: g.cluster, d: `${num(d)} días`, s: `${nomTal(D, g.tal)} · ${plural(g.pozos.size, 'pozo', 'pozos')}` })), destino: ir({}, { q: '', f: { cl: o[0].g.cluster } }) });
    } },
  { id: 'comparar-taladros',
    puntaje: q => { const n = nor(q); return /\bconstruccion\b/.test(n) ? 0 : talEn(q).length >= 2 && PIDE.compara.test(n) ? .95 : talEn(q).length < 2 && (/\b(cual|que) (es el |de los )?taladros?\b.*\b(mas|menos|mejor|peor|mayor|menor)\b/.test(n) || /\bcompar\w+ (todos )?(los |entre )?taladros\b/.test(n)) ? .97 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), dos2 = talEn(q).filter(k => D.deTal[k]), ks = dos2.length >= 2 ? dos2 : D.tals.map(x => x.k).filter(k => D.deTal[k]), f = hoyDe(t, D), X = ks.map(k => { const rs = D.deTal[k], pf = rs.filter(r => r.ek === 'PERF'), dv = rs.filter(r => r.estado === 'ejecutado' && r.desvPlan != null); return { k, n: nomTal(D, k), hp: D.tal[k].hp, p: posicion(D, k, f), rs, ej: rs.filter(r => r.estado === 'ejecutado').length, pf, pe: pf.filter(r => r.estado === 'ejecutado').length, dv, tar: dv.filter(r => r.desvPlan > 0).length, gs: idx(D).gs.filter(g => g.tal === k), pz: new Set(rs.map(r => r.pozo)).size }; });
      const per = periodo(q, f); if (per && per.a !== per.b && !/\b(atras\w*|tarde|retras\w*|avance|avanza\w*)\b/.test(n)) {
        const tp = TIPO(n) || 'PERF', o = X.map(x => ({ x, n: new Set(x.rs.filter(r => r.ek === tp && r.ini >= per.a && r.ini <= per.b).map(r => r.pozo)).size })).sort((a, b) => (b.n - a.n) * (/\b(menos|menor)\b/.test(n) ? -1 : 1)), v = { PERF: 'perforación', COMP: 'completamiento', MOV: 'movilización', CONX: 'conexionado' }[tp];
        return R(D, { t: `**${o[0].x.n}** es el que ${/\b(menos|menor)\b/.test(n) ? 'menos' : 'más'} pozos empieza en ${v} ${per.t}: **${num(o[0].n)}**.`, valor: o[0].x.n, filas: o.length, lista: o.map(y => ({ t: y.x.n, d: plural(y.n, 'pozo', 'pozos') })), mas: [`El RyC llega hasta el ${fechaCorta(D.items.reduce((m, r) => r.fin > m ? r.fin : m, ''))}.`], destino: ir({}, { q: '', f: { ev: tp }, foco: false }) });
      }
      const men = /\b(menos|menor|peor)\b/.test(n), at = /\b(atras\w*|tarde|retras\w*)\b/.test(n), ade = /\b(avance|avanza\w*|adelant\w*)\b/.test(n), mide = x => at ? x.tar / (x.dv.length || 1) : ade ? x.ej / x.rs.length : x.pe, m = [...X].sort((a, b) => (mide(b) - mide(a)) * (men ? -1 : 1))[0], fila = (r, de) => [r, ...X.map(de)];
      return R(D, { t: at ? `**${m.n}** es el que ${men ? 'menos' : 'más'} se ha atrasado: ${num(m.tar)} de ${num(m.dv.length)} eventos terminaron después del plan táctico.` : ade ? `**${m.n}** es el ${men ? 'menos' : 'más'} avanzado: ${num(100 * m.ej / m.rs.length)} % de sus eventos ejecutados.` : `**${m.n}** es el que ${men ? 'menos' : 'más'} lleva perforado: ${num(m.pe)} de ${plural(m.pf.length, 'pozo', 'pozos')}.`, valor: m.n, filas: X.length,
        tabla: { cab: ['', ...X.map(x => x.n)], filas: [fila('Potencia', x => x.hp || '—'), fila('Está en', x => x.p.g ? `**${x.p.g.cluster}**` : '—'), fila('Hasta', x => x.p.g ? fechaCorta(x.p.g.fin) : '—'), fila('Sigue', x => x.p.sig ? `${x.p.sig.cluster} · ${fechaCorta(x.p.sig.ini)}` : '—'), fila('Clústeres', x => num(x.gs.length)), fila('Pozos', x => num(x.pz)), fila('Perforados', x => `${num(x.pe)} de ${num(x.pf.length)}`), fila('Avance', x => `${num(100 * x.ej / x.rs.length)} %`), fila('Tarde frente al plan', x => `${num(x.tar)} de ${num(x.dv.length)}`)] }, destino: ir({}, { q: '', f: {}, foco: false }) });
    } },
  { id: 'comparar-clusteres',
    puntaje: (q, t) => locs(q, t.D).length >= 2 && !pozoEn(q, t.D) ? (PIDE.compara.test(nor(q)) && /\b(taladro|pozos?|perfora\w*|ryc|entra|llega|clusters?|clusteres)\b/.test(nor(q)) ? .945 : .6) : 0,
    responde: (q, t) => {
      const D = t.D, L = locs(q, D).slice(0, 3), a = [...L].sort((x, y) => (x.g || x.cs[0]).ini.localeCompare((y.g || y.cs[0]).ini))[0], fila = (r, de) => [r, ...L.map(de)], u = x => x.cs.at(-1);
      return R(D, { t: `El taladro entra primero a **${nomC(a)}**, el ${fechaCorta((a.g || a.cs[0]).ini)}.`, valor: nomC(a), filas: L.length,
        tabla: { cab: ['', ...L.map(nomC)], filas: [fila('Taladro', x => nomTal(D, x.g ? x.g.tal : x.cs[0].t.k)), fila('Entra (RyC)', x => x.g ? fechaCorta(x.g.ini) : 'no está'), fila('Sale (RyC)', x => x.g ? fechaCorta(x.g.fin) : '—'), fila('Días', x => x.g ? num(diasEntre(x.g.ini, x.g.fin)) : '—'), fila('Pozos', x => num(x.g ? x.g.pozos.size : u(x).pzs.length)), fila('Avance', x => x.g ? `${num(x.g.pct * 100)} %` : '—'), fila('1.a perforación', x => x.g && x.g.p1 ? fechaCorta(x.g.p1) : '—'), fila('Entra (Construcción)', x => x.cs.length ? fechaCorta(u(x).ini) : 'no está')] },
        destino: { ...ir({}, { q: '', f: {} }), foco: false }, sugerencias: L.map(x => `¿Cuándo entra el taladro a ${nomC(x)}?`) });
    } },
  { id: 'cruce',
    puntaje: (q, t) => { const n = nor(q); if (PIDE.explica.test(n)) return 0; return /\bryc\b/.test(n) && /\bconstruccion\b/.test(n) ? .94 : /\bconstruccion\b/.test(n) && /\b(mas tarde|mas temprano|diferenc\w+|coincid\w+|frente al? ryc|no coinciden|descuadr\w+)\b/.test(n) ? .9 : /\btolerancia\b/.test(n) && !/\bque es\b/.test(n) ? .85 : /\bsolo (en|estan en)( el)? ryc\b|\btaladro distinto\b/.test(n) ? .9 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), tol = tolEn(q), ALL = cruzar(D, tol), z = pozoEn(q, D), L = z && (z.p || z.c) ? [] : locs(q, D), ks = talEn(q).filter(k => D.tal[k]), tolE = TOL.some(x => +x[0] === tol) ? tol : 2;
      const ren = o => ({ t: o.k, d: CS[o.est][3], s: [nomTal(D, o.tal), o.r ? `RyC ${rango(o.r.ini, o.r.fin)}` : '', o.c ? `Construcción ${rango(o.c.ini, o.c.fin)}` : '', o.di != null ? `Δ inicio ${signo(o.di)} d, Δ fin ${signo(o.df)} d` : ''].filter(Boolean).join(' · ') });
      if (z && (z.p || z.c)) { const o = ALL.find(x => x.k === z.k); if (o) return R(D, { t: o.r && o.c ? `**${o.k}**: ${CS[o.est][0].toLowerCase()}. Construcción lo inicia ${o.di === 0 ? 'el mismo día' : `${plural(Math.abs(o.di), 'día', 'días')} ${o.di > 0 ? 'después' : 'antes'}`} y lo termina ${o.df === 0 ? 'el mismo día' : `${plural(Math.abs(o.df), 'día', 'días')} ${o.df > 0 ? 'después' : 'antes'}`} que el RyC.` : `**${o.k}** está ${CS[o.est][0].toLowerCase().replace('ryc', 'el RyC').replace('construcción', 'Construcción')}.`, valor: o.df ?? CS[o.est][0], filas: 1, lista: [ren(o)], destino: irCmp({ q: o.k, tol: tolE }) }); }
      if (L.length === 1) {
        const f = filasClu(ALL).find(x => (canon(x.cl) || canon(x.clC)) === L[0].k);
        if (!f) return R(D, { t: `**${nomC(L[0])}** no está en la ventana que se compara (${rango(...D.ventana)}).`, sinDatos: true, destino: irCmp({ tol: tolE }) });
        return R(D, { t: f.di == null ? `**${f.cl || f.clC}** solo está en ${f.cl ? 'el RyC' : 'la ruta de Construcción'}.` : `Para **${f.cl}**, Construcción empieza a perforar ${f.di === 0 ? 'el mismo día' : `**${plural(Math.abs(f.di), 'día', 'días')} ${f.di > 0 ? 'después' : 'antes'}**`} y termina ${f.df === 0 ? 'el mismo día' : `${plural(Math.abs(f.df), 'día', 'días')} ${f.df > 0 ? 'después' : 'antes'}`} que el RyC.`, valor: f.di, filas: 1,
          mas: [f.rI ? `RyC: ${rango(f.rI, f.rF)}, ${plural(f.pzR, 'pozo', 'pozos')}.` : '', f.cI ? `Construcción: ${rango(f.cI, f.cF)}, ${plural(f.pzC, 'pozo', 'pozos')}.` : ''], destino: { ...irCmp({ q: f.cl || f.clC, tol: tolE }) } });
      }
      const res = /\bmas tarde\b/.test(n) ? 'tarde' : /\bmas temprano\b|\bantes\b/.test(n) ? 'temprano' : /\btaladro distinto\b/.test(n) ? 'tal' : /\bsolo\b.*\bryc\b|\bno (estan|tiene)\b.*\bconstruccion\b/.test(n) ? 'soloR' : /\bsolo\b.*\bconstruccion\b|\bno estan\b.*\bryc\b/.test(n) ? 'soloC' : /\bno coinciden\b|\bdiferenc\w+|\bdescuadr/.test(n) ? 'dif' : /\bcoincid\w+/.test(n) ? 'ok' : '';
      const base = ALL.filter(o => !ks.length || ks.includes(o.tal)), xs = base.filter(o => !res ? o.est !== 'ok' : res === 'dif' ? o.est !== 'ok' : o.est === res), dfs = base.filter(o => o.r && o.c).map(o => o.df).sort((a, b) => a - b), n1 = k => base.filter(o => o.est === k).length;
      const o1 = [...xs].sort((a, b) => Math.max(Math.abs(b.di || 0), Math.abs(b.df || 0)) - Math.max(Math.abs(a.di || 0), Math.abs(a.df || 0)));
      return R(D, { t: `**${num(xs.length)} de ${plural(base.length, 'pozo', 'pozos')}** ${ks.length ? `de ${lst(ks.map(k => nomTal(D, k)))} ` : ''}${!res || res === 'dif' ? 'con diferencia entre el RyC y Construcción' : res === 'ok' ? 'coinciden en las dos rutas' : `: ${CS[res][0].toLowerCase().replace('ryc', 'RyC')}`}, con tolerancia de ${plural(tol, 'día', 'días')}.`.replace(' :', ':'), valor: xs.length, filas: xs.length, lista: o1.map(ren),
        mas: [`${num(dfs.length)} están en las dos rutas. ${[['ok', 'Coinciden'], ['tarde', 'Construcción más tarde'], ['temprano', 'más temprano'], ['soloR', 'solo en RyC'], ['soloC', 'solo en Construcción'], ['tal', 'taladro distinto']].filter(x => x[0] !== res).map(([k, s]) => `${s} ${num(n1(k))}`).join(' · ')}.`, dfs.length ? `Mediana de la diferencia de fin: ${signo(dfs[Math.floor(dfs.length / 2)])} días.` : '', ...(tolE !== tol ? ['En la pantalla la tolerancia solo se puede poner en 0, 2, 5 o 7 días.'] : [])],
        destino: irCmp({ tal: ks.length === 1 ? ks[0] : '', res: res === 'dif' ? '' : res, tol: tolE }) });
    } },
  { id: 'pozo',
    puntaje: (q, t) => { const z = pozoEn(q, t.D); return !z ? 0 : z.p || z.c ? (/\b(ryc)\b/.test(nor(q)) && /\bconstruccion\b/.test(nor(q)) ? .5 : .92) : /\bpozo\b/.test(nor(q)) ? .85 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), z = pozoEn(q, D), p = z.p, c = z.c;
      if (!p && !c) { const d = z.k.slice(5, 8), ps = idx(D).lista.filter(x => x.sp.includes(d)).slice(0, 4).map(x => x.sp); return R(D, { t: `No tengo el pozo ${z.k.slice(5)} en el RyC ni en la ruta de Construcción.`, sinDatos: true, mas: [ps.length ? `Los más parecidos: ${lst(ps)}.` : ''], sugerencias: ps.map(x => `¿Cuándo se perfora el pozo ${x}?`) }); }
      const con = c ? `Construcción: ${rango(c.ini, c.fin)}, ${c.equipo ? `equipo ${c.equipo}` : 'sin equipo'} · ${ST[c.st][0].toLowerCase().replace('odb', 'ODB')}.` : 'No está en la ruta de Construcción.';
      if (!p || /\b(equipo|skid|vfd|variador|kva)\b/.test(n)) return R(D, { t: c ? `El pozo **${c.k}** lleva **${c.equipo || 'equipo sin definir'}** (${ST[c.st][0].toLowerCase().replace('odb', 'ODB')}).` : `**${p.sp}** no está en la ruta de Construcción: no tengo su equipo.`, valor: c ? c.equipo : undefined, sinDatos: !c, mas: [c ? `Construcción lo programa ${rango(c.ini, c.fin)}, clúster ${cortoClu(c.cluster)}.` : '', p ? '' : 'No está en el RyC de esta ventana.'], destino: c && c.cl != null ? irRcl({ id: c.cl }) : p ? irPozo(p.ev[0]) : irRuta({}, c.k) });
      const tp = TIPO(n), e = tp ? p.ev.find(r => r.ek === tp) : null, sig = p.ev.find(r => r.estado !== 'ejecutado');
      const verbo = { PERF: 'perforación', COMP: 'completamiento', MOV: 'movilización' };
      return R(D, { t: e ? `La ${verbo[tp] === 'completamiento' ? '' : ''}${verbo[tp] || 'fecha'} del pozo **${p.sp}** ${e.estado === 'ejecutado' ? 'fue' : e.estado === 'curso' ? 'está en curso' : 'está proyectada'} del **${fechaCorta(e.ini)}** al **${fechaCorta(e.fin)}**.`.replace('La completamiento', 'El completamiento').replace('completamiento del pozo **' + p.sp + '** está proyectada', 'completamiento del pozo **' + p.sp + '** está proyectado') : `Pozo **${p.sp}**, clúster **${p.cluster}**, con ${nomTal(D, p.tal)}: ${sig ? `sigue ${nomEv(sig).toLowerCase()}, el ${fechaCorta(sig.ini)}` : 'todo ejecutado'}.`, valor: e ? e.ini : p.est, ficha: true,
        lista: p.ev.map(r => ({ t: nomEv(r), d: EST[r.estado] ? EST[r.estado][0].toLowerCase() : r.estado, s: `${rango(r.ini, r.fin)}${r.desvPlan != null ? ` · ${r.desvPlan > 0 ? `${plural(r.desvPlan, 'día', 'días')} después del plan` : r.desvPlan < 0 ? `${plural(-r.desvPlan, 'día', 'días')} antes del plan` : 'en la fecha del plan'}` : ''}` })), mas: [con], destino: irPozo(p.ev[0]), sugerencias: [`¿Qué pozos tiene ${p.cluster}?`, `¿Qué equipo lleva el pozo ${p.sp}?`] });
    } },
  { id: 'vendors',
    puntaje: (q, t) => { if (otroVen(q) && locs(q, t.D).length) return 2; const n = nor(q), v = /\b(vendors?|hitachi|schneider|slacol)\b/.test(n) && /\b(entra\w*|llega\w*|cuando|antes)\b/.test(n); return t.abierto === 'taladro' && /\bvendors?\b/.test(n) && locs(q, t.D).length && !PIDE.explica.test(n) ? 1.2 : v && locs(q, t.D).length && !PIDE.explica.test(n) ? (/\b(equipos?|odb|trafos?|transformador\w*|skids?|compras?|materiales|garantias?)\b/.test(n) ? .4 : 1.8) : /\bentrada de (los )?vendors\b/.test(n) && !PIDE.explica.test(n) ? .85 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), L = locs(q, D).filter(x => x.g), f = hoyDe(t, D), gs = L.length ? L.map(x => x.g) : idx(D).gs.filter(g => (g.p1 || g.ini) > f).slice(0, 4), v = VEND.filter(([x]) => { const m = n.match(/\b(hitachi|schneider|slacol)\b/); return !m || x.toLowerCase().startsWith(m[1]); });
      if (otroVen(q)) return R(D, { t: `**${otroVen(q)}** no está entre los vendors que entran con el taladro: son ${lst(VEND.map(([x]) => x.replace(' · ', ', ')))}.`, sinDatos: true, mas: [L.length ? `A **${gs[0].cluster}** el primero entra el ${fechaCorta(masDias(gs[0].p1 || gs[0].ini, -Math.max(...VEND.map(x => x[1]))))}.` : ''], destino: ir({ vend: true }) });
      const xs = gs.flatMap(g => v.map(([x, d]) => ({ g, x, f: masDias(g.p1 || g.ini, -d), d })));
      if (!xs.length) return R(D, { t: 'Esa locación no está en el RyC: no hay de dónde proyectar la entrada de los vendors.', sinDatos: true, destino: ir({ vend: true }) });
      return R(D, { t: L.length ? `Para **${gs[0].cluster}**, que empieza a perforar el ${fechaCorta(gs[0].p1 || gs[0].ini)}, el primero en entrar es **${xs[0].x.replace(' · ', ', ')}** el **${fechaCorta(xs[0].f)}**.` : 'Entrada de vendors de los próximos clústeres:', valor: xs[0].f, filas: xs.length, lista: xs.map(x => ({ t: x.x, d: fechaCorta(x.f), s: `${x.g.cluster} · ${x.d} días antes de perforar${x.f < f ? ' · fecha pasada' : ''}` })), destino: { ...(L.length ? irClu(gs[0]) : ir({}, { q: '', f: {} })), e: { tab: 'ryc', vend: true, ...(L.length ? { [`ab:${gs[0].key}`]: '1' } : {}) } } });
    } },
  { id: 'equipos',
    puntaje: (q, t) => { const n = nor(q), L = locs(q, t.D), e = /\b(equipos?|skids?|vfd|variador(es)?|ccp|trafos?|transformador(es)?|tbt)\b/.test(n); return PIDE.explica.test(n) ? 0 : !L.length && !pozoEn(q, t.D) && /\bpozos?\b/.test(n) && /\b(skids?|vfd|variador(es)?|kva)\b/.test(n) ? .95 : e && deCon(n) ? .93 : e && /\bruta\b/.test(n) && /\b(comprar|bodega|odb|entregad\w*|sin estado)\b/.test(n) ? .8 : e && L.length === 1 && /\b(lleva|usa|requiere|necesita|instala)\b/.test(n) ? .72 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), L = locs(q, D), ks = talEn(q), md = modEn(n), f = D.hoy, st = /\bcomprar\b/.test(n) ? 'comprar' : /\bbodega\b/.test(n) ? 'bodega' : /\bodb\b|\bsin llegar\b/.test(n) ? 'odb' : /\bsin estado\b/.test(n) ? 'sd' : /\bentregad/.test(n) ? 'entregado' : '';
      const el = /\b(ccp|trafos?|transformador(es)?|tbt|electric\w+)\b/.test(n), cs = L.length === 1 ? (L[0].cs.filter(c => c.fin >= f).length ? L[0].cs.filter(c => c.fin >= f) : L[0].cs) : null;
      if (L.length === 1 && !cs.length) return R(D, { t: `**${nomC(L[0])}** no está en la ruta de Construcción.`, sinDatos: true, destino: irRuta() });
      const xs = (cs ? cs.flatMap(c => [...c.pzs, ...c.els]) : D.ruta.todo.filter(r => r.tipo !== 'cl' && r.fin >= f)).filter(r => (!st || r.st === st) && (!el || r.tipo === 'el') && (!ks.length || ks.includes(r.t.k)) && (!md || (r.cl && r.cl.mod === md))).sort(porIni);
      const pp = xs.filter(r => r.tipo === 'pz').length, kv = (n.match(/\b(\d{2,4}) ?kva\b/) || n.match(/\b(?:skids?|vfd|variador|variadores) (?:de )?(\d{2,4})\b/) || [])[1];
      if (!cs && /\bpozos?\b/.test(n) && (kv || /\b(skids?|vfd|variador(es)?)\b/.test(n))) {
        const ps = D.ruta.todo.filter(r => r.tipo === 'pz' && r.equipo && (!kv || new RegExp(`(^|\\D)${kv}(\\D|$)`).test(r.equipo)) && (/\bskids?\b/.test(n) ? /skid/i.test(r.equipo) : true) && (!ks.length || ks.includes(r.t.k)) && (!md || (r.cl && r.cl.mod === md)) && (!st || r.st === st)).sort(porIni), fu = ps.filter(r => r.fin >= f);
        return R(D, { t: ps.length ? `**${plural(ps.length, 'pozo', 'pozos')}** con equipo ${kv ? `de ${kv} kVA` : 'asignado'} en la ruta de Construcción; ${num(fu.length)} de hoy en adelante.` : `Ningún pozo de la ruta de Construcción tiene equipo de ${kv} kVA.`, valor: ps.length, filas: ps.length, lista: [...fu, ...ps.filter(r => r.fin < f)].map(r => ({ t: r.nombre, d: ST[r.st][0], s: `${r.equipo} · ${r.cl ? r.cl.corto : ''} · ${fechaCorta(r.ini)}` })), destino: irRuta({}, kv || '') });
      }
      return R(D, { t: `**${plural(xs.length, 'equipo', 'equipos')}** ${st ? `${{ comprar: 'por comprar', bodega: 'en bodega', odb: 'con ODB sin llegar', sd: 'sin estado', entregado: 'entregados al contratista' }[st]} ` : ''}${cs ? `para **${nomC(L[0])}**` : 'por usar desde hoy'} según la ruta de Construcción: ${num(pp)} de pozo y ${num(xs.length - pp)} entre CCP, trafo y TBT.`, valor: xs.length, filas: xs.length,
        lista: xs.map(r => ({ t: r.tipo === 'pz' ? r.equipo || 'Sin equipo' : r.nombre, d: ST[r.st][0], s: [r.tipo === 'pz' ? `pozo ${r.nombre}` : '', cs ? '' : r.cl ? r.cl.corto : '', fechaCorta(r.ini), r.prov].filter(Boolean).join(' · ') })), destino: cs ? irRcl(cs.at(-1)) : irRuta({ ...(st ? { est: st } : {}), ...(ks.length === 1 ? { tal: ks[0] } : {}), ...(md ? { mod: md } : {}) }) });
    } },
  { id: 'atraso',
    puntaje: (q, t) => { const n = nor(q), a = /\b(atras\w*|retras\w*|demor\w*|desvi\w*|adelant\w*|a tiempo|despues del plan|antes del plan|se corri\w+|incumpl\w+|cumpli\w*)\b/.test(n) || /\bterminaron (tarde|despues)\b/.test(n), c = /\bcorte (anterior|pasado)\b|\bryc (anterior|pasado)\b|\bultimo corte\b/.test(n), m = /\b(taladros?|pozos?|perfora\w+|completa\w+|moviliz\w+|clusters?|clusteres|ryc|plan tactico|eventos?|petroworks|iesco)\b/.test(n);
      return PIDE.explica.test(n) ? 0 : c && (a || /\b(cambi\w+|movi\w*|paso)\b/.test(n)) ? (a ? .95 : m ? .9 : .5) : /\bplan tactico\b/.test(n) ? .9 : a && m ? .87 : a && (talEn(q).length || idx(t.D).ryc.size && locs(q, t.D).length) ? .6 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), ks = talEn(q), L = locs(q, D).filter(x => x.g), tp = TIPO(n), ant = /\b(corte|ryc) (anterior|pasado)\b|\bultimo corte\b/.test(n), ad = /\badelant|\bantes del plan\b/.test(n), ok = /\ba tiempo\b|\bcumpl/.test(n) && !/incumpl/.test(n), md = modEn(n);
      const base = D.items.filter(r => r.estado === 'ejecutado' && r.desvPlan != null && (!ks.length || ks.includes(r.tal)) && (!L.length || L.some(x => x.g.cluster === r.cluster)) && (!tp || r.ek === tp) && (!md || r.mod === md));
      const u = umbral(q), xs = base.filter(r => (ad ? r.desvPlan < 0 : ok ? r.desvPlan <= 0 : r.desvPlan > 0) && cumpleU(u, Math.abs(r.desvPlan))).sort((a, b) => ad ? a.desvPlan - b.desvPlan : b.desvPlan - a.desvPlan), de = `${ks.length ? ` de ${lst(ks.map(k => nomTal(D, k)))}` : ''}${L.length ? ` de ${lst(L.map(x => x.g.cluster))}` : ''}${md ? ` de ${md}` : ''}`;
      const cmp = cruzar(D, 2), tarde = cmp.filter(o => o.est === 'tarde' && (!ks.length || ks.includes(o.tal))).length;
      const cola = `**${num(xs.length)} de ${num(base.length)}** eventos ejecutados${de} terminaron ${u ? `${u.dice} días ` : ''}${ad ? 'antes del' : ok ? 'en la fecha o antes del' : 'después del'} plan táctico`;
      const uno = !ant && !ad && !ok && xs[0] && /\b(cual|que)\b/.test(n) && /\b(mas|mayor|peor)\b/.test(n) && !/\b(cuantos|cuales)\b/.test(n) && xs[0];
       return R(D, { t: uno ? `El más atrasado es **${uno.sp}**, de ${uno.cluster}: ${nomEv(uno).toLowerCase()} terminó **${num(uno.desvPlan)} días** después del plan táctico. En total, ${cola}.` : ant ? `No tengo el corte anterior del RyC: la app solo publica el del ${fechaCorta(D.corte)}. Lo que sí puedo comparar es el plan táctico: ${cola}.` : `${cola}.`, valor: xs.length, filas: xs.length,
        lista: xs.map(r => ({ t: `${nomEv(r)} · ${r.sp}`, d: `${signo(r.desvPlan)} días`, s: `${r.cluster} · ${nomTal(D, r.tal)} · terminó el ${fechaCorta(r.fin)}, plan ${fechaCorta(r.planFin)}` })), mas: [ant ? `Frente a la ruta de Construcción, ${plural(tarde, 'pozo va', 'pozos van')} más tarde que en el RyC.` : ''],
        destino: ir({}, { q: '', f: { ...(ad || ok ? { est: 'ejecutado' } : { tarde: true }), ...(ks.length === 1 ? { tal: ks[0] } : {}), ...(L.length === 1 ? { cl: L[0].g.cluster } : {}), ...(tp ? { ev: tp } : {}), ...(md ? { mod: md } : {}) } }), sugerencias: ['¿Qué diferencia hay entre el RyC y Construcción?', 'Actividades con atraso en estaciones'] });
    } },
  { id: 'vista',   // órdenes sobre la línea de tiempo abierta
    puntaje: (q, t) => { const n = nor(q), otro = ['estaciones', 'schedule'].some(k => enPantalla(t, k)), mio = enPantalla(t, 'taladro') || !/\bestaciones\b/.test(n) && /^ (por favor )?(expand\w*|despl[ie]+g\w*|contra(er|iga)\w*|pl[ie]+g(ue|ar)\w*) (todos? )?(los )?(clusters?|clusteres) $/.test(n) || !otro && !/\bestaciones\b/.test(n) && (/\b(zoom|escala)\b/.test(n) && PASO(n) || /^ (ir|vaya|lleveme|vamos|pase|vuelva) (a|al|hasta) (dia de )?hoy $/.test(n) || /^ (por favor )?(expand\w*|despl[ie]+g\w*|contra(er|iga)\w*|pl[ie]+g(ue|ar)\w*) todos?( los)?( clusters?| clusteres| pozos)? $/.test(n)) || /\b(taladros?|ryc|ruta de construccion)\b/.test(n); return !mio || PIDE.explica.test(n) || locs(q, t.D).length ? 0 : PASO(n) || /\b(expand\w*|despl[ie]+g\w*|contra(er|iga)\w*|pl[ie]+g(ue|ar)\w*)\b/.test(n) && /\b(todos?|clusters?|clusteres|pozos)\b/.test(n) || /\b(muestre\w*|ver|active|ponga|quite|oculte)\b.*\bvendors\b/.test(n) || /\b(desde|toda)\b/.test(n) && /\b(2022|inicio de 2026|inicio del ano|toda la ruta)\b/.test(n) || /^ (ir|vaya|lleveme|vamos|pase|vuelva) (a|al|hasta) (dia de )?hoy\b/.test(n) ? 1.5 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), z = PASO(n), S = t.c && t.c.S, hoja = /\bconstruccion\b/.test(n) ? 'ruta' : /\bcompar/.test(n) ? 'cmp' : ((S && S.tab === 'taladro' && S.ver.s.taladro) || {}).tab || 'ryc', nom = { ryc: 'el RyC', ruta: 'la ruta de Construcción', cmp: 'la comparación' }[hoja], R = (D2, x) => arma({ tablero: TAB, corte: D.corte, mover: true, ...x });
      if (/\bhoy\b/.test(n)) return R(D, { t: `La línea de tiempo ${`de ${nom}`.replace('de el ', 'del ')}, en **hoy**, ${fechaCorta(D.hoy)}.`, valor: D.hoy, destino: { sec: 'planeacion', tab: 'taladro', e: { tab: hoja, sc: null } } });
      if (z) return R(D, { t: `La línea de tiempo ${`de ${nom}`.replace('de el ', 'del ')}, por **${z}**.`, destino: { sec: 'planeacion', tab: 'taladro', e: { tab: hoja, [{ ryc: 'zy', ruta: 'zr', cmp: 'zc' }[hoja]]: { ryc: { mes: '5', quincena: '9', semana: '16' }, ruta: { mes: '3', quincena: '6', semana: '12' }, cmp: { mes: '3', quincena: '6', semana: '12' } }[hoja][z] } } });
      if (/\bvendors\b/.test(n)) { const no = /\b(quite|oculte)\b/.test(n); return R(D, { t: no ? 'La línea de tiempo sin los vendors.' : `La línea de tiempo con la **entrada de vendors**: ${lst(VEND.map(([x, d]) => `${x.replace(' · ', ', ')}, ${d} días antes`))} de la primera perforación.`, destino: ir({ vend: !no }) }); }
      if (/\b(2022|2026|ano|toda)\b/.test(n)) { const todo = !/\b(2026|ano)\b/.test(n); return R(D, { t: `La ruta de Construcción ${todo ? `completa, desde ${D.ruta.rango[0].slice(0, 4)}` : 'desde el inicio de 2026'}.`, destino: { sec: 'planeacion', tab: 'taladro', e: { tab: 'ruta', desde: todo ? 'todo' : '2026' } } }); }
      const ab = !/\b(contra|pl[ie]+g)/.test(n), e = {}; for (const g of idx(D).gs) e[`ab:${g.key}`] = ab ? '1' : '0';
      return R(D, { t: `Los **${num(idx(D).gs.length)}** clústeres del RyC ${ab ? 'desplegados, con sus pozos' : 'plegados'}.`, destino: ir(e) });
    } },
  { id: 'eventos',
    puntaje: (q, t) => { const n = nor(q); return /\beventos?\b/.test(n) && PIDE.cuantos.test(n) && !PIDE.explica.test(n) && !periodo(q, hoyDe(t, t.D)) && !locs(q, t.D).length && !pozoEn(q, t.D) && !/\b(en curso|proyectad\w*|ejecutad\w*|activos|atras\w*|tarde|plan|despues|antes|garantias?|bitacora)\b/.test(n) ? 1.2 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), ks = talEn(q), md = modEn(n), tp = TIPO(n), xs = D.items.filter(r => (!ks.length || ks.includes(r.tal)) && (!md || r.mod === md) && (!tp || r.ek === tp)), c = e => xs.filter(r => r.estado === e).length, por = D.evs.map(k => [k, xs.filter(r => r.ek === k)]).filter(x => x[1].length);
      return R(D, { t: `**${plural(xs.length, 'evento', 'eventos')}** de taladro${tp ? ` de ${EV[tp][0].toLowerCase()}` : ''}${ks.length ? ` de ${lst(ks.map(k => nomTal(D, k)))}` : ''}${md ? ` en ${md}` : ''} en la ventana del RyC, del ${fechaCorta(D.ventana[0])} al ${fechaCorta(D.ventana[1])}.`, valor: xs.length, filas: xs.length, mas: [`${num(c('ejecutado'))} ejecutados, ${num(c('curso'))} en curso y ${num(c('proyectado'))} proyectados.`], lista: por.map(([k, v]) => ({ t: EV[k][0], d: num(v.length), s: `${num(v.filter(r => r.estado === 'ejecutado').length)} ejecutados` })), destino: ir({}, { q: '', f: { ...(ks.length === 1 ? { tal: ks[0] } : {}), ...(md ? { mod: md } : {}), ...(tp ? { ev: tp } : {}) } }) });
    } },
  { id: 'por-que-cruce',
    puntaje: (q, t) => { const n = nor(q); return PIDE.porque.test(n) && /\bconstruccion\b/.test(n) && /\b(tarde|temprano|atras\w*|retras\w*|adelant\w*|diferenc\w*|diferentes?|distint\w*|coincid\w*|descuadr\w*|antes|despues)\b/.test(n) && !locs(q, t.D).length && !/\b(aliados?|actividad\w*|estacion\w*|entrega\w*)\b/.test(n) ? 1.8 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), tol = tolEn(q), ks = talEn(q), AL = cruzar(D, tol).filter(o => o.r && o.c && (!ks.length || ks.includes(o.tal))), res = /\b(temprano|adelant\w*|antes)\b/.test(n) ? 'temprano' : 'tarde', gen = !/\b(tarde|temprano|atras\w*|retras\w*|adelant\w*|antes|despues)\b/.test(n), s = res === 'tarde' ? 1 : -1, xs = AL.filter(o => gen ? o.est !== 'ok' : o.est === res), ini = xs.filter(o => gen ? Math.abs(o.di) > tol : o.di * s > tol), dur = xs.length - ini.length;
      const g = new Map(); xs.forEach(o => { const k = `${nomTal(D, o.tal)} · ${o.r.cluster || o.cl || ''}`; (g.get(k) || g.set(k, []).get(k)).push(o); });
      const L = [...g].sort((a, b) => b[1].length - a[1].length), med = v => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
      return R(D, { t: `Los datos no traen la causa. Lo que muestran: Construcción ${gen ? 'difiere' : `va más ${res}`} en **${num(xs.length)} de ${num(AL.length)}** pozos que están en las dos rutas, y en **${num(ini.length)}** la diferencia ya viene desde el inicio de la perforación.`, valor: xs.length, filas: L.length, lista: L.map(([k, v]) => ({ t: k, d: plural(v.length, 'pozo', 'pozos'), s: `Δ inicio ${signo(med(v.map(o => o.di)))} d · Δ fin ${signo(med(v.map(o => o.df)))} d (mediana)` })),
        mas: [dur ? `En ${num(dur)} empieza parecido y se separa al final.` : '', `El RyC es del corte ${fechaCorta(D.corte)} y la ruta de Construcción es la versión ${D.ruta.version}: son dos programaciones distintas. El motivo lo debe confirmar Construcción. Tolerancia: ${plural(tol, 'día', 'días')}.`], destino: irCmp({ res: gen ? '' : res, tal: ks.length === 1 ? ks[0] : '', tol: TOL.some(x => +x[0] === tol) ? tol : 2 }) });
    } },
  { id: 'dif-cluster',
    puntaje: q => { const n = nor(q); return /\bdiferencias?\b/.test(n) && /\bpor cluster\b/.test(n) ? 1.2 : 0; },
    responde: (q, t) => { const D = t.D, tol = tolEn(q), xs = filasClu(cruzar(D, tol)), am = xs.filter(f => f.df != null).sort((a, b) => Math.abs(b.df) - Math.abs(a.df)), f0 = am.filter(f => Math.abs(f.df) > tol || Math.abs(f.di) > tol); return R(D, { t: `**${num(f0.length)} de ${plural(am.length, 'clúster', 'clústeres')}** en las dos rutas ${f0.length === 1 ? 'tiene' : 'tienen'} más de ${plural(tol, 'día', 'días')} de diferencia.`, valor: f0.length, filas: am.length, lista: am.map(f => ({ t: f.cl || f.clC, d: `Δ fin ${signo(f.df)} d`, s: `Δ inicio ${signo(f.di)} d · RyC ${rango(f.rI, f.rF)} · Construcción ${rango(f.cI, f.cF)}` })), destino: { sec: 'planeacion', tab: 'taladro', e: { tab: 'cmp', tol: String(TOL.some(x => +x[0] === tol) ? tol : 2) } } }); } },
  { id: 'fase',
    puntaje: (q, t) => { const n = nor(q), p = periodo(q, hoyDe(t, t.D)); return (enPantalla(t, 'taladro') || /\b(taladros?|pozos?|perforaciones|completamientos|movilizaciones)\b/.test(n)) && TIPO(n) && (/\b(pendientes?|proyectad\w+|faltan?|ejecutad\w+|hechos?|quedan|sin|por (perforar|completar|movilizar))\b/.test(n) || YA.test(n)) && !locs(q, t.D).length && !pozoEn(q, t.D) && !talEn(q).length && !modEn(n) && (!p || p.a === p.b && p.a === hoyDe(t, t.D)) && !/\b(construccion|equipos?|actividad\w*|plan|atras\w*|adelant\w*|tarde|cual|mas|menos|promedio)\b/.test(n) && !(/\b(porcentaje|proporcion)\b/.test(n) && !YA.test(n)) && !PIDE.explica.test(n) && !PIDE.cuando.test(n) ? 1.7 : 0; },
    responde: (q, t) => { const D = t.D, n = nor(q), k = TIPO(n), xs = idx(D).gs.flatMap(g => g.rows).filter(r => r.ek === k), ej = (/\b(ejecutad\w+|hechos?)\b/.test(n) || YA.test(n)) && !/\b(sin|faltan?|quedan|pendientes?|por (perforar|completar|movilizar)|no (se )?han)\b/.test(n), ys = xs.filter(r => (r.estado === 'ejecutado') === ej).sort(porIni); return !xs.length ? R(D, { t: `El RyC no trae eventos de ${HECHO[k][2].replace(/s$/, '')}.`, valor: 0, destino: ir({}) }) : R(D, { t: ej ? `**${num(ys.length)} de ${num(xs.length)}** pozos ${HECHO[k][1]} en la ventana del RyC, el ${num(xs.length ? 100 * ys.length / xs.length : 0)} %.` : `Faltan **${num(ys.length)} de ${num(xs.length)}** pozos por ${{ PERF: 'perforar', COMP: 'completar', MOV: 'movilizar', CONX: 'conectar' }[k]} en la ventana del RyC.`, valor: ys.length, filas: ys.length, lista: ys.map(r => ({ t: r.sp, d: fechaCorta(r.ini), s: `${r.cluster} · ${nomTal(D, r.tal)}` })), mas: [`Corte del RyC: ${fechaCorta(D.corte)}.`], destino: ir({}, { q: '', f: { ev: k, ...(ej ? { est: 'ejecutado' } : {}) } }) }); } },
  { id: 'no-esta',
    puntaje: (q, t) => { const n = nor(q); if (otroTal(q)) return 2.4; const z = pozoEn(q, t.D); if (locs(q, t.D).length || z && (z.p || z.c) || PIDE.explica.test(n)) return 0; return /\btaladro (numero |no )?(pw ?|t ?)?\d{1,4}\b/.test(n) && !talEn(q).length || /\btaladro\b/.test(n) && !talEn(q).length && (pideLoc(q) || /\b(a|en|de) la 0*\d{2,4}\b/.test(n)) ? 1 : 0; },
    responde: (q, t) => { const D = t.D, n = nor(q), o = otroTal(q), m = o ? [o, o] : n.match(/\btaladro (?:numero |no )?((?:pw ?|t ?)?\d{1,4})\b/); return R(D, { t: m ? `No tengo un taladro **${m[1].toUpperCase().trim()}**. En el RyC están ${lst(D.tals.map(x => `**${nomTal(D, x.k)}**`))}.` : `**${(pideLoc(q) || (n.match(/\bla (\d{2,4})\b/) || [])[1] || 'Esa locación').toUpperCase()}** no está en el RyC ni en la ruta de Construcción.`, sinDatos: true, destino: ir({}), sugerencias: ['¿Dónde está cada taladro hoy?', '¿Cuál es la próxima entrada de taladro a una locación?'] }); } },
  { id: 'despues-de',
    puntaje: (q, t) => { const L = locs(q, t.D); return L.length === 1 && L[0].g && !pozoEn(q, t.D) && /\b(despues|luego|seguido) de\b/.test(nor(q)) && /\b(sigue|va|viene|hay|donde|cual|que)\b/.test(nor(q)) ? 1 : 0; },
    responde: (q, t) => { const D = t.D, g = locs(q, D)[0].g, s = idx(D).gs.filter(x => x.tal === g.tal && x.ini >= g.fin && x !== g).sort(porIni)[0]; return R(D, { t: s ? `Después de ${g.cluster}, ${nomTal(D, g.tal)} sigue a **${s.cluster}** el **${fechaCorta(s.ini)}** (${enDias(diasEntre(hoyDe(t, D), s.ini))}), con ${plural(s.pozos.size, 'pozo', 'pozos')}.` : `Después de ${g.cluster}, ${nomTal(D, g.tal)} no tiene más clústeres en la ventana del RyC.`, valor: s ? s.cluster : '', destino: s ? irClu(s) : irClu(g), sugerencias: s ? [`¿Qué le falta a ${s.cluster} para arrancar?`] : [] }); } },
  { id: 'dura',
    puntaje: (q, t) => { const n = nor(q), L = locs(q, t.D); return L.length === 1 && L[0].g && !pozoEn(q, t.D) && /\b(duran?|duracion|cuanto tiempo|cuantos dias (va a )?(estar|esta|estara|lleva))\b/.test(n) && !/\bconstruccion\b/.test(n) ? 1 : 0; },
    responde: (q, t) => { const D = t.D, g = locs(q, D)[0].g, f = hoyDe(t, D), d = diasEntre(g.ini, g.fin), en = g.ini <= f && g.fin >= f; return R(D, { t: `${nomTal(D, g.tal)} ${g.fin < f ? 'estuvo' : en ? 'dura' : 'estará'} **${plural(d, 'día', 'días')}** en **${g.cluster}**: ${rango(g.ini, g.fin)}, ${plural(g.pozos.size, 'pozo', 'pozos')}.`, valor: d, mas: [en ? `Lleva ${plural(diasEntre(g.ini, f), 'día', 'días')} y le quedan ${num(diasEntre(f, g.fin))}.` : '', `Son unos ${num(d / g.pozos.size, 1)} días por pozo.`], destino: irClu(g) }); } },
  { id: 'entra',
    puntaje: (q, t) => { const n = nor(q), L = locs(q, t.D); if (L.length !== 1 || pozoEn(q, t.D) && !L[0].g && !L[0].cs.length) return 0;
      return /\b(cuando|que dia|que fecha|en que mes|fecha|cuanto falta|cuantos dias)\b/.test(n) && /\b(entra\w*|llega\w*|empieza|inicia\w*|arranca\w*|comienza|sale|salida|termina\w*|acaba|perfora\w*|completa\w*|libera\w*|taladro|toca)\b/.test(n) && !/\b(equipos?|hc ?1|ac ?1|dossier|construccion entrega|entrega construccion|asistencia\w*|vendors?)\b/.test(n) ? (/\bconstruccion\b/.test(n) && !deCon(n) ? .6 : .93) : /\bya (llego|entro|esta|salio|termino|se fue)\b|\b(llego|entro|salio) ya\b/.test(n) && /\btaladro\b/.test(n) ? .93 : /\b(que|cual|quien) (taladro|perfora)\b|\bcon que taladro\b/.test(n) ? .92 : /\b(entrada|llegada|salida) (del|de el|de) taladro\b/.test(n) ? .9 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), x = locs(q, D)[0], g = x.g, f = hoyDe(t, D), cs = x.cs, cf = cs.filter(c => c.fin >= f), c = cf[0] || cs.at(-1), sale = /\b(sale|salio|fue|salida|termina\w*|termino|acaba|libera\w*)\b/.test(n), pe = /\bperfora\w*/.test(n) && !/\bquien\b/.test(n), co = /\bcompleta\w*/.test(n);
      const con = c ? `Según Construcción: ${rango(c.ini, cf.length > 1 ? cf.at(-1).fin : c.fin)}, ${plural((cf.length ? cf : [c]).reduce((s, y) => s + y.pzs.length, 0), 'pozo', 'pozos')}.` : 'No está en la ruta de Construcción.';
      if (!g || deCon(n)) return !c ? R(D, { t: `**${nomC(x)}** no está en la ruta de Construcción.`, sinDatos: true, destino: g ? irClu(g) : irRuta() })
        : R(D, { t: `Según Construcción, ${c.t.n} ${c.ini > f ? 'entra' : 'entró'} a **${nomC(x)}** el **${fechaCorta(c.ini)}** y ${c.fin >= f ? 'sale' : 'salió'} el ${fechaCorta(c.fin)}.`, valor: sale ? c.fin : c.ini, mas: [g ? `En el RyC: ${rango(g.ini, g.fin)}.` : `No está en el RyC, que va del ${fechaCorta(D.ventana[0])} al ${fechaCorta(D.ventana[1])}.`], destino: irRcl(c) });
      const nT = nomTal(D, g.tal), d = diasEntre(f, g.ini), ds = diasEntre(f, g.fin), fc = pe ? g.p1 : co ? g.c1 : sale ? g.fin : g.ini;
      const frase = pe && g.p1 ? `La primera perforación de **${g.cluster}** ${g.p1 > f ? 'es' : 'fue'} el **${fechaCorta(g.p1)}** (${enDias(diasEntre(f, g.p1))}), con ${nT}.` : co && g.c1 ? `El primer completamiento de **${g.cluster}** ${g.c1 > f ? 'es' : 'fue'} el **${fechaCorta(g.c1)}** (${enDias(diasEntre(f, g.c1))}).`
        : sale ? `${nT} ${ds >= 0 ? 'sale' : 'salió'} de **${g.cluster}** el **${fechaCorta(g.fin)}** (${enDias(ds)}).` : `${nT} ${d > 0 ? 'entra' : 'entró'} a **${g.cluster}** el **${fechaCorta(g.ini)}** (${enDias(d)}) y ${ds >= 0 ? 'sale' : 'salió'} el ${fechaCorta(g.fin)}.`;
      return R(D, { t: frase, valor: fc, filas: 1, mas: [`${plural(g.pozos.size, 'pozo', 'pozos')}${g.p1 && !pe ? ` · primera perforación ${fechaCorta(g.p1)}` : ''}${g.c1 && !co ? ` · primer completamiento ${fechaCorta(g.c1)}` : ''}.`, con], destino: irClu(g), sugerencias: [`¿Qué pozos tiene ${g.cluster}?`, `¿Qué le falta a ${g.cluster} para arrancar?`, `¿A dónde sigue ${nT}?`] });
    } },
  { id: 'entradas',
    puntaje: (q, t) => { const n = nor(q); return !locs(q, t.D).length && !pozoEn(q, t.D) && !periodo(q, hoyDe(t, t.D)) && /\b(cuando|proxim[oa]s?)\b/.test(n) && /\b(entran?|entradas?|llega|llegadas?|cambia|mueve)\b/.test(n) && /\btaladros?\b/.test(n) && /\b(locacion|locaciones|cluster|clusters|clusteres|entradas)\b/.test(n) ? .93 : 0; },
    responde: (q, t) => {
      const D = t.D, f = hoyDe(t, D), ks = talEn(q), xs = idx(D).gs.filter(g => g.ini > f && (!ks.length || ks.includes(g.tal))).sort(porIni), g = xs[0];
      if (!g) return R(D, { t: 'No hay más entradas de taladro en la ventana del RyC.', valor: 0, destino: ir({}) });
      return R(D, { t: `La próxima entrada es a **${g.cluster}**, el **${fechaCorta(g.ini)}** (${enDias(diasEntre(f, g.ini))}), con ${nomTal(D, g.tal)}.`, valor: g.cluster, filas: xs.length, lista: xs.slice(1).map(x => ({ t: x.cluster, d: fechaCorta(x.ini), s: `${nomTal(D, x.tal)} · ${plural(x.pozos.size, 'pozo', 'pozos')}` })), destino: irClu(g), sugerencias: [`¿Qué le falta a ${g.cluster} para arrancar?`] });
    } },
  { id: 'ahora',   // «¿qué pozo se está perforando ahora?»
    puntaje: (q, t) => { const n = nor(q); return /\b(perforando|completando|movilizando)\b/.test(n) && !pozoEn(q, t.D) && !talEn(q).length && !locs(q, t.D).length && !/\b(construccion|donde)\b/.test(n) ? 1.9 : 0; },
    responde: (q, t) => {
      const D = t.D, f = hoyDe(t, D), k = TIPO(nor(q)), v = { PERF: 'perforando', COMP: 'completando', MOV: 'movilizando' }[k], xs = D.items.filter(r => r.ek === k && r.ini <= f && r.fin >= f).sort((a, b) => b.ini.localeCompare(a.ini)), C = D.items.filter(r => r.estado === 'curso');
      return R(D, { t: xs.length ? `Hoy se ${xs.length === 1 ? 'está' : 'están'} ${v} **${lst(xs.map(r => r.sp))}**, según las fechas del RyC.` : `Hoy no se está ${v} ningún pozo, según las fechas del RyC.`, valor: xs.length === 1 ? xs[0].sp : xs.length, filas: xs.length, lista: xs.map(r => ({ t: r.sp, d: `hasta el ${fechaCorta(r.fin)}`, s: `${r.cluster} · ${nomTal(D, r.tal)}` })), mas: [C.length ? `Al corte del ${fechaCorta(D.corte)} estaban en curso: ${lst(C.map(evTxt))}.` : ''], destino: ir({}, { q: '', f: {}, foco: false }) });
    } },
  { id: 'quedan',   // «¿cuántos días le quedan al 147 en este clúster?»
    puntaje: (q, t) => { const n = nor(q); return /\b(dias|semanas|cuanto( tiempo)?)\b/.test(n) && /\b(quedan?|faltan?|restan?|lleva|llevan)\b/.test(n) && (talEn(q).length === 1 || /\btaladro\b/.test(n) && locs(q, t.D).filter(x => x.g).length === 1) && !pozoEn(q, t.D) && !/\b(perfora\w*|pozos?|equipos?|llegar|llegue|llega|entrar|entra|arrancar|arranque|construccion)\b/.test(n) ? 1.9 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), f = hoyDe(t, D), k = talEn(q)[0], L = locs(q, D).filter(x => x.g), g = L.length ? L[0].g : k && D.deTal[k] ? posicion(D, k, f).g : null; if (!g) return null;
      const d = diasEntre(f, g.fin), ha = diasEntre(g.ini, f), lle = /\bllevan?\b/.test(n) && !/\b(quedan?|faltan?|restan?)\b/.test(n);
      return R(D, { t: g.fin < f ? `${nomTal(D, g.tal)} ya salió de **${g.cluster}**, el ${fechaCorta(g.fin)}.` : g.ini > f ? `${nomTal(D, g.tal)} todavía no entra a **${g.cluster}**: llega el ${fechaCorta(g.ini)} y sale el ${fechaCorta(g.fin)}.` : lle ? `${nomTal(D, g.tal)} lleva **${plural(ha, 'día', 'días')}** en **${g.cluster}**, desde el ${fechaCorta(g.ini)}; le quedan ${num(d)}.` : `A ${nomTal(D, g.tal)} le quedan **${plural(d, 'día', 'días')}** en **${g.cluster}**: sale el **${fechaCorta(g.fin)}**.`, valor: g.fin < f || g.ini > f ? g.fin : lle ? ha : d, mas: [`${g.ini > f ? 'Entra' : 'Entró'} el ${fechaCorta(g.ini)}; son ${num(diasEntre(g.ini, g.fin))} días en total.`], destino: ir({}, { q: '', f: { cl: g.cluster } }) });
    } },
  { id: 'donde',
    puntaje: (q, t) => { const n = nor(q), ks = talEn(q), T = /\btaladros?\b/.test(n) || ks.length; if (ks.length && !n.replace(/\b(el|taladro|petroworks|petrowork|iesco|hp|h p|pw|t|pw ?147|pw ?157|t ?645|147|157|645)\b/g, '').trim() && !locs(q, t.D).length) return 1.5; if (!T || locs(q, t.D).length && !ks.length || pozoEn(q, t.D)) return 0;
      return /\b(donde|en que (locacion|clusters?|pozo|parte|plataforma)|ubicacion|ubicados?|posicion|que esta haciendo|que hace|que perfora|esta perforando|estan perforando|a cual)\b/.test(n) ? (ks.length ? 2 : 1) : ks.length && PIDE.cuando.test(n) && /\b(sale|saldra|se va|se mueve|termina|libera|desocupa)\b/.test(n) && !TIPO(n) && !/\bpozos?\b/.test(n) ? 1.8 : /\b(sigue|siguen|despues|siguiente|proxim[oa]s?|luego|va a ir|se mueve|se va|secuencia|recorrido|ruta de|que viene)\b/.test(n) && !/\bruta de construccion\b/.test(n) && !/\b(cuantos|dias|semanas|mes|meses|pozos)\b/.test(n) ? .93 : ks.length && n.trim().split(' ').length <= 4 ? .8 : ks.length && periodo(q, hoyDe(t, t.D)) && !TIPO(n) && !/\bpozos\b/.test(n) ? .88 : /\btaladros?\b/.test(n) && /\b(hoy|ahora|actualmente)\b/.test(n) && !/\bcuant/.test(n) ? .9 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), f0 = hoyDe(t, D), per = periodo(q, f0), pedidos = talEn(q), ks = (pedidos.length ? pedidos : D.tals.map(x => x.k)).filter(k => D.deTal[k]), uno = ks.length === 1, dest = uno ? irTal(ks[0]) : ir({}, { q: '', f: {}, foco: false });
      if (!ks.length) return R(D, { t: 'Ese taladro no está en el RyC.', sinDatos: true, destino: dest });
      if (deCon(n)) {
        const rs = D.ruta.rigs.filter(r => ks.includes(r.k)).map(r => ({ r, cl: r.cls.find(c => c.ini <= f0 && c.fin >= f0), pz: r.pzs.find(p => p.ini <= f0 && p.fin >= f0), sig: r.cls.find(c => c.ini > f0) }));
        return R(D, { t: uno ? `Según Construcción, ${rs[0].r.n} está hoy ${rs[0].cl ? `en **${rs[0].cl.corto}**` : 'entre clústeres'}.` : 'Dónde está hoy cada taladro según la ruta de Construcción:', valor: uno ? (rs[0].cl ? rs[0].cl.corto : 'entre clústeres') : rs.length, filas: rs.length,
          lista: rs.map(x => ({ t: x.r.n, d: x.cl ? x.cl.corto : 'entre clústeres', s: `${x.pz ? `pozo ${x.pz.nombre} hasta el ${fechaCorta(x.pz.fin)}` : 'sin pozo hoy'}${x.sig ? ` · sigue ${x.sig.corto} el ${fechaCorta(x.sig.ini)}` : ''}` })), destino: irRuta(uno ? { tal: ks[0] } : {}) });
      }
      const sec = /\b(secuencia|recorrido|ruta de|todas las locaciones|todos los clusters)\b/.test(n);
      if ((per && per.a !== per.b) || sec) {
        const [a, b, tt] = per && per.a !== per.b ? [per.a, per.b, per.t] : [f0, D.ventana[1], 'de aquí en adelante'], xs = idx(D).gs.filter(g => ks.includes(g.tal) && g.ini <= b && g.fin >= a);
        return R(D, { t: xs.length ? `${uno ? nomTal(D, ks[0]) : 'Los taladros'} ${b < f0 ? (uno ? 'estuvo' : 'estuvieron') : a <= f0 ? (uno ? 'está' : 'están') : uno ? 'estará' : 'estarán'} en **${lst(xs.slice(0, 4).map(g => g.cluster))}${xs.length > 4 ? '…' : ''}** ${tt}.` : `No hay clústeres programados ${tt}.`, valor: xs.length === 1 ? xs[0].cluster : xs.length, filas: xs.length, lista: xs.map(g => ({ t: g.cluster, d: `${diaCorto(g.ini)} → ${fechaCorta(g.fin)}`, s: `${uno ? '' : `${nomTal(D, g.tal)} · `}${cluT(g)}` })), destino: dest });
      }
      const f = per ? per.a : f0, esHoy = f === f0, P = ks.map(k => ({ k, n: nomTal(D, k), ...posicion(D, k, f) }));
      const est = p => p.g ? p.g.cluster : p.antes ? 'entre clústeres' : 'sin programación', ren = p => `${p.ev ? `${evTxt(p.ev)} hasta el ${fechaCorta(p.ev.fin)}` : p.antes ? `terminó ${p.antes.cluster} el ${fechaCorta(p.antes.fin)}` : ''}${p.sig ? `${p.ev || p.antes ? ' · ' : ''}sigue ${p.sig.cluster} el ${fechaCorta(p.sig.ini)}` : ' · sin clúster siguiente en la ventana'}`;
      const soloSig = uno && !/\b(donde (esta|se encuentra|anda)|en que)\b/.test(n) && /\b(sigue|siguiente|despues|proxim\w+|luego|a donde)\b/.test(n), p = P[0];
      return R(D, { t: soloSig ? (p.sig ? `Después de ${p.g ? p.g.cluster : 'donde está'}, ${p.n} sigue a **${p.sig.cluster}** el **${fechaCorta(p.sig.ini)}** (${enDias(diasEntre(f0, p.sig.ini))}).` : `${p.n} no tiene más clústeres en la ventana del RyC.`) : uno ? `${p.n} ${esHoy ? 'está hoy' : f > f0 ? `estará el ${fechaCorta(f)}` : `estaba el ${fechaCorta(f)}`} en **${est(p)}**${p.ev ? `: ${evTxt(p.ev)}, hasta el ${fechaCorta(p.ev.fin)}` : ''}.` : `${esHoy ? 'Hoy' : `El ${fechaCorta(f)}`}, según las fechas del RyC:`,
        valor: soloSig ? (p.sig ? p.sig.cluster : '') : uno ? est(p) : P.length, filas: P.length, lista: uno ? [] : P.map(x => ({ t: x.n, d: est(x), s: ren(x) })),
        mas: [uno && !soloSig ? `${p.g ? `Sale de ahí el ${fechaCorta(p.g.fin)}. ` : ''}${p.sig ? `Sigue a **${p.sig.cluster}** el ${fechaCorta(p.sig.ini)}.` : 'No tiene más clústeres en la ventana.'}` : '', esHoy && f0 > D.corte ? `Al corte del ${fechaCorta(D.corte)} estaba en curso: ${lst(P.filter(x => x.curso).map(x => `${uno ? '' : `${x.n}, `}${evTxt(x.curso)} en ${x.curso.cluster}`))}. Lo posterior es lo proyectado.` : ''], destino: dest,
        sugerencias: [...P.filter(x => x.sig).slice(0, 2).map(x => `¿Qué le falta a ${x.sig.cluster} para arrancar?`), uno ? `Secuencia de ${p.n}` : '¿Dónde están los taladros según Construcción?'] });
    } },
  { id: 'periodo',
    puntaje: (q, t) => { const n = nor(q), per = periodo(q, hoyDe(t, t.D)); if (!per || pozoEn(q, t.D)) return /\bhitos?\b/.test(n) && /\btaladros?\b/.test(n) ? .85 : 0;
      return /\b(asistencia\w*|equipos?|actividad\w*|rutinas?|dossier|garantia\w*)\b/.test(n) ? .2 : /\bhitos?\b/.test(n) ? (/\btaladros?\b/.test(n) ? .94 : .3) : /\b(pozos?|clusters?|clusteres)\b/.test(n) || TIPO(n) ? .94 : /\b(taladros?|locacion\w*|entradas?)\b/.test(n) && /\b(entra\w*|llega\w*|sale\w*|cambia\w*|mueve\w*|hay|empieza\w*|arranca\w*|cuales|que)\b/.test(n) ? .86 : 0; },
    responde: async (q, t) => {
      const D = t.D, n = nor(q), f0 = hoyDe(t, D), per = periodo(q, f0) || { a: f0, b: masDias(f0, 30), t: 'en los próximos 30 días', dias: 30 }, ks = talEn(q), md = modEn(n), L = locs(q, D).filter(x => x.g), { a, b } = per, tp = TIPO(n);
      const pasa = r => (!ks.length || ks.includes(r.tal)) && (!md || (r.mod ? r.mod === md : r.mods && r.mods.has(md))) && (!L.length || L.some(x => x.g.cluster === r.cluster)), de = `${ks.length ? ` con ${lst(ks.map(k => nomTal(D, k)))}` : ''}${md ? ` en ${md}` : ''}${L.length ? ` en ${lst(L.map(x => x.g.cluster))}` : ''}`, f = { ...(ks.length === 1 ? { tal: ks[0] } : {}), ...(md ? { mod: md } : {}), ...(L.length === 1 ? { cl: L[0].g.cluster } : {}) };
      const gs = idx(D).gs.filter(pasa), dentro = x => x && x >= a && x <= b;
      if (/\bhitos?\b/.test(n)) {
        const hs = gs.flatMap(g => [[g.ini, `Entra ${nomTal(D, g.tal)}`], [g.p1, 'Primera perforación'], [g.c1, 'Primer completamiento'], [g.fin, `Sale ${nomTal(D, g.tal)}`]].filter(x => dentro(x[0])).map(x => ({ f: x[0], t: x[1], g }))).sort((x, y) => x.f.localeCompare(y.f));
        return R(D, { t: hs.length ? `**${plural(hs.length, 'hito', 'hitos')}** de taladro${de} ${per.t}.` : `No hay hitos de taladro${de} ${per.t}.`, valor: hs.length, filas: hs.length, lista: hs.map(x => ({ t: `${x.t} · ${x.g.cluster}`, d: fechaCorta(x.f), s: enDias(diasEntre(f0, x.f)) })), destino: ir({}, { q: '', f }), sugerencias: ['Hitos de los próximos 30 días en Panorama', 'Hitos de estaciones en los próximos 30 días'] });
      }
      if (!tp && !/\bpozos?\b/.test(n)) {
        const sale = /\b(sale|salen|termina\w*|libera\w*)\b/.test(n), entra = !sale && /\b(entra\w*|llega\w*|empieza\w*|arranca\w*|inicia\w*|cambia\w*|mueve\w*)\b/.test(n), xs = gs.filter(g => sale ? dentro(g.fin) : entra ? dentro(g.ini) : g.ini <= b && g.fin >= a);
        const rt = /\bfalta\w*\b/.test(n) && t.area && await t.area('ruta'), lo = g => rt && rt.D.locs.find(r => canon(r.loc) === canon(g.cluster)), fal = g => { const r = lo(g); return r ? ` · ${r.ready == null ? 'sin preparación calculada' : `va en ${num(r.ready)} % de preparación`}, ${r.nb ? plural(r.nb, 'alerta bloquea', 'alertas bloquean') : 'nada bloquea'}` : ''; };
        return R(D, { t: xs.length ? `**${plural(xs.length, 'clúster', 'clústeres')}**${de} ${sale ? 'donde sale el taladro' : entra ? 'donde entra el taladro' : 'con taladro'} ${per.t}: ${lst(xs.slice(0, 6).map(g => g.cluster))}${xs.length > 6 ? '…' : ''}.` : `No ${entra ? 'entra' : sale ? 'sale' : 'hay'} ningún ${entra || sale ? 'taladro' : 'clúster con taladro'}${entra ? ' a una locación nueva' : ''}${de} ${per.t}.`, valor: xs.length, filas: xs.length, lista: xs.map(g => ({ t: g.cluster, d: `${diaCorto(g.ini)} → ${fechaCorta(g.fin)}`, s: `${nomTal(D, g.tal)} · ${cluT(g)}${!entra && dentro(g.ini) ? ' · entra en ese período' : ''}${fal(g)}` })), mas: [rt ? 'Lo que falta sale de la ruta al arranque: pregunte por una de ellas para ver el detalle.' : '', entra ? (ya => ya.length ? `Ya ${ya.length === 1 ? 'está' : 'están'} en ${lst(ya.map(g => `**${g.cluster}**${ks.length === 1 ? '' : ` (${nomTal(D, g.tal)})`}, desde el ${fechaCorta(g.ini)}`))}.` : '')(gs.filter(g => g.ini < a && g.fin >= a)) : ''], destino: { ...ir({}, { q: '', f }), foco: false } });
      }
      if (!tp && /\b(termin(an?|aron|ados?)|acaban?|acabaron|acabados|finalizan?|finalizados)\b/.test(n)) {
        const ps = idx(D).lista.filter(p => p.cf && dentro(p.cf) && pasa(p)).sort((x, y) => x.cf.localeCompare(y.cf));
        return R(D, { t: `**${plural(ps.length, 'pozo', 'pozos')}**${de} con el completamiento terminado ${per.t}.`, valor: ps.length, filas: ps.length, lista: ps.map(p => ({ t: p.sp, d: fechaCorta(p.cf), s: `${p.cluster} · ${nomTal(D, p.tal)}` })), destino: ir({}, { q: '', f: { ...f, ev: 'COMP' } }) });
      }
      const p30 = tp === 'PERF' && per.dias === 30, ev = D.items.filter(r => pasa(r) && (!tp || r.ek === tp) && (p30 ? r.p30 : r.ini <= b && r.fin >= a)).sort(porIni), pz = new Map();
      ev.forEach(r => (pz.get(r.pozo) || pz.set(r.pozo, []).get(r.pozo)).push(r));
      const ini = new Set(ev.filter(r => dentro(r.ini)).map(r => r.pozo)).size, uso = tp ? { PERF: 'en perforación', COMP: 'en completamiento', MOV: 'con movilización', CONX: 'en conexionado' }[tp] : 'con actividad del taladro';
      return R(D, { t: pz.size ? `**${plural(pz.size, 'pozo', 'pozos')}** ${p30 ? 'por perforar' : uso}${de} ${per.t}${tp && !p30 && ini !== pz.size ? ` (${num(ini)} ${ini === 1 ? 'empieza' : 'empiezan'} en ese período)` : ''}.` : `No hay pozos ${uso}${de} ${per.t}.`, valor: pz.size, filas: pz.size,
        lista: [...pz.values()].map(rs => ({ t: rs[0].sp, d: tp ? `${diaCorto(rs[0].ini)} → ${fechaCorta(rs[0].fin)}` : diaCorto(rs[0].ini), s: `${rs[0].cluster} · ${nomTal(D, rs[0].tal)}${tp ? '' : ` · ${lst([...new Set(rs.map(r => nomEv(r).toLowerCase()))])}`}` })), mas: [tp === 'CONX' ? 'El RyC de este corte no trae eventos de conexionado.' : ''], destino: ir({}, { q: '', f: { ...f, ...(tp && tp !== 'CONX' ? { ev: tp } : {}), ...(p30 ? { p30: true } : {}) } }) });
    } },
  { id: 'pozos',
    puntaje: (q, t) => { const n = nor(q), L = locs(q, t.D); return L.length === 1 && !pozoEn(q, t.D) && (/\bpozos?\b/.test(n) || TIPO(n)) && !PIDE.cuando.test(n) ? .9 : (talEn(q).length || modEn(n)) && (/\bpozos?\b/.test(n) || TIPO(n)) && !periodo(q, hoyDe(t, t.D)) && !/\b(construccion|atras\w*|retras\w*|adelant\w*|plan)\b/.test(n) ? .88 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), x = locs(q, D)[0], ks = talEn(q), md = modEn(n), tp = TIPO(n) || 'PERF';
      if (x && (!x.g || deCon(n))) { const c = x.cs, pz = c.flatMap(y => y.pzs); return R(D, { t: `**${nomC(x)}** tiene **${plural(pz.length, 'pozo', 'pozos')}** en la ruta de Construcción${x.g ? '' : '; no está en el RyC de esta ventana'}.`, valor: pz.length, filas: pz.length, lista: pz.map(p => ({ t: p.nombre, d: fechaCorta(p.ini), s: [p.equipo, ST[p.st][0]].filter(Boolean).join(' · ') })), destino: c.length ? irRcl(c.at(-1)) : irRuta() }); }
      const ps = idx(D).lista.filter(p => (!x || p.cluster === x.g.cluster) && (!ks.length || ks.includes(p.tal)) && (!md || p.mod === md)), ev = ps.flatMap(p => p.ev.filter(r => r.ek === tp)), hechos = ev.filter(r => r.estado === 'ejecutado'), falta = /\b(falta\w*|por (perforar|completar)|pendientes?|quedan|sin (perforar|completar))\b/.test(n), ya = /\b(perforad\w+|completad\w+|lleva|van|listos|terminados|ejecutad\w+)\b/.test(n) && !falta;
      const de = x ? x.g.cluster : [ks.length ? lst(ks.map(k => nomTal(D, k))) : '', md].filter(Boolean).join(' en '), van = falta ? ev.filter(r => r.estado !== 'ejecutado') : ya ? hechos : ev, H = HECHO[tp], mirar = falta || ya || TIPO(n);
      const xs = mirar ? van.sort(porIni).map(r => ({ t: r.sp, d: (EST[r.estado] || [r.estado])[0].toLowerCase(), s: `${x ? '' : `${r.cluster} · `}${rango(r.ini, r.fin)}` })) : ps.map(p => ({ t: p.sp, d: p.est.toLowerCase(), s: `${x ? '' : `${p.cluster} · `}${p.pi ? `perforación ${rango(p.pi, p.pf)}` : ''}${p.ci ? ` · completamiento ${rango(p.ci, p.cf)}` : ''}` }));
      return R(D, { t: falta ? `A **${de}** le faltan **${plural(van.length, 'pozo', 'pozos')}** por ${tp === 'COMP' ? 'completar' : tp === 'MOV' ? 'movilizar' : 'perforar'}, de ${num(ev.length)}.` : ya ? `**${de}** lleva **${num(hechos.length)} de ${num(ev.length)}** pozos ${H[1]}.` : TIPO(n) ? `**${de}** tiene ${num(ev.length)} ${H[2]}: ${num(hechos.length)} ya ${hechos.length === 1 ? 'ejecutado' : 'ejecutados'}.` : `**${de}** tiene **${plural(ps.length, 'pozo', 'pozos')}**; ${num(hechos.length)} ya ${hechos.length === 1 ? 'está perforado' : 'están perforados'}.`, valor: falta || ya ? van.length : TIPO(n) ? ev.length : ps.length, filas: xs.length, lista: xs,
        destino: x ? irClu(x.g) : ir({}, { q: '', f: { ...(ks.length === 1 ? { tal: ks[0] } : {}), ...(md ? { mod: md } : {}), ...(TIPO(n) || falta || ya ? { ev: tp } : {}), ...(ya ? { est: 'ejecutado' } : {}) } }), sugerencias: x ? [`¿Cuándo entra el taladro a ${de}?`, `¿Qué equipos lleva ${de} según Construcción?`] : [] });
    } },
  { id: 'cluster',
    puntaje: (q, t) => { const n = nor(q), L = locs(q, t.D); return L.length !== 1 || pozoEn(q, t.D) && !L[0].g ? 0 : /\b(avance|como va|estado|termino|terminado|va)\b/.test(n) && /\b(taladro|perfora\w*|ryc|clusters?|pozos?)\b/.test(n) ? .84 : .3; },
    responde: (q, t) => {
      const D = t.D, x = locs(q, D)[0], g = x.g, f = hoyDe(t, D);
      if (!g) { const c = x.cs.at(-1); return R(D, { t: `**${nomC(x)}** no está en el RyC de esta ventana. En la ruta de Construcción va ${rango(c.ini, c.fin)} con ${c.t.n}, ${plural(c.pzs.length, 'pozo', 'pozos')}.`, valor: c.ini, destino: irRcl(c) }); }
      return R(D, { t: `**${g.cluster}** va en **${num(g.pct * 100)} %** (${ESTC[g.st][0].toLowerCase()}), con ${nomTal(D, g.tal)}.`, valor: Math.round(g.pct * 100), filas: 1, mas: [`${rango(g.ini, g.fin)}${g.ini > f ? `, entra ${enDias(diasEntre(f, g.ini))}` : ''}. ${plural(g.pozos.size, 'pozo', 'pozos')} · ${num(g.e)} de ${num(g.n)} eventos ejecutados${g.cu ? ` y ${num(g.cu)} en curso` : ''}.`], destino: irClu(g), sugerencias: [`¿Qué pozos tiene ${g.cluster}?`] });
    } },
  { id: 'explica',
    puntaje: (q, t) => { const n = nor(q), i = REGLAS.findIndex(([re]) => re.test(n)); return t && t.abierto === 'taladro' && /\bque (es|son) (un |una |el |la |los )?vendors?\b/.test(n) || /\bcuando (un|el) cluster (esta|se considera|queda)\b/.test(n) && /\b(terminado|proximo|ejecucion)\b/.test(n) ? 1.2 : PIDE.explica.test(n) && i >= 0 ? (i < 5 || i === 7 || /\btaladro|cluster|pozo|kva\b/.test(n) ? .9 : .5) : 0; },
    responde: (q, t) => { const n = nor(q), i = REGLAS.findIndex(([re]) => re.test(n)), D = t.D; return R(D, { t: REGLAS[i][1](D), destino: ir(i === 2 || i === 3 ? { tab: 'cmp' } : i === 4 ? { vend: true } : i === 6 || i === 7 ? { tab: 'ruta' } : {}) }); } },
  { id: 'fuentes',
    puntaje: q => { const n = nor(q); return DATO_DE.test(n) && /\b(taladros|ryc|ruta de construccion)\b/.test(n) || !PIDE.explica.test(n) && /\b(corte|fuentes?|de cuando|actualizad\w+|version|archivo)\b/.test(n) && /\b(taladros?|ryc|ruta de construccion)\b/.test(n) && !/\bcorte (anterior|pasado)\b/.test(n) ? .9 : 0; },
    responde: (q, t) => { const D = t.D; return R(D, { t: `El RyC es del corte **${fechaCorta(D.corte)}**, actualizado el ${D.act} (${D.fuente}). La ruta de Construcción es la **${D.ruta.version}** (${D.ruta.fuente}).`, valor: D.corte, destino: ir({}) }); } },
];

function cifras(D) {
  const I = D.items, gs = idx(D).gs, pf = I.filter(r => r.ek === 'PERF'), pe = pf.filter(r => r.estado === 'ejecutado').length, cu = I.filter(r => r.estado === 'curso'), p30 = new Set(I.filter(r => r.p30).map(r => r.pozo)).size, dv = I.filter(r => r.estado === 'ejecutado' && r.desvPlan != null), tar = dv.filter(r => r.desvPlan > 0).length;
  const fut = D.ruta.todo.filter(r => r.fin >= D.hoy), P = fut.filter(r => r.tipo === 'pz').length, C = fut.filter(r => r.tipo === 'cl').length, eq = fut.filter(r => r.tipo !== 'cl'), ALL = cruzar(D, 2), nr = k => ALL.filter(o => o.est === k).length, amb = ALL.filter(o => o.r && o.c), dfs = amb.map(o => o.df).sort((a, b) => a - b), med = dfs.length ? dfs[Math.floor(dfs.length / 2)] : null;
  const c = (id, nombres, valor, texto, destino, como) => ({ id, nombres, valor, texto, destino, ...(como ? { como } : {}) }), pc = pf.length ? Math.round(100 * pe / pf.length) : 0;
  return [
    c('taladros', ['taladros', 'cuantos taladros hay'], D.tals.length, `${num(D.tals.length)} taladros: ${lst(D.tals.map(t => `${t.n}${t.hp ? ` (${t.hp})` : ''}`))}, con ${num(I.length)} eventos en la ventana.`, ir({})),
    c('eventos', ['eventos del ryc', 'eventos de taladro'], I.length, `${num(I.length)} eventos en la ventana ${rango(...D.ventana)}.`, ir({}, { q: '', f: {} })),
    c('pozos', ['pozos', 'pozos en la ventana', 'pozos del ryc'], idx(D).lista.length, `${num(idx(D).lista.length)} pozos en ${num(gs.length)} clústeres.`, ir({}, { q: '', f: {} })),
    c('clusteres', ['clusteres', 'clusteres en la ventana', 'clusteres del ryc'], gs.length, `${num(gs.length)} clústeres en la ventana: ${num(gs.filter(g => g.st === 'done').length)} terminados, ${num(gs.filter(g => g.st === 'live').length)} en ejecución y ${num(gs.filter(g => g.st === 'next').length)} por empezar.`, ir({})),
    c('perforados', ['pozos perforados', 'perforaciones ejecutadas', 'cuantos pozos van perforados'], pe, `${num(pe)} de ${num(pf.length)} pozos perforados, el ${num(pc)} % de la perforación de la ventana.`, ir({}, { q: '', f: { ev: 'PERF', est: 'ejecutado' } })),
    c('perforados-pct', ['porcentaje de pozos perforados', 'avance de perforacion'], pc, `${num(pc)} % de la perforación de la ventana: ${num(pe)} de ${num(pf.length)}.`, ir({}, { q: '', f: { ev: 'PERF' } }), 'Perforaciones ejecutadas sobre el total de perforaciones de la ventana.'),
    c('por-perforar', ['pozos por perforar', 'pozos que faltan por perforar', 'pozos sin perforar'], pf.length - pe, `Faltan ${num(pf.length - pe)} de ${num(pf.length)} pozos por perforar en la ventana del RyC. Según Construcción son ${num(P)}, contando hasta el ${fechaCorta(D.ruta.rango[1])}.`, ir({}, { q: '', f: { ev: 'PERF' } })),
    c('p30', ['pozos que perforan en 30 dias', 'perforan en 30 dias', 'pozos por perforar en 30 dias'], p30, `${plural(p30, 'pozo', 'pozos')} con perforación por iniciar hasta el ${fechaCorta(masDias(D.hoy, 30))}, contando los que ya debieron empezar.`, ir({}, { q: '', f: { p30: true } }), 'Pozos con una perforación sin ejecutar que inicia a más tardar en 30 días.'),
    c('curso', ['eventos en curso', 'que esta en curso', 'eventos de taladro en curso'], cu.length, `${plural(cu.length, 'evento', 'eventos')} en curso al corte del ${fechaCorta(D.corte)}: ${lst(cu.map(r => `${evTxt(r)} en ${r.cluster}`))}.`, ir({}, { q: '', f: { est: 'curso' } })),
    c('plan', ['fin frente al plan tactico', 'eventos que terminaron tarde', 'eventos despues del plan'], tar, `${num(tar)} de ${num(dv.length)} eventos ejecutados terminaron después del plan táctico.`, ir({}, { q: '', f: { tarde: true } }), 'Eventos ejecutados con fecha de plan cuyo fin fue posterior.'),
    c('con-clusteres', ['clusteres por perforar segun construccion', 'clusteres por perforar'], C, `${num(C)} clústeres por perforar según la ruta de Construcción, hasta el ${fechaCorta(D.ruta.rango[1])}.`, irRuta()),
    c('con-pozos', ['pozos por perforar segun construccion', 'pozos por perforar en la ruta de construccion'], P, `${num(P)} pozos por perforar según la ruta de Construcción, hasta el ${fechaCorta(D.ruta.rango[1])}.`, irRuta()),
    ...Object.keys(ST).map(k => { const n = eq.filter(r => r.st === k).length, np = eq.filter(r => r.st === k && r.tipo === 'pz').length, q = { entregado: ['equipos entregados al contratista'], bodega: ['equipos de la ruta de construccion en bodega', 'equipos en bodega cano sur'], odb: ['equipos con odb sin llegar a campo', 'equipos con odb sin llegar'], comprar: ['equipos pendientes por comprar', 'equipos por comprar en la ruta de construccion'], sd: ['equipos sin estado en la ruta de construccion'] }[k]; return c('st-' + k, q, n, `${num(n)} equipos ${ST[k][0].toLowerCase().replace('odb', 'ODB').replace('caño sur', 'Caño Sur')} en la ruta de Construcción: ${num(np)} de pozo y ${num(n - np)} entre CCP, trafo y TBT.`, irRuta({ est: k })); }),
    c('dif', ['pozos con diferencia entre ryc y construccion'], ALL.filter(o => o.est !== 'ok').length, `${num(ALL.filter(o => o.est !== 'ok').length)} de ${num(ALL.length)} pozos con diferencia entre el RyC y Construcción (tolerancia ± 2 días).`, irCmp({ tol: 2 })),
    c('ambas', ['pozos en ambas rutas', 'pozos en las dos rutas'], amb.length, `${num(amb.length)} de ${num(ALL.length)} pozos están en el RyC y en la ruta de Construcción.`, irCmp({ tol: 2 })),
    c('mediana', ['mediana de la diferencia entre ryc y construccion'], med, med == null ? 'No hay pozos en ambas rutas.' : `La mediana de la diferencia de fin es de ${signo(med)} días (Construcción menos RyC).`, irCmp({ tol: 2 })),
    ...Object.keys(CS).map(k => c('cs-' + k, [`pozos ${{ ok: 'que coinciden en las dos rutas', tarde: 'que construccion programa mas tarde', temprano: 'que construccion programa mas temprano', tal: 'con taladro distinto', soloR: 'solo en ryc', soloC: 'solo en construccion' }[k]}`], nr(k), `${plural(nr(k), 'pozo', 'pozos')}: ${CS[k][0].toLowerCase().replace('ryc', 'RyC')} (tolerancia ± 2 días).`, irCmp({ res: k, tol: 2 }))),
  ];
}

const cat = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'cat', valor, ...x }), numero = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'num', valor, ...x }), fecha = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'fecha', valor: f => valor(f) || '', ...x });
const SIN_TAL = { 'Petroworks 147': ['147', 'pw 147', 'pw147'], 'Petroworks 157': ['157', 'pw 157', 'pw157'], 'IESCO T645': ['645', 't645', 'iesco', 'h&p'] }, MODV = { M3: ['modulo 3', 'm3', 'ecu17049'], M4: ['modulo 4', 'm4', 'ecu21212'], M5: ['modulo 5', 'm5', 'ecu24091'] };
function tablas(D) {
  const kT = n => (D.tals.find(t => t.n === n) || {}).k || '', x = idx(D), EVN = Object.fromEntries(Object.keys(EV).map(k => [EV[k][0], k])), ESN = Object.fromEntries(Object.keys(EST).map(k => [EST[k][0], k])), CSN = Object.fromEntries(Object.keys(CS).map(k => [CS[k][0], k])), STN = Object.fromEntries(Object.keys(ST).map(k => [ST[k][0], k]));
  const ver = f0 => { const f = filtrosDe(f0), y = {}; if (f.tal && kT(f.tal)) y.tal = kT(f.tal); if (f.mod) y.mod = f.mod; if (f.cluster) y.cl = f.cluster; if (f.ev && EVN[f.ev]) y.ev = EVN[f.ev]; if (f.est && ESN[f.est]) y.est = ESN[f.est]; return ir({}, { q: f.pozo || '', f: y }); };
  const tal = cat('tal', 'Taladro', r => nomTal(D, r.tal), { valores: SIN_TAL }), mod = cat('mod', 'Módulo', r => r.mod || '', { valores: MODV });
  return [
    { id: 'pozos', uno: 'pozo', varios: 'pozos', sinonimos: ['pozo', 'pozos'], filas: x.lista, titulo: p => p.sp,
      campos: [{ k: 'pozo', nombre: 'Pozo', tipo: 'texto', valor: p => p.sp }, tal, cat('cluster', 'Clúster', p => p.cluster, { sinonimos: ['cluster', 'locacion'] }), mod, cat('est', 'Estado', p => p.est, { valores: { Listo: ['listos', 'terminados'], 'En ejecución': ['en ejecucion'], 'Por iniciar': ['por iniciar'] } }), { k: 'perf', nombre: 'Perforado', tipo: 'si', valor: p => p.perfE, sinonimos: ['perforados'] },
        fecha('pi', 'Inicio de perforación', p => p.pi, { sinonimos: ['perforacion', 'perfora', 'inicio'] }), fecha('pf', 'Fin de perforación', p => p.pf), fecha('ci', 'Inicio de completamiento', p => p.ci), fecha('cf', 'Fin de completamiento', p => p.cf, { sinonimos: ['completamiento'] }), cat('clas', 'Clasificación', p => p.clas, { sinonimos: ['productor', 'inyector'] }), cat('tipo', 'Tipo de pozo', p => p.tipo), cat('equipo', 'Equipo', p => p.equipo)],
      columnas: ['pozo', 'cluster', 'tal', 'pi'], orden: { k: 'pi', dir: 1 }, ficha: p => irPozo(p.ev[0]), verEn: ver },
    { id: 'clusteres', uno: 'clúster', varios: 'clústeres', sinonimos: ['cluster', 'clusteres', 'clusters'], filas: x.gs, titulo: g => g.cluster,
      campos: [{ k: 'cluster', nombre: 'Clúster', tipo: 'texto', valor: g => g.cluster }, tal, cat('mod', 'Módulo', g => [...g.mods].join('/'), { valores: MODV }), cat('estc', 'Estado', g => ESTC[g.st][0], { valores: { Terminado: ['terminados', 'listos'], 'En ejecución': ['en ejecucion', 'activos'], 'Próximo': ['proximos', 'por empezar'] } }), numero('pozos', 'Pozos', g => g.pozos.size, { suma: true }), numero('avance', 'Avance', g => Math.round(g.pct * 100), { unidad: '%' }), fecha('ini', 'Entrada del taladro', g => g.ini, { sinonimos: ['entrada', 'inicio', 'llegada'] }), fecha('fin', 'Salida del taladro', g => g.fin, { sinonimos: ['salida', 'fin'] }), numero('dias', 'Días de taladro', g => diasEntre(g.ini, g.fin), { unidad: 'días', suma: true, sinonimos: ['duracion', 'dias', 'dura', 'duran', 'demora'] })],
      columnas: ['cluster', 'tal', 'ini', 'fin'], orden: { k: 'ini', dir: 1 }, ficha: irClu, verEn: ver },
    { id: 'eventos', uno: 'evento de taladro', varios: 'eventos de taladro', sinonimos: ['evento', 'eventos'], filas: D.items, titulo: r => `${nomEv(r)} · ${r.sp}`,
      campos: [cat('ev', 'Evento', r => EV[r.ek][0], { valores: { 'Perforación': ['perforacion', 'perforaciones'], Completamiento: ['completamiento', 'completamientos'], 'Movilización': ['movilizacion', 'movilizaciones'] } }), { k: 'pozo', nombre: 'Pozo', tipo: 'texto', valor: r => r.sp }, tal, cat('cluster', 'Clúster', r => r.cluster), mod, cat('est', 'Estado', r => (EST[r.estado] || [r.estado])[0], { valores: { Ejecutado: ['ejecutados', 'ejecutadas'], 'En curso': ['en curso'], Proyectado: ['proyectados', 'proyectadas'] } }), fecha('ini', 'Inicio', r => r.ini), fecha('fin', 'Fin', r => r.fin), numero('desv', 'Días frente al plan', r => r.desvPlan, { unidad: 'días', sinonimos: ['desviacion', 'atraso'] })],
      columnas: ['ev', 'pozo', 'cluster', 'ini'], orden: { k: 'ini', dir: 1 }, ficha: irPozo, verEn: ver },
    { id: 'ruta-construccion', uno: 'equipo de la ruta de Construcción', varios: 'equipos de la ruta de Construcción', sinonimos: ['ruta de construccion', 'equipos de la ruta de construccion'], filas: D.ruta.todo.filter(r => r.tipo !== 'cl' && r.fin >= D.hoy), titulo: r => r.tipo === 'pz' ? `${r.equipo || 'Sin equipo'} · ${r.nombre}` : `${r.nombre} · ${r.cl ? r.cl.corto : ''}`,
      campos: [{ k: 'nombre', nombre: 'Equipo', tipo: 'texto', valor: r => r.tipo === 'pz' ? r.equipo : r.nombre }, cat('clase', 'Clase', r => r.tipo === 'pz' ? 'De pozo' : 'CCP, trafo o TBT'), cat('est', 'Estado del equipo', r => ST[r.st][0], { valores: { 'Pendiente comprar': ['por comprar', 'pendiente comprar'], 'En bodega Caño Sur': ['en bodega'], 'Con ODB sin llegar a campo': ['con odb', 'odb sin llegar'], 'Entregado al contratista': ['entregados'] } }), cat('tal', 'Taladro', r => r.t.n, { valores: SIN_TAL }), cat('mod', 'Módulo', r => r.cl ? r.cl.mod : '', { valores: MODV }), cat('cluster', 'Clúster', r => r.cl ? r.cl.corto : ''), fecha('ini', 'Inicio', r => r.ini), fecha('fin', 'Fin', r => r.fin)],
      columnas: ['nombre', 'est', 'cluster', 'ini'], orden: { k: 'ini', dir: 1 }, ficha: r => r.cl ? irRcl(r.cl) : irRuta(), verEn: f0 => { const f = filtrosDe(f0); return irRuta({ ...(STN[f.est] ? { est: STN[f.est] } : {}), ...(kT(f.tal) ? { tal: kT(f.tal) } : {}), ...(f.mod ? { mod: f.mod } : {}) }, f.cluster || ''); } },
    { id: 'comparacion', uno: 'pozo comparado', varios: 'pozos comparados', sinonimos: ['comparacion', 'diferencias por pozo'], filas: cruzar(D, 2), titulo: o => o.k,
      campos: [{ k: 'k', nombre: 'Pozo', tipo: 'texto', valor: o => o.k }, cat('tal', 'Taladro', o => nomTal(D, o.tal), { valores: SIN_TAL }), cat('cluster', 'Clúster', o => o.cl), cat('res', 'Resultado', o => CS[o.est][0], { valores: { 'Construcción más tarde': ['mas tarde'], 'Construcción más temprano': ['mas temprano'], Coincide: ['coinciden'] } }), numero('di', 'Diferencia de inicio', o => o.di, { unidad: 'días' }), numero('df', 'Diferencia de fin', o => o.df, { unidad: 'días' }), cat('equipo', 'Equipo', o => o.c ? o.c.equipo : '')],
      columnas: ['k', 'cluster', 'res', 'df'], ficha: o => irCmp({ q: o.k }), verEn: f0 => { const f = filtrosDe(f0); return irCmp({ tal: kT(f.tal), res: CSN[f.res] || '', q: f.cluster || '' }); } },
  ];
}

function destinos(D) {
  const d = (nombres, texto, x) => ({ nombres, texto, ir: x }), gs = idx(D).gs, abre = v => Object.fromEntries([...gs.map(g => [`ab:${g.key}`, v]), ...D.tals.map(t => [`pt:${t.k}`, ''])]), e = (tab, x) => ({ sec: 'planeacion', tab: 'taladro', e: { tab, ...x } });
  return [
    d(['taladros', 'timeline taladro', 'ryc', 'ruta y conexionado', 'linea de tiempo de taladros'], 'Taladros · RyC', ir({})),
    d(['ruta de taladros', 'secuencia de clusteres', 'clusteres en la ventana', 'donde esta cada taladro'], 'Ruta de taladros', ir({})),
    { ...d(['linea de tiempo por taladro', 'gantt de taladros', 'cronograma de taladros', 'linea de tiempo', 'cronograma', 'gantt'], 'Línea de tiempo por taladro', ir({ sc: null }, {})), primero: true, otras: ['Muéstreme la línea de tiempo de estaciones', 'Muéstreme la línea de tiempo de la ruta al arranque', 'Muéstreme la línea de tiempo del panorama'] },
    d(['ruta de construccion', 'timeline de construccion'], 'Ruta de construcción', e('ruta', { sc: null })), d(['toda la ruta de construccion', 'ruta de construccion desde el inicio'], 'Toda la ruta de construcción', e('ruta', { desde: 'todo', sc: null })), d(['ruta de construccion desde 2026'], 'Ruta de construcción desde 2026', e('ruta', { desde: '2026', sc: null })), d(['ruta de construccion desde hoy'], 'Ruta de construcción desde un mes antes de hoy', e('ruta', { desde: 'hoy', sc: null })),
    d(['comparacion', 'comparacion de rutas', 'comparacion de las dos rutas', 'comparacion ryc y construccion', 'ryc vs construccion'], 'Comparación', e('cmp')), d(['diferencias por pozo'], 'Diferencias por pozo', irCmp({})), d(['diferencias por cluster'], 'Diferencias por clúster', { ...e('cmp'), tabla: { id: 'taladro-cl' }, foco: true }),
    ...TOL.map(([v, t]) => d([`comparacion con tolerancia de ${v} dias`, `tolerancia ${v}`], `Comparación con tolerancia de ${t}`, e('cmp', { tol: v }))),
    d(['vendors en la linea de tiempo', 'entrada de vendors'], 'Entrada de vendors', ir({ vend: true }, {})), d(['quitar vendors'], 'Línea de tiempo sin vendors', ir({ vend: false }, {})),
    // Órdenes sin nombre de tablero: valen para la línea de tiempo que esté abierta.
    d(['ir a hoy', 'linea de tiempo en hoy', 'taladros en hoy', 'centrar en hoy'], 'La línea de tiempo en hoy', { sec: 'planeacion', tab: 'taladro', e: { sc: null } }),
    ...[['mes', '5', '3', '3'], ['quincena', '9', '6', '6'], ['semana', '16', '12', '12']].map(([t, zy, zr, zc]) => d([`zoom por ${t}`, `zoom ${t}`, `escala por ${t}`, `linea de tiempo por ${t}`], `La línea de tiempo por ${t}`, { sec: 'planeacion', tab: 'taladro', e: { zy, zr, zc } })),
    d(['expandir todo', 'expanda todo', 'desplegar todo', 'expanda todos los clusteres', 'abrir todos los clusteres'], 'Todos los clústeres desplegados', ir(abre('1'), {})), d(['contraer todo', 'contraiga todo', 'plegar todo', 'pliegue todo', 'pliegue los clusteres', 'cerrar todos los clusteres'], 'Todos los clústeres plegados', ir(abre('0'), {})),
    d(['ponga los vendors', 'active los vendors'], 'Entrada de vendors', ir({ vend: true }, {})), d(['quite los vendors', 'oculte los vendors'], 'Línea de tiempo sin vendors', ir({ vend: false }, {})),
    d(['desplegar los clusteres', 'expandir los clusteres'], 'Todos los clústeres desplegados', ir(abre('1'), {})), d(['plegar los clusteres', 'contraer los clusteres'], 'Todos los clústeres plegados', ir(abre('0'), {})),
    ...[['5', 'mes'], ['9', 'quincena'], ['16', 'semana']].map(([v, t]) => d([`taladros por ${t}`, `zoom de taladros por ${t}`], `Taladros, por ${t}`, ir({ zy: v }, {}))), ...[['3', 'mes'], ['6', 'quincena'], ['12', 'semana']].flatMap(([v, t]) => [d([`ruta de construccion por ${t}`], `Ruta de construcción, por ${t}`, e('ruta', { zr: v })), d([`comparacion por ${t}`], `Comparación, por ${t}`, e('cmp', { zc: v }))]),
    ...D.tals.map(t => d([`taladro ${t.n.toLowerCase()}`, `ruta del ${t.n.toLowerCase()}`], t.n, irTal(t.k))), ...D.mods.map(([m]) => d([`taladros de ${m.toLowerCase()}`], `Taladros de ${m}`, ir({}, { q: '', f: { mod: m } }))),
    ...D.evs.filter(k => k !== 'OTRO').map(k => d([nor(EV[k][0]).trim() + ' de pozos', HECHO[k][2]], EV[k][0], ir({}, { q: '', f: { ev: k } }))), ...Object.keys(EST).map(k => d([`eventos ${nor(EST[k][0]).trim()}s`], `Eventos: ${EST[k][0].toLowerCase()}`, ir({}, { q: '', f: { est: k } }))),
    d(['pozos que perforan en 30 dias'], 'Perforan en 30 días', ir({}, { q: '', f: { p30: true } })), d(['eventos que terminaron despues del plan'], 'Terminaron después del plan', ir({}, { q: '', f: { tarde: true } })),
    ...Object.keys(ST).map(k => d([`ruta de construccion ${nor(ST[k][0]).trim()}`], `Ruta de construcción · ${ST[k][0]}`, irRuta({ est: k }))), ...Object.keys(CS).map(k => d([nor(CS[k][0]).trim()], CS[k][0], irCmp({ res: k }))),
  ];
}

function pruebas(D) {
  const t = { D, hoy: D.hoy }, f0 = D.hoy, x = idx(D), P = Object.fromEntries(D.tals.map(y => [y.k, posicion(D, y.k, f0)])), A = +f0.slice(0, 4), M = +f0.slice(5, 7), PL = { sec: 'planeacion', tab: 'taladro' };
  const ene = [`${M >= 8 ? A + 1 : A}-01-01`, `${M >= 8 ? A + 1 : A}-01-31`], en = (rs, [a, b]) => rs.filter(r => r.ini <= b && r.fin >= a), gE = en(x.gs, ene), pE = new Set(en(D.items.filter(r => r.ek === 'PERF'), ene).map(r => r.pozo)).size, prox = x.gs.filter(g => g.ini > f0), g1 = prox[0], g2 = prox[1], vivo = x.gs.find(g => g.st === 'live'), n0 = g => String(+g.cluster.match(/\d+/)[0]);
  const pz = x.lista.find(p => p.est === 'Por iniciar' && p.pi && D.RU[Object.keys(D.RY).find(k => D.RY[k].pozo === p.pozo)]), dv = D.items.filter(r => r.estado === 'ejecutado' && r.desvPlan != null), ALL = cruzar(D, 2), nr = (k, L = ALL) => L.filter(o => o.est === k).length, eq = D.ruta.todo.filter(r => r.fin >= f0 && r.tipo !== 'cl'), k1 = D.tals[0].k, soloC = D.ruta.clus.find(c => c.ini > f0 && canon(c.nombre).startsWith('CASE') && !x.ryc.has(canon(c.nombre)));
  const pf = D.items.filter(r => r.ek === 'PERF'), hechosT = k => pf.filter(r => r.tal === k && r.estado === 'ejecutado').length, sale = x.gs.filter(g => g.fin >= ene[0] && g.fin <= ene[1]), entra = x.gs.filter(g => g.ini >= ene[0] && g.ini <= ene[1]);
  void t;
  return [
    { q: '¿Dónde está cada taladro hoy y a dónde sigue?', espera: { filas: D.tals.length, contiene: D.tals.map(y => P[y.k].g ? P[y.k].g.cluster : y.n), destino: PL } },
    { q: 'donde esta el petroworks 147', espera: { valor: P.PW147.g ? P.PW147.g.cluster : 'entre clústeres', destino: PL } },
    { q: 'dnde esta el taldro 157 ahora', espera: { valor: P.PW157.g ? P.PW157.g.cluster : 'entre clústeres' } },
    { q: 'a donde sigue el T645', espera: { valor: P.T645.sig.cluster, contiene: [fechaCorta(P.T645.sig.ini)] } },
    { q: '¿Cuál es la siguiente locación del iesco?', espera: { valor: P.T645.sig.cluster } },
    { q: 'donde estara el 147 el 15 de febrero', espera: { contiene: ['Petroworks 147'] } },
    { q: '¿Dónde estará el Petroworks 157 en enero?', espera: { filas: gE.filter(g => g.tal === 'PW157').length } },
    { q: 'donde estan los taladros segun construccion', espera: { filas: D.ruta.rigs.length } },
    { q: 'secuencia del petroworks 147', espera: { filas: x.gs.filter(g => g.tal === 'PW147' && g.fin >= f0).length } },
    { q: `¿Cuándo entra el taladro a ${g1.cluster}?`, espera: { valor: g1.ini, contiene: [fechaCorta(g1.ini)], destino: PL } },
    { q: `cuando llega el taladro a la ${n0(g2)}`, espera: { valor: g2.ini } },
    { q: `cuando sale el taladro de ${vivo.cluster}`, espera: { valor: vivo.fin } },
    { q: `en que fecha es la primera perforacion del cluster ${n0(g1)}`, espera: { valor: g1.p1 } },
    { q: `que taladro perfora ${g2.cluster}`, espera: { contiene: [nomTal(D, g2.tal)] } },
    ...(soloC ? [{ q: `cuando entra el taladro a ${soloC.corto}`, espera: { contiene: ['Construcción', fechaCorta(soloC.ini)] } }] : []),
    { q: '¿Qué clústeres hay en enero?', espera: { valor: gE.length, contiene: gE.slice(0, 3).map(g => g.cluster) } },
    { q: 'que pozos se perforan en enero', espera: { valor: pE } },
    { q: 'cuantos pozos se perforan en los proximos 30 dias', espera: { valor: new Set(D.items.filter(r => r.p30).map(r => r.pozo)).size } },
    { q: 'a que clusteres entra el taladro en enero', espera: { valor: entra.length } },
    { q: 'de que clusteres sale el taladro en enero', espera: { valor: sale.length } },
    { q: 'hitos del taladro en los proximos 30 dias', espera: { contiene: ['hito'] } },
    { q: 'completamientos en enero con el petroworks 147', espera: { valor: new Set(en(D.items.filter(r => r.ek === 'COMP' && r.tal === 'PW147'), ene).map(r => r.pozo)).size } },
    { q: '¿Qué se atrasó frente al corte anterior?', espera: { contiene: ['corte anterior', 'plan táctico'] } },
    { q: 'que eventos terminaron despues del plan tactico', espera: { valor: dv.filter(r => r.desvPlan > 0).length } },
    { q: 'pozos atrasados del petroworks 157', espera: { valor: dv.filter(r => r.desvPlan > 0 && r.tal === 'PW157').length } },
    { q: 'que perforaciones se adelantaron', espera: { valor: dv.filter(r => r.desvPlan < 0 && r.ek === 'PERF').length } },
    { q: 'expanda todos los clusteres del taladro', espera: { contiene: ['desplegados'] } },
    { q: 'zoom por semana de los taladros', espera: { contiene: ['por semana'] } },
    { q: 'diferencias por cluster entre ryc y construccion', espera: { contiene: ['clúster', 'Δ'] } },
    { q: 'cuando un cluster esta terminado', espera: { contiene: ['todo está ejecutado'] } },
    { q: 'completamientos pendientes del taladro', espera: { valor: D.items.filter(r => r.ek === 'COMP' && r.estado !== 'ejecutado').length } },
    ...['cuantos eventos hay en la ventana', 'cuantos eventos trae el ryc', 'numero de eventos de taladro en total'].map(q => ({ q, espera: { valor: D.items.length, contiene: ['ejecutados'], destino: PL } })),
    ...[`fecha de entrada de hitachi a la ${n0(g2)}`, `cuando entra hitachi a ${g2.cluster}`, `en que fecha llega hitachi a la ${n0(g2)}`].map(q => ({ q, espera: { valor: masDias(g2.p1 || g2.ini, -VEND.find(v => /^hitachi/i.test(v[0]))[1]), contiene: [g2.cluster], destino: PL } })),
    ...['por que construccion va mas tarde', 'por que la ruta de construccion esta mas atrasada que el ryc', 'porque construccion va mas tarde que el ryc'].map(q => ({ q, espera: { valor: ALL.filter(o => o.r && o.c && o.est === 'tarde').length, contiene: ['no traen la causa'], destino: PL } })),
    ...['petroworks 157', 'Petroworks 157?', 'el pw157'].map(q => ({ q, espera: { valor: P.PW157.g.cluster, contiene: ['Petroworks 157 está hoy'] } })), { q: 'iesco', espera: { valor: P.T645.g.cluster } },
    { q: 'zoom por semana en taladros', espera: { contiene: ['por semana'], destino: PL } }, { q: 'despliegue todo los clusteres', espera: { contiene: ['desplegados'], destino: PL } }, { q: 'despliegue todo en taladros', espera: { contiene: ['desplegados'], destino: PL } }, { q: 'expanda todo en taladros', espera: { contiene: ['desplegados'], destino: PL } }, { q: 'ir a hoy en taladros', espera: { contiene: ['hoy'], destino: PL } },
    ...['cuantos pozos hay en la ruta y cuantos eventos', 'cuantos eventos hay y cuantos pozos', 'numero de pozos del ryc y cuantos eventos trae'].map(q => ({ q, espera: { contiene: [num(x.lista.length), num(D.items.length)] } })),
    ...['cuantos pozos se han perforado', 'cuantos pozos hemos perforado', 'pozos que ya se perforaron'].map(q => ({ q, espera: { valor: pf.filter(r => r.estado === 'ejecutado').length, contiene: [num(pf.length)] } })),
    { q: 'que porcentaje de los pozos ya se perforo', espera: { valor: pf.filter(r => r.estado === 'ejecutado').length, contiene: [`${num(100 * pf.filter(r => r.estado === 'ejecutado').length / pf.length)} %`] } },
    { q: 'cuantas movilizaciones y cuantos completamientos hay en el ryc', espera: { contiene: [num(D.items.filter(r => r.ek === 'MOV').length), num(D.items.filter(r => r.ek === 'COMP').length)] } },
    { q: 'locaciones donde el taladro llega sin que la plataforma este entregada', espera: { contiene: ['antes de la entrega de construcción'] } },
    { q: 'muestreme la comparacion de rutas', espera: { destino: { ...PL, e: { tab: 'cmp' } } } },
    { q: 'cuantos pozos se perforan en los proximos 90 dias y cuantos se completan', espera: { contiene: ['en perforación', 'en completamiento'] } },
    { q: 'que pozo se esta perforando ahora', espera: { contiene: D.items.filter(r => r.ek === 'PERF' && r.ini <= f0 && r.fin >= f0).map(r => r.sp) } },
    ...Object.keys(P).filter(k => P[k].g).slice(0, 1).map(k => ({ q: `cuantos dias le quedan al ${nomTal(D, k)} en ese cluster`, espera: { valor: diasEntre(f0, P[k].g.fin), contiene: [P[k].g.cluster] } })),
    ...Object.keys(P).filter(k => P[k].g).slice(0, 1).map(k => ({ q: `cuando sale el ${nomTal(D, k)}`, espera: { contiene: [P[k].g.cluster, fechaCorta(P[k].g.fin)] } })),
    { q: 'cual cluster dura mas', espera: { valor: [...x.gs].sort((a, b) => diasEntre(b.ini, b.fin) - diasEntre(a.ini, a.fin))[0].cluster } },
    { q: 'que taladro perfora mas pozos en 2027', espera: { valor: Object.keys(D.deTal).map(k => [D.items.filter(r => r.tal === k && r.ek === 'PERF' && r.ini.startsWith('2027')).length, nomTal(D, k)]).sort((a, b) => b[0] - a[0])[0][1] } },
    { q: 'pozos que se perforan antes de marzo de 2027', espera: { contiene: ['antes de marzo de 2027'] } },
    { q: 'cuantos pozos hay y cuantos se perforan en 2027', espera: { contiene: [num(x.lista.length), num(new Set(D.items.filter(r => r.ek === 'PERF' && r.ini <= '2027-12-31' && r.fin >= '2027-01-01').map(r => r.pozo)).size)] } },
    { q: 'cuantos pozos perforados y por perforar hay', espera: { contiene: [num(pf.filter(r => r.estado === 'ejecutado').length), num(pf.filter(r => r.estado !== 'ejecutado').length)] } },
    ...['compare el ryc con la ruta de construccion: cuantos pozos coinciden', 'cuantos pozos coinciden entre el ryc y construccion'].map(q => ({ q, espera: { valor: nr('ok'), contiene: [num(ALL.filter(o => o.r && o.c).length), num(nr('tarde'))] } })),
    ...['a que clusters entra el petroworks 147 en estos 3 meses', 'a donde entra el 147 en los proximos 90 dias'].map(q => ({ q, espera: { contiene: P.PW147.g ? [P.PW147.g.cluster, P.PW147.sig.cluster] : [P.PW147.sig.cluster] } })),
    ...['donde esta el taladro Nabors 45', 'cuando se mueve el petroworks 200'].map(q => ({ q, espera: { sinDatos: true, contiene: ['No tengo un taladro'] } })),
    { q: `cuando entra Siemens a ${g2.cluster}`, espera: { sinDatos: true, contiene: ['Siemens', 'Hitachi'] } },
    { q: 'eventos que terminaron mas de 30 dias despues del plan tactico', espera: { valor: dv.filter(r => r.desvPlan > 30).length } },
    ...['muestreme la linea de tiempo de los taladros', 'quiero ver el gantt de taladros'].map(q => ({ q, espera: { destino: PL, contiene: ['Línea de tiempo'] } })),
    { q: `cuando entra el taladro a ${g2.cluster} y que le falta para arrancar`, espera: { contiene: [fechaCorta(g2.ini), 'etapa'] } },
    { q: 'donde esta el taladro 148', espera: { contiene: ['No tengo un taladro'] } },
    { q: 'cuando llega el taladro a la 9999', espera: { contiene: ['no está en el RyC'] } },
    { q: `cuantos dias dura el taladro en la ${n0(g1)}`, espera: { valor: diasEntre(g1.ini, g1.fin) } },
    { q: `que sigue despues de la ${n0(vivo)}`, espera: { contiene: ['Después de', vivo.cluster] } },
    { q: 'cual es el taladro que mas pozos ha perforado', espera: { filas: D.tals.length } },
    { q: 'cuando es la proxima entrada de taladro a una locacion', espera: { contiene: [[...prox].sort(porIni)[0].cluster] } },
    { q: `el taladro ya llego a la ${n0(vivo)}?`, espera: { contiene: [vivo.cluster, 'entró'] } },
    { q: 'que pozos llevan variador de 260 kva', espera: { contiene: ['260'] } },
    { antes: [`cuando entra el taladro a la ${n0(g1)}`], q: `y a la ${n0(g2)}?`, espera: { valor: g2.ini } },
    { antes: ['que pozos se perforan en enero'], q: 'y en febrero?', espera: { contiene: ['febrero'] } },
    { antes: ['donde esta el 147'], q: 'y el 157?', espera: { contiene: ['Petroworks 157'] } },
    { q: 'compare el 147 con el 157', espera: { filas: 2, contiene: ['Petroworks 147', 'Petroworks 157'] } },
    { q: `compare los clusteres ${g1.cluster} y ${g2.cluster}`, espera: { valor: g1.cluster, filas: 2 } },
    { q: `¿Cuándo se perfora el pozo ${pz.sp}?`, espera: { valor: pz.pi, ficha: true } },
    { q: `como va el pozo ${pz.sp.replace(/^0/, '')}`, espera: { valor: pz.est } },
    { q: `que equipo lleva el pozo ${pz.sp}`, espera: { contiene: [pz.sp.replace(/\D/g, '').slice(-3)] } },
    { q: `que pozos tiene ${g1.cluster}`, espera: { valor: g1.pozos.size } },
    { q: `cuantos pozos faltan por perforar en ${vivo.cluster}`, espera: { valor: vivo.rows.filter(r => r.ek === 'PERF' && r.estado !== 'ejecutado').length } },
    { q: 'cuantos pozos lleva perforados el petroworks 147', espera: { valor: hechosT('PW147') } },
    { q: '¿Cuántos pozos van perforados?', espera: { valor: pf.filter(r => r.estado === 'ejecutado').length } },
    { q: 'cuantos taladros hay', espera: { valor: D.tals.length } },
    { q: `avance de la perforacion en el cluster ${vivo.cluster}`, espera: { contiene: [vivo.cluster] } },
    { q: '¿Qué diferencia hay entre el RyC y construcción?', espera: { valor: ALL.filter(o => o.est !== 'ok').length } },
    { q: 'que pozos programa construccion mas tarde que el ryc', espera: { valor: nr('tarde') } },
    { q: 'pozos que solo estan en el ryc', espera: { valor: nr('soloR') } },
    { q: 'cuantos pozos coinciden entre ryc y construccion con tolerancia de 5 dias', espera: { valor: nr('ok', cruzar(D, 5)) } },
    { q: `diferencia entre ryc y construccion para ${g1.cluster}`, espera: { contiene: [g1.cluster] } },
    { q: 'equipos por comprar segun la ruta de construccion', espera: { valor: eq.filter(r => r.st === 'comprar').length, destino: PL } },
    { q: 'equipos en bodega de la ruta de construccion', espera: { valor: eq.filter(r => r.st === 'bodega').length } },
    { q: `cuando entran los vendors a ${g1.cluster}`, espera: { valor: masDias(g1.p1 || g1.ini, -VEND[0][1]) } },
    { q: 'que es el RyC', espera: { contiene: ['Ruta y Conexionado'] } },
    { q: 'que es el plan tactico', espera: { contiene: ['desviación'] } },
    { q: 'como se calcula la entrada de vendors', espera: { contiene: ['primera perforación'] } },
    { q: 'que significa la tolerancia', espera: { contiene: ['tolerancia'] } },
    { q: 'de cuando es el corte del ryc', espera: { valor: D.corte } },
    { q: 'lleveme a la ruta de construccion', espera: { destino: PL } },
    { q: 'abra las diferencias por cluster', espera: { destino: PL } },
    { q: 'cuando se perfora el pozo 9999H', espera: { sinDatos: true } },
    { q: `clusteres de ${D.mods[0][0]}`, espera: { destino: PL } },
    { q: `eventos en curso`, espera: { valor: D.items.filter(r => r.estado === 'curso').length } },
    ...(k1 ? [] : []),
  ];
}

export default area({
  clave: 'taladro', nombre: TAB, sinonimos: ['taladro', 'taladros', 'ryc', 'pozo', 'pozos', 'perforacion', 'perforar', 'completamiento', 'movilizacion', 'cluster', 'clusteres', 'petroworks', 'iesco', 't645', 'ruta de construccion', 'timeline taladro', 'linea de tiempo', 'comparacion de rutas', 'plan tactico', 'evento', 'eventos', 'eventos en la ventana', 'construccion mas tarde', 'despliegue todo', 'expanda todo', 'pliegue todo', 'donde esta el 147', 'donde esta el 157', 'donde esta el 645', 'construccion va mas tarde', 'sigue despues', 'diferencias por cluster', 'que fecha llega', 'entrada de vendors', 'entrada de proveedores', 'entrada de hitachi', 'entrada de schneider', 'entrada de slacol', 'atraso frente al corte'],
  tablas, cifras, destinos, pruebas, especiales: ESPECIALES,
  ejemplos: ['¿Dónde está cada taladro hoy y a dónde sigue?', '¿Cuándo entra el taladro a CASE-0384?', '¿Qué pozos se perforan en enero?', '¿Qué clústeres hay en enero?', '¿Qué se atrasó frente al plan táctico?', 'Compare el Petroworks 147 con el 157', '¿Qué diferencia hay entre el RyC y Construcción?'],
});
