/* Pregúntale al tablero · buscador sin IA del tablero principal ATIP CSE.
   Datos: Buscador/datos_buscador.json (lo genera dashboard_pipeline\busq.py con lo publicado en cada dashboard)
   + cambios del Schedule en línea (Supabase, solo lectura con la clave pública del Schedule). */
(function () {
  const SB_URL = "https://gykipsayfoorplndxygh.supabase.co", SB_KEY = "sb_publishable_GA3X10q7hAm3N1Acla5Otg_kYsStFKw", TBL = "schedule_movimientos";
  const LNK = {
    sch: "Schedule/Avisos/Schedule_ATIP_Publico.html", ruta: "Ruta_Arranque/Ejecutable/Dashboard_Ruta_Arranque.html",
    tal: "Timeline_Taladro/Ejecutable/Timeline_Taladro_Q3Q4_2026.html", at: "Asistencias_Tecnicas/Ejecutable/Dashboard_Asistencias_Tecnicas.html",
    trk: "Tracking_Equipos/Ejecutable/Dashboard_Tracking_Equipos.html", inv: "Inventarios/Ejecutable/Dashboard_Inventarios.html",
    pano: "Panorama_3_Meses/Ejecutable/Panorama_3_Meses.html"
  };
  const COD = { T: "Trabajo en campo", E: "Entrada a turno", RUB: "Rubiales", "CÑS": "Caño Sur", D: "Descanso", R: "Trabajo remoto", DS: "Descanso · día de salida",
    RS: "Remoto · día de salida", S: "Cambio de turno", V: "Vacaciones", C: "Compensatorio", CD: "Calamidad doméstica", L: "Licencia",
    I: "Incapacidad / novedad", M: "Novedad (M)", NR: "No reporta", DF: "Día de la familia", FIN: "Sin programación" };
  const CAMPO = new Set(["T", "E", "RUB", "CÑS"]), SALE = new Set(["DS", "RS", "S"]), FUERA = new Set(["D", "DS", "RS", "S", "V", "C", "CD", "L", "I", "M", "NR", "DF", ""]);
  const SINON = { TRANSFORMADOR: ["TRANSFORMER"], BOMBA: ["PUMP"], VALVULA: ["VALVE"], TUBERIA: ["PIPE", "TUBE"], TUBO: ["PIPE", "TUBE"], TABLERO: ["SWITCHBOARD", "PANEL", "BOARD"],
    FILTRO: ["STRAINER", "FILTER"], VARIADOR: ["DRIVE", "VFD"], MEDIDOR: ["METER", "TRANSMITTER"], TRANSMISOR: ["TRANSMITTER"], CABLE: ["CABLE"], BRIDA: ["FLANGE"],
    CODO: ["ELBOW"], TANQUE: ["TANK"], BATERIA: ["BATTERY"], LUMINARIA: ["LUMINAIRE", "LIGHT"], EMPAQUE: ["GASKET"], ESPARRAGO: ["STUD"], TORNILLO: ["BOLT", "SCREW"] };
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const STOP = new Set("CUANDO CUANTO CUANTOS CUANTAS DIAS DIA SALE SALIDA DESCANSO ENTRA INGRESA INGRESO REGRESA VUELVE TRABAJADO TRABAJA TRABAJO DESDE QUE QUIEN QUIENES ESTA ESTAN DONDE DAME STATUS ESTADO COMPLETO COMPLETA DEL LOS LAS UNA UNO PARA POR CON SOBRE HOY MANANA PROXIMO PROXIMA TURNO HABITACION HOTEL CUARTO FICHA INFORMACION INFO SU SUS TIENE HAY EN DE EL LA Y A ME".split(" "));

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toUpperCase();
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const addD = (f, n) => { const d = new Date(f + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  const fd = f => { if (!f) return "–"; const [y, m, d] = String(f).slice(0, 10).split("-"); return y && m && d ? `${+d}-${MESES[+m - 1]}-${y}` : String(f); };
  const dif = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const N = n => Number(n || 0).toLocaleString("es-CO", { maximumFractionDigits: 0 });
  const M = n => { n = Number(n || 0); const a = Math.abs(n); return a >= 1e9 ? "$" + (n / 1e9).toFixed(2).replace(".", ",") + " mil M" : a >= 1e6 ? "$" + (n / 1e6).toFixed(1).replace(".", ",") + " M" : "$" + N(n); };
  const HOY = iso(new Date());

  let D = null, loading = null, OV = {}, NP = [], MV = [], RM = [], live = "";

  async function load() {
    if (D) return D;
    if (!loading) loading = (async () => {
      const r = await fetch("Buscador/datos_buscador.json?v=" + Date.now(), { cache: "no-store" });
      D = await r.json();
      try {   // cambios del Schedule hechos en línea por los editores
        const q = await fetch(`${SB_URL}/rest/v1/${TBL}?select=id,datos&order=id`, { headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY } });
        if (q.ok) {
          (await q.json()).forEach(r => {
            const d = r.datos || {};
            if (d.k === "ov") (d.cambios || []).forEach(c => { if (c.code === null) { if (OV[c.nombre]) delete OV[c.nombre][c.fecha]; } else { (OV[c.nombre] = OV[c.nombre] || {})[c.fecha] = String(c.code || "").toUpperCase(); } });
            else if (d.k === "np" && d.p) NP.push(d.p);
            else if (d.k === "mv" && d.mv) MV.push(d.mv);
            else if (d.k === "rm" && d.op) RM.push(d);
          });
          live = "con los cambios en línea del Schedule";
        }
      } catch (e) { live = "sin los cambios en línea (no se pudo conectar)"; }
      const S = D.sch; S.idx = {}; S.fechas.forEach((f, i) => S.idx[f] = i);
      S.personas.forEach(p => { p.cc = p.c.split("|"); p.k = norm(p.n); });
      NP.forEach(np => { if (!S.personas.some(p => p.k === norm(np.nombre))) S.personas.push({ n: np.nombre, cargo: np.cargo || "", area: np.area || "", esp: np.esp || "", turno: np.turno || "", hab: np.hotel ? np.hotel + " · " + np.hab : "", ruta: np.ruta || "", cc: [], k: norm(np.nombre) }); });
      return D;
    })();
    return loading;
  }

  /* ---------------- Schedule ---------------- */
  const code = (p, f) => { const j = D.sch.idx[f]; if (j !== undefined && p.cc[j] === "FIN") return "FIN"; const o = OV[p.n]; if (o && o[f] !== undefined) return o[f]; const i = D.sch.idx[f]; return i === undefined ? "" : (p.cc[i] || ""); };
  const fechas = () => D.sch.fechas;
  function nextWhere(p, from, test) { for (const f of fechas()) if (f >= from && test(code(p, f), f)) return f; return null; }
  function bloque(p, f) {   // inicio y fin del bloque que contiene f con el mismo grupo (campo / fuera)
    const enC = c => CAMPO.has(c) || c === "R"; const g = enC(code(p, f));
    let a = f, b = f; while (fechas().includes(addD(a, -1)) && enC(code(p, addD(a, -1))) === g) a = addD(a, -1);
    while (fechas().includes(addD(b, 1)) && enC(code(p, addD(b, 1))) === g) b = addD(b, 1); return [a, b];
  }
  function personaInfo(p) {
    const hoy = code(p, HOY), enTrabajo = CAMPO.has(hoy) || hoy === "R";
    const sal = nextWhere(p, HOY, c => SALE.has(c)) || (enTrabajo ? nextWhere(p, HOY, c => FUERA.has(c) && c !== "") : null);
    const desdeDesc = !enTrabajo ? bloque(p, HOY)[0] : null;
    const ing = nextWhere(p, addD(HOY, enTrabajo ? 1 : 0), (c, f) => c === "E" || (CAMPO.has(c) && !CAMPO.has(code(p, addD(f, -1))) && code(p, addD(f, -1)) !== "R"));
    const ingFinal = enTrabajo && sal ? nextWhere(p, sal, (c, f) => c === "E" || ((CAMPO.has(c) || c === "R") && FUERA.has(code(p, addD(f, -1))))) : ing;
    // días trabajados desde el primer registro
    let primero = null, campo = 0, rem = 0, desc = 0, nov = 0;
    for (const f of fechas()) { if (f > HOY) break; const c = code(p, f); if (!c) continue; if (!primero) primero = f;
      if (CAMPO.has(c)) campo++; else if (c === "R") rem++; else if (c === "D" || SALE.has(c)) desc++; else nov++; }
    return { hoy, enTrabajo, sal, desdeDesc, ing: ingFinal, primero, campo, rem, desc, nov };
  }
  function findPersonas(qn) {
    const toks = qn.split(/[^A-Z0-9Ñ]+/).filter(t => t.length >= 3 && !STOP.has(t));
    if (!toks.length) return [];
    const sc = D.sch.personas.map(p => { const pt = p.k.split(" "); let s = 0; toks.forEach(t => { if (pt.includes(t)) s += 2; else if (pt.some(x => x.startsWith(t) && t.length >= 4)) s += 1; }); return { p, s }; })
      .filter(x => x.s >= 2).sort((a, b) => b.s - a.s);
    if (!sc.length) return [];
    const top = sc[0].s; return sc.filter(x => x.s === top).map(x => x.p);
  }
  function respPersona(p, qn) {
    const i = personaInfo(p), quiere = k => new RegExp(k).test(qn);
    const estado = i.hoy ? (COD[i.hoy] || i.hoy) : "sin registro para hoy";
    const L = [];
    if (quiere("\\b(CUANTOS|TRABAJAD\\w*)\\b")) {
      L.push(`<b>${i.campo + i.rem} días de trabajo</b> desde el ${fd(i.primero)}: ${i.campo} en campo y ${i.rem} remotos.`);
      L.push(`Además: ${i.desc} días de descanso${i.nov ? ` y ${i.nov} de novedades (vacaciones, compensatorios, licencias…)` : ""}.`);
      if (i.primero === fechas()[0]) L.push(`<span class="ask-mut">El Schedule empieza el ${fd(fechas()[0])}; antes de esa fecha no hay registro.</span>`);
    } else if (quiere("\\b(DESCANS\\w*|SALE|SALIDA|BAJA|LIBRE)\\b")) {
      L.push(i.enTrabajo ? (i.sal ? `<b>Sale a descanso el ${fd(i.sal)}</b> (${COD[code(p, i.sal)] || code(p, i.sal)}), en ${dif(HOY, i.sal)} día(s).` : "No tiene salida programada en el Schedule.")
        : `Hoy está en <b>${esc(estado)}</b> (desde el ${fd(i.desdeDesc)}). ${i.ing ? `Regresa el <b>${fd(i.ing)}</b>.` : ""}`);
      if (i.enTrabajo && i.ing) L.push(`Regresa al turno el ${fd(i.ing)}.`);
    } else if (quiere("\\b(INGRESA|ENTRA|REGRESA|VUELVE|SUBE|INGRESO)\\b")) {
      L.push(i.ing ? `<b>Ingresa el ${fd(i.ing)}</b>${i.ing > HOY ? `, en ${dif(HOY, i.ing)} día(s)` : ""}.` : "No tiene un ingreso programado en el Schedule.");
      L.push(`Hoy: ${esc(estado)}.`);
    } else if (quiere("\\bDIAS\\b")) {
      L.push(`<b>${i.campo + i.rem} días de trabajo</b> desde el ${fd(i.primero)}: ${i.campo} en campo y ${i.rem} remotos.`);
      L.push(`Además: ${i.desc} días de descanso${i.nov ? ` y ${i.nov} de novedades (vacaciones, compensatorios, licencias…)` : ""}.`);
      if (i.primero === fechas()[0]) L.push(`<span class="ask-mut">El Schedule empieza el ${fd(fechas()[0])}; antes de esa fecha no hay registro.</span>`);
    } else if (quiere("HABITACION|HOTEL|CUARTO|DUERME|COMPA\\w*")) {
      const c = cuarto(p, HOY), otros = c ? c.occ.filter(o => norm(o.nombre) !== p.k) : [];
      L.push(c ? `Habitación: <b>${esc(c.nom)}</b>. ${otros.length ? `La comparte con <b>${otros.map(o => esc(o.nombre)).join("</b> y <b>")}</b>.` : "No la comparte con nadie."}` : (p.hab ? `Habitación: <b>${esc(p.hab)}</b>.` : "No tiene habitación asignada en el Schedule."));
    }
    const ficha = [["Hoy", esc(estado)], ["Próxima salida", i.enTrabajo ? (i.sal ? fd(i.sal) : "–") : `en descanso desde ${fd(i.desdeDesc)}`],
      ["Próximo ingreso", i.ing ? fd(i.ing) : "–"], ["Días trabajados", `${i.campo + i.rem} (${i.campo} campo · ${i.rem} remoto) desde ${fd(i.primero)}`],
      ["Cargo · área", esc([p.cargo, p.esp, p.area].filter(Boolean).join(" · "))], ["Turno · ruta", esc([p.turno && "Turno " + p.turno, p.ruta].filter(Boolean).join(" · "))],
      ["Habitación", esc((cuarto(p, HOY) || {}).nom || p.hab || "–")]];
    const prox = []; for (let k = 0; k < 21; k++) { const f = addD(HOY, k); if (!D.sch.idx.hasOwnProperty(f)) break; prox.push(`<span class="ask-d c-${esc(code(p, f) || "X")}" title="${fd(f)} · ${esc(COD[code(p, f)] || code(p, f) || "sin dato")}">${+f.slice(8)}<i>${esc(code(p, f) || "·")}</i></span>`); }
    return card(esc(p.n), L.join("<br>"), kv(ficha) + `<div class="ask-h">Próximos 21 días</div><div class="ask-days">${prox.join("")}</div>` + bloqueCuarto(p),
      [["Abrir Schedule", LNK.sch]], `Schedule ${esc(D.sch.generado)} ${esc(live)}`);
  }
  function respLista(qn) {
    let f = HOY; if (/PASADO MANANA/.test(qn)) f = addD(HOY, 2); else if (/MANANA/.test(qn)) f = addD(HOY, 1);
    const fx = parseFecha(qn); if (fx) f = fx;
    let tipo, test;
    if (/INGRES|ENTRA|SUBE/.test(qn)) { tipo = "Ingresan"; test = c => c === "E"; }
    else if (/SALE|SALEN|SALIDA|BAJA/.test(qn)) { tipo = "Salen"; test = c => SALE.has(c); }
    else if (/REMOT|CASA/.test(qn)) { tipo = "En trabajo remoto"; test = c => c === "R" || c === "RS"; }
    else if (/DESCANS/.test(qn)) { tipo = "En descanso"; test = c => c === "D" || c === "DS"; }
    else if (/VACACION|NOVEDAD|INCAPACI|LICENCIA|COMPENSA/.test(qn)) { tipo = "Con novedad"; test = c => ["V", "C", "CD", "L", "I", "M", "NR", "DF"].includes(c); }
    else { tipo = "En campo"; test = c => CAMPO.has(c); }
    const ps = D.sch.personas.filter(p => test(code(p, f))).sort((a, b) => (a.area || "").localeCompare(b.area || "") || a.n.localeCompare(b.n));
    const rows = ps.map(p => [esc(p.n), esc(p.cargo), esc(p.area), esc(COD[code(p, f)] || code(p, f)), esc(p.hab)]);
    return card(`${tipo} · ${fd(f)}`, `<b>${ps.length} persona(s)</b>.`, tbl(["Nombre", "Cargo", "Área", "Código", "Habitación"], rows, ps.map(p => "Q:" + p.n)), [["Abrir Schedule", LNK.sch]], `Schedule ${esc(D.sch.generado)} ${esc(live)}`);
  }
  function parseFecha(qn) {
    let m = qn.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/);
    if (m) { const y = m[3] ? (m[3].length === 2 ? "20" + m[3] : m[3]) : HOY.slice(0, 4); return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
    m = qn.match(/\b(\d{1,2})[\s\-\/]*(?:DE\s*)?(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|OCT|NOV|DIC)[A-Z]*(?:[\s\-\/]*(?:DE\s*)?(\d{4}))?/);
    if (m) { const mo = MESES.indexOf(m[2].toLowerCase()) + 1; let y = m[3] || HOY.slice(0, 4); const f = `${y}-${String(mo).padStart(2, "0")}-${m[1].padStart(2, "0")}`; return f; }
    return null;
  }

  /* ---------------- Habitaciones (misma lógica del Schedule: movimientos y cambios de hotel en línea) ---------------- */
  let RMS = null;
  function rmState() { if (RMS) return RMS; const S = { al: {}, hal: {} };
    RM.forEach(d => { if (d.op === "ren") { S.al[d.de] = d.a; delete S.al[d.a]; } else if (d.op === "renh") { S.hal[d.de] = d.a; delete S.hal[d.a]; } }); return RMS = S; }
  function canon(k) { if (!k) return ""; const S = rmState(); for (let i = 0; i < 8; i++) { let n = S.al[k] || k; const j = n.indexOf("|"), h = n.slice(0, j); if (S.hal[h]) n = S.hal[h] + n.slice(j); if (n === k) break; k = n; } return k; }
  function filasHab() { const F = (D.sch.hab || []).map(o => ({ hotel: o.h, hab: o.r, terna: o.t, nombre: o.n, alt: o.a, rubFuera: o.rf }));
    RM.forEach(d => { if (d.op === "asg" && d.nombre && !String(d.nombre).includes("|") && !F.some(o => norm(o.nombre) === norm(d.nombre))) { const j = d.key.indexOf("|"); F.push({ hotel: d.key.slice(0, j), hab: d.key.slice(j + 1), terna: d.t || "", nombre: d.nombre }); } });
    NP.forEach(np => { if (np.hotel && !F.some(o => norm(o.nombre) === norm(np.nombre))) F.push({ hotel: np.hotel, hab: np.hab, terna: "", nombre: np.nombre }); });
    return F; }
  function keyAt(o, f) { let k = o.hotel + "|" + o.hab; const n = norm(o.nombre);
    const mv = MV.filter(m => m.n === n && m.desde <= f); if (o.alt && !mv.length) return altAt(o, f);
    mv.sort((a, b) => a.desde.localeCompare(b.desde) || String(a.ts).localeCompare(String(b.ts))).forEach(m => k = m.a); return canon(k); }
  function altAt(o, f) {   // habitación alterna: si la suya ya tiene 2 personas en campo esa noche y la otra tiene cama, duerme en la otra
    const a = canon(o.hotel + "|" + o.hab), b = canon(o.alt), per = n => D.sch.personas.find(x => x.k === norm(n)), en = n => { const p = per(n); return !!p && CAMPO.has(code(p, f)); };
    if (!en(o.nombre) || (o.rubFuera && code(per(o.nombre), f) === "RUB")) return a; const c = { [a]: 0, [b]: 0 };
    filasHab().forEach(x => { if (!x.nombre || x.alt || !en(x.nombre)) return; const k = keyAt(x, f); if (k in c) c[k]++; }); return c[a] >= 2 && c[b] < 2 ? b : a; }
  function cuarto(p, f) {   // {key, nombre del cuarto, ocupantes:[{p, nombre, terna}]}
    const F = filasHab(), yo = F.find(o => norm(o.nombre) === p.k); if (!yo) return null;
    const key = keyAt(yo, f), esF = o => { const q = D.sch.personas.find(x => x.k === norm(o.nombre)); return !!q && code(q, f) === "FIN"; }; if (esF(yo)) return null; const occ = F.filter(o => keyAt(o, f) === key && !esF(o)).sort((a, b) => String(a.terna).localeCompare(String(b.terna)));
    return { key, nom: key.replace("|", " · "), occ: occ.map(o => ({ rubFuera: o.rubFuera, nombre: o.nombre, terna: o.terna, p: D.sch.personas.find(x => x.k === norm(o.nombre)) })) };
  }
  function bloqueCuarto(p) {
    const c = cuarto(p, HOY); if (!c) return "";
    const fila = o => { if (!o.p) return [esc(o.nombre), esc(o.terna), "–", "–", "–"];
      const i = personaInfo(o.p); const est = COD[i.hoy] || i.hoy || "sin dato";
      return [(o.p === p ? "<b>" : "") + esc(o.nombre) + (o.p === p ? "</b>" : ""), esc(o.terna), esc(est), i.enTrabajo ? (i.sal ? fd(i.sal) : "–") : "en descanso", i.ing ? fd(i.ing) : "–"]; };
    const dentro = c.occ.filter(o => o.p && CAMPO.has(code(o.p, HOY)) && !(o.rubFuera && code(o.p, HOY) === "RUB")).length;
    return `<div class="ask-h">🏨 ${esc(c.nom)} · ${c.occ.length} asignado(s), ${dentro} hoy en campo</div>` + tbl(["Nombre", "Terna", "Hoy", "Sale", "Ingresa"], c.occ.map(fila));
  }

  /* ---------------- Locaciones ---------------- */
  function locKey(qn) {
    let m = qn.match(/\b(CASE|CUMA|EMBR|WDCS|CMO)[\s\-_]*0*(\d{1,4})\b/);
    if (m) return `${m[1]}-${String(+m[2]).padStart(m[1] === "CMO" ? 2 : 4, "0")}`;
    if (/CENTAUROS|\bEP1\b/.test(qn)) return "ESTACIÓN CENTAUROS (EP1)";
    if (/MITO\s*2/.test(qn)) return "PAD MITO 2";
    if (/MITO\s*1|CAMPAMENTO/.test(qn)) return "MITO 1 · CAMPAMENTO";
    if (/PAD\s*3|INYECCION/.test(qn)) return "PAD 3 · INYECCIÓN";
    if (/PAD\s*2/.test(qn)) return "PAD 2";
    if (/TRONCAL|REDES/.test(qn)) return "TRONCALES Y REDES";
    m = qn.match(/\b0*(\d{2,4})\b/); if (m && /CLUSTER|LOCACION|POZO|STATUS|ESTADO/.test(qn)) { const k = "CASE-" + String(+m[1]).padStart(4, "0"); if (D.locs[k]) return k; }
    return null;
  }
  const ST = { ok: ["ok", "Al día"], warn: ["warn", "Atención"], bad: ["bad", "Crítico"], info: ["info", "Info"], na: ["na", "No aplica"] };
  const pill = st => { const s = ST[st] || ST.na; return `<span class="ask-st ${s[0]}">${s[1]}</span>`; };
  function respLoc(k) {
    const l = D.locs[k]; if (!l) return null;
    const S = l.S || {}, sec = [];
    const FK = { "Construcción": "cons", "Equipos (tracking)": "trk", "Preservación": "pre", "AC1": "ac1", "HC1": "hc1", "Dossier": "hc1", "Garantías": "gar", "QA": "qa" };
    const fila = (tit, st, txt) => sec.push(`<div class="ask-row${FK[tit] ? " ask-pop" : ""}"${FK[tit] ? ` data-pop="F:${FK[tit]}:${esc(k)}" title="Clic para ver el detalle"` : ""}>${pill(st)}<b>${tit}</b><span>${txt}</span></div>`);
    // taladro
    const tal = (l.tal || []).map(t => ({ ...t, i: t.ri || t.pi, f: t.rf || t.pf })).filter(t => t.i);
    if (S.prog && S.prog.tipo && (S.prog.taladro || []).length) { const p = S.prog; fila("Taladro", p.st, `${esc((p.taladro || []).join(", ") || "–")} · ${p.pozos || "?"} pozo(s) · entra ${fd(p.ini)} · 1.er completamiento ${fd(p.comp1)} · sale ${fd(p.fin)}${p.vent && p.vent.dias != null ? ` · ventana de preparación ${p.vent.dias} días desde la entrega de construcción (${fd(p.vent.cons)})` : ""}`); }
    else if (tal.length) { const a = tal.reduce((x, y) => x.i < y.i ? x : y), z = tal.reduce((x, y) => (x.f || x.i) > (y.f || y.i) ? x : y); fila("Taladro", "info", `${esc(a.tal)} · ${new Set(tal.map(t => t.pozo)).size} pozo(s) · ${fd(a.i)} → ${fd(z.f || z.i)}`); }
    if (S.cons && S.cons.n) { const c = S.cons; fila("Construcción", c.st, `${esc((c.al || []).join(", "))} · ejecutado ${c.ejec} % vs programado ${c.prog} % · fin ${fd(c.fin)}${c.pron && c.pron !== c.fin ? ` (pronóstico ${fd(c.pron)})` : ""}${c.done ? " · terminada" : ""}`); }
    if (S.trk && S.trk.n) { const t = S.trk; fila("Equipos (tracking)", t.st, `${t.n} equipo(s): ${t.ok} recibido(s), ${t.pend} pendiente(s)${t.sc ? ` (${t.sc} sin compra)` : ""}${t.late ? `, ${t.late} atrasado(s)` : ""}`); }
    if (S.inv && S.inv.n) { const t = S.inv; fila("Inventario", t.st, `${t.n} ítem(s): ${t.bod} en bodega, ${t.trk} recibido(s) en sitio`); }
    if (S.pre && S.pre.n) { const t = S.pre; fila("Preservación", t.st, `${t.n} equipo(s) · ${t.pend} actividad(es) pendiente(s)${t.venc ? ` · ${t.venc} vencida(s)` : ""} · ${t.hc1} con HC1`); }
    if (S.ac1 && S.ac1.n) { const t = S.ac1; fila("AC1", t.st, `${t.ok} de ${t.n} certificados${t.venc ? ` · ${t.venc} vencido(s)` : ""}`); }
    if (S.hc1 && S.hc1.n) { const t = S.hc1; fila("HC1", t.st, `${t.ok} de ${t.n} entregados${t.cert ? ` · ${t.cert} certificados pendientes` : ""}`); }
    if (S.dos && S.dos.n) { const t = S.dos; fila("Dossier", t.st, `${t.ok} de ${t.n} aprobados${t.dev ? ` · ${t.dev} devuelto(s)` : ""}${t.crit ? ` · ${t.crit} crítico(s)` : ""}`); }
    if (S.gar && S.gar.n) { const t = S.gar; fila("Garantías", t.st, `${t.n} garantía(s), ${t.ab} abierta(s)`); }
    if (S.qa && S.qa.n) { const t = S.qa; fila("QA", t.st, `${t.n} registro(s), ${t.ab} abierto(s)${t.ncr ? ` · ${t.ncr} NCR` : ""}`); }
    const ats = (D.at || []).filter(a => a.lk === k);
    if (ats.length) fila("Asistencias técnicas", ats.some(a => a.prox && a.prox <= addD(HOY, 45) && !/ODS creada|Lista|ejecuci|Ejecutada|Cerrada/i.test(a.etapa || "")) ? "warn" : "info", ats.map(a => `${esc(a.id)} ${esc(a.ven)} · ${esc(a.eq)} · ${esc(a.etapa)}${a.prog.length ? ` · programada ${fd(a.prog[0])}` : ""}`).join("<br>"));
    let det = "";
    if ((l.al || []).length) det += `<div class="ask-h">Alertas</div><ul class="ask-ul">${l.al.map(a => `<li>${pill(a[0])} <b>${esc(a[1])}:</b> ${esc(a[2])}</li>`).join("")}</ul>`;
    if ((l.trk || []).length) det += `<div class="ask-h">Equipos principales</div>` + tbl(["Equipo", "TAG", "Estado", "Proveedor", "ODB", "ETA"], l.trk.map(e => [esc(e.t), esc(e.tag), esc(e.lleg), esc(e.prov), esc(e.odb || ""), fd(e.eta)]));
    if (tal.length) { const pz = {}; tal.forEach(t => { const o = pz[t.pozo] = pz[t.pozo] || { tal: t.tal, i: t.i, f: t.f || t.i, ev: [] }; o.i = o.i < t.i ? o.i : t.i; o.f = o.f > (t.f || t.i) ? o.f : (t.f || t.i); o.ev.push(t.ev); });
      det += `<div class="ask-h">Pozos (RyC ${fd(D.tal_corte)})</div>` + tbl(["Pozo", "Taladro", "Inicio", "Fin", "Eventos"], Object.entries(pz).sort((a, b) => a[1].i.localeCompare(b[1].i)).map(([k2, o]) => [esc(k2), esc(o.tal), fd(o.i), fd(o.f), esc([...new Set(o.ev)].join(" · "))])); }
    if ((l.gar || []).length) det += `<div class="ask-h">Garantías</div>` + tbl(Object.keys(l.gar[0]), l.gar.map(g => Object.values(g).map(esc)));
    if ((l.qa || []).length) det += `<div class="ask-h">QA abiertos</div>` + tbl(["Código", "Estado", "Fecha", "Detalle"], l.qa.filter(q => q.st !== "CERRADA" && q.st !== "CERRADO").slice(0, 10).map(q => [esc(q.cod), esc(q.st), fd(q.f), esc(q.d)]));
    return card(`${esc(l.loc || k)}${l.fr ? ` · ${esc(l.fr)}` : ""}`, sec.length ? "" : "Sin información en los dashboards para esta locación.", sec.join("") + det,
      [["Ruta al Arranque", LNK.ruta], ["Timeline Taladro", LNK.tal], ["Asistencias técnicas", LNK.at]], `Ruta al Arranque ${fd(D.ruta_hoy)} · RyC ${fd(D.tal_corte)}`);
  }

  /* ---------------- Asistencias, ODB, inventario ---------------- */
  function respAT(list, titulo) {
    if (!list.length) return null;
    if (list.length === 1) { const a = list[0];
      const kvs = [["Vendor", esc(a.ven)], ["Equipo", esc(a.eq)], ["Ubicación", esc(a.ubic)], ["ODS", esc(a.ods)], ["Etapa", esc(a.etapa)], ["Falta", esc(a.falta || "–")],
        ["Días", `${a.dias || 0} contratados · ${a.dejec || 0} ejecutados · ${a.dpend || 0} pendientes`], ["Programada", a.prog.length ? `${fd(a.prog[0])} → ${fd(a.prog[a.prog.length - 1])} (${a.prog.length} días)` : "–"], ["Última nota", esc(a.obs || "–")]];
      return card(`${esc(a.id)} · ${esc(a.ven)}`, esc(a.mot || ""), kv(kvs), [["Asistencias técnicas", LNK.at]], "Control de asistencias técnicas"); }
    return card(titulo, `<b>${list.length} asistencia(s)</b>.`, tbl(["ID", "Vendor", "Equipo", "Ubicación", "ODS", "Etapa", "Programada"], list.map(a => [esc(a.id), esc(a.ven), esc(a.eq), esc(a.ubic), esc(a.ods), esc(a.etapa), a.prog.length ? fd(a.prog[0]) : "–"]), list.map(a => "Q:" + a.id)), [["Asistencias técnicas", LNK.at]], "Control de asistencias técnicas");
  }
  function respODB(n) {
    const l = (D.odb || []).filter(o => String(o.odb) === n); if (!l.length) return null;
    return card(`ODB ${esc(n)}`, "", tbl(["Módulo", "Tipo", "Proveedor", "Estado", "Avance", "F. requerida", "F. proyectada", "F. entrega"], l.map(o => [esc(o.mod), esc(o.tipo), esc(o.prov), esc(o.est), esc(o.avance), fd(o.f_req), fd(o.f_proy), fd(o.f_ent)])), [["Tracking", LNK.trk]], `Tracking ${fd(D.trk_corte)}`);
  }
  function respInv(qn) {
    const toks = qn.replace(/\b(INVENTARIO|BODEGA|CUANT[OA]S?|HAY|TENEMOS|QUE|EN|DE|LA|EL|LOS|LAS|DEL|MATERIAL|MATERIALES)\b/g, " ").split(/[^A-Z0-9Ñ]+/).filter(t => t.length >= 3);
    if (!toks.length) return null;
    const alts = toks.map(t => [t, ...(SINON[t.replace(/ES$|S$/, "")] || SINON[t] || [])]);
    const l = (D.inv || []).filter(r => { const t = norm(r[2] + " " + r[1] + " " + r[6]); return alts.every(a => a.some(x => t.includes(x))); });
    if (!l.length) return null;
    const v = l.reduce((s, r) => s + r[5], 0), g = {}; l.forEach(r => { const k = r[0] + "|" + r[2] + "|" + r[4]; const o = g[k] = g[k] || [r[0], r[2], 0, r[4], 0]; o[2] += r[3]; o[4] += r[5]; });
    const rows = Object.values(g).sort((a, b) => b[4] - a[4]).slice(0, 15);
    return card(`Inventario · "${esc(toks.join(" ").toLowerCase())}"`, `<b>${l.length} ítem(s)</b> en bodega por <b>${M(v)}</b>.`, tbl(["Módulo", "Material", "Cantidad", "UM", "Valor"], rows.map(r => [esc(r[0]), esc(r[1]), N(r[2]), esc(r[3]), M(r[4])])), [["Inventarios", LNK.inv]], `Inventario ${fd(D.inv_corte)}`);
  }


  /* ---------------- Inventario: valor y evolución mensual por módulo ---------------- */
  const MESL = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
  const EVW = /\b(VALOR|VALE|VALIA|EVOLUCION|COMO|VA|IBA|COMPORTAMIENTO|TENDENCIA|HISTORIC\w*|TOTAL|TOTALES|MES|MESES|MENSUAL|CIERRE|A|POR|MODULO|MODULOS|M3|M4|M5|3|4|5|INVENTARIO|BODEGA|CUANTO|CUAL|ES|ERA|FUE|EL|LA|DE|DEL|EN|QUE|Y|ACTUAL|HOY|DAME|VER|MUESTRAME|20\d\d|\d{2})\b/g;
  function mesDe(qn) {
    let m = qn.match(/\b(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|SET|OCT|NOV|DIC)[A-Z]*\b(?:\s*(?:DE\s*|DEL\s*)?(20\d\d|\d{2})\b)?/);
    if (!m) return null; const mo = m[1] === "SET" ? 9 : MESES.indexOf(m[1].toLowerCase()) + 1; let y = m[2] ? (m[2].length === 2 ? "20" + m[2] : m[2]) : null; return { mo, y };
  }
  function esEvol(qn) {
    if (!/\b(INVENTARIO|BODEGA)\b/.test(qn) || !(D.inv_evol && D.inv_evol.mensual)) return false;
    let r = qn.replace(EVW, " "); MESL.forEach(x => r = r.replace(new RegExp("\\b" + x + "\\b", "g"), " "));
    r = r.replace(/\b(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|SET|OCT|NOV|DIC)\b/g, " ");
    return !r.replace(/[^A-Z0-9Ñ]+/g, "").length;   // no queda ninguna palabra de material
  }
  function respEvol(qn) {
    const E = D.inv_evol, ML = E.mensual, MOD = ["M3", "M4", "M5"], NMM = { M3: "Módulo 3", M4: "Módulo 4", M5: "Módulo 5" };
    const mm = qn.match(/\bMODULO\s*([345])\b|\bM([345])\b/), mods = mm ? ["M" + (mm[1] || mm[2])] : MOD;
    const tot = m => mods.reduce((s, k) => s + m[k], 0), dv = (a, b) => { const v = a - b; return `<span style="color:${v > 0 ? "var(--orange)" : v < 0 ? "var(--lime)" : "var(--muted)"}">${v > 0 ? "▲ +" : v < 0 ? "▼ −" : ""}${M(Math.abs(v))}${b ? ` (${(v / b * 100).toFixed(1).replace(".", ",")} %)` : ""}</span>`; };
    const nom = mods.length === 1 ? NMM[mods[0]] : "M3 + M4 + M5";
    const pie = `Gráfica de evolución (dic-25 a sep-26 de la tabla de J. Lozano; desde oct-26, informes del buzón) · último corte ${fd(E.ultimo)}`;
    const md = mesDe(qn);
    if (md) {
      const c = ML.filter(m => +m.f.slice(5, 7) === md.mo && (!md.y || m.f.startsWith(md.y)));
      if (!c.length) return sug(`No hay cierre de inventario para ${MESL[md.mo - 1].toLowerCase()}${md.y ? " de " + md.y : ""}. Hay datos de ${ML[0].lbl} a ${ML[ML.length - 1].lbl}.`);
      const m = c[c.length - 1], i = ML.indexOf(m), p = ML[i - 1];
      const rows = mods.map(k => [NMM[k], M(m[k]), p ? dv(m[k], p[k]) : "–"]); if (mods.length > 1) rows.push(["<b>Total</b>", `<b>${M(tot(m))}</b>`, p ? dv(tot(m), tot(p)) : "–"]);
      return card(`Inventario ${nom} · ${m.lbl}`, `<b>${M(tot(m))}</b> en bodega al corte del ${fd(m.f)}${m.f === E.ultimo && m.f.slice(0, 7) === HOY.slice(0, 7) ? " (mes en curso, parcial)" : ""}.`,
        tbl(["Módulo", "Valor", p ? `Variación vs ${p.lbl}` : "Variación"], rows), [["Ver gráfica en Inventarios", LNK.inv]], pie);
    }
    const u = ML[ML.length - 1], a = ML[ML.length - 2], f0 = ML[0];
    const serie = tbl(["Mes", "Corte", ...mods.map(k => NMM[k]), ...(mods.length > 1 ? ["Total"] : []), "Variación"],
      ML.map((m, i) => [m.lbl, fd(m.f), ...mods.map(k => M(m[k])), ...(mods.length > 1 ? [`<b>${M(tot(m))}</b>`] : []), i ? dv(tot(m), tot(ML[i - 1])) : "–"]));
    const lead = `<b>${M(tot(u))}</b> al ${fd(u.f)} · ${dv(tot(u), tot(a))} frente a ${a.lbl} · ${dv(tot(u), tot(f0))} desde ${f0.lbl}.`;
    const kvs = mods.length > 1 ? kv(MOD.map(k => [NMM[k], `${M(u[k])} · ${dv(u[k], a[k])}`])) : "";
    return card(`Evolución del inventario · ${nom}`, lead, kvs + `<div class="ask-h">Cierre de cada mes</div>` + serie, [["Ver gráfica en Inventarios", LNK.inv]], pie);
  }


  /* ---------------- Taladros: dónde está cada uno (RyC) ---------------- */
  const RIGQ = /\b(TALADRO|TALADROS|RIG|RIGS|EQUIPO DE PERFORACION|IESCO|T645|PETROWORKS|PW\s*1[45]7)\b/;
  function eventosTal() {
    const L = []; Object.entries(D.locs).forEach(([k, l]) => (l.tal || []).forEach(t => { const i = t.ri || t.pi; if (!i) return; L.push({ k, loc: l.loc || k, tal: t.tal, pozo: t.pozo, ev: t.ev, i, f: t.rf || t.pf || i, real: !!t.ri }); }));
    return L.sort((a, b) => a.i.localeCompare(b.i) || a.f.localeCompare(b.f));
  }
  function respTaladros(qn) {
    let f = HOY, cuando = "hoy";
    if (/PASADO MANANA/.test(qn)) { f = addD(HOY, 2); cuando = "pasado mañana"; } else if (/MANANA/.test(qn)) { f = addD(HOY, 1); cuando = "mañana"; }
    const fx = parseFecha(qn); if (fx) { f = fx; cuando = "el " + fd(f); }
    else { const md = mesDe(qn); if (md) { let y = md.y || HOY.slice(0, 4); f = `${y}-${String(md.mo).padStart(2, "0")}-15`; if (!md.y && f < HOY.slice(0, 8) + "01") f = `${+y + 1}${f.slice(4)}`; cuando = `a mediados de ${MESL[md.mo - 1].toLowerCase()} ${f.slice(0, 4)}`; } }
    const E = eventosTal(), rigs = [...new Set(E.map(e => e.tal))].sort();
    let sel = rigs;
    if (/IESCO|T645/.test(qn)) sel = rigs.filter(r => /IESCO|T645/i.test(r));
    else if (/\b147\b|PW\s*147/.test(qn)) sel = rigs.filter(r => /147/.test(r));
    else if (/\b157\b|PW\s*157/.test(qn)) sel = rigs.filter(r => /157/.test(r));
    else if (/PETROWORKS/.test(qn)) sel = rigs.filter(r => /PETROWORKS/i.test(r));
    const cards = sel.map(r => {
      const ev = E.filter(e => e.tal === r);
      let cur = ev.filter(e => e.i <= f && f <= e.f), estado;
      const prev = ev.filter(e => e.f < f).pop(), next = ev.find(e => e.i > f);
      if (cur.length) { cur = cur[cur.length - 1]; estado = `<b>${esc(cur.loc)}</b> · pozo ${esc(cur.pozo)} · ${esc(cur.ev.toLowerCase())} (${fd(cur.i)} → ${fd(cur.f)})`; }
      else if (prev && next) { cur = prev; estado = `Entre locaciones: terminó en <b>${esc(prev.loc)}</b> el ${fd(prev.f)} y llega a <b>${esc(next.loc)}</b> el ${fd(next.i)}`; }
      else if (next) { cur = null; estado = `Aún no ha iniciado: llega a <b>${esc(next.loc)}</b> el ${fd(next.i)}`; }
      else { cur = prev; estado = prev ? `Sin programación después del ${fd(prev.f)} (último: ${esc(prev.loc)})` : "Sin programación"; }
      let extra = "";
      if (cur) {
        const enLoc = ev.filter(e => e.k === cur.k); const pozos = [...new Set(enLoc.map(e => e.pozo))];
        const hechos = [...new Set(enLoc.filter(e => e.f < f).map(e => e.pozo))].filter(pz => !enLoc.some(e => e.pozo === pz && e.f >= f));
        const sale = enLoc.reduce((m, e) => e.f > m ? e.f : m, enLoc[0].f), sig = ev.find(e => e.i >= sale && e.k !== cur.k);
        extra = kv([["Llegó a la locación", fd(enLoc[0].i)], ["Pozos en la locación", `${pozos.length} · ${hechos.length} terminado(s)`], ["Sale de la locación", fd(sale)],
          ["Siguiente locación", sig ? `${esc(sig.loc)} · desde ${fd(sig.i)}` : "–"]]);
        const prox = ev.filter(e => e.f >= f).slice(0, 6);
        extra += `<div class="ask-h">Próximos eventos</div>` + tbl(["Locación", "Pozo", "Evento", "Inicio", "Fin"], prox.map(e => [esc(e.loc), esc(e.pozo), esc(e.ev), fd(e.i), fd(e.f)]), prox.map(e => "Q:status " + e.k));
      }
      return `<div class="ask-tt" style="margin-top:12px">${esc(r)}</div><div class="ask-lead">${estado}</div>${extra}`;
    });
    if (!cards.length) return sug("No encontré ese taladro. Los taladros del RyC son: " + rigs.map(esc).join(", ") + ".");
    return card(`Dónde están los taladros · ${cuando}`, "", cards.join(""), [["Timeline Taladro", LNK.tal]], `RyC del taladro ${fd(D.tal_corte)} (fechas reales cuando existen; si no, programadas)`);
  }


  /* ---------------- Garantías ---------------- */
  function respGar(qn) {
    let L = (D.gar || []).slice(); const f = [];
    const est = /CERRAD/.test(qn) ? "CERRADA" : /ABIERT|PENDIENT|ACTIV/.test(qn) ? "ABIERTA" : null;
    if (est) { L = L.filter(g => g.st === est); f.push(est.toLowerCase() + "s"); }
    const mm = qn.match(/\bMODULO\s*([345])\b|\bM([345])\b/); if (mm) { const m = "M" + (mm[1] || mm[2]); L = L.filter(g => g.mod === m); f.push(m); }
    if (/CRITIC/.test(qn)) { L = L.filter(g => /CRIT/i.test(norm(g.nivel))); f.push("críticas"); } else if (/\bALT[OA]S?\b/.test(qn)) { L = L.filter(g => /ALTO/i.test(g.nivel)); f.push("nivel alto"); }
    const od = qn.match(/\b(\d{6,10})\b/); if (od) { L = L.filter(g => g.odb === od[1]); f.push("ODB " + od[1]); }
    const rest = qn.replace(/\b(GARANTIAS?|ABIERTAS?|CERRADAS?|PENDIENTES?|ACTIVAS?|CUANTAS?|CUALES|QUE|HAY|DE|DEL|LA|LAS|LOS|EL|EN|CON|POR|ESTADO|STATUS|MODULO|M[345]|CRITICAS?|ALTAS?|ODB|PROVEEDOR|LISTA|DAME|VER|TODAS?|\d+)\b/g, " ").split(/[^A-Z0-9Ñ]+/).filter(t => t.length >= 3);
    if (rest.length) { const L2 = L.filter(g => rest.every(t => norm(g.prov + " " + g.tipo + " " + g.tag + " " + g.rep + " " + g.grupo + " " + g.disc).includes(t))); if (L2.length) { L = L2; f.push('"' + rest.join(" ").toLowerCase() + '"'); } }
    const tot = (D.gar || []).length, ab = (D.gar || []).filter(g => g.st === "ABIERTA").length;
    if (!L.length) return sug(`No hay garantías ${f.join(" · ")}. En total hay ${tot} garantías, ${ab} abiertas.`);
    L.sort((a, b) => (a.st === "ABIERTA" ? 0 : 1) - (b.st === "ABIERTA" ? 0 : 1) || (b.dias || 0) - (a.dias || 0));
    const porProv = {}; L.forEach(g => porProv[g.prov] = (porProv[g.prov] || 0) + 1);
    const top = Object.entries(porProv).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${esc(k)} (${v})`).join(" · ");
    let body;
    if (L.length === 1) { const g = L[0];
      body = kv([["Estado", `${esc(g.st)}${g.st === "ABIERTA" ? ` · ${g.dias} días abierta` : ` · cerrada ${fd(g.fc)}`}`], ["Proveedor", esc(g.prov)], ["Equipo", esc(g.tipo)], ["Módulo · grupo", esc([g.mod, g.grupo, g.disc].filter(Boolean).join(" · "))],
        ["ODB · reporte", esc([g.odb, g.rep].filter(Boolean).join(" · "))], ["Nivel", esc(g.nivel || "–")], ["Apertura", fd(g.fa)], ["Último seguimiento", esc(g.ult || "–")]]) + (g.desc ? `<div class="ask-h">Descripción</div><div class="ask-lead">${esc(g.desc)}</div>` : ""); }
    else body = `<div class="ask-lead ask-mut">Por proveedor: ${top}</div>` + tbl(["Estado", "Proveedor", "Equipo", "Mód.", "Nivel", "Días", "Reporte", "Último seguimiento"],
      L.slice(0, 40).map(g => [esc(g.st), esc(g.prov), esc(g.tipo), esc(g.mod), esc(g.nivel), g.st === "ABIERTA" ? esc(g.dias) : "–", esc(g.rep), esc(g.ult)]), L.slice(0, 40).map(g => "G:" + D.gar.indexOf(g))) + (L.length > 40 ? `<div class="ask-mut">… y ${L.length - 40} más.</div>` : "");
    return card(`Garantías${f.length ? " · " + f.join(" · ") : ""}`, `<b>${L.length} garantía(s)</b>${est ? "" : ` · ${L.filter(g => g.st === "ABIERTA").length} abiertas`} (de ${tot} en total, ${ab} abiertas).`, body,
      [["Dashboard de Garantías", "Garantias/Ejecutable/Dashboard_Garantias.html"]], `Seguimiento de garantías al ${fd(D.gar_corte)}`);
  }

  /* ---------------- Pendientes por frente en todas las locaciones (Ruta al Arranque) ---------------- */
  const FRENTES = [
    { re: /\b(QA|NCR|NO CONFORMIDAD\w*|HALLAZGOS?|SOLICITUDES TECNICAS)\b/, k: "qa", t: "QA abiertos", v: x => x.ab, txt: x => `${x.ab} abierto(s) de ${x.n}${x.ncr ? ` · ${x.ncr} NCR` : ""}` },
    { re: /\bDOSSIER\w*\b/, k: "dos", t: "Dossier pendientes", v: x => x.n - x.ok, txt: x => `${x.ok} de ${x.n} aprobados${x.dev ? ` · ${x.dev} devuelto(s)` : ""}${x.crit ? ` · ${x.crit} crítico(s)` : ""}` },
    { re: /\bPRESERVACION\b/, k: "pre", t: "Preservación", v: x => (x.venc || 0) * 1000 + (x.pend || 0), txt: x => `${x.n} equipo(s) · ${x.pend} actividad(es) pendiente(s)${x.venc ? ` · ${x.venc} vencida(s)` : ""}` },
    { re: /\bAC\s?1\b/, k: "ac1", t: "AC1 pendientes", v: x => x.n - x.ok, txt: x => `${x.ok} de ${x.n} certificados${x.venc ? ` · ${x.venc} vencido(s)` : ""}` },
    { re: /\bHC\s?1\b/, k: "hc1", t: "HC1 pendientes", v: x => x.n - x.ok, txt: x => `${x.ok} de ${x.n} entregados${x.cert ? ` · ${x.cert} certificados pendientes` : ""}` },
    { re: /\b(CONSTRUCCION|OBRA|OBRAS|CONSTRUCTOR\w*)\b/, k: "cons", t: "Construcción", v: x => (x.prog || 0) - (x.ejec || 0), txt: x => `${esc((x.al || []).join(", "))} · ejecutado ${x.ejec} % vs programado ${x.prog} % · fin ${fd(x.fin)}${x.pron && x.pron !== x.fin ? ` (pronóstico ${fd(x.pron)})` : ""}${x.done ? " · terminada" : ""}` },
    { re: /\b(SIN COMPRA|EQUIPOS PENDIENTES|EQUIPOS ATRASADOS|TRACKING|POR LLEGAR)\b/, k: "trk", t: "Equipos pendientes", v: x => x.pend, txt: x => `${x.n} equipo(s): ${x.ok} recibido(s), ${x.pend} pendiente(s)${x.sc ? ` (${x.sc} sin compra)` : ""}${x.late ? `, ${x.late} atrasado(s)` : ""}` },
  ];
  function respFrente(F, qn) {
    let L = Object.entries(D.locs).map(([k, l]) => ({ k, l, x: (l.S || {})[F.k] })).filter(o => o.x && o.x.n && F.v(o.x) > 0);
    if (/CRITIC|ROJ/.test(qn)) L = L.filter(o => o.x.st === "bad");
    L.sort((a, b) => ({ bad: 0, warn: 1 }[a.x.st] ?? 2) - ({ bad: 0, warn: 1 }[b.x.st] ?? 2) || F.v(b.x) - F.v(a.x));
    if (!L.length) return sug(`No hay locaciones con pendientes de ${F.t.toLowerCase()}.`);
    return card(`${F.t} · por locación`, `<b>${L.length} locación(es)</b> con pendientes · ${L.filter(o => o.x.st === "bad").length} en crítico.`,
      L.slice(0, 40).map(o => `<div class="ask-row ask-pop" data-pop="F:${F.k}:${esc(o.k)}" title="Clic para ver el detalle">${pill(o.x.st)}<b>${esc(o.l.loc || o.k)}</b><span>${F.txt(o.x)}</span></div>`).join("") + `<div class="ask-mut" style="margin-top:8px">Haz clic en una locación para ver el detalle.</div>`,
      [["Ruta al Arranque", LNK.ruta]], `Ruta al Arranque ${fd(D.ruta_hoy)} · pregunta por una locación para ver el detalle`);
  }

  /* ---------------- Búsqueda libre y ayuda ---------------- */
  function respLibre(qn) {
    const toks = qn.split(/[^A-Z0-9Ñ]+/).filter(t => t.length >= 4 && !STOP.has(t)); if (!toks.length) return null;
    const hit = t => toks.every(x => t.includes(x)), part = t => toks.some(x => t.includes(x));
    const fuentes = [
      ["Personas", D.sch.personas, p => p.k + " " + norm(p.cargo + " " + p.area + " " + p.esp), p => esc(p.n), p => p.n],
      ["Locaciones", Object.entries(D.locs).map(([k, l]) => ({ k, l })), o => norm(o.k + " " + (o.l.loc || "") + " " + (o.l.fr || "")), o => esc(o.l.loc || o.k), o => "status " + o.k],
      ["Asistencias técnicas", D.at || [], a => norm([a.id, a.ven, a.eq, a.ubic, a.ods, a.obs].join(" ")), a => `${esc(a.id)} · ${esc(a.ven)} · ${esc(a.eq)}`, a => a.id],
      ["Garantías", D.gar || [], g => norm([g.prov, g.tipo, g.tag, g.rep, g.odb, g.desc].join(" ")), g => `${esc(g.st)} · ${esc(g.prov)} · ${esc(g.tipo)}`, g => "garantia " + (g.rep || g.odb)],
      ["Compras (ODB)", D.odb || [], o => norm([o.odb, o.tipo, o.prov].join(" ")), o => `${esc(o.odb)} · ${esc(o.tipo)} · ${esc(o.prov)}`, o => "odb " + o.odb],
      ["Inventario", D.inv || [], r => norm(r[1] + " " + r[2] + " " + r[6]), r => `${esc(r[0])} · ${esc(r[2])} · ${N(r[3])} ${esc(r[4])}`, r => "inventario " + r[2]],
    ];
    let out = [], parcial = false;
    for (const modo of [hit, part]) {
      out = fuentes.map(([t, arr, txt, lab, q]) => { const m = arr.filter(x => modo(txt(x))); return m.length ? [t, m, lab, q] : null; }).filter(Boolean);
      if (out.length) { parcial = modo === part; break; }
    }
    if (!out.length) return null;
    const html = out.map(([t, m, lab, q]) => `<div class="ask-h">${t} · ${m.length}</div>` + m.slice(0, 8).map(x => `<button class="ask-chip" data-q="${esc(q(x))}">${lab(x)}</button>`).join("") + (m.length > 8 ? ` <span class="ask-mut">… y ${m.length - 8} más</span>` : "")).join("");
    return card(`Resultados para "${esc(toks.join(" ").toLowerCase())}"`, `No es una pregunta que reconozca, así que busqué esas palabras en todos los dashboards${parcial ? " (coincidencias parciales)" : ""}. Toca un resultado para ver su ficha.`, html, [], "todos los dashboards");
  }
  function respAyuda() {
    const G = [["Personas y turnos", ["¿Cuándo sale a descanso Edgar Suárez?", "¿Cuántos días ha trabajado Luis Ramos?", "¿Con quién comparte habitación Javier Cruz?", "¿Quiénes ingresan el 20-dic?", "¿Quién está en campo hoy?"]],
      ["Locaciones y taladros", ["Status completo del CASE-0580", "Estado de Centauros", "¿Dónde están los taladros?", "¿Dónde estará el Petroworks 157 en enero?"]],
      ["Alertas", ["Alertas", "Alertas críticas", "Alertas de compras", "Alertas con taladro"]],
      ["Pendientes por frente", ["Garantías abiertas", "Garantías críticas M4", "QA abiertos", "Dossier pendientes", "Preservación", "HC1 pendientes", "Construcción", "Equipos sin compra"]],
      ["Vendors y compras", ["AT-031", "Asistencias Schneider", "ODB 90070782"]],
      ["Inventario", ["Valor del inventario", "Inventario noviembre", "Inventario transformador"]]];
    return card("Qué le puedes preguntar", "Escribe con palabras clave: el nombre de la persona, la locación, el vendor, la ODB, el material o el tema (garantías, QA, dossier…). Si no reconoce la pregunta, busca esas palabras en todos los dashboards.",
      G.map(([t, l]) => `<div class="ask-h">${t}</div>` + l.map(q => `<button class="ask-chip" data-q="${esc(q)}">${esc(q)}</button>`).join("")).join(""), [], "buscador del tablero");
  }


  /* ---------------- Ventanas emergentes (detalle) ---------------- */
  const FT = { pre: "Preservación", qa: "QA", ac1: "AC1 pendientes", hc1: "HC1 / dossier", cons: "Construcción", trk: "Equipos (tracking)", gar: "Garantías", dos: "Dossier", inv: "Inventario" };
  function detFrente(f, k) {
    const l = D.locs[k]; if (!l) return sug("No encontré la locación.");
    const x = (l.S || {})[f] || {}; let body = "";
    if (f === "pre") body = tbl(["Equipo", "TAG", "Ubicación", "Vencidas", "Pendientes", "Ejecutadas", "Última", "HC1"], (l.pre || []).sort((a, b) => (b.venc || 0) - (a.venc || 0) || (b.pend || 0) - (a.pend || 0)).map(e => [esc(e.t), esc(e.tag), esc(e.ubic), e.venc ? `<b style="color:var(--red)">${e.venc}</b>` : "0", esc(e.pend), esc(e.ejec), fd(e.ult), e.hc1 ? "Sí" : "No"]));
    else if (f === "qa") body = tbl(["Código", "Tipo", "Estado", "Fecha", "Detalle"], (l.qa || []).map(q => [esc(q.cod), esc(q.sec), esc(q.st), fd(q.f), esc(q.d)]));
    else if (f === "ac1") body = tbl(["Certificado", "Subsistema", "Estado", "Fecha plan", "Arranque"], (l.ac1 || []).map(e => [esc(e.id), esc(e.ss), esc(e.st), fd(e.fp), esc(e.arr)]));
    else if (f === "hc1" || f === "dos") body = tbl(["Certificado", "Sistema", "Entrega", "Fecha plan", "Cert. pend.", "Dossier"], (l.hc1 || []).map(e => [esc(e.id), esc(e.s), esc(e.ent), fd(e.fp), esc(e.cert), esc(e.dos)]));
    else if (f === "cons") body = tbl(["Aliado", "Frente", "Inicio", "Fin", "Pronóstico", "Programado", "Ejecutado"], (l.cons || []).map(e => [esc(e.al), esc(e.d), fd(e.ini), fd(e.fin), fd(e.pron), Math.round((e.prog || 0) * 100) + " %", Math.round((e.ejec || 0) * 100) + " %"]));
    else if (f === "trk") body = tbl(["Equipo", "TAG", "Estado", "Proveedor", "ODB", "ETA"], (l.trk || []).map(e => [esc(e.t), esc(e.tag), esc(e.lleg), esc(e.prov), esc(e.odb || ""), fd(e.eta)]), (l.trk || []).map(e => e.odb ? "Q:odb " + e.odb : ""));
    else if (f === "gar") { const G = (D.gar || []).filter(g => (l.gar || []).some(h => h.prov === g.prov && norm(h.t).slice(0, 25) === norm(g.tipo).slice(0, 25)));
      body = G.length ? tbl(["Estado", "Proveedor", "Equipo", "Días", "Último seguimiento"], G.map(g => [esc(g.st), esc(g.prov), esc(g.tipo), g.st === "ABIERTA" ? esc(g.dias) : "–", esc(g.ult)]), G.map(g => "G:" + D.gar.indexOf(g)))
        : tbl(["Estado", "Proveedor", "Equipo", "Apertura", "Días"], (l.gar || []).map(g => [esc(g.st), esc(g.prov), esc(g.t), fd(g.ap), esc(g.dias)])); }
    if (!body || !/<td>/.test(body)) body = `<div class="ask-mut">Sin detalle disponible para este frente en la Ruta al Arranque.</div>`;
    return card(`${esc(l.loc || k)} · ${FT[f] || f}`, x.st ? pill(x.st) : "", body, [["Ver status completo de la locación", "#Q:status " + k], ["Ruta al Arranque", LNK.ruta]], `Ruta al Arranque ${fd(D.ruta_hoy)}`);
  }
  function detGar(i) { const g = (D.gar || [])[i]; if (!g) return sug("No encontré la garantía.");
    return card(`Garantía · ${esc(g.prov)}`, `${esc(g.tipo)}`, kv([["Estado", `${esc(g.st)}${g.st === "ABIERTA" ? ` · ${g.dias} días abierta` : ` · cerrada ${fd(g.fc)}`}`], ["Módulo · grupo", esc([g.mod, g.grupo, g.disc].filter(Boolean).join(" · "))],
      ["ODB · reporte", esc([g.odb, g.rep].filter(Boolean).join(" · "))], ["TAG", esc(g.tag || "–")], ["Nivel", esc(g.nivel || "–")], ["Apertura", fd(g.fa)], ["Último seguimiento", `${esc(g.ult || "–")}`]]) +
      (g.desc ? `<div class="ask-h">Descripción</div><div class="ask-lead">${esc(g.desc)}</div>` : ""), [["Dashboard de Garantías", "Garantias/Ejecutable/Dashboard_Garantias.html"]], `Seguimiento de garantías al ${fd(D.gar_corte)}`); }
  function popHTML(v) {
    if (v.startsWith("F:")) { const [, f, ...k] = v.split(":"); return detFrente(f, k.join(":")); }
    if (v.startsWith("G:")) return detGar(+v.slice(2));
    if (v.startsWith("Q:")) return responder(v.slice(2));
    return "";
  }
  function popup(v) {
    let m = $("ask-modal");
    if (!m) {
      const st = document.createElement("style");
      st.textContent = `#ask-modal{position:fixed;inset:0;z-index:9999;background:rgba(3,6,16,.72);backdrop-filter:blur(3px);display:none;align-items:flex-start;justify-content:center;padding:5vh 16px}
#ask-modal.on{display:flex}#ask-modal .box{width:min(1100px,100%);max-height:90vh;overflow:auto;background:var(--panel,#0d1430);border:1px solid var(--line,#26305a);border-radius:20px;padding:8px 20px 18px;box-shadow:0 30px 80px rgba(0,0,0,.6);position:relative}
#ask-modal .x{position:sticky;top:0;float:right;margin:6px -8px 0 0;border:1px solid var(--line,#26305a);background:var(--panel2,#141c3d);color:var(--text,#fff);border-radius:10px;width:34px;height:34px;font-size:18px;cursor:pointer;z-index:2}
#ask-modal .ask-card{border:0;background:transparent;padding:6px 0 0;margin-top:0}
.ask-pop{cursor:pointer}.ask-pop:hover{background:rgba(0,229,255,.07)}#ask-out .ask-row.ask-pop:hover b,#ask-modal .ask-row.ask-pop:hover b{color:var(--cyan,#00e5ff)}`;
      document.head.appendChild(st);
      m = document.createElement("div"); m.id = "ask-modal"; m.className = "ask-modal"; m.innerHTML = `<div class="box"><button class="x" title="Cerrar (Esc)">×</button><div id="ask-modal-c"></div></div>`;
      document.body.appendChild(m);
      m.addEventListener("click", e => { if (e.target === m || e.target.classList.contains("x")) m.classList.remove("on"); });
      document.addEventListener("keydown", e => { if (e.key === "Escape") m.classList.remove("on"); });
    }
    const c = $("ask-modal-c"); c.innerHTML = popHTML(v) || sug("Sin detalle."); bindPops(c); m.classList.add("on"); m.querySelector(".box").scrollTop = 0;
  }
  function bindPops(root) {
    root.querySelectorAll("[data-pop]").forEach(el => { if (el.dataset.pop) el.onclick = e => { e.preventDefault(); popup(el.dataset.pop); }; });
    root.querySelectorAll('a[href^="#Q:"]').forEach(a => a.onclick = e => { e.preventDefault(); popup(decodeURIComponent(a.getAttribute("href").slice(1))); });
    root.querySelectorAll(".ask-chip[data-q]").forEach(b => b.onclick = () => popup("Q:" + b.dataset.q));
  }


  /* ---------------- Alertas (Ruta al Arranque) ---------------- */
  const ALF = { "Compras": "trk", "Garantías": "gar", "Dossier": "hc1", "HC1 / Dossier": "hc1", "QA": "qa", "Construcción": "cons", "Certificación": "ac1", "Preservación": "pre" };
  const ALCAT = [[/COMPRA|SIN COMPRA|EQUIPO/, "Compras"], [/GARANT/, "Garantías"], [/DOSSIER/, "Dossier"], [/HC\s?1/, "HC1 / Dossier"], [/\bQA\b|HALLAZGO|NCR/, "QA"],
    [/CONSTRUC|OBRA/, "Construcción"], [/CERTIFIC|AC\s?1/, "Certificación"], [/PREPARA|VENTANA/, "Preparación"], [/PRESERV/, "Preservación"]];
  function respAlertas(qn) {
    let A = []; Object.entries(D.locs).forEach(([k, l]) => (l.al || []).forEach(a => A.push({ k, l, st: a[0], cat: a[1], txt: a[2] })));
    const tot = A.length, f = [];
    if (/CRITIC|ROJ|GRAVE/.test(qn)) { A = A.filter(a => a.st === "bad"); f.push("críticas"); }
    const cats = ALCAT.filter(([re]) => re.test(qn.replace(/\bALERTAS?\b/g, ""))).map(c => c[1]);
    if (cats.length) { A = A.filter(a => cats.includes(a.cat) || (cats.includes("Dossier") && a.cat === "HC1 / Dossier")); f.push(cats.join(", ").toLowerCase()); }
    if (/\bTALADRO|PROXIM|URGENTE|PRIORIDAD/.test(qn)) { A = A.filter(a => a.l.S && a.l.S.prog && a.l.S.prog.ini); f.push("con taladro programado"); }
    if (!A.length) return sug(`No hay alertas ${f.join(" · ")}. En total hay ${tot} alertas en la Ruta al Arranque.`);
    const by = {}; A.forEach(a => (by[a.k] = by[a.k] || { k: a.k, l: a.l, al: [] }).al.push(a));
    const rank = st => ({ bad: 0, warn: 1 }[st] ?? 2), tal = o => (o.l.S && o.l.S.prog && o.l.S.prog.ini) || "9999";
    const G = Object.values(by).map(o => (o.al.sort((a, b) => rank(a.st) - rank(b.st)), o.worst = o.al[0].st, o)).sort((a, b) => rank(a.worst) - rank(b.worst) || tal(a).localeCompare(tal(b)) || b.al.length - a.al.length);
    const cnt = {}; A.forEach(a => cnt[a.cat] = (cnt[a.cat] || 0) + 1);
    const chips = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<button class="ask-chip" data-q="alertas ${esc(c.replace(" / ", " "))}">${esc(c)} · ${n}</button>`).join("");
    const rows = G.slice(0, 60).map(o => { const p = o.l.S && o.l.S.prog;
      return `<div class="ask-row">${pill(o.worst)}<b class="ask-pop" data-pop="Q:status ${esc(o.k)}" title="Ver status completo">${esc(o.l.loc || o.k)}${p && p.ini ? `<br><small class="ask-mut">taladro ${fd(p.ini)}</small>` : ""}</b><span>${o.al.map(a =>
        `<div class="${ALF[a.cat] ? "ask-pop" : ""}"${ALF[a.cat] ? ` data-pop="F:${ALF[a.cat]}:${esc(o.k)}" title="Clic para ver el detalle"` : ""}>${a.st === "bad" ? "🔴" : "🟡"} <b>${esc(a.cat)}:</b> ${esc(a.txt)}</div>`).join("")}</span></div>`; }).join("");
    return card(`Alertas${f.length ? " · " + f.join(" · ") : ""}`, `<b>${A.length} alerta(s)</b> en <b>${G.length} locación(es)</b> · ${A.filter(a => a.st === "bad").length} críticas. Ordenadas por gravedad y por la fecha en que entra el taladro.`,
      `<div style="margin-bottom:8px">${chips}</div>` + rows + (G.length > 60 ? `<div class="ask-mut">… y ${G.length - 60} locaciones más.</div>` : "") + `<div class="ask-mut" style="margin-top:8px">Clic en la locación para ver su status completo, o en una alerta para ver su detalle.</div>`,
      [["Ruta al Arranque", LNK.ruta]], `Ruta al Arranque ${fd(D.ruta_hoy)}`);
  }

  /* ---------------- render ---------------- */
  const kv = rows => `<div class="ask-kv">${rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>`;
  const tbl = (h, rows, at) => `<div class="ask-tw"><table class="ask-t"><thead><tr>${h.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr${at && at[i] ? ` class="ask-pop" data-pop="${esc(at[i])}" title="Clic para ver el detalle"` : ""}>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const card = (t, lead, body, links, fuente) => `<div class="ask-card"><div class="ask-tt">${t}</div>${lead ? `<div class="ask-lead">${lead}</div>` : ""}${body || ""}<div class="ask-ft"><span>Fuente: ${fuente || ""}</span><span>${(links || []).map(([n, h]) => `<a href="${h}">${n} →</a>`).join("")}</span></div></div>`;
  const sug = list => `<div class="ask-card"><div class="ask-lead">${list}</div></div>`;

  function responder(q) {
    const qn = norm(q); if (!qn) return "";
    if (/^(AYUDA|AYUDAME|HELP|\?|QUE PUEDO PREGUNTAR\w*|EJEMPLOS?|COMO (TE )?PREGUNT\w*.*)$/.test(qn)) return respAyuda();
    if (/\b(ALERTAS?|RIESGOS?|PRIORIDADES|QUE HAY CRITICO|LO CRITICO|CRITICOS)\b/.test(qn) && !locKey(qn)) return respAlertas(qn);
    if (/\bGARANTIA/.test(qn) && !/\b(CASE|CUMA|EMBR|WDCS|CMO)\b/.test(qn)) return respGar(qn);
    let m = qn.match(/\bAT[\s\-]?0*(\d{1,3})\b/);
    if (m) { const id = "AT-" + String(+m[1]).padStart(3, "0"); return respAT((D.at || []).filter(a => a.id === id), id) || sug(`No encontré la asistencia ${id}.`); }
    m = qn.match(/\b(\d{8,10})\b/); if (m) { const r = respODB(m[1]); if (r) return r; }
    if (esEvol(qn)) return respEvol(qn);
    if (RIGQ.test(qn) && !/\b(CASE|CUMA|EMBR|WDCS|CMO)\b/.test(qn)) return respTaladros(qn);
    const lk = locKey(qn); if (lk) return respLoc(lk) || sug(`No encontré información de ${esc(lk)} en los dashboards.`);
    if (!lk) { const F = FRENTES.find(F => F.re.test(qn)); if (F) return respFrente(F, qn); }
    const ps = findPersonas(qn);
    if (ps.length === 1) return respPersona(ps[0], qn);
    if (ps.length > 1) return sug(`Encontré ${ps.length} personas. ¿Cuál?<br>` + ps.slice(0, 12).map(p => `<button class="ask-chip" data-q="${esc(q + " · " + p.n)}">${esc(p.n)}</button>`).join(""));
    if (/QUIEN|QUIENES|PERSONAL|GENTE/.test(qn)) return respLista(qn);
    const vend = (D.at || []).filter(a => qn.split(" ").some(t => t.length >= 4 && norm(a.ven).split(/\W+/).includes(t)));
    if (vend.length) return respAT(vend, `Asistencias técnicas · ${esc(vend[0].ven)}`);
    return respInv(qn) || respLibre(qn) || sug(`No entendí la pregunta. Escribe <b>ayuda</b> para ver ejemplos de todo lo que se puede preguntar, o prueba con una persona, una locación (CASE-0580, Centauros, PAD Mito 2), una asistencia (AT-031), un vendor (Schneider), una ODB o un material en bodega.`);
  }

  async function run(q) {
    const out = $("ask-out"); if (!q.trim()) { out.innerHTML = ""; return; }
    out.innerHTML = `<div class="ask-card ask-mut">Buscando…</div>`;
    try { await load(); out.innerHTML = responder(q); } catch (e) { out.innerHTML = `<div class="ask-card">No se pudieron cargar los datos del buscador (${esc(e.message)}).</div>`; }
    bindPops(out);
    out.querySelectorAll(".ask-chip[data-q]").forEach(b => b.onclick = () => { $("ask-q").value = b.dataset.q; run(b.dataset.q); });
  }
  function init() {
    const inp = $("ask-q"); if (!inp) return;
    inp.addEventListener("focus", () => load().catch(() => {}), { once: true });
    inp.addEventListener("keydown", e => { if (e.key === "Enter") run(inp.value); if (e.key === "Escape") { inp.value = ""; $("ask-out").innerHTML = ""; } });
    $("ask-go").onclick = () => run(inp.value);
    const limpiar = () => { inp.value = ""; $("ask-out").innerHTML = ""; const m = $("ask-modal"); if (m) m.classList.remove("on"); inp.focus(); };
    if ($("ask-clear")) $("ask-clear").onclick = limpiar;
    document.querySelectorAll("#ask .ask-ex").forEach(b => b.onclick = () => { inp.value = b.textContent; run(b.textContent); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.ATIP_ASK = { responder: q => D ? responder(q) : null, load, popup: v => D && popup(v) };
})();
