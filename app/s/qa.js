// Consolidado QA: aspectos relevantes, hallazgos (NCR / OBS / PNC), dossieres y solicitudes técnicas.
// Lee DATA y PREV de la página publicada del tablero. Inventario de funciones que cumple: inventario/13_qa.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, fechaCorta, mesCorto, diasEntre, plural, porc, abre, lineas } from '../comun.js';

export const estilos = true;
const CLAVES = ['as', 'nc', 'do', 'st'], SIN = '(sin dato)';
export const TRAMOS = ['0 a 30 días', '31 a 60 días', '61 a 90 días', '91 a 180 días', 'Más de 180 días'];
const EST_DO = ['AVALADO', 'FINALIZADO', 'EN TIEMPO', 'MODERADO', 'CRITICO'];
export const ROT_DO = { AVALADO: 'Avalado', FINALIZADO: 'Finalizado', 'EN TIEMPO': 'En tiempo', MODERADO: 'Moderado', CRITICO: 'Crítico' };
const TIPOS = { nc: ['NCR', 'OBS', 'PNC'], st: ['TQ', 'CR', 'DDR', 'MoC'] };
export const NOM_TIPO = { NCR: 'No conformidades', OBS: 'Observaciones', PNC: 'Producto no conforme', TQ: 'Consultas técnicas', CR: 'Cambios', DDR: 'Desviaciones', MoC: 'Gestión del cambio' };
const UNO_TIPO = { NCR: 'No conformidad', OBS: 'Observación', PNC: 'Producto no conforme' };
const NOM_DISC = { EL: 'Eléctrica', CV: 'Civil', IN: 'Instrumentación', MC: 'Mecánica', ME: 'Mecánica', PI: 'Tubería', QA: 'Calidad', MA: 'Materiales' };
const REV = ['Sin revisión', 'Hace 30 días o menos', 'Hace 31 a 60 días', 'Hace 61 a 90 días', 'Hace 91 a 180 días', 'Hace más de 180 días'];
export const ETAPAS = [['durAT', 'Autorización técnica'], ['durResp', 'Respuesta'], ['durAprob', 'Aprobación']];
const TONOS = [['', 'on'], ['g2', 'g2'], ['gris', 'gris'], ['claro', 'resto']];   // categorías sin estado: negro, gris y gris claro

const orden = new Intl.Collator('es', { numeric: true });
const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const frase = s => s ? String(s)[0].toUpperCase() + String(s).slice(1).toLowerCase() : '';
const limpio = v => String(v ?? '').replace(/\s+/g, ' ').trim() || SIN;
const corta = (s, n) => { const t = String(s ?? ''); return t.length > n ? t.slice(0, n).trimEnd() + '…' : t; };
const pct100 = v => { const n = Number(v) || 0; return Math.abs(n) <= 1.5 ? n * 100 : n; };   // los porcentajes de dossier vienen como fracción
const sigMes = m => +m.slice(5) === 12 ? `${+m.slice(0, 4) + 1}-01` : `${m.slice(0, 4)}-${String(+m.slice(5) + 1).padStart(2, '0')}`;
const isoDe = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const diaMes = iso => fechaCorta(iso).replace(/ \d{4}$/, '');
const tramoDe = d => d <= 30 ? 0 : d <= 60 ? 1 : d <= 90 ? 2 : d <= 180 ? 3 : 4;
const rotDisc = v => NOM_DISC[v] || v;
const rotProy = v => { const m = /^CA.O SUR ESTE (?:M|MODULO )(\d)$/i.exec(v || ''); return m ? `Módulo ${m[1]}` : lugar(v); };
const palabras = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };   // corta sin partir palabras
// «ESTACION DE PRODUCCION - EP1» → «Estación de producción - EP1»: minúsculas con tildes; los códigos se quedan como están.
const TILDE = { eletricas: 'eléctricas', electricas: 'eléctricas', electrica: 'eléctrica', electrico: 'eléctrico', mecanicas: 'mecánicas', mecanico: 'mecánico', medico: 'médico', area: 'área', baterias: 'baterías', cluster: 'clúster' };
const lugar = s => { const t = String(s || '').toLowerCase().replace(/[a-zñáéíóú\d][a-zñáéíóú\d.-]*/g, w => TILDE[w] || (/\d/.test(w) || /^(case|cuma|cmo|pad|ptap|ptar|scada|wost-t)$/.test(w) ? w.toUpperCase() : /[cs]ion$/.test(w) ? w.slice(0, -2) + 'ón' : w)); return t === SIN ? 'Sin dato' : t ? t[0].toUpperCase() + t.slice(1) : ''; };

// Cada sección: su tabla, sus nombres, su fecha y los cortes de la ventana de desglose.
const SEC = {
  as: { id: 'qa-as', nombre: 'Aspectos relevantes', titulo: 'Aspectos', icono: 'ojo', uno: 'aspecto', cosa: 'aspectos', fem: true, fecha: 'fvis', entran: 'Visitas', ritmo: 'Visitas y cierres mensuales', primero: 'Priorización de cierre de aspectos',
    dims: ['proy', 'tipo', 'disc', 'ejec', 'ubic', 'loc'], cortes: [['disc', 'Especialidad'], ['ubic', 'Ubicación'], ['est', 'Estado'], ['tipo', 'Tipo de visita'], ['ejec', 'Contratista']], mini: ['codigo', 'disc', 'ejec', 'est', 'f'],
    b: r => [r.codigo, r.proy, r.ejec, r.ubic, r.loc, r.aspecto, r.disc, r.tipo, r.estado, r.subProy, r.detect, r.lider] },
  nc: { id: 'qa-nc', nombre: 'NCR / OBS / PNC', titulo: 'Hallazgos', icono: 'alerta', uno: 'hallazgo', cosa: 'hallazgos', fem: false, fecha: 'fhall', entran: 'Detectados', ritmo: 'Detección y cierre mensual', primero: 'Priorización de cierre de hallazgos',
    dims: ['proy', 'tipo', 'disc', 'ejec', 'ubic', 'loc'], cortes: [['tipo', 'Tipo'], ['est', 'Estado'], ['disc', 'Especialidad'], ['proy', 'Módulo'], ['ejec', 'Contratista']], mini: ['codigo', 'tipo', 'disc', 'ejec', 'est', 'f'],
    b: r => [r.codigo, r.proy, r.ejec, r.ubic, r.loc, r.disc, r.tipo, r.estado, r.detect, r.detectH, r.lider] },
  do: { id: 'qa-do', nombre: 'Dossier', titulo: 'Dossieres', icono: 'doc', uno: 'dossier', cosa: 'dossieres', fem: false, primero: 'Priorización de dossieres',
    dims: ['proy', 'ejec', 'ubic', 'loc', 'estatus'], cortes: [['estatus', 'Estatus'], ['proy', 'Módulo'], ['ejec', 'Contratista'], ['ubic', 'Ubicación']], mini: ['loc', 'ejec', 'estatus', 'av', 'atr'],
    b: r => [r.proy, r.ejec, r.ubic, r.loc, r.estatus, r.lider, r.estOds] },
  st: { id: 'qa-st', nombre: 'Solicitudes técnicas', titulo: 'Solicitudes', icono: 'chat', uno: 'solicitud', cosa: 'solicitudes', fem: true, fecha: 'femit', entran: 'Emitidas', ritmo: 'Emisión y cierre mensual', primero: 'Priorización de cierre de solicitudes',
    dims: ['proy', 'tipo', 'disc', 'ejec', 'loc'], cortes: [['tipo', 'Tipo'], ['est', 'Estado'], ['disc', 'Especialidad'], ['proy', 'Módulo'], ['ejec', 'Contratista']], mini: ['codigo', 'tipo', 'disc', 'ejec', 'est', 'f'],
    b: r => [r.codigo, r.proy, r.ejec, r.loc, r.desc, r.disc, r.tipo, r.estado] },
};
// Filtros de cada barra: [campo, nombre, oculto]. Los ocultos solo se ponen con un clic en su gráfica.
const FIL = {
  as: [['proy', 'Módulo'], ['ejec', 'Contratista'], ['disc', 'Especialidad'], ['ubic', 'Ubicación'], ['est', 'Estado'], ['tipo', 'Tipo de visita', 1], ['tramo', 'Antigüedad', 1], ['comp', 'Compromiso', 1], ['mes', 'Mes de la visita', 1]],
  nc: [['proy', 'Módulo'], ['ejec', 'Contratista'], ['tipo', 'Tipo'], ['disc', 'Especialidad'], ['ubic', 'Ubicación'], ['est', 'Estado'], ['tramo', 'Antigüedad', 1], ['mes', 'Mes del hallazgo', 1]],
  do: [['proy', 'Módulo'], ['ejec', 'Contratista'], ['ubic', 'Ubicación'], ['estatus', 'Estado'], ['rev', 'Última revisión', 1]],
  st: [['proy', 'Módulo'], ['ejec', 'Contratista'], ['tipo', 'Tipo'], ['disc', 'Especialidad'], ['loc', 'Ubicación', 1], ['est', 'Estado'], ['mes', 'Mes de emisión', 1]],
};
const CHIPS = { as: [{ k: 'hall', t: 'Con hallazgo', test: r => r.hay }], st: [{ k: 'dc', t: 'DDR + CR', test: r => r.tipo === 'DDR' || r.tipo === 'CR' }] };
const estNom = (s, v) => v === 'abierto' ? (SEC[s].fem ? 'Abierta' : 'Abierto') : v === 'cerrado' ? (SEC[s].fem ? 'Cerrada' : 'Cerrado') : v;
const rotulo = (s, k) => k === 'est' ? v => estNom(s, v) : k === 'estatus' ? v => ROT_DO[v] || frase(v) : k === 'mes' ? mesCorto : k === 'disc' ? v => s === 'st' && v === 'MC' ? 'Mecánica (MC)' : rotDisc(v) : k === 'ejec' ? v => v === SIN ? 'Sin contratista' : v : k === 'proy' ? rotProy : k === 'ubic' || k === 'loc' ? lugar : k === 'comp' ? v => ROT_COMP[v] || v : k === 'tipo' ? v => NOM_TIPO[v] || v : v => v;
const ROT_COMP = { venc: 'Vencido', p30: 'Próximos 30 días', futuro: 'Más de 30 días', sin: 'Sin fecha' };
const ordenDe = k => k === 'tramo' ? TRAMOS : k === 'rev' ? REV : k === 'comp' ? Object.keys(ROT_COMP) : k === 'estatus' ? EST_DO : k === 'est' ? ['abierto', 'cerrado'] : null;

