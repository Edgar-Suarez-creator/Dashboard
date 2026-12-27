// Control de entrada de la página en Cloudflare Pages. En GitHub Pages este archivo no hace nada.
// La clave NO va aquí: se guarda en Cloudflare como secreto CLAVE_ACCESO. Sin ese secreto la página queda cerrada para todos.
// Al cambiar la clave en Cloudflare se cierran todas las sesiones abiertas.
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
export async function claveCorrecta(clave, escrita) { return igual(await firma(clave, "clave:" + escrita), await firma(clave, "clave:" + clave)); }
export function leerCookie(txt) { for (const c of String(txt || "").split(";")) { const i = c.indexOf("="); if (i > 0 && c.slice(0, i).trim() === COOKIE) return c.slice(i + 1).trim(); } return ""; }

function pantalla(estado, aviso, conForma) {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Ingreso</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1220;color:#e6edf7;font:16px system-ui,sans-serif}form,div{width:min(330px,86vw)}h1{font-size:22px;margin:0 0 6px}p{color:#9fb0c8;margin:0 0 16px}.e{color:#ff9d9d}label{display:block;margin-bottom:6px}input,button{box-sizing:border-box;width:100%;padding:12px;border-radius:9px;font:inherit}input{border:1px solid #3a4a66;background:#111b2e;color:inherit}button{margin-top:12px;border:0;background:#1f9d6b;color:#fff;font-weight:600;cursor:pointer}</style></head><body>
${conForma ? `<form method="post"><h1>Ingreso</h1><p class="${aviso ? "e" : ""}">${aviso || "Escribe la clave para entrar."}</p><label for="c">Clave</label><input id="c" name="clave" type="password" autocomplete="current-password" required autofocus><button>Entrar</button></form>` : `<div><h1>Página cerrada</h1><p>${aviso}</p></div>`}</body></html>`;
  return new Response(html, { status: estado, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY", "Referrer-Policy": "same-origin" } });
}

export async function onRequest({ request, env, next }) {
  const clave = env.CLAVE_ACCESO;
  if (!clave || clave.length < 12) return pantalla(503, "Todavía no está habilitada.", false);
  const url = new URL(request.url), pase = leerCookie(request.headers.get("Cookie"));
  if (await paseValido(clave, pase, Date.now())) {
    // la entrada abre la app nueva; index.html sigue disponible porque la app lee de ahí la portada
    if (request.method === "GET" && url.pathname === "/" && request.headers.get("Sec-Fetch-Dest") === "document") return new Response(null, { status: 302, headers: { Location: "/nuevo" + url.search, "Cache-Control": "no-store" } });
    if (request.method === "POST") return new Response(null, { status: 303, headers: { Location: url.pathname + url.search } });
    const r = await next(), s = new Response(r.body, r);
    s.headers.set("Cache-Control", "private, no-cache"); s.headers.set("X-Robots-Tag", "noindex");
    return s;
  }
  if (request.method === "POST") {
    let escrita = "";
    try { escrita = String((await request.formData()).get("clave") || ""); } catch (e) { /* formulario inválido */ }
    if (escrita.length <= 200 && await claveCorrecta(clave, escrita))
      return new Response(null, { status: 303, headers: { Location: url.pathname + url.search, "Cache-Control": "no-store", "Set-Cookie": `${COOKIE}=${await crearPase(clave, Date.now())}; Path=/; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
    await new Promise(ok => setTimeout(ok, 1000));
    return pantalla(401, "La clave no es correcta.", true);
  }
  return pantalla(401, "", true);
}
