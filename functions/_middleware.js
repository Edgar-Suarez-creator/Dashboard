// Control de entrada de la página en Cloudflare Pages. En GitHub Pages este archivo no hace nada.
// La clave NO va aquí: se guarda en Cloudflare como secreto CLAVE_ACCESO. Sin ese secreto la página queda cerrada para todos.
// Se entra de dos formas:
//  · Cada persona, con el usuario y la clave que le da el administrador en «Administración». Los revisa la base (función `entrar`);
//    aquí no se guarda ninguna clave. Si le cambian la clave o el perfil, o la desactivan, su pase deja de servir en unos dos minutos.
//  · La cuenta de la página: "admin", o el que diga la variable USUARIO_ACCESO, con CLAVE_ACCESO. Es la de emergencia: sirve aunque la base no responda.
// Al cambiar CLAVE_ACCESO en Cloudflare se cierran todas las sesiones abiertas.
const COOKIE = "__Host-acceso", DIAS = 30, enc = new TextEncoder();

async function firma(clave, texto) {
  const k = await crypto.subtle.importKey("raw", enc.encode(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(texto)))].map(b => b.toString(16).padStart(2, "0")).join("");
}
// compara sin revelar en qué letra falla
function igual(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

export async function crearPase(clave, ahora) { const v = String(ahora + DIAS * 864e5); return v + "." + await firma(clave, "pase:" + v); }
export async function paseValido(clave, pase, ahora) {
  const [v, f, x] = String(pase || "").split(".");
  if (x !== undefined || !/^\d{13}$/.test(v) || !f || +v < ahora) return false;
  return igual(f, await firma(clave, "pase:" + v));
}
// Pase de una persona: sus datos firmados. `s` es el sello que da la base; cambia con la clave, el perfil o al desactivarla.
const a64 = o => btoa(String.fromCharCode(...enc.encode(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const de64 = x => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
export async function pasePersona(clave, p, ahora) { const x = a64({ v: ahora + DIAS * 864e5, u: p.usuario, n: p.nombre, s: p.sello }); return "p." + x + "." + await firma(clave, "persona:" + x); }
export async function leerPersona(clave, pase, ahora) {
  const [m, x, f, z] = String(pase || "").split(".");
  if (m !== "p" || !x || !f || z !== undefined || !igual(f, await firma(clave, "persona:" + x))) return null;
  try { const p = de64(x); return p.v > ahora && p.u && p.s ? p : null; } catch (e) { return null; }
}

// --- La base. La dirección y la clave pública salen de app/base.json, que build_cloudflare.py arma con la página publicada de Schedule.
let BASE = null;
async function llamar(env, url, fn, args) {   // { data } · { error, red }: `red` = la base no respondió o todavía no tiene esa función
  try {
    if (!BASE) { const r = await env.ASSETS.fetch(new URL("/app/base.json", url)); BASE = r.ok ? await r.json() : null; }
    if (!BASE || !/^https:\/\/[\w.-]+$/.test(BASE.url) || !BASE.key) return { error: "", red: true };
    const corte = new AbortController(), t = setTimeout(() => corte.abort(), 6000);
    try {
      const r = await fetch(`${BASE.url}/rest/v1/rpc/${fn}`, { method: "POST", signal: corte.signal, body: JSON.stringify(args), headers: { "Content-Type": "application/json", apikey: BASE.key, ...(BASE.key.startsWith("eyJ") ? { Authorization: "Bearer " + BASE.key } : {}) } });
      const j = await r.json().catch(() => null);
      return r.ok ? { data: j } : { error: String((j && j.message) || ""), red: r.status >= 500 || r.status === 404 || r.status === 429 };
    } finally { clearTimeout(t); }
  } catch (e) { return { error: "", red: true }; }
}
// ¿Sigue sirviendo el pase de esta persona? Se pregunta a la base cada dos minutos. Si no responde, se deja como estaba.
const VISTOS = new Map(), CADA = 120e3;
async function vigente(env, url, sello, ahora) {
  const v = VISTOS.get(sello); if (v && ahora - v.t < CADA) return v.ok;
  const r = await llamar(env, url, "pase_vigente", { p_sello: sello }), ok = r.red || r.error !== undefined ? (v ? v.ok : true) : r.data === true;
  if (VISTOS.size > 500) VISTOS.clear();
  VISTOS.set(sello, { t: r.red ? ahora - CADA + 20e3 : ahora, ok }); return ok;
}
// Freno por dirección: 8 fallos en 5 minutos. La base tiene además el suyo.
const FALLOS = new Map(), LAPSO = 300e3;
const frenado = (ip, ahora) => { const f = FALLOS.get(ip); return !!f && ahora - f.t < LAPSO && f.n >= 8; };
function fallo(ip, ahora) { const f = FALLOS.get(ip); if (FALLOS.size > 2000) FALLOS.clear(); FALLOS.set(ip, f && ahora - f.t < LAPSO ? { n: f.n + 1, t: f.t } : { n: 1, t: ahora }); }

export async function claveCorrecta(clave, escrita) { return igual(await firma(clave, "clave:" + escrita), await firma(clave, "clave:" + clave)); }
export function leerCookie(txt) { for (const c of String(txt || "").split(";")) { const i = c.indexOf("="); if (i > 0 && c.slice(0, i).trim() === COOKIE) return c.slice(i + 1).trim(); } return ""; }

// Pantalla de ingreso de Orinoco SRM (secciones 1, 13, 19 y 20 de app/estilo.css). Los estilos van aquí porque sin pase no se entrega ningún archivo.
const CSS = `
:root{--bg:#F1F2F0;--card:#FFF;--track:#EBEDEA;--ink:#111315;--ink2:#454A50;--ink3:#62686F;--line:rgba(17,19,21,.08);--line2:rgba(17,19,21,.16);--acc:#FF6B00;--acc-t:#B84A00;--acc-s:#FFF0E5;--sh:0 1px 2px rgba(17,19,21,.04),0 12px 28px -16px rgba(17,19,21,.14);color-scheme:light}
[data-theme=dark]{--bg:#090A0B;--card:#15171A;--track:#262A2F;--ink:#F4F5F3;--ink2:#CCD0D4;--ink3:#9DA3AA;--line:rgba(255,255,255,.08);--line2:rgba(255,255,255,.18);--acc:#FF7A1A;--acc-t:#FFA05C;--acc-s:rgba(255,122,26,.16);--sh:0 0 0 1px rgba(255,255,255,.06);color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:500 14px/1.45 Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
h1,p{margin:0}button,input{font:inherit;color:inherit}button{background:none;border:0;padding:0;cursor:pointer}:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.login{display:grid;place-items:center;min-height:100vh;min-height:100dvh;padding:24px}
.lf{width:min(100%,420px);padding:40px;border-radius:16px;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh);animation:entra .35s ease-out both}
@keyframes entra{from{opacity:0;transform:translateY(8px)}}@media (prefers-reduced-motion:reduce){.lf{animation:none}}
.logo{display:grid;gap:2px;padding-left:14px;border-left:3px solid var(--acc);line-height:1.25}.logo b{font-size:20px;font-weight:700;letter-spacing:-.025em}.logo small{font-size:14px;color:var(--ink3)}
#fl{display:grid;gap:8px;margin-top:24px;padding-top:24px;border-top:1px solid var(--line)}#fl h1{font-size:20px;font-weight:600;letter-spacing:-.015em;margin-bottom:8px}
#fl label{margin-top:8px;font-size:12px;font-weight:600;color:var(--ink2)}
#fl input{width:100%;height:46px;padding:0 14px;border-radius:10px;border:1px solid var(--line2);background:var(--card);transition:border-color .15s,box-shadow .15s}#fl input:focus{outline:0;border-color:var(--acc);box-shadow:0 0 0 3px var(--acc-s)}
.clave{position:relative}#fl .clave input{padding-right:48px}.icb{position:absolute;right:10px;top:10px;display:grid;place-items:center;width:26px;height:26px;border-radius:8px;color:var(--ink3)}.icb:hover,.icb[aria-pressed=true]{color:var(--ink);background:var(--track)}
.icb svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.err{color:var(--acc-t);font-size:12px;font-weight:600;min-height:18px;margin-top:4px}
.btn{width:100%;height:46px;border-radius:10px;background:var(--ink);color:var(--card);font-weight:600;transition:background .15s,transform .15s}.btn:hover{background:var(--ink2)}.btn:active{transform:scale(.98)}
@media (max-width:480px){.login{padding:16px}.lf{padding:28px 24px}}`;
const esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

function pantalla(estado, aviso, conForma, usuario = "") {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Ingresar · ATIP CSE</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style><script>try{document.documentElement.dataset.theme=localStorage.getItem("cse-tema2")==="dark"?"dark":"light"}catch(e){}</script></head><body><main class="login"><div class="lf"><div class="logo"><b>ATIP CSE</b><small>Caño Sur Este</small></div>
${conForma ? `<form id="fl" method="post"><h1>Ingresar</h1><label for="u">Usuario</label><input id="u" name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="80" required value="${esc(usuario)}"${usuario ? "" : " autofocus"}>
<label for="c">Clave</label><span class="clave"><input id="c" name="clave" type="password" autocomplete="current-password" maxlength="200" required${usuario ? " autofocus" : ""}><button type="button" class="icb" id="ver" aria-label="Ver la clave" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></span>
<p class="err" role="alert">${esc(aviso)}</p><button class="btn">Ingresar</button></form>
<script>ver.onclick=function(){var v=c.type==="password";c.type=v?"text":"password";ver.setAttribute("aria-pressed",v);ver.setAttribute("aria-label",v?"Ocultar la clave":"Ver la clave");c.focus()};try{sessionStorage.removeItem("cse-entrada")}catch(e){}
fl.onsubmit=function(){try{sessionStorage.setItem("cse-entrada",JSON.stringify({c:c.value.trim()}))}catch(e){}}</script>` : `<div id="fl"><h1>Página cerrada</h1><p>${esc(aviso)}</p></div>`}</div></main></body></html>`;
  return new Response(html, { status: estado, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY", "Referrer-Policy": "same-origin" } });
}

// Solo para mostrar quién entró; no dan acceso. `cse-base` va vacía con la cuenta de la página.
const nombres = p => [`cse-usuario=${encodeURIComponent(p.n)}; Path=/; Max-Age=${DIAS * 86400}; Secure; SameSite=Lax`, `cse-base=${encodeURIComponent(p.u)}; Path=/; Max-Age=${p.u ? DIAS * 86400 : 0}; Secure; SameSite=Lax`];
const conPase = (url, pase, p) => { const r = new Response(null, { status: 303, headers: { Location: url.pathname + url.search, "Cache-Control": "no-store" } }); for (const x of [`${COOKIE}=${pase}; Path=/; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Lax`, ...nombres(p)]) r.headers.append("Set-Cookie", x); return r; };
function sinPase(r) { for (const n of [COOKIE, "cse-usuario", "cse-base"]) r.headers.append("Set-Cookie", `${n}=; Path=/; Max-Age=0; Secure; SameSite=Lax`); return r; }

export async function onRequest({ request, env, next }) {
  const clave = env.CLAVE_ACCESO, usuarioOk = String(env.USUARIO_ACCESO || "admin").toLowerCase(), ahora = Date.now();
  if (!clave || clave.length < 12) return pantalla(503, "Todavía no está habilitada.", false);
  const url = new URL(request.url), pase = leerCookie(request.headers.get("Cookie")), doc = request.headers.get("Sec-Fetch-Dest") === "document";
  if (url.pathname === "/salir") return sinPase(new Response(null, { status: 303, headers: { Location: "/", "Cache-Control": "no-store" } }));
  let p = await paseValido(clave, pase, ahora) ? { u: "", n: usuarioOk } : await leerPersona(clave, pase, ahora);
  if (p && p.u && !await vigente(env, url, p.s, ahora)) { if (request.method !== "POST") return sinPase(pantalla(401, "Su acceso cambió. Ingrese de nuevo.", true, p.u)); p = null; }
  if (p) {
    // la entrada abre la app nueva; index.html sigue disponible porque la app lee de ahí la portada
    if (request.method === "GET" && url.pathname === "/" && doc) return new Response(null, { status: 302, headers: { Location: "/nuevo" + url.search, "Cache-Control": "no-store" } });
    if (request.method === "POST") return new Response(null, { status: 303, headers: { Location: url.pathname + url.search } });
    const r = await next(), s = new Response(r.body, r);
    if (doc) for (const x of nombres(p)) s.headers.append("Set-Cookie", x);
    s.headers.set("Cache-Control", "private, no-cache"); s.headers.set("X-Robots-Tag", "noindex");
    return s;
  }
  if (request.method === "POST") {
    let escrita = "", usuario = "";
    try { const f = await request.formData(); escrita = String(f.get("clave") || "").trim(); usuario = String(f.get("usuario") || "").trim().slice(0, 80); } catch (e) { /* formulario inválido */ }
    const ip = request.headers.get("CF-Connecting-IP") || "";
    if (frenado(ip, ahora)) return pantalla(429, "Demasiados intentos. Espere unos minutos.", true, usuario);
    if (escrita && usuario && escrita.length <= 200) {
      if (usuario.toLowerCase() === usuarioOk && await claveCorrecta(clave, escrita)) { FALLOS.delete(ip); return conPase(url, await crearPase(clave, ahora), { u: "", n: usuarioOk }); }
      const r = await llamar(env, url, "entrar", { p_usuario: usuario, p_clave: escrita }), e = [].concat(r.data || [])[0];
      if (e && e.sello && String(e.usuario).toLowerCase() === usuario.toLowerCase()) { FALLOS.delete(ip); VISTOS.set(e.sello, { t: ahora, ok: true }); return conPase(url, await pasePersona(clave, e, ahora), { u: e.usuario, n: e.nombre }); }
      if (/demasiados intentos/i.test(r.error || "")) return pantalla(429, "Demasiados intentos. Espere unos minutos.", true, usuario);
    }
    fallo(ip, ahora);
    await new Promise(ok => setTimeout(ok, 1000));
    return pantalla(401, "Usuario o clave incorrectos", true, usuario);
  }
  return pantalla(401, "", true);
}