// --- Datos --------------------------------------------------------------------------
export async function cargar({ texto: leer, constante, tablero }) {
  const html = await leer(tablero.href), X = constante(html, 'DATA'), meta = X.meta || {};
  const D = { meta, as: X.aspectos.rows, nc: X.ncr.rows, do: X.dossier.rows, st: X.soltec.rows };
  // La fecha de corte de los datos manda en toda la pantalla (antigüedad, días abiertos): nunca la del navegador.
  const corte = String(meta.corte || '');
  D.hoy = /^\d{4}-\d\d-\d\d/.test(corte) ? corte.slice(0, 10) : CLAVES.flatMap(s => D[s].map(r => r[SEC[s].fecha] || '')).sort().pop() || '';
  D.hora = /\d\d:\d\d/.test(corte.slice(11)) ? corte.slice(11, 16) : '';
  for (const s of CLAVES) {
    const S = SEC[s], rs = D[s];
    rs.forEach((r, i) => {
      r.i = i;
      S.dims.forEach(k => { r[k] = limpio(r[k]); });
      r.ods = r.ods == null ? '' : String(r.ods).replace(/\.0$/, '');
      if (r.dur != null && r.dur < -9000) r.dur = null;   // restas contra una fecha vacía de la hoja: no son duraciones
      if (s === 'do') {
        r.estatus = r.estatus.toUpperCase(); r.aval = r.estatus === 'AVALADO' || r.estatus === 'FINALIZADO';
        r.pe = r.aval ? 0 : r.estatus === 'EN TIEMPO' ? 1 : r.estatus === 'MODERADO' ? 2 : r.estatus === 'CRITICO' ? 3 : 4;
        r.av = pct100(r.avance); r.atr = pct100(r.atraso); r.obra = pct100(r.pctObra);
        r.rev = r.aval ? '' : !r.frevu ? REV[0] : REV[1 + tramoDe(Math.max(0, diasEntre(r.frevu, D.hoy)))];
      } else {
        const e = String(r.estado || '').toUpperCase();
        r.ab = e.includes('ABIERT'); r.ce = !r.ab && e.includes('CERRAD'); r.est = r.ab ? 'abierto' : r.ce ? 'cerrado' : limpio(r.estado);
        r.f = r[S.fecha] || ''; r.fn = r.f ? +r.f.replace(/-/g, '') : null; r.mes = r.f.slice(0, 7);
        r.mc = r.ab ? '' : r.fcie && r.fcie.slice(0, 7) > r.mes ? r.fcie.slice(0, 7) : r.mes;   // mes en que dejó de estar abierto
        const d = r.ab && r.f && D.hoy ? diasEntre(r.f, D.hoy) : null;
        r.edad = d != null && d >= 0 ? d : null; r.ti = r.edad == null ? -1 : tramoDe(r.edad); r.tramo = r.ti < 0 ? '' : TRAMOS[r.ti];
        if (TIPOS[s]) { const t = TIPOS[s].indexOf(r.tipo); r.pt = t < 0 ? TIPOS[s].length : t; }
      }
      if (s === 'as') {
        r.hay = ['SÍ', 'SI'].includes(String(r.hall || '').trim().toUpperCase());
        r.quedan = r.fcom && D.hoy ? diasEntre(D.hoy, r.fcom) : null; r.comp = !r.ab ? '' : r.quedan == null ? 'sin' : r.quedan < 0 ? 'venc' : r.quedan <= 30 ? 'p30' : 'futuro';   // fecha de compromiso contra el corte
        r.dd = r.ab ? r.edad : r.dur;
        if (r.dias != null && r.dias < -9000) r.dias = null;
      }
      if (s === 'nc') r.dd = r.dur || (r.ab ? r.edad : r.f && r.fcie ? Math.max(0, diasEntre(r.f, r.fcie)) : null);
      if (s === 'st') r.dd = r.ab ? r.edad : r.dur;
      r._b = plano(S.b(r).filter(Boolean).join(' '));   // texto de búsqueda, una sola vez
    });
    // Posición de cada texto en su orden alfabético: la tabla ordena por número y no compara 5.000 textos en cada pintada.
    ['codigo', ...S.dims].forEach(k => { const pos = new Map([...new Set(rs.map(r => r[k]).filter(v => v && v !== SIN))].sort(orden.compare).map((v, i) => [v, i])); rs.forEach(r => { r['o_' + k] = pos.has(r[k]) ? pos.get(r[k]) : null; }); });
  }
  // Pulso global: sobre todas las filas, sin filtros.
  const cuenta = (rs, f) => rs.reduce((t, r) => t + (f(r) ? 1 : 0), 0);
  D.pulso = {
    as: { n: D.as.length, ab: cuenta(D.as, r => r.ab), hay: cuenta(D.as, r => r.hay) },
    nc: { n: D.nc.length, ab: cuenta(D.nc, r => r.ab), ncr: cuenta(D.nc, r => r.tipo === 'NCR') },
    do: { n: D.do.length, p: [0, 1, 2, 3, 4].map(i => cuenta(D.do, r => r.pe === i)), av: D.do.length ? D.do.reduce((t, r) => t + r.av, 0) / D.do.length : 0 },
    st: { n: D.st.length, ab: cuenta(D.st, r => r.ab), tq: cuenta(D.st, r => r.tipo === 'TQ') },
  };
  let P = null;
  try { P = constante(html, 'PREV'); } catch (e) { P = null; }
  D.prev = previo(P, D);
  // Cada tabla abre por lo más urgente: lo abierto primero, de más a menos días; en dossieres, los críticos con más atraso.
  const PESO = [9, 2, 1, 0, 3];
  D.urg = Object.fromEntries(CLAVES.map(s => [s, [...D[s]].sort(s === 'do' ? (a, b) => PESO[a.pe] - PESO[b.pe] || b.atr - a.atr : (a, b) => b.ab - a.ab || (a.ab ? (b.edad ?? -1) - (a.edad ?? -1) : (b.fn || 0) - (a.fn || 0)))]));
  // Las cuatro secciones en una lista, para el resumen. `falta`: sigue abierto o sin avalar; `urg`: vencido o crítico.
  D.todo = CLAVES.flatMap(s => D[s].map(r => ({ k: s, r, ejec: r.ejec, proy: rotProy(r.proy), disc: s === 'do' ? '' : r.disc, falta: s === 'do' ? !r.aval : r.ab, urg: s === 'as' ? r.comp === 'venc' : s === 'do' ? r.pe === 3 : r.ti === 4, ti: r.ti ?? -1, _b: r._b })));
  return D;
}

