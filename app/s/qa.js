// Consolidado QA: aspectos relevantes, hallazgos (NCR / OBS / PNC), dossieres y solicitudes técnicas.
// Lee DATA y PREV de la página publicada del tablero. Inventario de funciones que cumple: inventario/13_qa.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, chispa, partida, minicols } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, fechaCorta, mesCorto, diasEntre, plural, porc, abre, pon, boton } from '../comun.js';

export const estilos = true;
const CLAVES = ['as', 'nc', 'do', 'st'], SIN = '(sin dato)';
export const TRAMOS = ['0 a 30 días', '31 a 60 días', '61 a 90 días', '91 a 180 días', 'Más de 180 días'];
const EST_DO = ['AVALADO', 'FINALIZADO', 'EN TIEMPO', 'MODERADO', 'CRITICO'];
export const ROT_DO = { AVALADO: 'Avalado', FINALIZADO: 'Finalizado', 'EN TIEMPO': 'En tiempo', MODERADO: 'Moderado', CRITICO: 'Crítico' };
const TIPOS = { nc: ['NCR', 'OBS', 'PNC'], st: ['TQ', 'CR', 'DDR', 'MoC'] };
export const NOM_TIPO = { NCR: 'No conformidades', OBS: 'Observaciones', PNC: 'Producto no conforme', TQ: 'Consultas técnicas', CR: 'Cambios', DDR: 'Desviaciones', MoC: 'Gestión del cambio' };
export const ETAPAS = [['durAT', 'Autorización técnica'], ['durResp', 'Respuesta'], ['durAprob', 'Aprobación']];
const TONOS = [['', 'on'], ['g2', 'g2'], ['gris', 'gris'], ['claro', 'resto']];   // categorías sin estado: negro, gris y gris claro

const orden = new Intl.Collator('es', { numeric: true });
const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const frase = s => s ? String(s)[0].toUpperCase() + String(s).slice(1).toLowerCase() : '';
const limpio = v => String(v ?? '').replace(/\s+/g, ' ').trim() || SIN;
const corta = (s, n) => { const t = String(s ?? ''); return t.length > n ? t.slice(0, n).trimEnd() + '…' : t; };
const pct100 = v => { const n = Number(v) || 0; return Math.abs(n) <= 1.5 ? n * 100 : n; };   // los porcentajes de dossier vienen como fracción
const sigMes = m => +m.slice(5) === 12 ? `${+m.slice(0, 4) + 1}-01` : `${m.slice(0, 4)}-${String(+m.slice(5) + 1).padStart(2, '0')}`;
const pasoDe = tope => { const p = Math.pow(10, Math.floor(Math.log10(tope || 1))); return [1, 2, 5, 10].map(k => k * p).find(x => tope / x <= 5) || 10 * p; };
const isoDe = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const diaMes = iso => fechaCorta(iso).replace(/ \d{4}$/, '');
const empatados = xs => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0] || '';

