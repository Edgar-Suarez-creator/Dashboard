/* Modo día / noche de los dashboards ATIP CSE. Un solo archivo para todos: se carga en el <head> de cada página.
   El oscuro es el diseño original y no se toca. En modo día se convierten los colores de los estilos, de los
   estilos en línea y de las gráficas SVG: fondos oscuros a claros y textos neón a tonos legibles. Los colores
   llenos (barras, estados, leyendas) conservan su tono. Desde el 17-dic-2026 el día usa los colores de Ecopetrol
   (verde #014F41, limón #CCD32A, amarillo #FFD400): encabezado, botones, pestañas, bordes y fondos neutros. La elección se guarda en el navegador ("cse.tema"). */
(function () {
  "use strict";
  var KEY = "cse.tema", H = document.documentElement, on = false, LIT = {}, obs = null;
  try { on = localStorage.getItem(KEY) === "dia"; } catch (e) {}

  /* ---------- color ---------- */
  var NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1] };
  function parse(s) {
    s = s.trim().toLowerCase(); if (NAMED[s]) return NAMED[s].slice();
    var m = s.match(/^#([0-9a-f]{3,8})$/), h;
    if (m) { h = m[1]; if (h.length === 5 || h.length === 7) return null; if (h.length < 6) h = h.replace(/./g, "$&$&"); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1]; }
    m = s.match(/^rgba?\(([^)]+)\)$/); if (!m) return null;
    var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(function (x) { return /%$/.test(x) ? parseFloat(x) / 100 * (1) : parseFloat(x); });
    if (p.length < 3 || p.some(isNaN)) return null; return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  function hsl(c) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m, h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h: h, s: s, l: l, c: d }; }
  function rgb(h, s, l, a) { var k = function (n) { return (n + h / 30) % 12; }, q = s * Math.min(l, 1 - l), f = function (n) { return Math.round(255 * (l - q * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))); }; return [f(0), f(8), f(4), a]; }
  function out(c) { var a = Math.round(c[3] * 1000) / 1000; return a >= 1 ? "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")" : "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function lum(c) { var f = function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }

  function bg(c) { var x = hsl(c), a = c[3]; if (a < .02) return c;
    if (x.l > .78 && x.c < .25) return a < .5 ? [1, 79, 65, a * .85] : c;                        // velo blanco -> velo azul; control claro -> igual
    if (a < .8 && x.l < .03) return [1, 45, 37, a * .6];                                          // velo negro (ventanas)
    if (x.l < .36 && (x.c < .34 || x.l < .12)) {
      if (a < .3) return [1, 79, 65, a * .3];
      if (x.c > .12 && (x.h < 185 || x.h > 262)) return rgb(x.h, .7, .94, a);                      // fondo oscuro teñido (rojo, verde…)
      var t = x.l < .05 ? [244, 246, 241] : x.l < .135 ? [255, 255, 255] : x.l < .2 ? [248, 250, 245] : [233, 240, 234]; return [t[0], t[1], t[2], Math.min(1, a + .12)]; }
    if (a < .55) return rgb(x.h, x.s * .95, Math.min(x.l, .46), a);                                // tinte neón
    return x.l > .42 && x.c > .3 ? rgb(x.h, x.s * .95, x.l * .92, a) : c; }
  function cian(c) { var x = hsl(c); return x.c > .3 && x.l > .2 && x.h > 178 && x.h < 200; }
  function mag(c) { var x = hsl(c); return x.c > .3 && x.h > 295 && x.h < 330; }
  function fg(c) { var x = hsl(c), a = c[3]; if (a < .02) return c; if (x.l < .3) return c; if (cian(c)) return [1, 79, 65, Math.min(1, a < .9 ? a + .15 : a)];
    if (x.c < .3 && x.l > .42) { var l = Math.min(.42, .15 + (1 - x.l) * .62); return rgb(x.c < .02 || x.h > 190 && x.h < 260 ? 162 : x.h, .22, l, Math.min(1, a < .9 ? a + .2 : a)); }
    var L = x.l, r = c, n = 0; while (n++ < 60 && 1.0 / (lum(r) + .05) < 5.1) { L -= .012; r = rgb(x.h, Math.min(1, x.s), L, a); } return [r[0], r[1], r[2], Math.min(1, a < .9 ? a + .15 : a)]; }
  function line(c) { var x = hsl(c), a = c[3]; if (a < .02) return c; if (x.l < .25) return a < .5 ? [1, 79, 65, a * .5] : [208, 221, 213, a];
    if (x.c < .3) return [1, 79, 65, Math.min(1, a < .5 ? a * 1.7 : a * .55)];
    return a < .5 ? (function (r) { return [r[0], r[1], r[2], Math.min(.6, a * 1.5)]; })(fg([c[0], c[1], c[2], 1])) : bg(c); }
  function shadow(c) { var x = hsl(c); return x.l < .2 ? [1, 60, 48, c[3] * .28] : [c[0], c[1], c[2], c[3] * .35]; }
  function mark(c) { var x = hsl(c); return c[3] >= .5 && x.l > .6 && x.c > .3 && x.h > 40 && x.h < 190 ? rgb(x.h, .85, .42, c[3]) : (x.l < .36 || x.c < .3 && c[3] < .5) ? bg(c) : x.c < .25 && x.l > .8 ? fg(c) : bg(c); }
  var COL = /#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|\b(?:white|black)\b/gi;
  function each(v, f) { return v.replace(COL, function (m) { var c = parse(m); return c ? out(f(c)) : m; }); }
  var isAcc = function (c) { if (!c || c[3] < .5) return false; var x = hsl(c); return x.c > .3 && x.l > .2; };
  function unvar(v) { return v.replace(/var\((--[\w-]+)(?:,[^()]*)?\)/g, function (m, n) { return isAcc(LIT[n]) ? out(LIT[n]) : m; }); }
  function solid(v) { var m = unvar(v).match(COL), c = m && parse(m[0]); return isAcc(c) ? c : null; }

  /* ---------- una declaración ---------- */
  function decl(p, v, r) {
    if (/url\(/.test(v)) return v;
    if (p.slice(0, 2) === "--") { var c = parse(v); if (!c) return each(v, function (q) { var x = hsl(q); return x.l < .36 ? bg(q) : q[3] < .4 ? line(q) : fg(q); }); var x = hsl(c); return out(x.l < .3 || /^--(bg|panel|fondo)/.test(p) ? bg(c) : c[3] < .4 ? line(c) : fg(c)); }
    if (p === "background" || p === "background-color" || p === "background-image") { if (r.clip) return each(v, fg); var u = unvar(v); if (!r.hoja) return each(u, bg);
      var cs = (u.match(COL) || []).map(parse).filter(Boolean), dos = /linear-gradient/.test(u) && cs.some(cian) && cs.some(mag);
      return each(u, function (c) { if (c[3] < .55 && cian(c)) return [1, 79, 65, c[3] * .6]; if (dos && cian(c)) return [1, 79, 65, c[3]]; if (dos && mag(c)) return [204, 211, 42, c[3]]; return bg(c); }); }
    if (p === "color" || p === "-webkit-text-fill-color" || p === "caret-color") {
      if (r.acc) { var k = parse(v) || (v.match(/^var\((--[\w-]+)\)$/) || 0) && LIT[RegExp.$1]; if (k) return hsl(k).l < .35 ? "#0a1226" : hsl(k).c < .3 && lum(r.acc) < .3 ? "#fff" : "#0a1226"; }
      return each(v, fg); }
    if (p === "fill") return each(v, r.txt ? fg : mark);
    if (p === "stroke") return each(v, function (c) { return hsl(c).l < .2 || c[3] < .35 ? line(c) : mark(c); });
    if (p === "stop-color") return each(v, function (c) { var x = hsl(c); return x.l > .85 && c[3] > .5 ? [165, 208, 224, c[3]] : bg(c); });
    if (p === "accent-color") return each(v, bg);
    if (/^(border|outline|column-rule)/.test(p)) return each(v, line);
    if (p === "box-shadow" || p === "flood-color") return each(v, shadow);
    if (p === "text-shadow") return "none";
    if (p === "filter") return each(v, shadow);
    if (p === "color-scheme") return "light";
    return v;
  }
  function css(t) {
    return t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/([^{}]*)\{([^{}]*)\}/g, function (m, sel, body) {
      if (!/[#(]|white|black|color-scheme|shadow/.test(body)) return m;
      var D = body.split(";").map(function (d) { var i = d.indexOf(":"); return i < 0 ? [null, d] : [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()]; });
      var r = { clip: /background-clip\s*:\s*text/.test(body), txt: /text|label|tspan/i.test(sel) || /font|text-anchor/.test(body), acc: null, hoja: 1 };
      if (!r.clip) D.forEach(function (d) { if (/^background(-color|-image)?$/.test(d[0] || "")) { var a = solid(d[1]); r.acc = a; } });
      return sel + "{" + D.map(function (d) { if (!d[0]) return d[1]; var imp = /\s*!important\s*$/.test(d[1]), v = d[1].replace(/\s*!important\s*$/, ""); return d[0] + ":" + decl(d[0], v, r) + (imp ? "!important" : ""); }).join(";") + "}"; });
  }
  function readVars(t) { var m, re = /(?::root|html|body)[^{}]*\{([^{}]*)\}/g; while ((m = re.exec(t))) m[1].replace(/(--[\w-]+)\s*:\s*([^;]+)/g, function (_, n, v) { var c = parse(v); if (c && !LIT[n]) LIT[n] = c; }); }

  /* ---------- aplicar y deshacer ---------- */
  var SH = new Map(), EL = new Map(), AT = ["fill", "stroke", "stop-color", "flood-color"];
  var PR = ["background", "background-color", "background-image", "color", "-webkit-text-fill-color", "fill", "stroke", "stop-color", "border", "border-top", "border-right", "border-bottom", "border-left", "border-color", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color", "outline", "outline-color", "box-shadow", "text-shadow", "filter", "color-scheme"];
  function sheet(s) { if (s.dataset.tema || s.namespaceURI !== "http://www.w3.org/1999/xhtml") return; var o = SH.get(s); if (o && o.day === s.textContent) return; var t = s.textContent; readVars(t); o = { org: t, day: css(t) }; SH.set(s, o); if (o.day !== t) s.textContent = o.day; o.day = s.textContent; }
  var TXT = { text: 1, tspan: 1 };
  function elem(e) {
    if (e.nodeType !== 1 || e.closest(".cse-tema")) return; if (e.localName === "style") return sheet(e);
    var svg = e.namespaceURI === "http://www.w3.org/2000/svg", st = e.getAttribute("style"), o = EL.get(e); if (!st && !svg) return;
    if (!o) o = { s: {}, a: {} };
    if (svg) AT.forEach(function (n) { var v = e.getAttribute(n); if (!v || v === "none" || o.a[n] && o.a[n][1] === v) return; var w = decl(n, v, { txt: TXT[e.localName] }); if (n === "fill" && TXT[e.localName] && parse(v) && hsl(parse(v)).l < .3) w = v; o.a[n] = [v, w]; if (w !== v) e.setAttribute(n, w); });
    if (st && /[#(]|white|black/.test(st)) { var S = e.style, r = { clip: /background-clip:\s*text/.test(st), txt: TXT[e.localName], acc: null }, done = {}, i, P = PR.slice();
      for (i = 0; i < S.length; i++) if (S[i].slice(0, 2) === "--") P.push(S[i]);
      var b0 = o.s.background || o.s["background-color"] || o.s["background-image"]; r.acc = r.clip ? null : solid(S.getPropertyValue("background") || S.getPropertyValue("background-color") || S.getPropertyValue("background-image") || "") || (b0 ? solid(b0[0]) : null);
      P.forEach(function (p) { var base = p.replace(/-(color|image|top|right|bottom|left).*$/, ""); var lado = p.match(/^(border-(?:top|right|bottom|left))-color$/); if (p !== base && done[base] || p === "border-color" && done["border-top"] || lado && (done[lado[1]] || done["border-color"])) return; var v = S.getPropertyValue(p); if (!v) return; done[p] = 1; if (o.s[p] && o.s[p][1] === v) return;
        var im = S.getPropertyPriority(p), w = decl(p, v, r); if (w !== v) S.setProperty(p, w, im); o.s[p] = [v, S.getPropertyValue(p)]; }); }
    EL.set(e, o);
  }
  function tree(n) { if (n.nodeType !== 1) return; elem(n); var L = n.querySelectorAll("[style],svg,svg *,style"); for (var i = 0; i < L.length; i++) elem(L[i]); }
  function watch() { if (obs) return; obs = new MutationObserver(function (M) { for (var i = 0; i < M.length; i++) { var m = M[i]; if (m.type === "childList") { if (m.target.localName === "style") sheet(m.target); for (var j = 0; j < m.addedNodes.length; j++) if (m.addedNodes[j].nodeType === 1 && m.addedNodes[j].isConnected) tree(m.addedNodes[j]); } else elem(m.target); } });
    obs.observe(H, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"].concat(AT) }); }
  function day() { H.dataset.tema = "dia"; var L = document.querySelectorAll("style"), i; for (i = 0; i < L.length; i++) readVars(L[i].textContent); tree(H); watch(); }
  function night() { if (obs) { obs.takeRecords(); obs.disconnect(); obs = null; } delete H.dataset.tema;
    SH.forEach(function (o, s) { if (s.textContent === o.day) s.textContent = o.org; }); SH.clear();
    EL.forEach(function (o, e) { var k; for (k in o.a) if (e.getAttribute(k) === o.a[k][1]) e.setAttribute(k, o.a[k][0]); for (k in o.s) if (e.style.getPropertyValue(k) === o.s[k][1]) e.style.setProperty(k, o.s[k][0], e.style.getPropertyPriority(k)); }); EL.clear(); }

  /* ---------- botón ---------- */
  var own = document.createElement("style"); own.dataset.tema = "1";
  own.textContent = ".cse-tema-fila{display:flex;justify-content:flex-end;height:30px;margin:-6px 0 6px;position:relative;z-index:5}" +
    ".cse-tema{position:relative;display:inline-flex;align-items:center;justify-content:space-between;box-sizing:border-box;width:62px;height:30px;margin:0;padding:0 8px;border-radius:999px;border:1px solid #00e5ff;background:#0c1730;cursor:pointer;font:14px/1 'Segoe UI Symbol','Segoe UI',sans-serif;flex:none}" +
    ".cse-tema span{position:relative;z-index:1;width:16px;text-align:center;color:#9fb3d9}.cse-tema::before{content:'';position:absolute;top:2px;left:33px;width:25px;height:24px;border-radius:50%;background:#2b3a78;transition:left .18s}.cse-tema .lu{color:#fff}" +
    ".cse-tema:focus-visible{outline:2px solid #00a5c4;outline-offset:2px}" +
    "html[data-tema=dia]{color-scheme:light}html[data-tema=dia] .cse-tema{background:#fff;border-color:#ccd32a}html[data-tema=dia] .cse-tema::before{left:3px;background:#ffd400}html[data-tema=dia] .cse-tema .so{color:#5a3d00}html[data-tema=dia] .cse-tema .lu{color:#5d6b88}" +
    "html[data-tema=dia] .home-link{background:#fff!important;color:#014f41!important;-webkit-text-fill-color:#014f41!important;border-color:#014f41!important;box-shadow:none!important}" +
    "html[data-tema=dia] body{background:#f4f6f1!important;display:flow-root}" +
    "html[data-tema=dia] :is(.tcnt,.ebar:not(.proyectado) .lb){color:#fff!important}" +
    "html[data-tema=dia] :is(.bg-aurora,.glow,.bg-grid,.gridbg){display:none!important}" +
    "html[data-tema=dia] .eco-cab{background:none!important;box-shadow:none!important;border-color:transparent!important;border-image:linear-gradient(#014f41 0,#014f41 calc(100% - 5px),#ccd32a calc(100% - 5px)) fill 0/0/240px 100vw 9px 100vw!important}" +
    "html[data-tema=dia] .eco-cab::after,html[data-tema=dia] .eco-cab::before{display:none!important}" +
    "html[data-tema=dia] .eco-cab *:not(.home-link,.home-link *){color:#e2efe9!important;-webkit-text-fill-color:currentColor!important;text-shadow:none!important}" +
    "html[data-tema=dia] .eco-cab :is(h1,h1 *):not(.home-link,.home-link *){color:#fff!important;background:none!important;filter:none!important}" +
    "html[data-tema=dia] .eco-cab :is(b,strong):not(.home-link,.home-link *){color:#e3e95a!important}" +
    "html[data-tema=dia] .eco-cab :is(.chip,.chip-h,.pill,.filtro,.back){background:rgba(255,255,255,.12)!important;border-color:rgba(204,211,42,.75)!important;box-shadow:none!important}" +
    "html[data-tema=dia] .eco-cab .home-link{background:rgba(255,255,255,.12)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#ccd32a!important}" +
    "html[data-tema=dia] :is(.tab.on,.tab.active,.cat.on,.btn.on,.seg button.on,.segb button.on,.togg button.on,.toggle button.on,.scope button.on,.cmp-filter button.on,.view-toggle button.act,.chip.act:not([data-a])){background:#014f41!important;color:#fff!important;border-color:#014f41!important;box-shadow:none!important;text-shadow:none!important}" +
    "html[data-tema=dia] .scope button.on small{color:#dcebe5!important}" +
    "html[data-tema=dia] :is(.tab.on,.tab.active,.btn.on) :is(.ct,.n,.cnt,.badge,span,b){color:#1d2b27!important;background:#ccd32a!important}" +
    "html[data-tema=dia] :is(.ms>button.on,.ms.open>button){border-color:#014f41!important;color:#014f41!important;box-shadow:none!important}" +
    "html[data-tema=dia] ::-webkit-scrollbar-thumb{background:#7fa79c!important}" +
    "html[data-tema=dia] :is(.modal>.mhead,.modal>.mh,.modal>.modal-head){background:#014f41!important;border-bottom:4px solid #ccd32a!important}" +
    "html[data-tema=dia] :is(.modal>.mhead,.modal>.mh,.modal>.modal-head) :is(h1,h2,h3,h4,div,small,p,span,b,button,em):not(input,select){color:#fff!important;-webkit-text-fill-color:currentColor!important;background:none!important;text-shadow:none!important}" +
    "html[data-tema=dia] .hero>.main h1 :is(span,em,b){background:linear-gradient(90deg,#014f41,#5f8f00)!important;-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important}" +
    "html[data-tema=dia] #ask-go{background:#014f41!important;color:#fff!important;border-color:#014f41!important;box-shadow:none!important}" +
    "html[data-tema=dia] :is(.chip[data-a=\"TODOS\"].act,.chip[data-a=\"\"].act,.chip[data-a=\"ALL\"].act,.chip[data-a=\"all\"].act){background:#014f41!important;color:#fff!important;border-color:#014f41!important;box-shadow:none!important}" +
    "html[data-tema=dia] .eco-cab .logo{background:#fff!important;box-shadow:none!important}" +
    "html[data-tema=dia] input:is([type=checkbox],[type=radio]){accent-color:#014f41}" +
    "@media print{.cse-tema-fila,.cse-tema{display:none}}";
  (document.head || H).appendChild(own);
  function cab(w) { var h = w.querySelector(":scope > .hdr, :scope > .header, :scope > .hero"), t = w.querySelector("h1"); if (!h) { h = t; while (h && h.parentElement !== w) h = h.parentElement; } if (h) h.classList.add("eco-cab"); }   // franja verde del encabezado
  function boton() { if (document.querySelector(".cse-tema")) return; var b = document.createElement("button"); b.type = "button"; b.className = "cse-tema"; b.setAttribute("role", "switch"); b.innerHTML = '<span class="so" aria-hidden="true">\u2600\uFE0E</span><span class="lu" aria-hidden="true">\u263E\uFE0E</span>'; b.setAttribute("aria-label", "Modo día");
    var paint = function () { b.setAttribute("aria-checked", on); b.title = on ? "Cambiar a modo noche" : "Cambiar a modo día"; }; paint();
    b.onclick = function () { on = !on; try { localStorage.setItem(KEY, on ? "dia" : "noche"); } catch (e) {} if (on) day(); else night(); paint(); };
    var sitio = document.querySelector("[data-cse-tema]"); if (sitio) { sitio.appendChild(b); return; }
    var w = document.querySelector("body > .wrap, body > .container") || document.body, f = document.createElement("div"); f.className = "cse-tema-fila"; f.appendChild(b); w.insertBefore(f, w.firstChild); cab(w);
    var y = f.getBoundingClientRect().top + window.pageYOffset; if (y < 8) f.style.marginTop = (8 - y - 6) + "px"; }
  if (on) { if (document.currentScript) day(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boton); else boton();
  window.addEventListener("storage", function (e) { if (e.key === KEY && (e.newValue === "dia") !== on) { var b = document.querySelector(".cse-tema"); if (b) b.click(); } });
})();