// Corte anterior: totales por sección y cambios registro a registro, cada uno con los registros de hoy a los que apunta.
function previo(P, D) {
  if (!P || !Array.isArray(P.secciones)) return null;
  const K = { aspectos: 'as', ncr: 'nc', dossier: 'do', soltec: 'st' }, porNombre = new Map(P.secciones.map(x => [x.nombre, K[x.key] || '']));
  const idx = {};
  for (const s of CLAVES) { idx[s] = new Map(); D[s].forEach(r => { const k = s === 'do' ? `${r.proy}|${r.ejec}|${r.loc}` : r.codigo; if (k) (idx[s].get(k) || idx[s].set(k, []).get(k)).push(r.i); }); }
  const cambios = (P.cambios || []).map((x, i) => {
    const k = porNombre.get(x.sec) || '', det = String(x.det || '').split(' · ');
    let m = (k && idx[k].get(k === 'do' ? `${limpio(x.cod)}|${limpio(x.ejec)}|${limpio(det[1])}` : x.cod)) || [];
    const mismo = m.filter(j => D[k][j].ejec === limpio(x.ejec));
    if (mismo.length) m = mismo;
    const r = m.length ? D[k][m[0]] : null;
    return { ...x, i, k, proy: r ? rotProy(r.proy) : '', disc: r && k !== 'do' ? r.disc : '', nom: !r ? x.cod : k === 'as' ? r.aspecto || x.cod : k === 'st' ? r.desc || x.cod : k === 'do' ? lugar(r.loc) : UNO_TIPO[r.tipo] || r.tipo, secN: k ? SEC[k].nombre : String(x.sec || ''), m, _b: plano([x.sec, x.cambio, x.cod, x.antes, x.ahora, x.ejec, x.det].join(' ')) };
  });
  const ant = isoDe(P.corte_ant), act = isoDe(P.corte_act);
  return { ant, act, antT: ant ? fechaCorta(ant) : String(P.corte_ant || ''), actT: act ? fechaCorta(act) : String(P.corte_act || ''), antC: ant ? diaMes(ant) : 'Antes', actC: act ? diaMes(act) : 'Ahora',
    fuenteAnt: P.fuente_ant || '', fuenteAct: P.fuente_act || '', cambios,
    secs: P.secciones.map(x => { const k = K[x.key] || ''; return { k, nombre: k ? SEC[k].nombre : x.nombre, filas: x.filas || [], n: cambios.filter(y => y.k === k).length }; }) };
}

export const cabecera = c => `<span class="eti" data-tip="${h(c.D.meta.fuente || '')}">${ico('reloj')}Corte ${h(fechaCorta(c.D.hoy))}${c.D.hora ? ` · ${h(c.D.hora)}` : ''}</span><button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>`;