// Cada sección: su tabla, sus nombres, su fecha y los cortes de la ventana de desglose.
const SEC = {
  as: { id: 'qa-as', nombre: 'Aspectos relevantes', titulo: 'Aspectos', icono: 'ojo', uno: 'aspecto', cosa: 'aspectos', fem: true, fecha: 'fvis', abiertos: 'Aspectos abiertos', porMes: 'Visitas por mes', creadas: 'visitas',
    dims: ['proy', 'tipo', 'disc', 'ejec', 'ubic', 'loc'], cortes: [['disc', 'Disciplina'], ['ubic', 'Ubicación'], ['est', 'Estado'], ['ejec', 'Ejecutor']], mini: ['codigo', 'disc', 'ejec', 'est', 'f'],
    b: r => [r.codigo, r.proy, r.ejec, r.ubic, r.loc, r.aspecto, r.disc, r.tipo, r.estado, r.subProy, r.detect, r.lider] },
  nc: { id: 'qa-nc', nombre: 'NCR / OBS / PNC', titulo: 'Hallazgos', icono: 'alerta', uno: 'hallazgo', cosa: 'hallazgos', fem: false, fecha: 'fhall', abiertos: 'Hallazgos abiertos', porMes: 'Hallazgos por mes', creadas: 'hallazgos',
    dims: ['proy', 'tipo', 'disc', 'ejec', 'ubic', 'loc'], cortes: [['tipo', 'Tipo'], ['est', 'Estado'], ['disc', 'Disciplina'], ['ejec', 'Ejecutor']], mini: ['codigo', 'tipo', 'disc', 'ejec', 'est', 'f'],
    b: r => [r.codigo, r.proy, r.ejec, r.ubic, r.loc, r.disc, r.tipo, r.estado, r.detect, r.detectH, r.lider] },
  do: { id: 'qa-do', nombre: 'Dossier', titulo: 'Dossieres', icono: 'doc', uno: 'dossier', cosa: 'dossieres', fem: false,
    dims: ['proy', 'ejec', 'ubic', 'loc', 'estatus'], cortes: [['estatus', 'Estatus'], ['proy', 'Proyecto'], ['ejec', 'Ejecutor / aliado'], ['ubic', 'Ubicación']], mini: ['loc', 'ejec', 'estatus', 'av', 'atr'],
    b: r => [r.proy, r.ejec, r.ubic, r.loc, r.estatus, r.lider, r.estOds] },
  st: { id: 'qa-st', nombre: 'Solicitudes técnicas', titulo: 'Solicitudes', icono: 'chat', uno: 'solicitud', cosa: 'solicitudes', fem: true, fecha: 'femit', abiertos: 'Solicitudes abiertas', porMes: 'Solicitudes por mes', creadas: 'solicitudes',
    dims: ['proy', 'tipo', 'disc', 'ejec', 'loc'], cortes: [['tipo', 'Tipo'], ['est', 'Estado'], ['disc', 'Disciplina'], ['ejec', 'Ejecutor']], mini: ['codigo', 'tipo', 'disc', 'ejec', 'est', 'f'],
    b: r => [r.codigo, r.proy, r.ejec, r.loc, r.desc, r.disc, r.tipo, r.estado] },
};
// Filtros de cada barra: [campo, nombre, oculto]. Los ocultos solo se ponen con un clic en su gráfica.
const FIL = {
  as: [['proy', 'Proyecto'], ['disc', 'Disciplina'], ['ejec', 'Ejecutor'], ['ubic', 'Ubicación'], ['est', 'Estado'], ['tipo', 'Tipo de visita', 1], ['tramo', 'Antigüedad', 1], ['mes', 'Mes de la visita', 1]],
  nc: [['proy', 'Proyecto'], ['disc', 'Disciplina'], ['tipo', 'Tipo de hallazgo'], ['ejec', 'Ejecutor'], ['ubic', 'Ubicación'], ['est', 'Estado'], ['mes', 'Mes del hallazgo', 1]],
  do: [['proy', 'Proyecto'], ['ejec', 'Ejecutor / aliado'], ['ubic', 'Ubicación'], ['estatus', 'Estatus']],
  st: [['proy', 'Proyecto'], ['disc', 'Disciplina'], ['tipo', 'Tipo'], ['ejec', 'Ejecutor'], ['loc', 'Localización'], ['est', 'Estado'], ['mes', 'Mes de emisión', 1]],
};
const CHIPS = { as: [{ k: 'hall', t: 'Con hallazgo', test: r => r.hay }], st: [{ k: 'dc', t: 'DDR + CR', test: r => r.tipo === 'DDR' || r.tipo === 'CR' }] };
const estNom = (s, v) => v === 'abierto' ? (SEC[s].fem ? 'Abierta' : 'Abierto') : v === 'cerrado' ? (SEC[s].fem ? 'Cerrada' : 'Cerrado') : v;
const rotulo = (s, k) => k === 'est' ? v => estNom(s, v) : k === 'estatus' ? v => ROT_DO[v] || frase(v) : k === 'mes' ? mesCorto : v => v;
const ordenDe = k => k === 'tramo' ? TRAMOS : k === 'estatus' ? EST_DO : k === 'est' ? ['abierto', 'cerrado'] : null;
// Cómo se apila cada barra: [clase de la barra, clase de la muestra, nombre] y la parte de cada registro.
const ESQ = {
  as: { partes: [['', 'on', 'Cerradas'], ['acento', 'acento', 'Abiertas']], de: r => r.ab ? 1 : 0 },
  nc: { partes: [...TIPOS.nc.map((t, i) => [...TONOS[i], t]), ['claro', 'resto', 'Otros', 1]], de: r => r.pt },
  do: { partes: [['', 'on', 'Avalados'], ['suave', 'pend', 'En tiempo'], ['gris', 'gris', 'Moderados'], ['acento', 'acento', 'Críticos'], ['claro', 'resto', 'Otros', 1]], de: r => r.pe },
  st: { partes: [...TIPOS.st.map((t, i) => [...TONOS[i], t]), ['claro', 'resto', 'Otros', 1]], de: r => r.pt },
};
const leyenda = esq => esq.partes.filter(p => !p[3]).map(p => mu(p[1], p[2])).join('');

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
      } else {
        const e = String(r.estado || '').toUpperCase();
        r.ab = e.includes('ABIERT'); r.ce = !r.ab && e.includes('CERRAD'); r.est = r.ab ? 'abierto' : r.ce ? 'cerrado' : limpio(r.estado);
        r.f = r[S.fecha] || ''; r.fn = r.f ? +r.f.replace(/-/g, '') : null; r.mes = r.f.slice(0, 7);
        r.mc = r.ab ? '' : r.fcie && r.fcie.slice(0, 7) > r.mes ? r.fcie.slice(0, 7) : r.mes;   // mes en que dejó de estar abierto
        const d = r.ab && r.f && D.hoy ? diasEntre(r.f, D.hoy) : null;
        r.edad = d != null && d >= 0 ? d : null;
        if (TIPOS[s]) { const t = TIPOS[s].indexOf(r.tipo); r.pt = t < 0 ? TIPOS[s].length : t; }
      }
      if (s === 'as') {
        r.hay = ['SÍ', 'SI'].includes(String(r.hall || '').trim().toUpperCase());
        r.ti = r.edad == null ? -1 : r.edad <= 30 ? 0 : r.edad <= 60 ? 1 : r.edad <= 90 ? 2 : r.edad <= 180 ? 3 : 4; r.tramo = r.ti < 0 ? '' : TRAMOS[r.ti];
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
    return { ...x, i, k, secN: k ? SEC[k].nombre : String(x.sec || ''), m, _b: plano([x.sec, x.cambio, x.cod, x.antes, x.ahora, x.ejec, x.det].join(' ')) };
  });
  const ant = isoDe(P.corte_ant), act = isoDe(P.corte_act);
  return { ant, act, antT: ant ? fechaCorta(ant) : String(P.corte_ant || ''), actT: act ? fechaCorta(act) : String(P.corte_act || ''), antC: ant ? diaMes(ant) : 'Antes', actC: act ? diaMes(act) : 'Ahora',
    fuenteAnt: P.fuente_ant || '', fuenteAct: P.fuente_act || '', cambios,
    secs: P.secciones.map(x => { const k = K[x.key] || ''; return { k, nombre: k ? SEC[k].nombre : x.nombre, filas: x.filas || [], n: cambios.filter(y => y.k === k).length }; }) };
}

export const cabecera = c => `<span class="eti" data-tip="${h(c.D.meta.fuente || '')}">${ico('reloj')}Corte ${h(fechaCorta(c.D.hoy))}${c.D.hora ? ` · ${h(c.D.hora)}` : ''}</span><button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>`;

