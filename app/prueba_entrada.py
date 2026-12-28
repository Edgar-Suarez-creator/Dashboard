# Prueba de functions/_middleware.js (la entrada en Cloudflare) sin Node ni Cloudflare: corre el archivo real en Edge sin ventana, con una base falsa.
# No sale ninguna petición: `fetch` y `env.ASSETS` son simulados. Las claves de aquí son inventadas.
# Uso: python app/prueba_entrada.py
import asyncio, functools, http.server, json, os, shutil, socket, subprocess, sys, tempfile, threading, urllib.request
import websockets
sys.stdout.reconfigure(encoding='utf-8')
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDGE = next(p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe') if os.path.exists(p))
PRUEBA = r"""
(async () => {
  const mal = []; let bien = 0; const ok = (c, t, x) => { c ? bien++ : mal.push(t + (x === undefined ? '' : ' · ' + String(x).slice(0, 160))); };
  // El navegador no deja leer ni poner Set-Cookie: se cambian Response y las cabeceras por unas que sí.
  class Cab { constructor(o = {}) { this.l = Object.entries(o).map(([k, v]) => [k.toLowerCase(), v]); } get(k) { const x = this.l.filter(y => y[0] === k.toLowerCase()); return x.length ? x.map(y => y[1]).join(', ') : null; } set(k, v) { this.l = this.l.filter(y => y[0] !== k.toLowerCase()); this.append(k, v); } append(k, v) { this.l.push([k.toLowerCase(), v]); } todas(k) { return this.l.filter(y => y[0] === k).map(y => y[1]); } }
  window.Response = class { constructor(b, o = {}) { this.body = b && b.body !== undefined ? b.body : b; this.status = o.status || 200; this.headers = new Cab(o.headers instanceof Cab ? {} : o.headers); if (o.headers instanceof Cab) this.headers.l = [...o.headers.l]; } };
  const espera = window.setTimeout; window.setTimeout = (f, ms) => espera(f, ms === 1000 ? 0 : ms);
  let reloj = 1.8e12; Date.now = () => reloj;
  // Base falsa
  const G = { 'clave-de-ana-1': { usuario: 'ana.prueba', nombre: 'Ana Prueba', rol: 'consulta', sello: 'sello-ana' }, 'clave-de-luis-1': { usuario: 'luis.prueba', nombre: 'Luis Prueba', rol: 'administrador', sello: 'sello-luis' } };
  let estado = 'bien'; const llamadas = [];
  window.fetch = async (u, o) => {
    const fn = String(u).split('/').pop(), a = JSON.parse(o.body); llamadas.push(fn);
    const r = (status, j) => ({ ok: status < 400, status, json: async () => j });
    if (estado === 'caida') throw new TypeError('sin red');
    if (estado === 'sinsql') return r(404, { message: 'Could not find the function' });
    if (estado === 'freno') return r(400, { message: 'Demasiados intentos fallidos. Espere unos minutos.' });
    if (fn === 'entrar') { const p = G[a.p_clave]; return p && p.usuario === a.p_usuario.toLowerCase() ? r(200, [p]) : r(400, { message: 'Clave incorrecta' }); }
    if (fn === 'pase_vigente') return r(200, Object.values(G).some(p => p.sello === a.p_sello));
    return r(404, {});
  };
  const env = { CLAVE_ACCESO: 'secreto-de-prueba-largo', ASSETS: { fetch: async () => ({ ok: true, json: async () => ({ url: 'https://base.prueba', key: 'publica-de-prueba' }) }) } };
  const M = await import('./functions/_middleware.js');
  const pide = async (ruta, { galleta = '', post = null, dest = 'document', ip = '1.1.1.1', e = env } = {}) => M.onRequest({ env: e, next: async () => new Response('contenido', { status: 200 }), request: { url: 'https://sitio.prueba' + ruta, method: post ? 'POST' : 'GET', headers: new Cab({ Cookie: galleta, 'Sec-Fetch-Dest': dest, 'CF-Connecting-IP': ip }), formData: async () => new Map(Object.entries(post || {})) } });
  const jar = r => r.headers.todas('set-cookie').map(x => x.split(';')[0]).join('; '), pase = r => (r.headers.todas('set-cookie').find(x => x.startsWith('__Host-acceso=')) || '').split(';')[0];
  const entra = (usuario, clave, x = {}) => pide('/', { post: { usuario, clave }, ...x });
  let r;

  r = await pide('/nuevo'); ok(r.status === 401 && r.body.includes('name="clave"') && !r.body.includes('contenido'), 'sin pase no se entrega nada', r.status);
  r = await pide('/app/base.json', { dest: 'empty' }); ok(r.status === 401, 'base.json también queda cerrado');
  r = await pide('/', { e: { ...env, CLAVE_ACCESO: '' } }); ok(r.status === 503, 'sin secreto, cerrada para todos');

  r = await entra('ana.prueba', 'clave-de-ana-1'); ok(r.status === 303 && pase(r).startsWith('__Host-acceso=p.'), 'una persona entra con su usuario y su clave', r.status);
  const ana = pase(r); ok(jar(r).includes('cse-usuario=Ana%20Prueba') && jar(r).includes('cse-base=ana.prueba'), 'dice quién entró', jar(r));
  ok(!r.headers.l.flat().join().includes('clave-de-ana') && r.headers.todas('set-cookie')[0].includes('HttpOnly') && r.headers.todas('set-cookie')[0].includes('Secure'), 'el pase no trae la clave y no lo lee la página');
  r = await pide('/', { galleta: ana }); ok(r.status === 302 && r.headers.get('Location') === '/nuevo', 'la entrada abre la app nueva');
  r = await pide('/nuevo', { galleta: ana }); ok(r.status === 200 && r.body === 'contenido', 'con el pase se ve la página', r.status);
  r = await entra('ANA.Prueba', ' clave-de-ana-1 '); ok(r.status === 303, 'mayúsculas del usuario y espacios sobrantes no estorban');
  r = await entra('ana.prueba', 'clave-de-luis-1', { ip: '2' }); ok(r.status === 401 && !pase(r), 'la clave de otra persona no sirve');
  r = await entra('ana.prueba', 'otra-cosa', { ip: '2' }); ok(r.status === 401 && r.body.includes('Usuario o clave incorrectos') && r.body.includes('ana.prueba'), 'clave mala');
  r = await entra('', '', { ip: '2' }); ok(r.status === 401, 'vacío no entra');
  r = await entra('"><script>x', 'zzz', { ip: '2' }); ok(!r.body.includes('"><script>x'), 'el usuario escrito no se inyecta en la página');

  // La cuenta de la página
  r = await entra('admin', 'secreto-de-prueba-largo'); const adm = pase(r); ok(r.status === 303 && !adm.includes('=p.') && /cse-base=;/.test(jar(r) + ';'), 'la cuenta de la página entra y no queda como persona', jar(r));
  r = await pide('/nuevo', { galleta: adm }); ok(r.status === 200, 'y ve la página');
  r = await entra('ana.prueba', 'secreto-de-prueba-largo', { ip: '3' }); ok(r.status === 401, 'la clave de la página no sirve con otro usuario');

  // Pases alterados
  const [q, x, f] = ana.split('=').slice(1).join('=').split('.'), otro = btoa(JSON.stringify({ v: reloj + 9e9, u: 'luis.prueba', n: 'x', s: 'sello-luis' })).replace(/=+$/, '');
  for (const [t, p] of [['datos cambiados', `${q}.${otro}.${f}`], ['firma cambiada', `${q}.${x}.${'0'.repeat(64)}`], ['sin firma', `${q}.${x}`], ['de más', `${q}.${x}.${f}.1`], ['basura', 'p.%%%.x']]) { r = await pide('/nuevo', { galleta: '__Host-acceso=' + p }); ok(r.status === 401, 'pase alterado: ' + t, r.status); }
  r = await pide('/nuevo', { galleta: ana, e: { ...env, CLAVE_ACCESO: 'otro-secreto-de-prueba' } }); ok(r.status === 401, 'al cambiar el secreto se cierran las sesiones');

  // El administrador cambia la clave o desactiva a la persona: el sello cambia
  llamadas.length = 0; await pide('/a', { galleta: ana, dest: 'empty' }); await pide('/b', { galleta: ana, dest: 'empty' }); ok(llamadas.length <= 1, 'no pregunta a la base en cada archivo', llamadas.length);
  G['clave-de-ana-1'].sello = 'sello-nuevo'; reloj += 121e3; r = await pide('/nuevo', { galleta: ana }); ok(r.status === 401 && r.body.includes('Su acceso cambió') && jar(r).includes('__Host-acceso='), 'el pase anterior deja de servir en dos minutos', r.status);
  r = await entra('ana.prueba', 'clave-de-ana-1'); const ana2 = pase(r); r = await pide('/nuevo', { galleta: ana2 }); ok(r.status === 200, 'y vuelve a entrar');
  r = await pide('/nuevo', { galleta: ana, post: { usuario: 'ana.prueba', clave: 'clave-de-ana-1' } }); ok(r.status === 303 && pase(r), 'con un pase viejo puede ingresar de nuevo');

  // La base no responde, o todavía no se ha corrido el SQL
  estado = 'caida'; reloj += 121e3; r = await pide('/nuevo', { galleta: ana2 }); ok(r.status === 200, 'con la base caída, quien ya estaba adentro sigue', r.status);
  r = await entra('luis.prueba', 'clave-de-luis-1', { ip: '4' }); ok(r.status === 401, 'pero nadie nuevo entra'); r = await entra('admin', 'secreto-de-prueba-largo', { ip: '4' }); ok(r.status === 303, 'salvo la cuenta de la página');
  estado = 'sinsql'; r = await entra('luis.prueba', 'clave-de-luis-1', { ip: '5' }); ok(r.status === 401, 'sin el SQL solo entra la cuenta de la página'); r = await entra('admin', 'secreto-de-prueba-largo', { ip: '5' }); ok(r.status === 303, 'que sí entra');
  estado = 'freno'; r = await entra('luis.prueba', 'mala', { ip: '6' }); ok(r.status === 429 && r.body.includes('Demasiados intentos'), 'avisa el freno de la base'); estado = 'bien';

  // Freno por dirección
  for (let i = 0; i < 8; i++) r = await entra('ana.prueba', 'mala' + i, { ip: '9' }); ok(r.status === 401, 'ocho fallos'); llamadas.length = 0;
  r = await entra('ana.prueba', 'clave-de-ana-1', { ip: '9' }); ok(r.status === 429 && !llamadas.length, 'al noveno espera, sin llamar a la base', r.status);
  r = await entra('ana.prueba', 'clave-de-ana-1', { ip: '8' }); ok(r.status === 303, 'otra dirección no se afecta'); reloj += 301e3; r = await entra('ana.prueba', 'clave-de-ana-1', { ip: '9' }); ok(r.status === 303, 'a los cinco minutos se libera');

  // Salir y vencimiento
  r = await pide('/salir', { galleta: ana2 }); ok(r.status === 303 && ['__Host-acceso=', 'cse-usuario=', 'cse-base='].every(k => r.headers.todas('set-cookie').some(c => c.startsWith(k + ';') && c.includes('Max-Age=0'))), 'salir borra las tres');
  r = await entra('ana.prueba', 'clave-de-ana-1'); const ult = pase(r); reloj += 31 * 864e5; r = await pide('/nuevo', { galleta: ult }); ok(r.status === 401, 'el pase vence a los 30 días', r.status);
  return JSON.stringify({ bien, mal });
})()
"""


async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=RAIZ)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with socket.socket() as s: s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]
    perfil = tempfile.mkdtemp(prefix='edge_entrada_cse_'); proc = subprocess.Popen([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-sync', f'--remote-debugging-port={p}', '--remote-allow-origins=*', f'--user-data-dir={perfil}', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try: json.load(urllib.request.urlopen(f'http://127.0.0.1:{p}/json')); break
            except Exception: await asyncio.sleep(.3)
        t = json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{p}/json/new?http://127.0.0.1:{srv.server_port}/app/sesion.css', method='PUT')))   # una página liviana del mismo origen
        async with websockets.connect(t['webSocketDebuggerUrl'], max_size=None) as ws:
            for i in range(100, 200):   # espera a que esa página haya cargado
                await ws.send(json.dumps({'id': i, 'method': 'Runtime.evaluate', 'params': {'expression': "document.readyState + location.port", 'returnByValue': True}})); r = json.loads(await asyncio.wait_for(ws.recv(), 30))
                if r.get('result', {}).get('result', {}).get('value') == f'complete{srv.server_port}': break
                await asyncio.sleep(.2)
            await ws.send(json.dumps({'id': 1, 'method': 'Runtime.evaluate', 'params': {'expression': PRUEBA.replace("'./functions/", f"'http://127.0.0.1:{srv.server_port}/functions/"), 'awaitPromise': True, 'returnByValue': True}}))
            while True:
                r = json.loads(await asyncio.wait_for(ws.recv(), 60))
                if r.get('id') == 1: break
        if 'exceptionDetails' in r.get('result', r): print('✗ no corrió:', json.dumps(r.get('result', r), ensure_ascii=False)[:900]); return 1
        d = json.loads(r['result']['result']['value'])
        for x in d['mal']: print('   ✗', x)
        print(f"FIN · {d['bien']} comprobaciones bien · {len(d['mal'])} mal"); return 1 if d['mal'] else 0
    finally:
        proc.terminate()
        try: proc.wait(8)
        except Exception: proc.kill()
        srv.shutdown(); shutil.rmtree(perfil, ignore_errors=True)

sys.exit(asyncio.run(main()))