// --- Columnas -----------------------------------------------------------------------
const rid = (s, r) => `${s}:${r.i}`;
const insEst = (s, r) => r.ab ? `<span class="ins">${ico('reloj')}${estNom(s, 'abierto')}</span>` : r.ce ? `<span class="ins e-ELEGIBLE">${ico('ok')}${estNom(s, 'cerrado')}</span>` : `<span class="ins">${h(r.est)}</span>`;
const insDo = v => v === 'AVALADO' || v === 'FINALIZADO' ? `<span class="ins e-ELEGIBLE">${ico('ok')}${ROT_DO[v]}</span>` : v === 'CRITICO' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Crítico</span>` : `<span class="ins">${h(ROT_DO[v] || frase(v))}</span>`;
const insTipo = r => `<span class="ins" data-tip="${h(NOM_TIPO[r.tipo] || '')}">${h(r.tipo)}</span>`;
const barraAv = r => `<span class="qa-av"><span class="pista"><i class="${r.pe === 3 ? 'acento' : ''}" style="width:${Math.max(0, Math.min(100, r.av)).toFixed(1)}%"></i></span><b>${num(r.av)} %</b></span>`;
const dos = (a, b) => `${a}<small class="bl">${b}</small>`;
const dias = (r, abierto, cerrado) => r.dd == null ? '—' : `<b class="${r.ab && r.dd > 180 ? 'mal' : ''}" data-tip="${r.ab ? abierto : cerrado}">${num(r.dd)}</b>`;
const T = (k, t, rot) => ({ k, t, val: r => r['o_' + k], html: r => h(rot ? rot(r[k]) : r[k]) });
const Fe = (k, t) => ({ k, t, val: r => r[k], html: r => h(fechaCorta(r[k])) });
// Primero el nombre que se entiende y debajo, en pequeño, el código.
const nombreCod = (t, nombre, sub = r => `${r.codigo || 'Sin código'} · ${rotDisc(r.disc)}`) => ({ k: 'codigo', t, clase: 'qa-nom', val: r => r.o_codigo, html: r => dos(`<b>${h(palabras(nombre(r), 84))}</b>`, h(sub(r))) });
const ejecutor = (sub, n = 30) => ({ k: 'ejec', t: 'Contratista', val: r => r.o_ejec, html: r => dos(h(corta(r.ejec, n)), h(lugar(r[sub]))) });
const estado = s => ({ k: 'est', t: 'Estado', val: r => r.ab ? 0 : 1, html: r => insEst(s, r) });
const fecha = t => ({ k: 'f', t, val: r => r.fn, html: r => h(fechaCorta(r.f)) });
const diasDe = cerrado => ({ k: 'dd', t: 'Días', n: 1, val: r => r.dd, html: r => dias(r, 'Días abierto hasta el corte', cerrado) });
const compromiso = { k: 'fcom', t: 'Compromiso', val: r => r.fcom, html: r => !r.fcom ? 'Sin fecha' : !r.ab ? h(fechaCorta(r.fcom)) : dos(h(fechaCorta(r.fcom)), r.quedan < 0 ? `<span class="qa-mal">hace ${plural(-r.quedan, 'día', 'días')}</span>` : r.quedan ? `en ${plural(r.quedan, 'día', 'días')}` : 'hoy') };
const COLS = {
  as: [nombreCod('Aspecto', r => r.aspecto || 'Sin descripción'), ejecutor('ubic'), fecha('Visita'), compromiso, diasDe('Días entre la visita y el cierre'), estado('as')],
  nc: [nombreCod('Hallazgo', r => UNO_TIPO[r.tipo] || r.tipo), ejecutor('ubic'), fecha('Detectado'), diasDe('Días entre el hallazgo y el cierre'), estado('nc')],
  do: [{ k: 'loc', t: 'Dossier', clase: 'qa-nom', val: r => r.o_loc, html: r => dos(`<b>${h(corta(lugar(r.loc), 70))}</b>`, h(rotProy(r.proy))) }, ejecutor('ubic'), { k: 'estatus', t: 'Estado', val: r => r.pe, html: r => insDo(r.estatus) }, { k: 'av', t: 'Avance', val: r => r.av, html: barraAv },
    { k: 'atr', t: 'Atraso', n: 1, val: r => r.atr, html: r => `<b class="${r.pe === 3 ? 'mal' : ''}" data-tip="Avance de obra: ${num(r.obra)} %">${num(r.atr)} %</b>` }, { k: 'frevu', t: 'Última revisión', val: r => r.frevu, html: r => h(r.frevu ? fechaCorta(r.frevu) : 'Sin revisión') }],
  st: [nombreCod('Solicitud', r => r.desc || 'Sin descripción'), ejecutor('loc', 28), { k: 'tipo', t: 'Tipo', val: r => r.pt, html: insTipo }, fecha('Emitida'), diasDe('Duración total, de la emisión al cierre'), estado('st')],
};
// Columnas de las listas de las ventanas, y las que solo salen en la tabla cuando se pide ordenar por ellas.
const MAS = { codigo: { k: 'codigo', t: 'Código', html: r => dos(`<b>${h(r.codigo || 'Sin código')}</b>`, h(rotProy(r.proy))) }, disc: T('disc', 'Especialidad', rotDisc), tipo: { k: 'tipo', t: 'Tipo', val: r => r.pt ?? r.o_tipo, html: insTipo }, fcie: Fe('fcie', 'Cierre'), fpdt: Fe('fpdt', 'PDT'), faval: Fe('faval', 'Aval'), hall: { k: 'hall', t: 'Hallazgo', val: r => r.hay ? 0 : 1, html: r => r.hay ? 'Sí' : 'No' } };

// --- Filtro de una sección ------------------------------------------------------------
// La búsqueda se resuelve en una pasada y cada filtro puesto se prueba una vez por fila; F(...salvo) devuelve
// las filas sin los filtros nombrados (cada gráfica ignora el suyo, para que lo elegido se vea junto a lo demás).
function seccion(c, s) {
  const S = SEC[s];
  const d = { id: S.id, cosa: S.cosa, titulo: S.primero, icono: 'lista', filas: c.D.urg[s], por: 8, sinBarra: true, cols: COLS[s],
    filtros: FIL[s].map(([k, t, oculto]) => ({ k, t, oculto: !!oculto, test: (r, x) => r[k] === x, nombre: rotulo(s, k) })), chips: CHIPS[s] || [],
    busca: r => r._b, fila: r => `class="clic" ${abre(rid(s, r))}`, vacio: 'Sin registros' };
  const e = estadoTabla(c.v, d.id), todos = [...d.filtros, ...d.chips], vivos = todos.filter(x => e.f[x.k]);
  if (e.col && MAS[e.col] && !d.cols.some(x => x.k === e.col)) d.cols = [...d.cols, MAS[e.col]];
  const Q = filtrar(c.v, d, todos.map(x => x.k)), falla = new Uint16Array(Q.length), memo = new Map();
  if (vivos.length) for (let i = 0; i < Q.length; i++) { let b = 0; for (let j = 0; j < vivos.length; j++) if (!vivos[j].test(Q[i], e.f[vivos[j].k])) b |= 1 << j; falla[i] = b; }
  const F = (...salvo) => {
    let deja = 0;
    vivos.forEach((x, j) => { if (salvo.includes(x.k)) deja |= 1 << j; });
    if (!memo.has(deja)) memo.set(deja, vivos.length ? Q.filter((r, i) => !(falla[i] & ~deja)) : Q);
    return memo.get(deja);
  };
  // Cada lista ofrece solo los valores que quedan con los demás filtros puestos.
  d.filtros.forEach(x => {
    const vals = [...new Set(F(x.k).map(r => r[x.k]))].filter(v => v != null && v !== ''), o = ordenDe(x.k);
    vals.sort(o ? (a, b) => o.indexOf(a) - o.indexOf(b) : orden.compare);
    if (x.k === 'mes') vals.reverse();
    x.ops = vals.map(v => [v, x.nombre(v)]);
  });
  return { s, S, d, e, f: e.f, F, x: F() };
}
const describe = E => { const ps = [...E.d.filtros.filter(x => E.f[x.k]).map(x => `${x.t}: ${x.nombre(E.f[x.k])}`), ...E.d.chips.filter(x => E.f[x.k]).map(x => x.t), ...(E.e.q.trim() ? [`«${E.e.q.trim()}»`] : [])]; return ps.length ? ps.join(' · ') : 'sin filtros'; };

// --- Piezas -----------------------------------------------------------------------
// Cuenta por campo en una pasada: [{k, n, p: [cuántos de cada parte]}], de mayor a menor.
function grupos(rs, k, parte, np) {
  const g = new Map();
  for (const r of rs) { const v = r[k]; let o = g.get(v); if (!o) g.set(v, o = { k: v, n: 0, p: new Array(np).fill(0) }); o.n++; o.p[parte(r)]++; }
  return [...g.values()].sort((a, b) => b.n - a.n || orden.compare(a.k, b.k));
}
const distintos = (rs, k) => { const v = new Set(); for (const r of rs) if (r[k] !== SIN) v.add(r[k]); return v.size; };
const cuenta = (rs, f) => { let n = 0; for (const r of rs) if (f(r)) n++; return n; };
const abiertos = rs => cuenta(rs, r => r.ab);
const ley = ps => `<span class="qa-ley">${ps.map(p => mu(p[1], p[2])).join('')}</span>`;

// Barras partidas de mayor a menor. Una sola de más se muestra; las otras se cuentan en la nota.
function apiladas(gs, partes, { rot = v => v, clic, n = 8, otros = 'más', sel, vacio } = {}) {
  if (!gs.length) return nada(vacio);
  if (gs.length === n + 1) n++;
  const resto = gs.slice(n);
  return barras(gs.slice(0, n).map(o => ({ etiqueta: rot(o.k), partes: partes.map((p, i) => ({ valor: o.p[i], tipo: p[0] })), valor: o.n, texto: num(o.n), tip: `${rot(o.k)}: ${partes.map((p, i) => o.p[i] ? `${num(o.p[i])} · ${p[2].toLowerCase()}` : '').filter(Boolean).join(', ')}`, sel: sel === o.k, attr: clic(o.k) })))
    + (resto.length ? `<p class="nota">Otros ${num(resto.length)} ${otros}: ${num(resto.reduce((t, o) => t + o.n, 0))}</p>` : '');
}
// Lo que miran los gráficos: lo que sigue abierto. Si el filtro pide lo ya cerrado, eso mismo, en gris.
// partes: [clase de la barra, clase de la muestra, nombre]; `de` dice en qué parte cae cada registro.
function foco(E) {
  const g = E.S.fem ? 'a' : 'o';
  if (E.s === 'st') return { si: () => true, partes: [['acento', 'acento', 'Abiertas'], ['', 'on', 'Cerradas']], de: r => r.ab ? 0 : 1 };
  if (E.s === 'do') return E.f.estatus === 'AVALADO' || E.f.estatus === 'FINALIZADO' ? { cerrado: true, si: r => r.aval, partes: [['gris', 'gris', 'Avalados']], de: () => 0 }
    : { si: r => !r.aval, partes: [['acento', 'acento', 'Crítico'], ['gris', 'gris', 'Moderado'], ['', 'on', 'En tiempo'], ['claro', 'resto', 'Otros']], de: r => [3, 2, 1].indexOf(r.pe) < 0 ? 3 : 3 - r.pe };
  if (E.f.est === 'cerrado') return { cerrado: true, si: r => !r.ab, partes: [['gris', 'gris', `Cerrad${g}s`]], de: () => 0 };
  return { si: r => r.ab, ...(E.s === 'as' ? { partes: [['acento', 'acento', 'Compromiso vencido'], ['', 'on', 'Vigente o sin fecha']], de: r => r.comp === 'venc' ? 0 : 1 } : { partes: [['acento', 'acento', 'Más de 180 días'], ['', 'on', '180 días o menos']], de: r => r.ti === 4 ? 0 : 1 }) };
}
const clic = (E, k) => v => filtra(E.S.id, k, v);
// Lo que cuentan los gráficos de la sección, para sus títulos.
const sujeto = (E, P) => E.s === 'st' ? 'Solicitudes' : E.s === 'do' ? `Dossieres ${P.cerrado ? 'avalados' : 'sin avalar'}` : `${E.S.titulo} ${P.cerrado ? 'cerrados' : 'abiertos'}`;
// Tarjeta con las barras de un campo. Un clic en una barra filtra por ese valor.
function campo(E, { k, por, icono, ancho = 'c6', n, otros }) {
  const P = foco(E), ps = P.partes.filter(p => p[1] !== 'resto');
  return tarjeta({ ancho, titulo: `${sujeto(E, P)} por ${por}`, icono, extra: ps.length > 1 ? ley(ps) : '', cuerpo: apiladas(grupos(E.F(k).filter(P.si), k, P.de, P.partes.length), P.partes, { rot: rotulo(E.s, k), clic: clic(E, k), sel: E.f[k], n, otros, vacio: 'Sin registros abiertos para el filtro' }) });
}
// Cuánto llevan abiertos, por rangos de días. Con el filtro en cerrados, cuánto tardaron en cerrarse.
function antiguedad(E, ancho = 'c5') {
  const P = foco(E), rs = E.F('tramo').filter(P.si), tr = [0, 0, 0, 0, 0];
  rs.forEach(r => { const i = !P.cerrado ? r.ti : r.dd != null && r.dd >= 0 ? tramoDe(r.dd) : -1; if (i >= 0) tr[i]++; });
  return tarjeta({ ancho, titulo: P.cerrado ? 'Tiempo de cierre' : `Antigüedad de ${E.S.cosa} abiertos`, icono: 'reloj', cuerpo: tr.some(Boolean) ? barras(TRAMOS.map((k, i) => ({ etiqueta: k, valor: tr[i], texto: num(tr[i]), tipo: P.cerrado ? 'gris' : i === 4 ? 'acento' : '', tip: `${k}: ${num(tr[i])}`, sel: E.f.tramo === k, attr: P.cerrado || !tr[i] ? '' : filtra(E.S.id, 'tramo', k) }))) : nada('Sin registros abiertos para el filtro') });
}
// Lo que entra contra lo que se cierra cada mes. Un clic deja los registros que entraron ese mes.
function ritmo(c, E, ancho = 'c12') {
  const S = E.S, g = S.fem ? 'a' : 'o', entra = new Map(), sale = new Map(), fin = c.D.hoy.slice(0, 7), mas = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  let ini = '';
  for (const r of E.F('mes')) { if (!r.mes) continue; mas(entra, r.mes); if (!r.ab) mas(sale, r.mc); if (!ini || r.mes < ini) ini = r.mes; }
  const todos = [];
  for (let m = ini; m && m <= fin; m = sigMes(m)) todos.push(m);
  const ran = c.e['ran_' + E.s] || '24', ms = ran === 'todo' ? todos : todos.slice(-ran);
  // lineas() rotula un mes de cada tantos y además el último: se quitan los primeros que hagan falta para que no se monten.
  while (ms.length > 12 && (ms.length - 1) % Math.ceil(ms.length / 12)) ms.shift();
  return tarjeta({ ancho, titulo: S.ritmo, icono: 'grafico', extra: `${ley([['', 'gris', S.entran], ['', 'on', `Cerrad${g}s`]])}${selector('ran_' + E.s, ran, [['12', '12 meses'], ['24', '24 meses'], ['todo', 'Todo']])}`,
    cuerpo: ms.length > 1 ? lineas([{ nombre: S.entran, tipo: 'gris', puntos: ms.map(m => entra.get(m) || 0) }, { nombre: `Cerrad${g}s`, tipo: '', puntos: ms.map(m => sale.get(m) || 0) }], { etiquetas: ms.map(mesCorto), attr: i => filtra(S.id, 'mes', ms[i]) }) : nada() });
}
const kpi = (E, titulo, icono, k, v, de) => { const [n, sufijo, pie] = de(E.F(k)); return cifra({ titulo, icono, valor: num(n), sufijo, pie: `<span>${h(pie)}</span>`, sel: E.f[k] === v, attr: filtra(E.S.id, k, v) }); };
const masViejo = (rs, no) => { const m = rs.reduce((a, r) => r.edad != null && r.edad > a ? r.edad : a, -1); return m < 0 ? no : `Antigüedad máxima: ${plural(m, 'día', 'días')}`; };
const cuatro = xs => `<div class="c12 mosaico cuatro">${xs.join('')}</div>`;
const EJE = { max: 100, ticks: [0, 50, 100], fmt: t => `${t} %` };

// --- Pestañas -----------------------------------------------------------------------
const aspectos = (c, E) => `${cuatro([
    kpi(E, 'Aspectos abiertos', 'ojo', 'est', 'abierto', rs => [abiertos(rs), `de ${num(rs.length)}`, `${porc(rs.length - abiertos(rs), rs.length, 1)} cerrado`]),
    kpi(E, 'Compromisos vencidos', 'alerta', 'comp', 'venc', rs => [cuenta(rs, r => r.comp === 'venc'), '', 'Abiertos con fecha superada']),
    kpi(E, 'Compromisos a 30 días', 'calendario', 'comp', 'p30', rs => [cuenta(rs, r => r.comp === 'p30'), '', `${num(cuenta(rs, r => r.comp === 'sin'))} abiertos sin fecha`]),
    kpi(E, 'Abiertos más de 180 días', 'reloj', 'tramo', TRAMOS[4], rs => [cuenta(rs, r => r.ti === 4), '', masViejo(rs, 'Sin registros abiertos')])])}
  ${campo(E, { k: 'ejec', por: 'contratista', icono: 'equipo', ancho: 'c7', n: 12, otros: 'contratistas' })}
  <div class="c5 qa-col">${antiguedad(E, '')}
    ${campo(E, { k: 'disc', por: 'especialidad', icono: 'llave', ancho: '' })}</div>
  ${campo(E, { k: 'ubic', por: 'ubicación', icono: 'ruta', ancho: 'c5', n: 6, otros: 'frentes' })}
  ${ritmo(c, E, 'c7')}`;
function hallazgos(c, E) {
  const tipo = (t, titulo) => kpi(E, titulo, 'doc', 'tipo', t, rs => { const x = rs.filter(r => r.tipo === t); return [abiertos(x), `de ${num(x.length)}`, `${porc(x.length - abiertos(x), x.length)} cerrado`]; });
  return `${cuatro([
      kpi(E, 'Hallazgos abiertos', 'alerta', 'est', 'abierto', rs => [abiertos(rs), `de ${num(rs.length)}`, `${porc(rs.length - abiertos(rs), rs.length)} cerrado`]),
      kpi(E, 'Abiertos más de 180 días', 'reloj', 'tramo', TRAMOS[4], rs => [cuenta(rs, r => r.ti === 4), '', masViejo(rs, 'Sin registros abiertos')]),
      tipo('NCR', 'No conformidades abiertas'), tipo('PNC', 'Producto no conforme abierto')])}
    ${campo(E, { k: 'ejec', por: 'contratista', icono: 'equipo', ancho: 'c7', n: 8, otros: 'contratistas' })}
    ${antiguedad(E)}
    ${campo(E, { k: 'tipo', por: 'tipo', icono: 'doc', ancho: 'c4' })}
    ${campo(E, { k: 'disc', por: 'especialidad', icono: 'llave', ancho: 'c4' })}
    ${campo(E, { k: 'ubic', por: 'ubicación', icono: 'ruta', ancho: 'c4', n: 6, otros: 'frentes' })}
    ${ritmo(c, E)}`;
}

function dossieres(c, E) {
  const { S, F, f, x } = E, n = x.length, P = foco(E), prom = k => n ? x.reduce((t, r) => t + r[k], 0) / n : 0;
  const est = (titulo, icono, pe, v) => kpi(E, titulo, icono, 'estatus', v, rs => { const y = rs.filter(r => r.pe === pe); return [y.length, `de ${num(rs.length)}`, y.length ? `Atraso máximo: ${num(Math.max(...y.map(r => r.atr)))} %` : 'Ninguno']; });
  const fp = F('proy'), porProy = grupos(fp, 'proy', r => r.aval ? 0 : 1, 2).map(o => ({ ...o, m: fp.reduce((t, r) => t + (r.proy === o.k ? r.av : 0), 0) / o.n })).sort((a, b) => b.m - a.m);
  const lejos = P.cerrado ? [] : x.filter(r => !r.aval && r.atr > 0).sort((a, b) => b.atr - a.atr).slice(0, 8), rev = grupos(F('rev').filter(r => r.rev), 'rev', P.de, P.partes.length).sort((a, b) => REV.indexOf(a.k) - REV.indexOf(b.k));
  return `${cuatro([
      cifra({ titulo: 'Dossieres sin avalar', icono: 'doc', valor: num(cuenta(x, r => !r.aval)), sufijo: `de ${num(n)}`, pie: `<span>${porc(cuenta(x, r => r.aval), n)} avalado</span>` }),
      est('Críticos', 'alerta', 3, 'CRITICO'), est('Moderados', 'reloj', 2, 'MODERADO'),
      cifra({ titulo: 'Avance promedio', icono: 'grafico', valor: n ? num(prom('av'), 1) : '—', sufijo: '%', pie: `<span>Avance de obra: ${num(prom('obra'), 1)} %</span>`, tip: `Atraso medio: ${num(prom('atr'), 1)} %` })])}
    ${campo(E, { k: 'ejec', por: 'contratista', icono: 'equipo', n: 8, otros: 'contratistas' })}
    ${tarjeta({ ancho: 'c6', titulo: 'Dossieres con mayor atraso frente a obra', icono: 'alerta', extra: ley([['', 'on', 'Dossier'], ['', 'gris', 'Obra']]), cuerpo: lejos.length ? barras(lejos.map(r => ({ etiqueta: lugar(r.loc), valor: r.av, antes: r.obra, html: `<b>${num(r.av)} %</b><small>obra ${num(r.obra)} %</small>`, tip: `${r.loc} · ${r.ejec} · atraso ${num(r.atr)} %`, attr: abre(rid('do', r)) })), EJE) : nada('Sin atrasos para el filtro') })}
    ${campo(E, { k: 'ubic', por: 'ubicación', icono: 'ruta', n: 8, otros: 'frentes' })}
    ${tarjeta({ ancho: 'c6', titulo: 'Antigüedad de la última revisión', icono: 'reloj', extra: P.cerrado ? '' : ley(P.partes.slice(0, 3)), cuerpo: apiladas(rev, P.partes, { clic: clic(E, 'rev'), sel: f.rev, vacio: 'Sin dossieres por avalar para el filtro' }) })}
    ${tarjeta({ titulo: 'Avance por proyecto', icono: 'barras', cuerpo: porProy.length ? barras(porProy.map(o => ({ etiqueta: rotProy(o.k), valor: o.m, html: `<b>${num(o.m)} %</b><small>${o.p[1] ? `${num(o.p[1])} sin avalar` : 'completo'}</small>`, tip: `${rotProy(o.k)}: avance promedio ${num(o.m, 1)} % en ${plural(o.n, S.uno, S.cosa)}`, sel: f.proy === o.k, attr: filtra(S.id, 'proy', o.k) })), EJE) : nada() })}