// --- Columnas -----------------------------------------------------------------------
const rid = (s, r) => `${s}:${r.i}`;
const enl = (s, r, t) => `<button class="enl-f" ${abre(rid(s, r))}>${h(t)}</button>`;
const insEst = (s, r) => r.ab ? `<span class="ins e-INDETERMINADA">${ico('reloj')}${estNom(s, 'abierto')}</span>` : r.ce ? `<span class="ins e-ELEGIBLE">${ico('ok')}${estNom(s, 'cerrado')}</span>` : `<span class="ins">${h(r.est)}</span>`;
const insDo = v => v === 'AVALADO' || v === 'FINALIZADO' ? `<span class="ins e-ELEGIBLE">${ico('ok')}${ROT_DO[v]}</span>` : v === 'CRITICO' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Crítico</span>`
  : v === 'EN TIEMPO' ? '<span class="ins"><i class="m-pend"></i>En tiempo</span>' : `<span class="ins">${h(ROT_DO[v] || frase(v))}</span>`;
const insTipo = r => `<span class="ins" data-tip="${h(NOM_TIPO[r.tipo] || '')}">${h(r.tipo)}</span>`;
const tonoAv = v => v >= 90 ? '' : v >= 50 ? 'suave' : 'acento';   // 90 % o más, de 50 a 90 %, menos de 50 %
const barraAv = r => `<span class="av"><span class="pista"><i class="${tonoAv(r.av)}" style="width:${Math.max(0, Math.min(100, r.av)).toFixed(1)}%"></i></span><b>${num(r.av)} %</b></span>`;
const dias = (r, abierto, cerrado) => r.dd == null ? '—' : `<b class="${r.ab ? 'mal' : ''}" data-tip="${r.ab ? abierto : cerrado}">${num(r.dd)}</b>`;
const T = (k, t, n) => ({ k, t, val: r => r['o_' + k], html: r => h(n ? corta(r[k], n) : r[k]) });
const Fe = (k, t) => ({ k, t, val: r => r[k], html: r => h(fechaCorta(r[k])) });
// El código lleva debajo el proyecto, y el ejecutor su ubicación: así la tabla cabe sin desplazarse a los lados.
const codigo = (s, sub = r => r.proy) => ({ k: 'codigo', t: 'Código', val: r => r.o_codigo, html: r => `${enl(s, r, r.codigo || 'Sin código')}<small class="bl">${h(sub(r))}</small>`, mini: r => `<b>${h(r.codigo || 'Sin código')}</b><small class="bl">${h(sub(r))}</small>` });
const ejecutor = (t, sub, n = 30) => ({ k: 'ejec', t, val: r => r.o_ejec, html: r => `${h(corta(r.ejec, n))}<small class="bl">${h(r[sub])}</small>` });
const estado = s => ({ k: 'est', t: 'Estado', val: r => r.ab ? 0 : 1, html: r => insEst(s, r) });
const fecha = t => ({ k: 'f', t, val: r => r.fn, html: r => h(fechaCorta(r.f)) });
const COLS = {
  as: [codigo('as', r => `${r.tipo} · ${r.proy}`), T('disc', 'Disc.'), ejecutor('Ejecutor', 'ubic'),
    { k: 'hall', t: 'Hallazgo', val: r => r.hay ? 0 : 1, html: r => r.hay ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Sí</span>` : 'No' }, estado('as'), fecha('Visita'),
    { k: 'aspecto', t: 'Aspecto', clase: 'ancha larga', html: r => h(corta(r.aspecto, 140)) }],
  nc: [codigo('nc'), { k: 'tipo', t: 'Tipo', val: r => r.pt, html: insTipo }, T('disc', 'Disc.'), ejecutor('Ejecutor', 'ubic', 28), estado('nc'), fecha('Hallazgo'), Fe('fcie', 'Cierre'),
    { k: 'dd', t: 'Días', n: 1, val: r => r.dd, html: r => dias(r, 'Días abierto hasta el corte', 'Días entre el hallazgo y el cierre') }],
  do: [{ k: 'loc', t: 'Locación', val: r => r.o_loc, html: r => `${enl('do', r, corta(r.loc, 32))}<small class="bl">${h(r.ubic)}</small>`, mini: r => `<b>${h(corta(r.loc, 32))}</b><small class="bl">${h(r.ubic)}</small>` },
    ejecutor('Ejecutor / aliado', 'proy'), { k: 'estatus', t: 'Estatus', val: r => r.pe, html: r => insDo(r.estatus) }, { k: 'av', t: 'Avance', val: r => r.av, html: barraAv },
    { k: 'atr', t: 'Atraso', n: 1, val: r => r.atr, html: r => `<b class="${r.atr > 0.5 ? 'mal' : ''}">${num(r.atr)} %</b>` }, Fe('fpdt', 'PDT'), { k: 'frevu', t: 'Última revisión', val: r => r.frevu, html: r => `${h(fechaCorta(r.frevu))}${r.frev1 ? `<small class="bl">primera ${h(fechaCorta(r.frev1))}</small>` : ''}` }, Fe('faval', 'Aval')],
  st: [codigo('st'), { k: 'tipo', t: 'Tipo', val: r => r.pt, html: insTipo }, T('disc', 'Disc.'), ejecutor('Ejecutor', 'loc', 28), estado('st'), { ...fecha('Emisión'), html: r => `${h(fechaCorta(r.f))}${r.fcie ? `<small class="bl">cierre ${h(fechaCorta(r.fcie))}</small>` : ''}` },
    { k: 'dd', t: 'Días', n: 1, val: r => r.dd, html: r => dias(r, 'Días abierta hasta el corte', 'Duración total, de la emisión al cierre') }, { k: 'desc', t: 'Descripción', clase: 'ancha larga', html: r => h(corta(r.desc, 110)) }],
};