`;
}

function solicitudes(c, E) {
  const { S, F, f, x } = E, ciclo = new Map(), vieja = x.filter(r => r.ab && r.edad != null).sort((a, b) => b.edad - a.edad)[0], todas = F('tipo', 'dc'), dc = todas.filter(r => r.tipo === 'DDR' || r.tipo === 'CR');
  // Días promedio por etapa: solo valores entre 0 y 730 días.
  for (const r of todas) { const o = ciclo.get(r.tipo) || ciclo.set(r.tipo, { k: r.tipo, n: 0, s: [0, 0, 0], c: [0, 0, 0] }).get(r.tipo); o.n++; ETAPAS.forEach(([k], i) => { const v = r[k]; if (typeof v === 'number' && v >= 0 && v <= 730) { o.s[i] += v; o.c[i]++; } }); }
  const cs = [...ciclo.values()].map(o => ({ ...o, m: o.s.map((t, i) => o.c[i] ? t / o.c[i] : 0) })).map(o => ({ ...o, t: o.m[0] + o.m[1] + o.m[2] })).sort((a, b) => b.t - a.t);
  const cerr = rs => `${porc(rs.length - abiertos(rs), rs.length, 1)} cerrado`;
  return `${cuatro([
      kpi(E, 'Solicitudes abiertas', 'chat', 'est', 'abierto', rs => [abiertos(rs), `de ${num(rs.length)}`, cerr(rs)]),
      cifra({ titulo: 'Antigüedad máxima', icono: 'reloj', valor: vieja ? num(vieja.edad) : '—', sufijo: vieja ? vieja.edad === 1 ? 'día' : 'días' : '', pie: `<span>${vieja ? h(`${vieja.ejec} · ${rotDisc(vieja.disc)}`) : 'Sin registros abiertos'}</span>`, attr: vieja ? abre(rid('st', vieja)) : '' }),
      kpi(E, 'Consultas técnicas', 'doc', 'tipo', 'TQ', () => { const y = todas.filter(r => r.tipo === 'TQ'); return [y.length, `de ${num(todas.length)}`, cerr(y)]; }),
      cifra({ titulo: 'Cambios y desviaciones', icono: 'reinicio', valor: num(dc.length), sufijo: `de ${num(todas.length)}`, sel: !!f.dc, attr: `data-a="tch" data-t="${S.id}" data-k="dc"`, pie: `<span>${cerr(dc)}</span>` })])}
    ${campo(E, { k: 'ejec', por: 'contratista', icono: 'equipo', ancho: 'c7', n: 6, otros: 'contratistas' })}
    ${tarjeta({ ancho: 'c5', titulo: 'Tiempo promedio de gestión por tipo (días)', icono: 'reloj', cuerpo: cs.length ? `${barras(cs.map(o => ({ etiqueta: NOM_TIPO[o.k] || o.k, sub: `${num(o.n)} ${o.k}`, partes: o.m.map((v, i) => ({ valor: v, tipo: TONOS[i][0] })), valor: o.t, texto: num(o.t),
        tip: `${ETAPAS.map(([, t], i) => `${t}: ${num(o.m[i], 1)} días`).join(' · ')}. Promedio, sin valores negativos ni de más de 730 días`, sel: f.tipo === o.k, attr: filtra(S.id, 'tipo', o.k) })))}<div class="qa-pie">${ley(ETAPAS.map(([, t], i) => ['', TONOS[i][1], t]))}</div>` : nada() })}
    ${ritmo(c, E, 'c7')}
    ${campo(E, { k: 'disc', por: 'especialidad', icono: 'llave', ancho: 'c5' })}`;
}
const VISTAS = { as: aspectos, nc: hallazgos, do: dossieres, st: solicitudes };
const totales = E => {
  if (E.s === 'do') return '';
  const x = E.x, ab = abiertos(x), g = E.S.fem ? 'a' : 'o';
  return `<span class="eti">${plural(ab, `abiert${g}`, `abiert${g}s`)} · ${plural(x.length - ab, `cerrad${g}`, `cerrad${g}s`)}${E.s === 'as' ? ` · ${num(cuenta(x, r => r.hay))} con hallazgo` : ''}</span>`;
};

// Resumen: lo que sigue abierto en las cuatro secciones y lo que cambió desde el corte anterior. Los mismos filtros mueven las dos cosas.
const insValor = v => { const t = String(v || '').toUpperCase(); return !v || v === '—' ? '—' : h(ROT_DO[t] || frase(v)); };
const insCambio = v => v === 'Nuevo' ? '<span class="ins min"><i></i>Nuevo</span>' : v === 'Cerrado' ? `<span class="ins e-ELEGIBLE">${ico('ok')}Cerrado</span>` : v === 'Reabierto' ? `<span class="ins e-INDETERMINADA">${ico('reinicio')}Reabierto</span>` : v === 'Retirado' ? '<span class="ins e-DUPLICADA">Retirado</span>' : `<span class="ins">${h(v)}</span>`;
function defCambios(c) {
  const D = c.D, cs = D.prev ? D.prev.cambios : [], valores = (k, fs) => [...new Set(fs.map(x => x[k]))].filter(Boolean).sort(orden.compare);
  const d = { id: 'qa-cam', cosa: 'cambios', titulo: D.prev ? `Detalle de cambios desde el ${D.prev.antT}` : 'Detalle de cambios', icono: 'reinicio', filas: cs, por: 8, sinBarra: true,
    cols: [{ k: 'cod', t: 'Registro', clase: 'qa-nom', val: x => x.cod, html: x => dos(`<b>${h(palabras(x.nom, 60))}</b>`, h(x.k === 'do' ? x.proy : x.cod)) }, { k: 'sec', t: 'Tema', val: x => CLAVES.indexOf(x.k), html: x => h(x.secN) }, { k: 'ejec', t: 'Contratista', val: x => x.ejec, html: x => h(x.ejec || '—') },
      { k: 'cambio', t: 'Cambio', val: x => x.cambio, html: x => insCambio(x.cambio) }, { k: 'antes', t: 'Estado anterior', val: x => x.antes, html: x => insValor(x.antes) }, { k: 'ahora', t: 'Estado actual', val: x => x.ahora, html: x => insValor(x.ahora) }],
    filtros: [{ k: 'sec', t: 'Tema', ops: CLAVES.map(s => [s, SEC[s].nombre]), test: (x, v) => x.k === v, nombre: v => (SEC[v] || {}).nombre || v },
      { k: 'proy', t: 'Módulo', test: (x, v) => x.proy === v, nombre: v => v }, { k: 'ejec', t: 'Contratista', test: (x, v) => x.ejec === v, nombre: sinEjec }, { k: 'disc', t: 'Especialidad', test: (x, v) => x.disc === v, nombre: rotDisc },
      { k: 'cambio', t: 'Cambio', ops: valores('cambio', cs).map(v => [v, v]), test: (x, v) => x.cambio === v, nombre: v => v }],
    busca: x => x._b, fila: x => x.m.length ? `class="clic" ${abre(x.i, 'cambio')}` : '', vacio: 'Sin cambios entre los dos cortes con este filtro' };
  // Lo abierto pasa por los mismos filtros, menos el tipo de cambio, que solo existe en los cambios.
  const base = { ...d, filas: D.todo, filtros: d.filtros.filter(x => x.k !== 'cambio') }, F = (...salvo) => filtrar(c.v, base, salvo);
  ['proy', 'ejec', 'disc'].forEach(k => { d.filtros.find(x => x.k === k).ops = valores(k, [...F(k).filter(r => r.falta), ...filtrar(c.v, d, [k])]).map(v => [v, k === 'disc' ? rotDisc(v) : k === 'ejec' ? sinEjec(v) : v]); });
  return { d, F, f: estadoTabla(c.v, 'qa-cam').f };
}
const sinEjec = v => v === SIN ? 'Sin contratista' : v;
function resumen(c, { d, F, f }) {
  const P = c.D.prev, id = 'qa-cam', por = F('sec'), partes = [['acento', 'acento', 'Vencido o crítico'], ['', 'on', 'Otros pendientes']], falta = (...s) => F(...s).filter(r => r.falta), tr = [0, 0, 0, 0, 0], conEdad = falta().filter(r => r.ti >= 0);
  const uno = (s, titulo, icono, pie) => { const y = por.filter(r => r.k === s), z = y.filter(r => r.falta); return cifra({ titulo, icono, valor: num(z.length), sufijo: `de ${num(y.length)}`, pie: `<span>${h(pie(z))}</span>`, sel: f.sec === s, attr: filtra(id, 'sec', s) }); };
  conEdad.forEach(r => tr[r.ti]++);
  const fila = ([t, a, b, inv]) => { const dif = (Number(b) || 0) - (Number(a) || 0), bueno = inv ? dif < 0 : dif > 0;
    return `<tr><th>${h(t)}</th><td class="n">${num(a)}</td><td class="n">${num(b)}</td><td class="n">${dif ? `<b class="${bueno ? '' : 'qa-mal'}">${dif > 0 ? '+' : '−'}${num(Math.abs(dif))}</b>` : '='}</td></tr>`; };
  const cam = P ? grupos(filtrar(c.v, d, ['cambio']), 'cambio', () => 0, 1) : [];
  return `${cuatro([
      uno('as', 'Aspectos abiertos', 'ojo', z => `${num(cuenta(z, r => r.urg))} con compromiso vencido`), uno('nc', 'Hallazgos abiertos', 'alerta', z => `${num(cuenta(z, r => r.r.tipo === 'NCR'))} no conformidades`),
      uno('do', 'Dossieres sin avalar', 'doc', z => `${num(cuenta(z, r => r.urg))} críticos`), uno('st', 'Solicitudes abiertas', 'chat', z => masViejo(z.map(r => r.r), 'Sin registros abiertos'))])}
    <div class="c7 qa-col">${tarjeta({ ancho: '', titulo: 'Pendientes de cierre por contratista', icono: 'equipo', extra: ley(partes), cuerpo: apiladas(grupos(falta('ejec'), 'ejec', r => r.urg ? 0 : 1, 2), partes, { rot: sinEjec, clic: v => filtra(id, 'ejec', v), sel: f.ejec, n: 8, otros: 'contratistas', vacio: 'Sin registros abiertos para el filtro' }) })}
      ${tarjeta({ ancho: '', titulo: 'Antigüedad de pendientes', icono: 'reloj', extra: '<span class="eti">Excluye dossieres</span>', cuerpo: conEdad.length ? barras(TRAMOS.map((k, i) => ({ etiqueta: k, valor: tr[i], texto: num(tr[i]), tipo: i === 4 ? 'acento' : '', tip: `${k}: ${num(tr[i])}` }))) : nada('Sin registros con fecha para el filtro') })}
      ${P ? tarjeta({ ancho: '', titulo: 'Cambios por tipo', icono: 'reinicio', extra: `<span class="eti">Desde el ${h(P.antT)}</span>`, cuerpo: cam.length ? barras(cam.map(o => ({ etiqueta: o.k, valor: o.n, texto: num(o.n), tipo: o.k === 'Reabierto' ? 'acento' : '', tip: `${o.k}: ${num(o.n)}`, sel: f.cambio === o.k, attr: filtra(id, 'cambio', o.k) }))) : nada('Sin cambios para el filtro') }) : ''}</div>
    ${P ? `${tarjeta({ ancho: 'c5', titulo: 'Comparativo entre cortes', icono: 'tabla', extra: `<span class="eti" data-tip="${h(`Anterior: ${P.fuenteAnt} · Actual: ${P.fuenteAct}`)}">Todo el tablero</span>`,
      cuerpo: `<div class="rollo"><table class="tabla qa-comp"><thead><tr><th></th><th class="n">${h(P.antC)}</th><th class="n">${h(P.actC)}</th><th class="n">Variación</th></tr></thead><tbody>${P.secs.filter(s => !f.sec || s.k === f.sec).map(s => `<tr class="qa-gr"><th colspan="4">${h(s.nombre)}</th></tr>${s.filas.map(fila).join('')}`).join('')}</tbody></table></div>` })}${tarjetaTabla(c.v, d)}` : ''}`;
}

export function vista(c) {
  const D = c.D, tab = CLAVES.includes(c.e.tab) ? c.e.tab : 'res';
  const tabs = pestanas('tab', tab, [['res', 'Resumen'], ...CLAVES.map(s => [s, SEC[s].nombre, num(D[s].length)])]);
  if (tab === 'res') { const R = defCambios(c); return `${tabs}${barraFiltros(c.v, R.d)}<div class="bento">${resumen(c, R)}</div>`; }
  const E = seccion(c, tab);
  return `${tabs}${barraFiltros(c.v, E.d)}
  <div class="bento">${VISTAS[tab](c, E)}${tarjetaTabla(c.v, { ...E.d, cabecera: `${totales(E)}<button class="btn mini" ${abre(tab, 'desglose')}>${ico('lista')}Desglose</button>` })}</div>`;
}

// --- Ventanas -----------------------------------------------------------------------
// Tres ventanas en una sola: el desglose de lo filtrado, el detalle de un valor del desglose y la ficha de un registro.
// Cada una reemplaza a la anterior y trae su botón para volver.
const va = (tipo, id, k, val, p) => `data-a="ficha" data-tipo="${h(tipo)}" data-id="${h(id)}"${k ? ` data-k="${h(k)}" data-val="${h(val)}"` : ''} data-p="${+p || 0}"`;
const ordenados = (s, rs) => SEC[s].fecha ? [...rs].sort((a, b) => (b.fn || 0) - (a.fn || 0)) : rs;
function listado(s, rs, origen, p) {
  const cols = SEC[s].mini.map(k => MAS[k] || COLS[s].find(x => x.k === k)), por = 25, pags = Math.max(1, Math.ceil(rs.length / por)), pag = Math.max(0, Math.min(+p || 0, pags - 1)), ver = rs.slice(pag * por, pag * por + por);
  const de = h(JSON.stringify([...origen, pag]));
  if (!rs.length) return '<p class="nada-g corta">Sin registros</p>';
  return `<div class="rollo"><table class="tabla tg"><thead><tr>${cols.map(x => `<th class="${x.n ? 'n' : ''}">${h(x.t)}</th>`).join('')}</tr></thead>
    <tbody>${ver.map(r => `<tr class="clic" data-a="ficha" data-id="${rid(s, r)}" data-de="${de}">${cols.map(x => `<td class="${x.n ? 'n' : ''}">${(x.mini || x.html)(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${pags > 1 ? `<nav class="pags" aria-label="Páginas"><button class="icb mini" ${va(...origen, pag - 1)}${pag ? '' : ' disabled'} aria-label="Anterior">${ico('atras')}</button><span>${pag * por + 1}–${pag * por + ver.length} de ${num(rs.length)}</span><button class="icb mini" ${va(...origen, pag + 1)}${pag < pags - 1 ? '' : ' disabled'} aria-label="Siguiente">${ico('flecha')}</button></nav>` : ''}`;
}
// Las mismas cifras de la sección, sobre las filas de la ventana.
function sumario(s, rs) {
  const n = f => num(rs.reduce((t, r) => t + (f(r) ? 1 : 0), 0)), S = SEC[s], g = S.fem ? 'as' : 'os';
  if (s === 'do') return [['Dossieres', num(rs.length)], ['Avalados', n(r => r.pe === 0)], ['En tiempo', n(r => r.pe === 1)], ['Moderados', n(r => r.pe === 2)], ['Críticos', n(r => r.pe === 3)], ['Avance promedio', rs.length ? `${num(rs.reduce((t, r) => t + r.av, 0) / rs.length, 1)} %` : '—']];
  const base = [[frase(S.cosa), num(rs.length)], [`Abiert${g}`, n(r => r.ab)], [`Cerrad${g}`, n(r => r.ce)]];
  if (s === 'as') return [...base, ['Con hallazgo', n(r => r.hay)], ['Especialidades', num(distintos(rs, 'disc'))], ['Contratistas', num(distintos(rs, 'ejec'))]];
  return [...base, ...(s === 'nc' ? TIPOS.nc.map(t => [t, n(r => r.tipo === t)]) : [['TQ', n(r => r.tipo === 'TQ')], ['DDR + CR', n(r => r.tipo === 'DDR' || r.tipo === 'CR')], ['MoC', n(r => r.tipo === 'MoC')]])];
}
// Un corte del desglose: los 15 valores con más registros. Con `clic`, cada uno abre su detalle.
function corteDe(s, rs, [k, t], clic) {
  const g = grupos(rs, k, () => 0, 1), nombre = rotulo(s, k);
  if (g.length < 2) return '';
  return `<section class="fd-g"><h3>${h(t)}<span class="eti">${plural(g.length, 'valor', 'valores')}</span></h3><p class="fichas">${g.slice(0, 15).map(o => clic ? `<button class="ins" ${va('valor', s, k, o.k, 0)}>${h(nombre(o.k))} · ${num(o.n)}</button>` : `<span class="ins">${h(nombre(o.k))} · ${num(o.n)}</span>`).join('')}${g.length > 15 ? `<span class="eti">y ${num(g.length - 15)} más</span>` : ''}</p></section>`;
}
function vDesglose(s, c, p) {
  if (!SEC[s]) return '';
  const E = seccion(c, s), S = E.S, x = E.x;
  return { clase: 'ancha', html: ventana({ titulo: `${S.nombre} · desglose`, sub: `${plural(x.length, S.uno, S.cosa)} · ${describe(E)}`, cuerpo: !x.length ? '<p class="nada-g corta">Ningún registro cumple el filtro</p>' : `
    ${datos(sumario(s, x))}
    ${S.cortes.map(k => corteDe(s, x, k, true)).join('')}
    <section class="fd-g"><h3>Listado</h3>${listado(s, ordenados(s, x), ['desglose', s, '', ''], p)}</section>` }) };
}
function vValor(s, k, val, c, p) {
  const S = SEC[s], corte = S && S.cortes.find(x => x[0] === k);
  if (!corte) return '';
  const E = seccion(c, s), rs = E.x.filter(r => r[k] === val), nombre = rotulo(s, k)(val);
  return { clase: 'ancha', html: ventana({ titulo: `${corte[1]}: ${nombre}`, sub: `${plural(rs.length, S.uno, S.cosa)} de ${num(E.x.length)} · ${S.nombre} · ${describe(E)}`, cuerpo: `
    <p class="fichas"><button class="btn mini" ${va('desglose', s, '', '', 0)}>${ico('atras')}Desglose</button>${E.f[k] === val ? '' : `<button class="btn mini" data-a="fv" data-t="${S.id}" data-k="${h(k)}" data-val="${h(val)}">${ico('filtro')}Filtrar la pantalla por ${h(corta(nombre, 40))}</button>`}</p>
    ${datos(sumario(s, rs))}
    ${S.cortes.filter(x => x[0] !== k).map(x => corteDe(s, rs, x, false)).join('')}
    <section class="fd-g"><h3>Listado</h3>${listado(s, ordenados(s, rs), ['valor', s, k, val], p)}</section>` }) };
}
// Un cambio del corte apunta a uno o varios registros de hoy: si es uno se abre su ficha; si son varios, su lista.
function vCambio(i, c, p) {
  const x = c.D.prev && c.D.prev.cambios[i];
  if (!x || !x.m.length) return '';
  const S = SEC[x.k], rs = x.m.map(j => c.D[x.k][j]);
  if (rs.length === 1) return { html: vRegistro(x.k, rs[0], '') };
  return { clase: 'ancha', html: ventana({ titulo: x.cod, sub: `${S.nombre} · ${plural(rs.length, S.uno, S.cosa)} con este código · ${x.ejec || ''}`, insignias: insCambio(x.cambio), cuerpo: listado(x.k, ordenados(x.k, rs), ['cambio', String(i), '', ''], p) }) };
}
function vRegistro(s, r, de) {
  const S = SEC[s], v = x => x == null || x === '' || x === SIN ? '' : h(x), fe = x => x ? h(fechaCorta(x)) : '', dd = n => n == null ? '' : plural(n, 'día', 'días'), pc = n => `${num(n, 1)} %`;
  let o = null;
  try { o = de ? JSON.parse(de) : null; } catch (e) { o = null; }
  const volver = Array.isArray(o) ? `<p class="fichas"><button class="btn mini" ${va(o[0], o[1], o[2], o[3], o[4])}>${ico('atras')}Volver al listado</button></p>` : '';
  const abierta = r.ab && r.edad != null ? [`Días abiert${S.fem ? 'a' : 'o'} al corte`, dd(r.edad)] : null;
  if (s === 'as') return ventana({ titulo: r.codigo || 'Sin código', sub: `${S.nombre} · ${r.proy} · ${r.ejec}`, insignias: `${insEst(s, r)}${r.hay ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Con hallazgo</span>` : ''}`, cuerpo: `${volver}
    ${datos([['Tipo de visita', v(r.tipo)], ['Especialidad', v(rotDisc(r.disc))], ['Contratista', v(r.ejec)], ['Ubicación', v(r.ubic)], ['Locación o clúster', v(r.loc)], ['Subproyecto', v(r.subProy)], ['Detectado por', v(r.detect)], ['Asignado a', v(r.asign)], ['Líder', v(r.lider)],
      ['Contiene hallazgo', r.hay ? 'Sí' : 'No'], ['Visita', fe(r.fvis)], ['Compromiso', fe(r.fcom)], ['Cierre', fe(r.fcie)], abierta, ['Días a fecha', r.dias == null ? '' : num(r.dias)], ['Duración de la gestión', dd(r.dur)], ['ODS', v(r.ods)], ['Proyecto', v(r.proy)], ['Código', v(r.codigo)]])}
    ${texto('Aspecto', r.aspecto)}` });
  if (s === 'nc') return ventana({ titulo: r.codigo || 'Sin código', sub: `${S.nombre} · ${r.proy} · ${r.ejec}`, insignias: `${insEst(s, r)}${insTipo(r)}`, cuerpo: `${volver}
    ${datos([['Tipo', v(NOM_TIPO[r.tipo] ? `${r.tipo} · ${NOM_TIPO[r.tipo]}` : r.tipo)], ['Especialidad', v(rotDisc(r.disc))], ['Contratista', v(r.ejec)], ['Ubicación', v(r.ubic)], ['Locación o clúster', v(r.loc)], ['Detectado por', v(r.detect)], ['Asignado a', v(r.asign)], ['Líder', v(r.lider)],
      ['Hallazgo', fe(r.fhall)], ['Compromiso', fe(r.fcom)], ['Cierre', fe(r.fcie)], abierta, ['Duración de la gestión', r.ab ? '' : dd(r.dd)], ['ODS', v(r.ods)], ['Proyecto', v(r.proy)], ['Código', v(r.codigo)]])}
    ${texto('Detectado en', r.detectH)}` });
  if (s === 'do') return ventana({ titulo: r.loc, sub: `${S.nombre} · ${r.proy} · ${r.ejec}`, insignias: insDo(r.estatus), cuerpo: `${volver}
    ${datos([['Avance', barraAv(r)], ['Atraso', pc(r.atr)], ['Avance de obra', pc(r.obra)], ['Proyecto', v(r.proy)], ['Contratista', v(r.ejec)], ['Ubicación', v(r.ubic)], ['Locación o clúster', v(r.loc)], ['Año', v(r.anio)], ['Requerido', v(r.req)],
      ['PDT del dossier', fe(r.fpdt)], ['Primera revisión', fe(r.frev1)], ['Última revisión', fe(r.frevu)], ['Aval', fe(r.faval)], ['Terminación contractual', fe(r.termCtr)], ['Estado de la ODS', v(frase(r.estOds))], ['Líder', v(r.lider)], ['ODS', v(r.ods)], ['Duración de la gestión', dd(r.dur)]])}` });
  return ventana({ titulo: r.codigo || 'Sin código', sub: `${S.nombre} · ${r.proy} · ${r.ejec}`, insignias: `${insEst(s, r)}${insTipo(r)}`, cuerpo: `${volver}
    ${datos([['Tipo', v(NOM_TIPO[r.tipo] ? `${r.tipo} · ${NOM_TIPO[r.tipo]}` : r.tipo)], ['Especialidad', v(rotDisc(r.disc))], ['Contratista', v(r.ejec)], ['Localización', v(r.loc)], ['Emisión', fe(r.femit)], ['Cierre', fe(r.fcie)], abierta, ['Duración total', r.ab ? '' : dd(r.dur)],
      ['Autorización técnica', dd(r.durAT)], ['Respuesta', dd(r.durResp)], ['Aprobación', dd(r.durAprob)], ['ODS', v(r.ods)], ['Proyecto', v(r.proy)], ['Código', v(r.codigo)]])}
    ${texto('Descripción', r.desc)}` });
}
export function ficha(d, c) {
  if (d.tipo === 'desglose') return vDesglose(d.id, c, d.p);
  if (d.tipo === 'valor') return vValor(d.id, d.k, d.val ?? '', c, d.p);
  if (d.tipo === 'cambio') return vCambio(+d.id, c, d.p);
  const [s, i] = String(d.id).split(':'), r = SEC[s] && c.D[s][+i];
  return r ? { html: vRegistro(s, r, d.de) } : '';
}

// --- Acciones propias ---------------------------------------------------------------
const CSV = {
  as: [['Código', r => r.codigo], ['Proyecto', r => r.proy], ['Tipo de visita', r => r.tipo], ['Disciplina', r => r.disc], ['Ejecutor', r => r.ejec], ['Ubicación', r => r.ubic], ['Locación', r => r.loc], ['Subproyecto', r => r.subProy], ['Detectado por', r => r.detect], ['Asignado a', r => r.asign], ['Líder', r => r.lider],
    ['Hallazgo', r => r.hall], ['Estado', r => r.estado], ['Visita', r => r.fvis], ['Compromiso', r => r.fcom], ['Cierre', r => r.fcie], ['Duración', r => r.dur], ['ODS', r => r.ods], ['Aspecto', r => r.aspecto]],
  nc: [['Código', r => r.codigo], ['Tipo', r => r.tipo], ['Proyecto', r => r.proy], ['Disciplina', r => r.disc], ['Ejecutor', r => r.ejec], ['Ubicación', r => r.ubic], ['Locación', r => r.loc], ['Detectado por', r => r.detect], ['Detectado en', r => r.detectH], ['Asignado a', r => r.asign], ['Líder', r => r.lider],
    ['Estado', r => r.estado], ['Hallazgo', r => r.fhall], ['Compromiso', r => r.fcom], ['Cierre', r => r.fcie], ['Días', r => r.dd], ['ODS', r => r.ods]],
  do: [['Proyecto', r => r.proy], ['Ejecutor o aliado', r => r.ejec], ['Ubicación', r => r.ubic], ['Locación', r => r.loc], ['Estatus', r => r.estatus], ['Avance %', r => num(r.av, 1)], ['Atraso %', r => num(r.atr, 1)], ['Avance de obra %', r => num(r.obra, 1)], ['PDT', r => r.fpdt], ['Primera revisión', r => r.frev1],
    ['Última revisión', r => r.frevu], ['Aval', r => r.faval], ['Terminación contractual', r => r.termCtr], ['Estado ODS', r => r.estOds], ['Líder', r => r.lider], ['ODS', r => r.ods], ['Duración', r => r.dur]],
  st: [['Código', r => r.codigo], ['Tipo', r => r.tipo], ['Proyecto', r => r.proy], ['Disciplina', r => r.disc], ['Ejecutor', r => r.ejec], ['Localización', r => r.loc], ['Estado', r => r.estado], ['Emisión', r => r.femit], ['Cierre', r => r.fcie], ['Duración', r => r.dur],
    ['Días autorización técnica', r => r.durAT], ['Días respuesta', r => r.durResp], ['Días aprobación', r => r.durAprob], ['ODS', r => r.ods], ['Descripción', r => r.desc]],
  res: [['Sección', x => x.secN], ['Cambio', x => x.cambio], ['Código', x => x.cod], ['Antes', x => x.antes], ['Ahora', x => x.ahora], ['Ejecutor', x => x.ejec], ['Ubicación o detalle', x => x.det]],
};
export const acciones = {
  // Desde la ventana de un valor: lo pone como filtro de la pantalla y cierra la ventana.
  fv: (d, c) => { c.cerrar(); c.tabla(d.t, e => ({ f: { ...e.f, [d.k]: d.val } }), true); },
  // Exporta lo que está a la vista en la pestaña: la tabla con sus filtros.
  csv: (d, c) => {
    const tab = CLAVES.includes(c.e.tab) ? c.e.tab : 'res', id = tab === 'res' ? 'qa-cam' : SEC[tab].id;
    const filas = (c.v.res && c.v.res[id]) || (tab === 'res' ? (c.D.prev ? c.D.prev.cambios : []) : c.D[tab]), cosa = tab === 'res' ? ['cambio exportado', 'cambios exportados'] : [`${SEC[tab].uno} exportad${SEC[tab].fem ? 'a' : 'o'}`, `${SEC[tab].cosa} exportad${SEC[tab].fem ? 'a' : 'o'}s`];
    descargarCSV(`qa_${tab === 'res' ? 'cambios' : SEC[tab].cosa}_${c.D.hoy}`, CSV[tab], filas);
    c.aviso(plural(filas.length, cosa[0], cosa[1]));
  },
};