// --- Filtro de una sección ------------------------------------------------------------
// La búsqueda se resuelve en una pasada y cada filtro puesto se prueba una vez por fila; F(...salvo) devuelve
// las filas sin los filtros nombrados (cada gráfica ignora el suyo, para que lo elegido se vea junto a lo demás).
function seccion(c, s) {
  const S = SEC[s];
  const d = { id: S.id, cosa: S.cosa, titulo: S.titulo, icono: 'lista', filas: c.D[s], por: 25, sinBarra: true, orden: S.fecha ? ['f', -1] : null, cols: COLS[s],
    filtros: FIL[s].map(([k, t, oculto]) => ({ k, t, oculto: !!oculto, test: (r, x) => r[k] === x, nombre: rotulo(s, k) })), chips: CHIPS[s] || [],
    busca: r => r._b, fila: r => `class="clic" ${abre(rid(s, r))}`, vacio: 'Sin registros' };
  const e = estadoTabla(c.v, d.id), todos = [...d.filtros, ...d.chips], vivos = todos.filter(x => e.f[x.k]);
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
const abiertos = rs => { let n = 0; for (const r of rs) if (r.ab) n++; return n; };

// Tarjeta con las barras de un campo, apiladas según el esquema de la sección. Un clic en una barra filtra por ese valor.
function campo(E, { k, titulo, icono, ancho = 'c6', rs = E.F(k), esq = ESQ[E.s], tope, extra = '' }) {
  const S = E.S, nombre = rotulo(E.s, k), todos = grupos(rs, k, esq.de, esq.partes.length), xs = tope ? todos.slice(0, tope) : todos;
  const cuerpo = !xs.length ? nada() : barras(xs.map(o => ({ etiqueta: nombre(o.k), partes: esq.partes.map((p, i) => ({ valor: o.p[i], tipo: p[0] })), valor: o.n,
    html: `<b>${num(o.n)}</b><small>${porc(o.n, rs.length)}</small>`, tip: `${nombre(o.k)} · ${plural(o.n, S.uno, S.cosa)} · ${esq.partes.map((p, i) => o.p[i] ? `${p[2]} ${num(o.p[i])}` : '').filter(Boolean).join(' · ')}`,
    sel: E.f[k] === o.k, attr: filtra(S.id, k, o.k) })), { max: xs[0].n * 1.05 });
  return tarjeta({ ancho, titulo, icono, extra: `${tope && todos.length > tope ? `<span class="eti">${tope} de ${num(todos.length)}</span>` : ''}${leyenda(esq)}${extra}`, cuerpo });
}

// Registros creados cada mes: en negro los que ya se cerraron y en naranja los que siguen abiertos. Un clic filtra el mes.
function porMes(c, E) {
  const S = E.S, g = new Map(), fin0 = c.D.hoy.slice(0, 7);
  let ini = '', fin = fin0;
  for (const r of E.F('mes')) { if (!r.mes) continue; let o = g.get(r.mes); if (!o) g.set(r.mes, o = [0, 0]); o[r.ab ? 1 : 0]++; if (!ini || r.mes < ini) ini = r.mes; if (r.mes > fin) fin = r.mes; }
  const ms = [];
  for (let m = ini; m && m <= fin; m = sigMes(m)) ms.push(m);
  const ran = c.e['ran_' + E.s] || '24', vistos = ran === 'todo' ? ms : ms.slice(-ran), n = vistos.length;
  const rot = m => n <= 14 ? mesCorto(m).split(' ')[0] : m.slice(5) === '01' ? m.slice(0, 4) : n <= 30 && ['04', '07', '10'].includes(m.slice(5)) ? mesCorto(m).split(' ')[0] : '';
  const items = vistos.map(m => { const [ce, ab] = g.get(m) || [0, 0]; return { m, ce, ab, etiqueta: rot(m), tip: `${mesCorto(m)} · ${num(ce + ab)} ${S.creadas} · ${num(ce)} ya cerrad${S.fem ? 'a' : 'o'}s · ${num(ab)} abiert${S.fem ? 'a' : 'o'}s` }; });
  const mayor = Math.max(1, ...items.map(i => i.ce + i.ab)), paso = pasoDe(mayor), tope = Math.ceil(mayor / paso) * paso, ticks = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso).reverse();
  const cuerpo = !n ? nada() : `<div class="gc gmes${n > 30 ? ' denso' : ''}"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${num(t)}</span>`).join('')}</div>
    <div class="gc-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      ${items.map((i, j) => `<div class="gc-c${E.f.mes === i.m ? ' sel' : ''}" data-tip="${h(i.tip)}" ${filtra(S.id, 'mes', i.m)} ${boton}><div class="gc-b">${i.ce + i.ab ? `<div style="height:${(100 * (i.ce + i.ab) / tope).toFixed(2)}%;animation-delay:${j * 12}ms">${i.ab ? `<i class="acento" style="flex:${i.ab}"></i>` : ''}${i.ce ? `<i style="flex:${i.ce}"></i>` : ''}</div>` : ''}</div><span>${h(i.etiqueta)}</span></div>`).join('')}
    </div></div>`;
  return tarjeta({ ancho: 'c8', titulo: S.porMes, icono: 'barras', extra: `${mu('on', `Ya cerrad${S.fem ? 'a' : 'o'}s ${num(items.reduce((t, i) => t + i.ce, 0))}`)}${mu('acento', `Abiert${S.fem ? 'a' : 'o'}s ${num(items.reduce((t, i) => t + i.ab, 0))}`)}${selector('ran_' + E.s, ran, [['12', '12 meses'], ['24', '24 meses'], ['todo', 'Todo']])}`, cuerpo });
}

// Cuántos quedaban abiertos al final de cada mes, hasta el mes del corte.
function saldo(rs, fin) {
  const nace = new Map(), cierra = new Map(), v = [];
  let ini = '', t = 0;
  for (const r of rs) { if (!r.mes) continue; nace.set(r.mes, (nace.get(r.mes) || 0) + 1); if (!r.ab) cierra.set(r.mc, (cierra.get(r.mc) || 0) + 1); if (!ini || r.mes < ini) ini = r.mes; }
  for (let m = ini; m && m <= fin; m = sigMes(m)) { t += (nace.get(m) || 0) - (cierra.get(m) || 0); v.push(t); }
  return v.length > 1 ? v : [0, v[0] || 0];
}
// Pieza negra de las secciones con estado: lo que sigue abierto. Un clic deja solo lo abierto.
function heroAbiertos(c, E) {
  const S = E.S, fe = E.F('est'), ab = abiertos(fe), n = fe.length, masVieja = fe.reduce((m, r) => r.ab && r.edad > m ? r.edad : m, 0);
  return `<section class="hero c5${E.f.est === 'abierto' ? ' sel' : ''}" ${filtra(S.id, 'est', 'abierto')} ${boton} data-tip="La línea es lo que quedaba abierto al final de cada mes"><header><span class="hero-ic">${ico(S.icono)}</span><div><span class="eti">${S.abiertos}</span></div>
    <span class="hero-i"><span class="ins">${porc(n - ab, n, 1)} cerrado</span>${ab ? `<span class="ins" data-tip="Días que lleva abiert${S.fem ? 'a' : 'o'} ${S.fem ? 'la' : 'el'} más antigu${S.fem ? 'a' : 'o'}, al corte">hasta ${plural(masVieja, 'día', 'días')}</span>` : ''}</span></header>
    <p class="xl">${num(ab)}<small class="suf">de ${plural(n, S.uno, S.cosa)}</small></p>
    ${chispa(saldo(fe, c.D.hoy.slice(0, 7)))}
  </section>`;
}
function cifraCerradas(E) {
  const S = E.S, fe = E.F('est'), ab = abiertos(fe), ce = fe.length - ab, g = S.fem ? 'a' : 'o';
  return cifra({ titulo: `Cerrad${g}s`, icono: 'visto', valor: fe.length ? num(100 * ce / fe.length, 1) : '—', sufijo: '%', sel: E.f.est === 'cerrado', attr: filtra(S.id, 'est', 'cerrado'),
    grafico: partida([{ valor: ce, clase: 'on', tip: `Cerrad${g}s: ${num(ce)}` }, { valor: ab, clase: 'acento', tip: `Abiert${g}s: ${num(ab)}` }]), pie: `${mu('on', `Cerrad${g}s ${num(ce)}`)}${mu('acento', `Abiert${g}s ${num(ab)}`)}` });
}
// Una cifra por tipo: cuántos hay, qué parte del total y cuántos siguen abiertos. Un clic filtra el tipo.
function cifraTipo(E, rs, t, attr, sel) {
  const S = E.S, de = rs.filter(Array.isArray(t) ? r => t.includes(r.tipo) : r => r.tipo === t), ab = abiertos(de), nombre = Array.isArray(t) ? t.join(' + ') : t;
  return cifra({ titulo: nombre, icono: 'doc', valor: num(de.length), sufijo: `de ${num(rs.length)}`, sel, attr, tip: Array.isArray(t) ? t.map(x => NOM_TIPO[x]).join(' y ') : NOM_TIPO[t],
    grafico: partida([{ valor: de.length - ab, clase: 'on', tip: `Cerrad${S.fem ? 'a' : 'o'}s: ${num(de.length - ab)}` }, { valor: ab, clase: 'acento', tip: `Abiert${S.fem ? 'a' : 'o'}s: ${num(ab)}` }, { valor: de.length ? 0 : 1, clase: 'resto', tip: '' }]),
    pie: `<span>${porc(de.length, rs.length, 1)} del total</span><span><b>${porc(de.length - ab, de.length)}</b> cerrado</span>` });
}
// Lista corta de lo que más espera: cada renglón abre su ficha.
const cola = (titulo, icono, rs, linea, vacio) => `<section class="card kpi dos-c riesgo"><span class="eti">${ico(icono)}${titulo}</span>${rs.length
  ? `<ul>${rs.slice(0, 3).map(linea).join('')}</ul>${rs.length > 3 ? `<p class="pie"><span>y ${num(rs.length - 3)} más</span></p>` : ''}` : `<p class="nada-g corta">${vacio}</p>`}</section>`;
const masAntiguos = (E, titulo) => cola(titulo, 'reloj', E.x.filter(r => r.ab && r.edad != null).sort((a, b) => b.edad - a.edad),
  r => `<li ${abre(rid(E.s, r))} ${boton}><b>${h(r.codigo || 'Sin código')}</b><span>${h(r.ejec)}<small>${h(r.tipo)} · ${h(r.disc)}</small></span><em>${num(r.edad)} d</em></li>`, 'Nada abierto con este filtro');

// --- Pestañas -----------------------------------------------------------------------
function aspectos(c, E) {
  const { S, F, f, x } = E, T_ = S.id, fh = F('hall'), ft = F('tramo'), tr = [0, 0, 0, 0, 0], porAnio = new Map(), modo = c.e.eje === 'ab' ? 'ab' : 'todos';
  let hay = 0, hayAb = 0, abT = 0, vieja = 0;
  for (const r of fh) if (r.hay) { hay++; if (r.ab) hayAb++; }
  for (const r of ft) if (r.ab) { abT++; if (r.ti >= 0) { tr[r.ti]++; if (r.edad > vieja) vieja = r.edad; } }
  for (const r of x) { const a = r.f.slice(0, 4) || 'Sin fecha'; porAnio.set(a, (porAnio.get(a) || 0) + 1); }
  const anios = [...porAnio.keys()].sort(), gd = grupos(x, 'disc', () => 0, 1).filter(o => o.k !== SIN), ge = grupos(x, 'ejec', () => 0, 1).filter(o => o.k !== SIN);
  const primeros = g => g.length ? `<span>${h(corta(empatados(g.filter(o => o.n === g[0].n).map(o => o.k)), 34))} <b>${num(g[0].n)}</b></span>` : '';
  return `${heroAbiertos(c, E)}
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Aspectos', icono: 'lista', valor: num(x.length), attr: abre('as', 'desglose'), grafico: minicols(anios.map(a => ({ valor: porAnio.get(a), tip: `${a}: ${num(porAnio.get(a))} ${S.cosa}` }))), pie: anios.length ? `<span>${h(anios[0])}</span><span>${h(anios[anios.length - 1])}</span>` : '' })}
      ${cifraCerradas(E)}
      ${cifra({ titulo: 'Con hallazgo', icono: 'alerta', valor: num(hay), sufijo: `de ${num(fh.length)}`, sel: !!f.hall, attr: `data-a="tch" data-t="${T_}" data-k="hall"`,
        grafico: partida([{ valor: hay, clase: 'acento', tip: `Con hallazgo: ${num(hay)}` }, { valor: fh.length - hay, clase: 'gris', tip: `Sin hallazgo: ${num(fh.length - hay)}` }]), pie: `<span>${porc(hay, fh.length, 1)} del total</span><span><b>${num(hayAb)}</b> ${hayAb === 1 ? 'abierto' : 'abiertos'}</span>` })}
      ${cifra({ titulo: 'Más de 180 días abiertas', icono: 'reloj', valor: num(tr[4]), sufijo: `de ${num(abT)}`, sel: f.tramo === TRAMOS[4], attr: filtra(T_, 'tramo', TRAMOS[4]), tip: `Días desde la visita hasta el corte del ${fechaCorta(c.D.hoy)}`,
        grafico: minicols(TRAMOS.map((k, i) => ({ valor: tr[i], tipo: i === 4 ? 'acento' : '', tip: `${k}: ${num(tr[i])}` }))), pie: abT ? `<span>la más antigua <b>${num(vieja)} días</b></span>` : '' })}
      ${cifra({ titulo: 'Disciplinas', icono: 'resumen', valor: num(gd.length), attr: abre('as', 'desglose'), grafico: minicols(gd.map(o => ({ valor: o.n, tip: `${o.k}: ${num(o.n)}` }))), pie: primeros(gd) })}
      ${cifra({ titulo: 'Ejecutores', icono: 'equipo', valor: num(ge.length), attr: abre('as', 'desglose'), grafico: minicols(ge.slice(0, 24).map(o => ({ valor: o.n, tip: `${o.k}: ${num(o.n)}` }))), pie: primeros(ge) })}
    </div>
    ${porMes(c, E)}
    ${tarjeta({ ancho: 'c4', titulo: 'Antigüedad de abiertas', icono: 'reloj', extra: `<span class="eti" data-tip="Días desde la visita hasta la fecha de corte de los datos">al ${h(fechaCorta(c.D.hoy))}</span>`,
      cuerpo: abT ? barras(TRAMOS.map((k, i) => ({ etiqueta: k, valor: tr[i], cero: true, tipo: i === 4 ? 'acento' : '', html: `<b>${num(tr[i])}</b><small>${porc(tr[i], abT)}</small>`, tip: `${k}: ${num(tr[i])} de ${num(abT)} abiertas`, sel: f.tramo === k, attr: filtra(T_, 'tramo', k) }))) : nada('No hay aspectos abiertos con este filtro') })}
    ${campo(E, { k: 'disc', titulo: 'Disciplinas', icono: 'resumen' })}
    ${campo(E, { k: 'tipo', titulo: 'Tipo de visita', icono: 'ojo' })}
    ${campo(E, { k: 'ejec', titulo: 'Ejecutores', icono: 'equipo', tope: 15, rs: modo === 'ab' ? F('ejec').filter(r => r.ab) : F('ejec'), extra: selector('eje', modo, [['todos', 'Todas'], ['ab', 'Solo abiertas']]) })}
    ${campo(E, { k: 'ubic', titulo: 'Ubicaciones', icono: 'ruta', tope: 12 })}`;
}

function hallazgos(c, E) {
  const { S, F, f } = E, ft = F('tipo');
  return `${heroAbiertos(c, E)}
    <div class="c7 mosaico">
      ${TIPOS.nc.map(t => cifraTipo(E, ft, t, filtra(S.id, 'tipo', t), f.tipo === t)).join('')}
      ${cifraCerradas(E)}
      ${masAntiguos(E, 'Abiertos más antiguos')}
    </div>
    ${porMes(c, E)}
    ${campo(E, { k: 'disc', titulo: 'Disciplinas', icono: 'resumen', ancho: 'c4' })}
    ${campo(E, { k: 'ejec', titulo: 'Ejecutores', icono: 'equipo', ancho: 'c7', tope: 15 })}
    <div class="col c5">${campo(E, { k: 'proy', titulo: 'Proyectos', icono: 'caja', ancho: '' })}${campo(E, { k: 'ubic', titulo: 'Ubicaciones', icono: 'ruta', ancho: '' })}</div>`;
}

function dossieres(c, E) {
  const { S, F, f, x } = E, fe = F('estatus'), p = [0, 0, 0, 0, 0], n = x.length, fp = F('proy'), porProy = new Map(), tramos = new Array(11).fill(0);
  let av = 0, obra = 0, atr = 0;
  for (const r of fe) p[r.pe]++;
  for (const r of x) { av += r.av; obra += r.obra; atr += r.atr; tramos[Math.max(0, Math.min(10, Math.floor(r.av / 10)))]++; }
  for (const r of fp) { const o = porProy.get(r.proy) || porProy.set(r.proy, { k: r.proy, n: 0, t: 0 }).get(r.proy); o.n++; o.t += r.av; }
  const proys = [...porProy.values()].map(o => ({ ...o, m: o.t / o.n })).sort((a, b) => b.m - a.m || orden.compare(a.k, b.k));
  const est = (i, k, titulo, icono, clase) => cifra({ titulo, icono, valor: num(p[i]), sufijo: `de ${num(fe.length)}`, sel: f.estatus === k, attr: filtra(S.id, 'estatus', k),
    grafico: partida([{ valor: p[i], clase, tip: `${titulo}: ${num(p[i])}` }, { valor: fe.length - p[i], clase: 'resto', tip: `Los demás: ${num(fe.length - p[i])}` }]), pie: `<span>${porc(p[i], fe.length, 1)} del total</span>` });
  return `<section class="hero c5" ${abre('do', 'desglose')} ${boton}><header><span class="hero-ic">${ico(S.icono)}</span><div><span class="eti">Avance promedio</span></div><span class="hero-i"><span class="ins">${plural(n, S.uno, S.cosa)}</span></span></header>
      <p class="xl">${n ? num(av / n, 1) : '—'}<small class="suf">%</small></p>
      ${minicols(tramos.map((v, i) => ({ valor: v, tipo: i < 5 ? 'acento' : i < 9 ? 'pend' : '', tip: `${i === 10 ? 'Avance del 100 %' : `Avance del ${i * 10} al ${i * 10 + 9} %`}: ${plural(v, S.uno, S.cosa)}` })))}
      <p class="eje-h"><span>0 %</span><span>50 %</span><span>100 %</span></p>
      <div class="trio"><div><span class="eti">Avance de obra</span><b class="dato">${n ? `${num(obra / n, 1)} %` : '—'}</b></div><div><span class="eti">Atraso medio</span><b class="dato">${n ? `${num(atr / n, 1)} %` : '—'}</b></div><div><span class="eti">Sin avalar</span><b class="dato">${num(x.reduce((t, r) => t + (r.aval ? 0 : 1), 0))}</b></div></div>
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Avalados', icono: 'visto', valor: fe.length ? num(100 * p[0] / fe.length, 1) : '—', sufijo: '%', sel: f.estatus === 'AVALADO', attr: filtra(S.id, 'estatus', 'AVALADO'), tip: 'Avalados o finalizados',
        grafico: partida(ESQ.do.partes.map((q, i) => ({ valor: p[i], clase: q[1], tip: `${q[2]}: ${num(p[i])}` }))), pie: `<span><b>${num(p[0])}</b> de ${num(fe.length)}</span>` })}
      ${est(1, 'EN TIEMPO', 'En tiempo', 'reloj', 'pend')}
      ${est(2, 'MODERADO', 'Moderados', 'info', 'gris')}
      ${est(3, 'CRITICO', 'Críticos', 'alerta', 'acento')}
      ${cola('Críticos con más atraso', 'alerta', x.filter(r => r.pe === 3).sort((a, b) => b.atr - a.atr), r => `<li ${abre(rid('do', r))} ${boton}><b>${h(corta(r.loc, 30))}</b><span>${h(r.ejec)}<small>avance ${num(r.av)} %</small></span><em>${num(r.atr)} %</em></li>`, 'Ningún crítico con este filtro')}
    </div>
    ${campo(E, { k: 'ejec', titulo: 'Ejecutores y aliados', icono: 'equipo', ancho: 'c7', tope: 15 })}
    <div class="col c5">${tarjeta({ ancho: '', titulo: 'Avance por proyecto', icono: 'caja', extra: `${mu('on', '90 % o más')}${mu('pend', '50 a 90 %')}${mu('acento', 'Menos de 50 %')}`,
      cuerpo: proys.length ? barras(proys.map(o => ({ etiqueta: o.k, valor: o.m, cero: true, tipo: tonoAv(o.m), html: `<b>${num(o.m, 1)} %</b><small>${plural(o.n, S.uno, S.cosa)}</small>`, tip: `${o.k} · avance promedio ${num(o.m, 1)} % · ${plural(o.n, S.uno, S.cosa)}`, sel: f.proy === o.k, attr: filtra(S.id, 'proy', o.k) })), { max: 100, ticks: [0, 50, 100], fmt: t => `${t} %` }) : nada() })}
      ${campo(E, { k: 'ubic', titulo: 'Ubicaciones', icono: 'ruta', ancho: '' })}</div>`;
}

function solicitudes(c, E) {
  const { S, F, f } = E, ft = F('tipo', 'dc'), ciclo = new Map(), lugar = k => { const i = TIPOS.st.indexOf(k); return i < 0 ? 99 : i; };
  // Días promedio por etapa: solo valores entre 0 y 730 días.
  for (const r of ft) { const o = ciclo.get(r.tipo) || ciclo.set(r.tipo, { k: r.tipo, n: 0, s: [0, 0, 0], c: [0, 0, 0] }).get(r.tipo); o.n++; ETAPAS.forEach(([k], i) => { const v = r[k]; if (typeof v === 'number' && v >= 0 && v <= 730) { o.s[i] += v; o.c[i]++; } }); }
  const cs = [...ciclo.values()].map(o => ({ ...o, m: o.s.map((t, i) => o.c[i] ? t / o.c[i] : 0) })).map(o => ({ ...o, t: o.m[0] + o.m[1] + o.m[2] })).sort((a, b) => lugar(a.k) - lugar(b.k));
  return `${heroAbiertos(c, E)}
    <div class="c7 mosaico">
      ${cifraCerradas(E)}
      ${cifraTipo(E, ft, 'TQ', filtra(S.id, 'tipo', 'TQ'), f.tipo === 'TQ')}
      ${cifraTipo(E, ft, ['DDR', 'CR'], `data-a="tch" data-t="${S.id}" data-k="dc"`, !!f.dc)}
      ${cifraTipo(E, ft, 'MoC', filtra(S.id, 'tipo', 'MoC'), f.tipo === 'MoC')}
      ${masAntiguos(E, 'Abiertas más antiguas')}
    </div>
    ${porMes(c, E)}
    ${tarjeta({ ancho: 'c4', titulo: 'Tiempo de ciclo', icono: 'reloj', extra: `<span class="eti" data-tip="Promedio de cada etapa. No cuentan los valores negativos ni los de más de 730 días.">días promedio</span>`,
      cuerpo: cs.length ? `${barras(cs.map(o => ({ etiqueta: o.k, sub: num(o.n), partes: o.m.map((v, i) => ({ valor: v, tipo: TONOS[i][0] })), valor: o.t, html: `<b>${num(o.t, 1)} d</b>`,
        tip: `${o.k} · ${plural(o.n, S.uno, S.cosa)} · ${ETAPAS.map(([, t], i) => `${t} ${num(o.m[i], 1)} d`).join(' · ')}`, sel: f.tipo === o.k, attr: filtra(S.id, 'tipo', o.k) })), { max: Math.max(1, ...cs.map(o => o.t)) * 1.1 })}
        <p class="fichas ley-q">${ETAPAS.map(([, t], i) => mu(TONOS[i][1], t)).join('')}</p>` : nada() })}
    ${campo(E, { k: 'ejec', titulo: 'Ejecutores', icono: 'equipo', ancho: 'c7', tope: 15 })}
    <div class="col c5">${campo(E, { k: 'disc', titulo: 'Disciplinas', icono: 'resumen', ancho: '' })}${campo(E, { k: 'proy', titulo: 'Proyectos', icono: 'caja', ancho: '' })}</div>`;
}
const VISTAS = { as: aspectos, nc: hallazgos, do: dossieres, st: solicitudes };
const totales = E => {
  const x = E.x, S = E.S;
  if (E.s === 'do') return `<span class="eti">${plural(x.length, S.uno, S.cosa)} · avance promedio ${x.length ? num(x.reduce((t, r) => t + r.av, 0) / x.length, 1) : '—'} %</span>`;
  const ab = abiertos(x), g = S.fem ? 'a' : 'o';
  return `<span class="eti">${plural(ab, `abiert${g}`, `abiert${g}s`)} · ${plural(x.length - ab, `cerrad${g}`, `cerrad${g}s`)}${E.s === 'as' ? ` · ${num(x.reduce((t, r) => t + (r.hay ? 1 : 0), 0))} con hallazgo` : ''}</span>`;
};

// Resumen: pulso de las cuatro secciones (sin filtros) y lo que cambió frente al corte anterior.
const insValor = v => { const t = String(v || '').toUpperCase(); return !v || v === '—' ? '—' : /ABIERT|CRITICO/.test(t) ? `<span class="ins e-INDETERMINADA">${h(ROT_DO[t] || frase(v))}</span>` : /CERRAD|AVALADO|FINALIZADO/.test(t) ? `<span class="ins e-ELEGIBLE">${h(ROT_DO[t] || frase(v))}</span>` : `<span class="ins">${h(ROT_DO[t] || frase(v))}</span>`; };
const insCambio = v => v === 'Nuevo' ? '<span class="ins min"><i></i>Nuevo</span>' : v === 'Cerrado' ? `<span class="ins e-ELEGIBLE">${ico('ok')}Cerrado</span>` : v === 'Reabierto' ? `<span class="ins e-INDETERMINADA">${ico('reinicio')}Reabierto</span>` : v === 'Retirado' ? '<span class="ins e-DUPLICADA">Retirado</span>' : `<span class="ins">${h(v)}</span>`;
function defCambios(c) {
  const P = c.D.prev, n = (k, v) => P.cambios.filter(x => x[k] === v).length;
  return { id: 'qa-cam', cosa: 'cambios', titulo: 'Cambios registro a registro', icono: 'reinicio', filas: P.cambios, por: 25,
    cols: [{ k: 'sec', t: 'Sección', val: x => CLAVES.indexOf(x.k), html: x => h(x.secN) }, { k: 'cambio', t: 'Cambio', val: x => x.cambio, html: x => insCambio(x.cambio) },
      { k: 'cod', t: 'Código', val: x => x.cod, html: x => x.m.length ? `<button class="enl-f" ${abre(x.i, 'cambio')}>${h(x.cod)}</button>` : `<b>${h(x.cod)}</b>` },
      { k: 'antes', t: 'Antes', val: x => x.antes, html: x => insValor(x.antes) }, { k: 'ahora', t: 'Ahora', val: x => x.ahora, html: x => insValor(x.ahora) },
      { k: 'ejec', t: 'Ejecutor', val: x => x.ejec, html: x => h(x.ejec || '—') }, { k: 'det', t: 'Ubicación o detalle', clase: 'ancha', html: x => h(corta(x.det, 120) || '—') }],
    filtros: [{ k: 'sec', t: 'Sección', ops: P.secs.filter(s => s.k).map(s => [s.k, `${s.nombre} · ${s.n}`]), test: (x, v) => x.k === v, nombre: v => (SEC[v] || {}).nombre || v },
      { k: 'cambio', t: 'Cambio', ops: [...new Set(P.cambios.map(x => x.cambio))].sort(orden.compare).map(v => [v, `${v} · ${n('cambio', v)}`]), test: (x, v) => x.cambio === v, nombre: v => v }],
    busca: x => x._b, fila: x => x.m.length ? `class="clic" ${abre(x.i, 'cambio')}` : '', vacio: 'Sin cambios de registros entre los dos cortes' };
}
function resumen(c) {
  const D = c.D, p = D.pulso, P = D.prev, g = s => SEC[s].fem ? 'a' : 'o';
  const pulso = (s, extra) => cifra({ titulo: SEC[s].nombre, icono: SEC[s].icono, valor: num(p[s].n), sufijo: `${porc(p[s].n - p[s].ab, p[s].n, 1)} cerrado`, attr: pon('tab', s),
    grafico: partida([{ valor: p[s].n - p[s].ab, clase: 'on', tip: `Cerrad${g(s)}s: ${num(p[s].n - p[s].ab)}` }, { valor: p[s].ab, clase: 'acento', tip: `Abiert${g(s)}s: ${num(p[s].ab)}` }]),
    pie: `${mu('acento', `${num(p[s].ab)} abiert${g(s)}s`)}<span>${extra}</span>` });
  const fila = ([t, a, b, inv]) => { const dif = (Number(b) || 0) - (Number(a) || 0), bueno = inv ? dif < 0 : dif > 0;
    return `<tr><th>${h(t)}</th><td class="n">${num(a)}</td><td class="n"><b>${num(b)}</b></td><td class="n">${dif ? `<span class="ins ${bueno ? 'e-ELEGIBLE' : 'e-INDETERMINADA'}" data-tip="${bueno ? 'Cambio favorable' : 'Cambio desfavorable'}">${dif > 0 ? '+' : '−'}${num(Math.abs(dif))}</span>` : '<span class="eti">=</span>'}</td></tr>`; };
  const fc = P ? estadoTabla(c.v, 'qa-cam').f : {};
  return `<div class="c12 mosaico cuatro">
      ${pulso('as', `<b>${num(p.as.hay)}</b> con hallazgo`)}
      ${pulso('nc', `<b>${num(p.nc.ncr)}</b> NCR`)}
      ${cifra({ titulo: SEC.do.nombre, icono: SEC.do.icono, valor: num(p.do.n), sufijo: `avance ${num(p.do.av)} %`, attr: pon('tab', 'do'), grafico: partida(ESQ.do.partes.map((q, i) => ({ valor: p.do.p[i], clase: q[1], tip: `${q[2]}: ${num(p.do.p[i])}` }))),
        pie: `${mu('acento', `${num(p.do.p[3])} críticos`)}<span><b>${num(p.do.p[2])}</b> moderados</span>` })}
      ${pulso('st', `<b>${num(p.st.tq)}</b> TQ`)}
    </div>
    ${!P ? '' : `${tarjeta({ ancho: 'c12', titulo: `Corte del ${P.actT} frente al del ${P.antT}`, icono: 'tabla', extra: `<span class="eti" data-tip="${h(`Anterior: ${P.fuenteAnt} · Actual: ${P.fuenteAct}`)}">${ico('doc')}${h(corta(P.fuenteAct, 46))}</span>`,
      cuerpo: `<div class="cortes">${P.secs.map(s => `<div><h3>${h(s.nombre)}${s.k ? `<button class="chip" aria-pressed="${fc.sec === s.k}" ${filtra('qa-cam', 'sec', s.k)}>${plural(s.n, 'cambio', 'cambios')}</button>` : ''}</h3>
        <table class="tabla"><thead><tr><th>Indicador</th><th class="n">${h(P.antC)}</th><th class="n">${h(P.actC)}</th><th class="n">Variación</th></tr></thead><tbody>${s.filas.map(fila).join('')}</tbody></table></div>`).join('')}</div>` })}
    ${tarjetaTabla(c.v, defCambios(c))}`}`;
}

export function vista(c) {
  const D = c.D, tab = CLAVES.includes(c.e.tab) ? c.e.tab : 'res';
  const tabs = pestanas('tab', tab, [['res', 'Resumen', D.prev ? num(D.prev.cambios.length) : null], ...CLAVES.map(s => [s, SEC[s].nombre, num(D[s].length)])]);
  if (tab === 'res') return `${tabs}<div class="bento">${resumen(c)}</div>`;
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
  const cols = SEC[s].mini.map(k => COLS[s].find(x => x.k === k)), por = 25, pags = Math.max(1, Math.ceil(rs.length / por)), pag = Math.max(0, Math.min(+p || 0, pags - 1)), ver = rs.slice(pag * por, pag * por + por);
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
  if (s === 'as') return [...base, ['Con hallazgo', n(r => r.hay)], ['Disciplinas', num(distintos(rs, 'disc'))], ['Ejecutores', num(distintos(rs, 'ejec'))]];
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
    ${datos([['Tipo de visita', v(r.tipo)], ['Disciplina', v(r.disc)], ['Ejecutor', v(r.ejec)], ['Ubicación', v(r.ubic)], ['Locación o clúster', v(r.loc)], ['Subproyecto', v(r.subProy)], ['Detectado por', v(r.detect)], ['Asignado a', v(r.asign)], ['Líder', v(r.lider)],
      ['Contiene hallazgo', r.hay ? 'Sí' : 'No'], ['Visita', fe(r.fvis)], ['Compromiso', fe(r.fcom)], ['Cierre', fe(r.fcie)], abierta, ['Días a fecha', r.dias == null ? '' : num(r.dias)], ['Duración de la gestión', dd(r.dur)], ['ODS', v(r.ods)], ['Proyecto', v(r.proy)], ['Código', v(r.codigo)]])}
    ${texto('Aspecto', r.aspecto)}` });
  if (s === 'nc') return ventana({ titulo: r.codigo || 'Sin código', sub: `${S.nombre} · ${r.proy} · ${r.ejec}`, insignias: `${insEst(s, r)}${insTipo(r)}`, cuerpo: `${volver}
    ${datos([['Tipo', v(NOM_TIPO[r.tipo] ? `${r.tipo} · ${NOM_TIPO[r.tipo]}` : r.tipo)], ['Disciplina', v(r.disc)], ['Ejecutor', v(r.ejec)], ['Ubicación', v(r.ubic)], ['Locación o clúster', v(r.loc)], ['Detectado por', v(r.detect)], ['Asignado a', v(r.asign)], ['Líder', v(r.lider)],
      ['Hallazgo', fe(r.fhall)], ['Compromiso', fe(r.fcom)], ['Cierre', fe(r.fcie)], abierta, ['Duración de la gestión', r.ab ? '' : dd(r.dd)], ['ODS', v(r.ods)], ['Proyecto', v(r.proy)], ['Código', v(r.codigo)]])}
    ${texto('Detectado en', r.detectH)}` });
  if (s === 'do') return ventana({ titulo: r.loc, sub: `${S.nombre} · ${r.proy} · ${r.ejec}`, insignias: insDo(r.estatus), cuerpo: `${volver}
    ${datos([['Avance', barraAv(r)], ['Atraso', pc(r.atr)], ['Avance de obra', pc(r.obra)], ['Proyecto', v(r.proy)], ['Ejecutor o aliado', v(r.ejec)], ['Ubicación', v(r.ubic)], ['Locación o clúster', v(r.loc)], ['Año', v(r.anio)], ['Requerido', v(r.req)],
      ['PDT del dossier', fe(r.fpdt)], ['Primera revisión', fe(r.frev1)], ['Última revisión', fe(r.frevu)], ['Aval', fe(r.faval)], ['Terminación contractual', fe(r.termCtr)], ['Estado de la ODS', v(frase(r.estOds))], ['Líder', v(r.lider)], ['ODS', v(r.ods)], ['Duración de la gestión', dd(r.dur)]])}` });
  return ventana({ titulo: r.codigo || 'Sin código', sub: `${S.nombre} · ${r.proy} · ${r.ejec}`, insignias: `${insEst(s, r)}${insTipo(r)}`, cuerpo: `${volver}
    ${datos([['Tipo', v(NOM_TIPO[r.tipo] ? `${r.tipo} · ${NOM_TIPO[r.tipo]}` : r.tipo)], ['Disciplina', v(r.disc)], ['Ejecutor', v(r.ejec)], ['Localización', v(r.loc)], ['Emisión', fe(r.femit)], ['Cierre', fe(r.fcie)], abierta, ['Duración total', r.ab ? '' : dd(r.dur)],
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
