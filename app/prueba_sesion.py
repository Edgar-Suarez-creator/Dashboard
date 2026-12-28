# Prueba del ingreso, los roles, la ventana de usuarios y la sesión de Schedule (Edge sin ventana, sin Node).
#   python app/prueba_sesion.py [a|b|c|d|abcd] [carpeta para las capturas] [puerto de Edge]
# Las cuatro partes no dependen entre sí: se pueden correr a la vez, cada una con su propio servidor y navegador.
# Necesita: pip install websockets
#
# No toca la base real. Levanta su propio servidor en 127.0.0.1, que entrega el repositorio y, en la página de Schedule,
# cambia la dirección y la clave de la base por las de un servidor falso (él mismo). Así, aunque algo intentara llamar a la
# base, solo podría llegar aquí, y se cuenta. Además Edge bloquea supabase por nombre y por dirección.
import asyncio, base64, itertools, json, os, re, shutil, socket, subprocess, sys, tempfile, threading, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ThreadingHTTPServer.request_queue_size = 256   # con 5, el valor de fábrica, el navegador pierde archivos y la app no abre
import websockets
sys.stdout.reconfigure(encoding='utf-8')
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDGE = next((p for p in (os.path.join(os.environ.get(v, ''), 'Microsoft', 'Edge', 'Application', 'msedge.exe') for v in ('ProgramFiles(x86)', 'ProgramFiles')) if os.path.exists(p)), None)
FOTOS = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else tempfile.mkdtemp(prefix='sesion_cse_')
PARTES = sys.argv[1] if len(sys.argv) > 1 else 'abcd'
def libre():
    with socket.socket() as s: s.bind(('127.0.0.1', 0)); return s.getsockname()[1]
PUERTO_EDGE = int(sys.argv[3]) if len(sys.argv) > 3 else libre()
os.makedirs(FOTOS, exist_ok=True)

# --- Servidor falso --------------------------------------------------------------------
F = {'modo': 'nuevo', 'key': 'sb_publishable_prueba', 'llamadas': [], 'cab': [], 'filas': [], 'usuarios': {}, 'espera': 0}
SIEMPRE = {'clave-admin-falsa': ['admin.falso', 'Administrador falso', 'administrador', []], 'clave-editor-falsa': ['editor.falso', 'Editor falso', 'editor', ['tracking']],
           'clave-encargado-falsa': ['encargado.falso', 'Encargado falso', 'encargado', ['inventarios']], 'clave-rutina-falsa': ['rutina.falsa', 'Rutina falsa', 'rutina', []]}
class Falso(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=RAIZ, **k)
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def responde(self, codigo, obj):
        b = json.dumps(obj).encode(); self.send_response(codigo); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if self.path.startswith(('/rest/', '/storage/')):
            F['llamadas'].append('GET'); F['cab'].append(dict(self.headers))
            if F['modo'] == 'caida': return self.responde(503, {'message': 'servicio detenido'})
            if 'select=id' in self.path: return self.responde(200, [{'id': f['id']} for f in F['filas']] if 'offset=0' in self.path else [])
            return self.responde(200, F['filas'] if 'offset=0' in self.path else [])
        if self.path.split('?')[0].endswith('Schedule_ATIP_Publico.html'):
            t = open(os.path.join(RAIZ, 'Schedule', 'Avisos', 'Schedule_ATIP_Publico.html'), encoding='utf-8').read()
            t, a = re.subn(r'(\bSB_URL\s*=\s*)"[^"]+"', lambda m: f'{m[1]}"http://127.0.0.1:{self.server.server_port}"', t); t, b = re.subn(r'(\bSB_KEY\s*=\s*)"[^"]+"', lambda m: f'{m[1]}"{F["key"]}"', t)
            assert a and b, 'no se pudo cambiar la dirección de la base'
            z = t.encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(z))); self.end_headers(); self.wfile.write(z); return
        super().do_GET()
    def do_POST(self):
        cuerpo = self.rfile.read(int(self.headers.get('Content-Length') or 0)); fn = self.path.split('/')[-1]; F['cab'].append(dict(self.headers))
        if self.path.startswith('/storage/'): F['llamadas'].append('subida'); F['subida'] = (self.path, len(cuerpo)); return self.responde(200, {'Key': 'ok'})
        a = json.loads(cuerpo or b'{}'); F['llamadas'].append(fn); F['args'] = a; u = SIEMPRE.get(a.get('p_clave'))
        if F['espera']: threading.Event().wait(F['espera'])
        if F['modo'] == 'caida': return self.responde(503, {'message': 'servicio detenido'})
        viejas = {'quien_soy', 'registrar_movimiento', 'borrar_movimientos', 'ver_directorio', 'ver_cedulas'}
        if F['modo'] == 'viejo' and fn not in viejas: return self.responde(404, {'code': 'PGRST202', 'message': f'Could not find the function public.{fn}(p_clave) in the schema cache'})
        if fn in viejas and (not u or u[2] not in ('administrador', 'editor')): return self.responde(400, {'message': 'Clave de edición incorrecta'})
        if not u: return self.responde(400, {'message': 'Clave incorrecta'})
        if fn == 'quien_soy': return self.responde(200, [{'nombre': u[1], 'admin': u[2] == 'administrador'}])
        if fn == 'mi_usuario': return self.responde(200, [dict(zip(('usuario', 'nombre', 'rol', 'fuentes'), u))])
        if fn == 'usuarios_lista': return self.responde(200, [dict(zip(('usuario', 'nombre', 'rol', 'fuentes', 'activo'), v + [True])) for v in SIEMPRE.values()])
        if fn == 'clave_cambiar': SIEMPRE[a['p_clave_nueva']] = SIEMPRE.pop(a['p_clave']); return self.responde(200, True)
        if fn == 'usuario_guardar':
            k = next((k for k, v in SIEMPRE.items() if v[0] == a['p_usuario']), None); v = [a['p_usuario'], a['p_nombre'], a['p_rol'], a['p_fuentes']]
            if k: SIEMPRE.pop(k)
            SIEMPRE[a['p_clave_nueva'] or k] = v; return self.responde(200, [])
        if fn == 'ver_directorio': return self.responde(200, [{'nombre': F.get('persona', ''), 'cc': '99999999', 'correo': 'nadie@ejemplo.test'}])
        if fn == 'registrar_movimiento': F['filas'].append({'id': len(F['filas']) + 1, 'ts': '2026-12-27T12:00:00Z', 'por': a['p_por'], 'tipo': a['p_tipo'], 'txt': a['p_txt'], 'datos': a['p_datos']}); return self.responde(200, None)
        if fn == 'borrar_movimientos': n = len(F['filas']); F['filas'] = [f for f in F['filas'] if f['id'] not in a['p_ids']]; return self.responde(200, n - len(F['filas']))
        return self.responde(200, [])

# --- Edge --------------------------------------------------------------------------------
class Nav:
    async def __aenter__(self):
        self.perfil = tempfile.mkdtemp(prefix='edge_sesion_cse_'); p = PUERTO_EDGE
        self.proc = subprocess.Popen([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-sync', f'--remote-debugging-port={p}', '--remote-allow-origins=*',
            '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND , MAP *.supabase.in ~NOTFOUND', f'--user-data-dir={self.perfil}', '--window-size=1280,900', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(60):
            try: json.load(urllib.request.urlopen(f'http://127.0.0.1:{p}/json')); break
            except Exception: await asyncio.sleep(.3)
        await asyncio.sleep(1.2); t = json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{p}/json/new?about:blank', method='PUT')))
        self.ws = await websockets.connect(t['webSocketDebuggerUrl'], max_size=None); self.n = 0; self.errores = []; self.fuera = []
        for m, q in [('Page.enable', {}), ('Runtime.enable', {}), ('Log.enable', {}), ('Network.enable', {}), ('Network.setBlockedURLs', {'urls': ['*supabase.co/*', '*supabase.in/*']}), ('Network.setCacheDisabled', {'cacheDisabled': True})]: await self.cmd(m, q)
        return self
    async def __aexit__(self, *a):
        try: await self.cmd('Browser.close')
        except Exception: pass
        try: self.proc.wait(8)
        except Exception: self.proc.kill()
        shutil.rmtree(self.perfil, ignore_errors=True)
    def evento(self, r):
        m, p = r.get('method'), r.get('params', {})
        if m == 'Runtime.exceptionThrown': self.errores.append('excepción: ' + str(p['exceptionDetails'].get('exception', {}).get('description', p['exceptionDetails'].get('text')))[:250])
        elif m == 'Runtime.consoleAPICalled' and p['type'] == 'error': self.errores.append('consola: ' + ' '.join(str(x.get('value', x.get('description', ''))) for x in p['args'])[:250])
        elif m == 'Log.entryAdded' and p['entry']['level'] == 'error' and '127.0.0.1' in p['entry'].get('url', '') and 'favicon' not in p['entry']['url'] and not any(p['entry']['url'].endswith('app/' + f) and not os.path.exists(os.path.join(RAIZ, 'app', f)) for f in ('cargas.js', 'cargas.css')):   # la app funciona aunque falte la carga de datos
            self.errores.append('registro: ' + p['entry']['text'][:120] + ' · ' + p['entry']['url'].split('/', 3)[-1][:80])
        elif m == 'Network.requestWillBeSent' and 'supabase' in p['request']['url']: self.fuera.append(p['request']['method'])
    async def cmd(self, m, q=None):
        self.n += 1; i = self.n; await self.ws.send(json.dumps({'id': i, 'method': m, 'params': q or {}}))
        while True:
            r = json.loads(await asyncio.wait_for(self.ws.recv(), 90))
            if r.get('id') == i:
                if 'error' in r: raise RuntimeError(r['error'])
                return r['result']
            self.evento(r)
    async def js(self, e):
        if e.startswith('(async'): e = 'await ' + e   # en modo REPL una promesa suelta no se espera
        r = await self.cmd('Runtime.evaluate', {'expression': e, 'awaitPromise': True, 'returnByValue': True, 'replMode': True})
        if 'exceptionDetails' in r: raise RuntimeError(json.dumps(r['exceptionDetails'], ensure_ascii=False)[:600])
        return r['result'].get('value')
    async def hasta(self, e, s=20):
        for _ in range(int(s / .1)):
            if await self.js(e): return True
            await asyncio.sleep(.1)
        return False
    async def ir(self, url):
        await self.cmd('Page.navigate', {'url': 'about:blank'}); await self.cmd('Page.navigate', {'url': BASE + url})
        if not await self.hasta("!!document.querySelector('.puerta .btn, .puerta [data-u]') || !!document.querySelector('#vista .cab') && !document.querySelector('#vista > .cargando')", 40): raise RuntimeError('no abrió ' + url)
        await self.js("window.SS = await import('./app/sesion.js'); 1")
        await asyncio.sleep(.3)
    async def medida(self, w, h, oscuro=False):
        await self.cmd('Emulation.setDeviceMetricsOverride', {'width': w, 'height': h, 'deviceScaleFactor': 1, 'mobile': False}); await self.js(f"document.documentElement.dataset.theme = '{'dark' if oscuro else 'light'}'"); await asyncio.sleep(.35)
    async def foto(self, nombre):
        r = await self.cmd('Page.captureScreenshot', {'format': 'png'}); open(os.path.join(FOTOS, nombre + '.png'), 'wb').write(base64.b64decode(r['data']))
    async def clic(self, sel): return await self.js(f"(() => {{ const x = [...document.querySelectorAll({json.dumps(sel)})].find(b => b.offsetWidth); if (!x) return false; x.click(); return true; }})()")

BIEN, MAL = [], []
def ok(cond, texto, extra=''):
    (BIEN if cond else MAL).append(texto)
    if not cond: print('   ✗', texto, str(extra)[:300], flush=True)
def parte(t): print(f'## {t} · {len(BIEN)} bien, {len(MAL)} mal', flush=True)
# Lo que se sale de la ventana, de la barra o del cuadro abierto.
DESBORDE = r"""(() => { const mal = [], W = innerWidth, d = document.getElementById('dlg'), v = x => x.offsetWidth && getComputedStyle(x).visibility !== 'hidden', n = x => (x.className && x.className.baseVal === undefined ? '.' + x.className : x.tagName) + ' «' + x.textContent.trim().slice(0, 30) + '»';
 if (document.documentElement.scrollWidth > W) mal.push('página ' + document.documentElement.scrollWidth);
 document.querySelectorAll('.tope *').forEach(x => { if (!v(x) || x.closest('svg')) return; const r = x.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) mal.push('barra ' + n(x)); });
 const hs = [...document.querySelectorAll('.tope-a > *, .miga > *')].filter(v).map(x => [x, x.getBoundingClientRect()]).filter(x => x[1].width); hs.forEach(([a, r], i) => hs.slice(i + 1).forEach(([b, s]) => { if (r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1) mal.push('se montan ' + n(a) + ' y ' + n(b)); }));
 if (d.open) { const c = d.getBoundingClientRect(); if (d.scrollWidth > d.clientWidth + 1) mal.push('ventana ' + d.scrollWidth + ' > ' + d.clientWidth); if (c.right > W + 1 || c.left < -1) mal.push('ventana fuera'); d.querySelectorAll('*').forEach(x => { if (!v(x) || x.closest('svg') || x.closest('.rollo')) return; const r = x.getBoundingClientRect(); if (r.right > c.right + 1 || r.left < c.left - 1) mal.push('en ventana ' + n(x)); if (x.matches('button, .ins') && x.scrollWidth > x.clientWidth + 2) mal.push('cortado ' + n(x)); }); }
 return [...new Set(mal)].slice(0, 6); })()"""
async def revisa(n, nombre, fotos=True):
    for w, a in ((1280, 900), (390, 844)):
        for osc in (False, True):
            await n.medida(w, a, osc); r = await n.js(DESBORDE); ok(not r, f'{nombre} · {w} px · {"oscuro" if osc else "claro"} sin desbordes', r)
            if fotos: await n.foto(f'{nombre}_{w}{"_osc" if osc else ""}')
    await n.medida(1280, 900)
# Con la galleta de Cloudflare la app abre sin usuario propio y la clave se pide en la ventana; sin ella, primero sale la entrada.
async def galleta(n, si):
    if si: await n.cmd('Network.setCookie', {'url': BASE, 'name': 'cse-usuario', 'value': 'Prueba'})
    else: await n.cmd('Network.deleteCookies', {'url': BASE, 'name': 'cse-usuario'})
PUERTA = "!!document.querySelector('.puerta')"
DONDE = ':is(.puerta, #dlg[open])'
async def pide(n):
    if not await n.js(PUERTA): await n.js("document.querySelector('[data-a=ses-entrar]').click()")   # en pantalla ancha ese menú está oculto: la cuenta va abajo a la izquierda
async def entra_sim(n, u):
    await pide(n); await n.hasta(f"!!document.querySelector('{DONDE} [data-u]')", 5); r = await n.clic(f'{DONDE} [data-u="{u}"]'); await n.hasta("!!document.querySelector('.app #vista h1')", 8); await asyncio.sleep(.25); return r
async def entra_real(n, clave):
    await pide(n); await n.hasta(f"!!document.querySelector('{DONDE} #ses-clave')", 5)
    await n.js(f"document.getElementById('ses-clave').value = {json.dumps(clave)}; document.getElementById('ses-f').requestSubmit()"); await n.hasta(f"!document.querySelector('{DONDE} #ses-ok[disabled]')", 10); await asyncio.sleep(.2)
SES = 'window.SS'   # el módulo de la sesión; lo deja a mano Nav.ir
CLAVES = "JSON.stringify(Object.keys(localStorage).filter(k => /^cse-sch\\.(clave|editor|admin|usuario|rol|fuentes)$/.test(k)).sort())"
MENU = "[...document.querySelectorAll('#ses-m .ses-p li.si, #ses-m .ses-a button')].map(x => x.textContent.trim())"
SCH = "(await import('./app/s/schedule_base.js')).R"

ven = {'admin.prueba': ('Administrador', 1, 1), 'editor.prueba': ('Editor', 1, 0), 'encargado.prueba': ('Encargado', 0, 0), 'consulta.prueba': ('Consulta', 0, 0)}
EDITA = "!!document.querySelector('.sch.ed')"
def formulario(n):
    async def llena(**k):
        await n.js("(() => { const f = document.getElementById('us-f'), v = %s; for (const [k, x] of Object.entries(v)) { if (k === 'fuentes') f.querySelectorAll('[name=fuente]').forEach(i => i.checked = x.includes(i.value)); else if (k === 'activo') f.elements.activo.checked = x; else { f.elements[k].value = x; f.elements[k].dispatchEvent(new Event('change', { bubbles: true })); } } })()" % json.dumps(k))
    async def guarda(): await n.js("document.getElementById('us-f').requestSubmit()"); await asyncio.sleep(.25); return await n.js("(document.querySelector('#us-f .err') || {}).textContent || ''")
    return llena, guarda

async def parte_a(n):
    llena, guarda = formulario(n)
    # 1. Regla de permisos: todas las combinaciones de rol, acción y fuente, contra la tabla del contrato.
    await n.ir('nuevo.html?sim=1#garantias')
    fuentes = await n.js(f"{SES}.FUENTES.map(x => x[0])")
    ok(sorted(fuentes) == sorted('taladro taladro_ruta estaciones tracking inventarios preservacion dossieres_ext dossieres_fac consolidado_qa garantias ida'.split()), 'las 11 fuentes del contrato', fuentes)
    roles = ['administrador', 'editor', 'encargado', 'consulta', 'rutina', 'otro', '', 'constructor']; suyas = ['inventarios', 'ida']; combos = 0
    dado = json.loads(await n.js(f"const s_ = {SES}; JSON.stringify({json.dumps(roles)}.map(rol => {json.dumps(['subir', 'historial', 'schedule', 'usuarios', 'actividad', 'borrar', 'inventada'])}.map(a => {json.dumps(fuentes + ['', 'ajena'])}.map(f => s_.permite({{ usuario: 'x', nombre: 'x', rol, fuentes: {json.dumps(suyas)} }}, a, f)))))"))
    for (i, rol), (j, acc), (k, f) in itertools.product(enumerate(roles), enumerate(['subir', 'historial', 'schedule', 'usuarios', 'actividad', 'borrar', 'inventada']), enumerate(fuentes + ['', 'ajena'])):
        debe = {'subir': bool(f) and (rol == 'administrador' or rol in ('editor', 'encargado') and f in suyas), 'historial': rol in roles[:4], 'schedule': rol in roles[:2], 'usuarios': rol == 'administrador', 'actividad': rol == 'administrador', 'borrar': rol == 'administrador', 'inventada': False}[acc]
        ok(dado[i][j][k] is debe, f'permite({rol or "sin rol"}, {acc}, {f or "sin fuente"}) = {debe}', dado[i][j][k]); combos += 1
    ok(await n.js(f"['subir','historial','schedule','usuarios'].every(a => !{SES}.puede(a, 'ida'))"), 'sin ingresar no puede nada')
    parte(f'Permisos ({combos} combinaciones)')

    # 2. Los cuatro roles en simulación.
    ok(await n.js(PUERTA + " && !document.querySelector('.app') && !document.querySelector('[data-a=ses-entrar]')"), 'sin usuario sale la entrada y no los tableros')
    ok(await n.js("[...document.querySelectorAll('.puerta [data-u]')].length") == 4, 'la entrada ofrece los cuatro roles'); ok('Rutina' not in await n.js("document.querySelector('.puerta').innerText"), 'rutina no aparece para ingresar'); await revisa(n, 'ingresar_sim')
    for u, (rol, sch, adm) in ven.items():
        await n.js(f"window.__avisos = 0; window.__quita = {SES}.alCambiar(() => __avisos++)")
        ok(await entra_sim(n, u), f'{rol}: entra'); t = await n.js("document.getElementById('ses').innerText"); ok(rol in t and 'de prueba' in t, f'{rol}: nombre y rol en la barra', t)
        ok(await n.js('__avisos') == 1, f'{rol}: un solo aviso de cambio')
        await n.clic('#bses'); m = await n.js(MENU)
        ok(('Administración' in m) == bool(adm) and await n.js("document.getElementById('badm').hidden") != bool(adm), f'{rol}: «Administración» solo si administra', m); ok('Cambiar mi clave' in m, f'{rol}: puede cambiar su clave', m); ok(any(x.startswith('Edita el Schedule') for x in m) == bool(sch), f'{rol}: permiso de Schedule en palabras', m); ok('Ve el historial de cargas' in m, f'{rol}: historial', m); ok('Salir' in m, f'{rol}: salir')
        await revisa(n, 'menu_' + rol.lower(), u in ('admin.prueba', 'encargado.prueba')); ok(await n.js(CLAVES) == '[]', f'{rol}: en simulación no se guarda nada')
        await n.js("document.body.click()"); ok(await n.js("document.getElementById('ses-m').hidden"), f'{rol}: el menú se cierra con un clic fuera')
        await n.clic('#bses'); await n.js("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))"); ok(await n.js("document.getElementById('ses-m').hidden"), f'{rol}: el menú se cierra con Esc')
        await n.clic('#bses'); await n.clic('[data-a=ses-salir]'); await asyncio.sleep(.1); ok(await n.js(PUERTA + ' && ' + SES + '.usuario() === null'), f'{rol}: sale y vuelve a la entrada'); await n.js('__quita()')
    r = await n.js("(async () => { const s = " + SES + ", c = { e: {}, dialogo: h => { const d = document.getElementById('dlg'); d.innerHTML = h; if (!d.open) d.showModal(); }, cerrar: () => document.getElementById('dlg').close() }; const p = s.ingresar(c); document.getElementById('dlg').close(); return await p; })()"); ok(r is False, 'cerrar la ventana devuelve false')
    parte('Roles, menú y salida')

    # 3. Usuarios, simulado.
    ok(await n.js("(async () => (await " + SES + ".rpc('usuarios_lista')).error.message)()") != '', 'sin sesión, la llamada simulada falla')
    await entra_sim(n, 'admin.prueba'); await n.clic('#bses'); await n.clic('[data-a=ses-usuarios]'); ok(await n.hasta("document.querySelectorAll('.us-l li').length === 5"), 'lista de usuarios'); await revisa(n, 'usuarios_lista')
    # Perfiles y registro de actividad.
    await n.clic('[data-adm=perfiles]'); await asyncio.sleep(.2); M = json.loads(await n.js("JSON.stringify([...document.querySelectorAll('.us-m tbody tr')].map(r => [...r.children].map(x => x.textContent.trim())))")); await revisa(n, 'perfiles'); ok(len(M) == 10 and all(len(f) == 5 for f in M), 'matriz de 10 funciones por 4 perfiles', M)
    ok(all(f[1] != '—' for f in M), 'el administrador tiene acceso a todo', M); ok([f[0] for f in M if f[4] != '—'] == ['Consultar los tableros y el asistente', 'Descargar información', 'Consultar el historial de cargas'], 'consulta solo ve información', M)
    ok(all(f[2] == f[3] == f[4] == '—' for f in M if f[0].startswith(('Eliminar', 'Gestionar', 'Consultar el registro'))) and sum(f[0].startswith(('Eliminar', 'Gestionar', 'Consultar el registro')) for f in M) == 3, 'eliminar, gestionar y auditar: solo el administrador', M)
    await n.clic('[data-adm=actividad]'); ok(await n.hasta("document.querySelectorAll('.us-r li').length === 3"), 'registro de actividad'); await revisa(n, 'actividad'); await n.clic('[data-adm=usuarios]'); await n.hasta("document.querySelectorAll('.us-l li').length === 5")
    await n.clic('#us-nuevo'); await revisa(n, 'usuario_nuevo')
    ks = json.loads(await n.js("(() => { const v = []; for (let i = 0; i < 3; i++) { document.getElementById('us-azar').click(); v.push([document.querySelector('#us-gk code').textContent, document.getElementById('us-k').value, document.getElementById('us-k2').value]); } return JSON.stringify(v); })()")); ok(all(re.fullmatch(r'([a-km-np-z2-9]{4}-){3}[a-km-np-z2-9]{4}', a) and a == b == d for a, b, d in ks) and len({a for a, *_ in ks}) == 3, 'genera claves al azar y llena los dos campos', len(ks)); await revisa(n, 'usuario_clave_generada')
    await n.js("(() => { const k = document.getElementById('us-k'); k.value = ''; k.dispatchEvent(new Event('input', { bubbles: true })); })()"); ok(await n.js("document.getElementById('us-gk').hidden && !document.querySelector('#us-gk code').textContent"), 'al escribir otra, la generada se borra')
    ok(await n.js("[...document.querySelectorAll('#us-r option')].map(o => o.value).join()") == 'administrador,editor,encargado,consulta', 'no ofrece crear rutina')
    for rol, si in (('administrador', 0), ('editor', 1), ('encargado', 1), ('consulta', 0)): await llena(rol=rol); ok(await n.js("!document.getElementById('us-fs').hidden") == bool(si), f'fuentes solo para encargado y editor: {rol}')
    await llena(nombre='Persona de prueba', usuario='con espacio', rol='encargado', clave='larga-de-prueba', clave2='larga-de-prueba', fuentes=['qa']); ok('sin espacios' in await guarda(), 'usuario con espacio')
    await llena(usuario='editor.prueba'); ok('Ya hay' in await guarda(), 'usuario repetido'); await llena(usuario='persona.prueba', fuentes=[]); ok('al menos una fuente' in await guarda(), 'encargado sin fuentes')
    await llena(fuentes=['consolidado_qa', 'ida'], clave='corta', clave2='corta'); ok('mínimo 10' in await guarda(), 'clave corta'); await llena(clave='larga-de-prueba', clave2='larga-de-prueb0'); ok('no son iguales' in await guarda(), 'claves distintas')
    await llena(clave2='larga-de-prueba'); ok(await n.js("['us-k','us-k2'].every(i => document.getElementById(i).type === 'password')"), 'la clave no se muestra'); await guarda(); ok(await n.hasta("document.querySelectorAll('.us-l li').length === 6"), 'usuario creado')
    ok(await n.js("(async () => { const u = " + SES + ".SIMU.find(x => x.usuario === 'persona.prueba'); return u && u.rol + u.fuentes.join() + Object.keys(u).join(); })()") == 'encargadoconsolidado_qa,idausuario,nombre,rol,fuentes,activo', 'guardó rol y fuentes, sin la clave')
    ok('larga-de-prueba' not in await n.js("document.documentElement.outerHTML + JSON.stringify({ ...localStorage, ...sessionStorage })"), 'la clave no queda en la página ni en el navegador')
    await n.clic('#us-nuevo'); await llena(nombre='Otra de prueba', usuario='otra.prueba', rol='consulta', clave='larga-de-prueba', clave2='larga-de-prueba'); ok('ya la usa' in await guarda(), 'clave repetida'); await n.clic('#us-volver')
    await n.clic('[data-us="persona.prueba"]'); ok(await n.js("document.getElementById('us-u').disabled"), 'el usuario no se cambia'); await revisa(n, 'usuario_editar'); await llena(rol='consulta', activo=False); await guarda()
    ok(await n.js("(async () => { const u = " + SES + ".SIMU.find(x => x.usuario === 'persona.prueba'); return u.rol + u.fuentes.length + u.activo; })()") == 'consulta0false', 'cambió rol, quitó fuentes y desactivó')
    await n.clic('[data-us="admin.prueba"]'); await llena(rol='editor'); ok('único administrador' in await guarda(), 'no se quita el último administrador (rol)'); await llena(rol='administrador', activo=False); ok('único administrador' in await guarda(), 'no se quita el último administrador (activo)'); await n.foto('usuarios_ultimo_admin'); await n.clic('#us-volver')
    await n.clic('[data-adm=actividad]'); await n.hasta("document.querySelectorAll('.us-r li').length >= 5"); a = await n.js("document.querySelector('.us-r').innerText"); ok('Usuario creado' in a and 'Usuario modificado' in a and 'persona.prueba' in a and 'larga-de-prueba' not in a, 'el registro anota los cambios, sin claves', a[:200]); await n.clic('[data-adm=usuarios]'); await n.hasta("!!document.querySelector('[data-us=\"editor.prueba\"]')")
    await n.clic('[data-us="editor.prueba"]'); await llena(rol='administrador'); await guarda(); await n.clic('[data-us="admin.prueba"]'); await llena(rol='consulta'); await guarda(); await asyncio.sleep(.3)
    ok(await n.js("!document.getElementById('dlg').open && document.getElementById('ses').innerText.includes('Consulta')"), 'con otro administrador sí puede dejar de serlo: la ventana se cierra y la barra lo dice')
    await n.clic('#bses'); await n.clic('[data-a=ses-salir]'); await n.hasta(PUERTA, 4); ok('persona.prueba' not in await n.js("document.querySelector('.puerta').innerHTML"), 'un usuario inactivo no puede ingresar')
    # Cambiar la clave propia: cualquier perfil. Y un perfil sin administración no llega a esas funciones ni llamándolas directamente.
    await entra_sim(n, 'encargado.prueba'); await n.clic('#bses'); await n.clic('[data-a=ses-clave]'); ok(await n.hasta("!!document.getElementById('mk-f')", 5), 'abre el cambio de clave'); await revisa(n, 'cambiar_clave')
    async def cambia(a, k, k2): await n.js("(() => { const E = document.getElementById('mk-f').elements; [E.actual.value, E.clave.value, E.clave2.value] = %s; document.getElementById('mk-f').requestSubmit(); })()" % json.dumps([a, k, k2])); await asyncio.sleep(.25); return await n.js("(document.querySelector('#mk-f .err') || {}).textContent || ''")
    ok('mínimo 10' in await cambia('actual-de-prueba', 'corta', 'corta'), 'clave propia corta'); ok('no son iguales' in await cambia('actual-de-prueba', 'nueva-de-prueba', 'nueva-de-prueb0'), 'clave propia distinta'); ok('distinta de la actual' in await cambia('nueva-de-prueba', 'nueva-de-prueba', 'nueva-de-prueba'), 'clave propia igual a la actual')
    ok(await cambia('actual-de-prueba', 'nueva-de-prueba', 'nueva-de-prueba') == '' and not await n.js("document.getElementById('dlg').open"), 'cambia su clave')
    ok(json.loads(await n.js("(async () => JSON.stringify([(await " + SES + ".rpc('usuarios_lista')).error, (await " + SES + ".rpc('usuario_guardar', { p_usuario: 'x.y' })).error, (await " + SES + ".rpc('actividad_ver')).error].map(Boolean)))()")) == [True, True, True], 'sin ser administrador, la base rechaza listar, cambiar y ver el registro')
    parte('Usuarios')

    ok(not n.errores, '0 errores de consola', n.errores); ok(F['llamadas'] == [], '0 peticiones a la base', F['llamadas'])

async def parte_b(n):
    # 4. Schedule en simulación, con cada rol.
    await galleta(n, True); await n.ir('nuevo.html?sim=1#equipo/schedule'); await n.hasta("!!document.querySelector('.sch-g')")
    ok(await n.js("!!document.querySelector('[data-a=edita]')"), 'Schedule sin elegir usuario: botón de editar'); await n.clic('[data-a=edita]'); await asyncio.sleep(.3); ok(await n.js(EDITA), 'edita en memoria como «Simulación»')
    await n.js("(async () => { const b = await import('./app/s/schedule_base.js'); const p = b.R.m.DATA.personas[0]; await b.enviar(b.R.c, 'Turno', 'prueba', { k: 'ov', cambios: [{ nombre: p.nombre, fecha: b.R.m.DATA.fechas[0], code: 'V' }] }); })()"); ok(await n.js(f"{SCH}.m.ED.log.length") == 1, 'escritura simulada')
    for u, (rol, sch, adm) in ven.items():
        await entra_sim(n, u); await asyncio.sleep(.3); ok(await n.js("!!document.querySelector('[data-a=edita]')") == bool(sch), f'Schedule · {rol}: botón de editar solo si puede')
        ok(await n.js(EDITA) == bool(sch), f'Schedule · {rol}: el modo de edición se conserva solo si puede')
        if sch:
            await n.clic('.tabs [data-val=avi]'); await asyncio.sleep(.2); ok(await n.js("!!document.querySelector('[data-a=borraSel]')") == bool(adm), f'Schedule · {rol}: borrar movimientos solo el administrador')
        else:
            ok('no incluida en su rol' in await n.js("document.querySelector('.cab').innerText"), f'Schedule · {rol}: dice por qué no edita'); a = await n.js(f"{SCH}.m.ED.log.length")
            await n.js("(async () => { const b = await import('./app/s/schedule_base.js'); const p = b.R.m.DATA.personas[1]; await b.enviar(b.R.c, 'Turno', 'no debe', { k: 'ov', cambios: [{ nombre: p.nombre, fecha: b.R.m.DATA.fechas[0], code: 'V' }] }); await b.borrarMovimientos(b.R.c, b.R.m.ED.log.map(l => l.id)); })()"); ok(await n.js(f"{SCH}.m.ED.log.length") == a, f'Schedule · {rol}: ni escribe ni borra')
            await n.clic('.tabs [data-val=vue]'); await asyncio.sleep(.3); ok(await n.js("!document.querySelector('#vista [data-a=vform], #vista [data-a=vclave]')"), f'Schedule · {rol}: Vuelos sin editar ni pedir cédulas')
            if u == 'encargado.prueba': await revisa(n, 'schedule_encargado')
        await n.clic('.tabs [data-val=cal]'); await asyncio.sleep(.2)
        if u == 'admin.prueba':   # sale por el botón de Schedule; los demás, por el de arriba
            await n.clic('[data-a=salir]'); await n.clic('#dlg [data-a=si]'); await asyncio.sleep(.2); ok(await n.js(SES + '.usuario() === null'), 'salir en Schedule sale arriba')
        else: await n.clic('#bses'); await n.clic('[data-a=ses-salir]'); await asyncio.sleep(.2)
        ok(not await n.js(EDITA), f'Schedule · {rol}: al salir termina la edición'); await n.clic('[data-a=edita]'); await asyncio.sleep(.3)
    parte('Schedule simulado')

    ok(not n.errores, '0 errores de consola', n.errores); ok(F['llamadas'] == [], '0 peticiones a la base', F['llamadas'])

async def parte_c(n):
    # Los 16 tableros con sesión: el botón de la carga está en los que tienen archivo propio, y la barra cabe.
    await galleta(n, False); await n.ir('nuevo.html?sim=1#inicio'); await entra_sim(n, 'admin.prueba')
    sin = ['inicio'] + await n.js("Object.keys((await import('./app/cargas_fuentes.js')).SIN_CARGA)")
    for t in await n.js("(await import('./app/secciones.js')).TABLEROS.map(t => [t.seccion, t.clave])"):
        await n.js(f"location.hash = '{t[0]}/{t[1]}'"); await n.hasta(f"document.getElementById('vista').classList.contains('s-{t[1]}') && !document.querySelector('#vista > .cargando')", 40); await asyncio.sleep(.2)
        if os.path.exists(os.path.join(RAIZ, 'app', 'cargas.js')): ok(await n.js("document.querySelectorAll('#vista > .cab [data-a^=cg-]').length") == (0 if t[1] in sin else 1), f'{t[1]}: botón de la carga')
        for w in (1280, 390): await n.medida(w, 844); r = await n.js(DESBORDE); ok(not r, f'{t[1]} · {w} px: la barra cabe', r)
        r = await n.js("(() => { const W = document.getElementById('vista').getBoundingClientRect(); return [...document.querySelectorAll('#vista > .cab *')].filter(x => x.offsetWidth && !x.closest('svg') && !x.closest('.tabs') && x.getBoundingClientRect().right > W.right + 1).length; })()"); ok(r == 0, f'{t[1]} · 390 px: la cabecera cabe')
        await n.medida(1280, 900)
    # Sin el módulo de carga, la app sigue funcionando.
    await n.cmd('Network.setBlockedURLs', {'urls': ['*supabase.co/*', '*supabase.in/*', '*app/cargas.js']}); a = len(n.errores); await n.ir('nuevo.html?sim=1#garantias'); await entra_sim(n, 'admin.prueba'); await n.hasta("!!document.querySelector('#vista .bento')", 10); ok(await n.js("!document.querySelector('[data-a^=cg-]') && !!document.querySelector('#vista .bento')"), 'si falta cargas.js, el tablero se ve igual y sin el botón'); await asyncio.sleep(.2); await n.js('1'); del n.errores[a:]
    await n.cmd('Network.setBlockedURLs', {'urls': ['*supabase.co/*', '*supabase.in/*']}); parte('Los 16 tableros con sesión')

    # 5. Sin base.
    await n.ir('nuevo.html?sinbase=1#garantias'); ok(await n.js("!!document.querySelector('.app') && !document.querySelector('.puerta') && !document.getElementById('ses').innerText"), 'sinbase: se ve sin pedir usuario'); await n.clic('[data-a=cg-abrir]'); await asyncio.sleep(.2); ok('sin conexión' in (await n.js("document.getElementById('dlg').innerText")).lower(), 'sinbase: explica que no hay conexión'); await revisa(n, 'sinbase')
    ok(await n.js("(async () => { const s = " + SES + "; return !!(await s.rpc('mi_usuario')).error && !!(await s.subirObjeto('a/b', new Blob(['x']))).error; })()"), 'sinbase: ninguna llamada sale')
    ok(F['llamadas'] == [], 'simulación y sinbase: 0 peticiones a la base', F['llamadas']); parte('Sin base')
    ok(not n.errores, '0 errores de consola en simulación y sinbase', n.errores)

async def parte_d(n):
    llena, guarda = formulario(n); g = SIEMPRE['clave-editor-falsa']
    # 6. Contra el servidor falso: base sin roles (cae a quien_soy) y con roles.
    F['modo'] = 'viejo'; await n.ir('nuevo.html#garantias'); await asyncio.sleep(.5); ok(F['llamadas'] == [], 'abrir sin sesión no llama a la base', F['llamadas'])
    ok(await n.js(PUERTA), 'sin sesión sale la entrada'); await revisa(n, 'ingresar'); await entra_real(n, 'clave-que-no-es')
    ok(await n.js("document.querySelector('.puerta .err').textContent") == 'Clave incorrecta.', 'clave incorrecta'); await n.foto('ingresar_error'); ok(await n.js(CLAVES) == '[]', 'la clave mala no se guarda'); await n.js("document.getElementById('dlg').close()")
    F['llamadas'].clear(); await entra_real(n, 'clave-admin-falsa'); ok(F['llamadas'] == ['mi_usuario', 'quien_soy'], 'sin roles en la base, cae a quien_soy', F['llamadas']); ok(await n.js(f"{SES}.usuario().rol") == 'administrador', 'quien_soy admin → administrador')
    ok(json.loads(await n.js(CLAVES)) == sorted(f'cse-sch.{k}' for k in ('clave', 'editor', 'admin', 'usuario', 'rol', 'fuentes')), 'guarda la sesión con sus seis claves')
    ok('Authorization' not in F['cab'][-1] and F['cab'][-1].get('Apikey', F['cab'][-1].get('apikey')) == F['key'], 'clave publicable: solo apikey, sin Authorization')
    await n.clic('#bses'); await n.clic('[data-a=ses-usuarios]'); await n.hasta("!!document.getElementById('us') && !document.querySelector('#us .cargando')"); ok('falta correr' in await n.js("document.getElementById('us').innerText"), 'usuarios: avisa que falta el SQL'); await revisa(n, 'usuarios_sin_sql'); await n.js("document.getElementById('dlg').close()")
    await n.clic('#bses'); await n.clic('[data-a=ses-salir]'); ok(await n.js(CLAVES) == '[]', 'salir borra lo guardado'); await entra_real(n, 'clave-editor-falsa'); ok(await n.js(f"{SES}.usuario().rol") == 'editor', 'quien_soy sin admin → editor')
    F['modo'] = 'nuevo'; F['key'] = 'eyJprueba'; await n.ir('nuevo.html#garantias'); ok(await n.hasta(f"{SES}.usuario().fuentes.includes('tracking')", 5), 'al abrir revalida y trae rol y fuentes nuevos'); ok(F['cab'][-1].get('Authorization') == 'Bearer eyJprueba', 'clave pública JWT: sí lleva Authorization')
    F['modo'] = 'caida'; await n.ir('nuevo.html#garantias'); await asyncio.sleep(1); ok(await n.js(f"!!{SES}.usuario()"), 'con la base caída la sesión no se cierra')
    F['modo'] = 'nuevo'; g = SIEMPRE.pop('clave-editor-falsa'); await n.ir('nuevo.html#garantias'); ok(await n.hasta(f"{SES}.usuario() === null", 5), 'si la clave ya no sirve, cierra la sesión'); ok(await n.js(CLAVES) == '[]', 'y borra lo guardado'); SIEMPRE['clave-editor-falsa'] = g
    await entra_real(n, 'clave-rutina-falsa'); ok('no ingresa por pantalla' in await n.js("document.querySelector('.puerta .err').textContent"), 'rutina no ingresa'); await n.js("document.getElementById('dlg').close()")
    await galleta(n, True); await n.ir('nuevo.html#garantias'); F['espera'] = .8; await pide(n); await n.js("document.getElementById('ses-clave').value = 'clave-admin-falsa'; document.getElementById('ses-f').requestSubmit(); setTimeout(() => document.getElementById('dlg').close(), 100)"); await asyncio.sleep(1.4); F['espera'] = 0; ok(await n.js(f"{SES}.usuario() === null"), 'cerrar la ventana mientras se revisa no deja entrar'); await galleta(n, False)
    await n.js("localStorage.setItem('cse-sch.clave', 'clave-admin-falsa'); localStorage.setItem('cse-sch.editor', 'Anterior'); localStorage.setItem('cse-sch.admin', '1')"); await n.ir('nuevo.html#garantias'); ok(await n.hasta(f"({SES}.usuario() || {{}}).usuario === 'admin.falso'", 5), 'una sesión guardada antes de los roles se conserva y se completa')
    r = await n.js("(async () => { let a = 0; const r = await " + SES + ".subirObjeto('garantias/uuid 1/libro.xlsx', new Blob(['x'.repeat(3e5)]), x => { a = x; }); return [!!r.ok, a]; })()"); ok(r == [True, 1] and F['subida'] == ('/storage/v1/object/cargas/garantias/uuid%201/libro.xlsx', 300000), 'sube el archivo al depósito con avance', (r, F.get('subida')))
    r = await n.js("(async () => { const c = new AbortController(); c.abort(); return (await " + SES + ".subirObjeto('garantias/z.xlsx', new Blob(['x']), () => {}, { signal: c.signal })).error.message; })()"); ok('canceló' in r, 'el envío se puede cancelar')
    # El administrador cambia su propia clave: la sesión sigue, ahora con la nueva.
    await n.clic('#bses'); await n.clic('[data-a=ses-usuarios]'); await n.hasta("!!document.querySelector('[data-us=\"admin.falso\"]')", 8); await n.clic('[data-us="admin.falso"]'); await llena(nombre='Administrador cambiado', clave='clave-nueva-falsa', clave2='clave-nueva-falsa'); await guarda(); await asyncio.sleep(.6)
    ok(F['args'].get('p_clave') == 'clave-nueva-falsa' and 'cambiado' in await n.js("document.getElementById('ses').innerText") and await n.js("localStorage.getItem('cse-sch.clave')") == 'clave-nueva-falsa', 'al cambiar su propia clave la sesión sigue abierta con la nueva'); await n.js("document.getElementById('dlg').close()")
    SIEMPRE['clave-admin-falsa'] = ['admin.falso', 'Administrador falso', 'administrador', []]; SIEMPRE.pop('clave-nueva-falsa'); await n.js("localStorage.setItem('cse-sch.clave', 'clave-admin-falsa')")
    # La clave escrita en la entrada de Cloudflare sirve también adentro: una sola vez, y sin quedar en la memoria de la pestaña.
    async def entrada(quien, clave): await n.cmd('Network.setCookie', {'url': BASE, 'name': 'cse-usuario', 'value': 'Alguien'}); await n.cmd('Network.setCookie', {'url': BASE, 'name': 'cse-base', 'value': quien}); await n.js(f"sessionStorage.setItem('cse-entrada', JSON.stringify({{ c: {json.dumps(clave)} }}))"); await n.ir('nuevo.html#garantias')
    F['llamadas'].clear(); await entrada('encargado.falso', 'clave-encargado-falsa'); ok(await n.hasta(f"({SES}.usuario() || {{}}).usuario === 'encargado.falso'", 6), 'quien entra por Cloudflare queda con su sesión, aunque antes hubiera otra persona'); ok(await n.js("sessionStorage.getItem('cse-entrada') === null"), 'la clave no se queda en la pestaña'); ok(await n.js("document.getElementById('cuenta').hidden && document.getElementById('ses').innerText.includes('Encargado')"), 'el nombre y el perfil salen una sola vez, arriba')
    await n.ir('nuevo.html#garantias'); await asyncio.sleep(.5); ok(await n.js(f"({SES}.usuario() || {{}}).usuario") == 'encargado.falso', 'al recargar sigue adentro')
    await n.clic('#bses'); await n.clic('[data-a=ses-clave]'); await n.hasta("!!document.getElementById('mk-f')", 5); await n.js("(() => { const E = document.getElementById('mk-f').elements; [E.actual.value, E.clave.value, E.clave2.value] = ['no-es-la-actual', 'clave-encargado-dos', 'clave-encargado-dos']; document.getElementById('mk-f').requestSubmit(); })()"); await asyncio.sleep(.2); ok('actual no es correcta' in await n.js("document.querySelector('#mk-f .err').textContent"), 'pide la clave actual para cambiarla')
    await n.js("document.getElementById('dlg').close()"); await n.cmd('Network.deleteCookies', {'url': BASE, 'name': 'cse-base'}); await n.cmd('Network.deleteCookies', {'url': BASE, 'name': 'cse-usuario'}); await n.ir('nuevo.html#garantias'); await asyncio.sleep(.4)
    await n.clic('#bses'); await n.clic('[data-a=ses-clave]'); await n.hasta("!!document.getElementById('mk-f')", 5); await n.js("(() => { const E = document.getElementById('mk-f').elements; [E.actual.value, E.clave.value, E.clave2.value] = ['clave-encargado-falsa', 'clave-encargado-dos', 'clave-encargado-dos']; document.getElementById('mk-f').requestSubmit(); })()"); await asyncio.sleep(.6)
    ok('clave-encargado-dos' in SIEMPRE and await n.js("localStorage.getItem('cse-sch.clave')") == 'clave-encargado-dos' and await n.js(f"!!{SES}.usuario()"), 'cambia su clave en la base y la sesión sigue con la nueva'); SIEMPRE['clave-encargado-falsa'] = SIEMPRE.pop('clave-encargado-dos')
    await n.js("Object.keys(localStorage).filter(k => k.startsWith('cse-sch.')).forEach(k => localStorage.removeItem(k)); Object.entries({ clave: 'clave-admin-falsa', editor: 'Administrador falso', admin: '1', usuario: 'admin.falso', rol: 'administrador', fuentes: '[]' }).forEach(([k, v]) => localStorage.setItem('cse-sch.' + k, v))")
    parte('Servidor falso')

    # 7. Schedule contra el servidor falso: una sola sesión, escritura y limpieza.
    await n.ir('nuevo.html#equipo/schedule'); ok(await n.hasta(f"{SCH}.online", 15), 'Schedule en línea con la base falsa'); F['persona'] = await n.js(f"{SCH}.m.DATA.personas[0].nombre")
    await n.js(f"(async () => {{ const b = await import('./app/s/schedule_base.js'); b.R.ccOK = false; await b.cargarCC(b.R.c, false); }})()"); CC = f"{SCH}.m.DATA.personas.filter(p => p.cc || p.mail).length"; ok(await n.js(CC) == 1, 'con la sesión de arriba carga cédulas y correos, sin pedir la clave')
    await n.clic('[data-a=edita]'); await asyncio.sleep(.6); ok(await n.js(EDITA + " && !document.getElementById('dlg').open"), 'edita sin volver a escribir la clave'); F['llamadas'].clear()
    ok(await n.js("(async () => { const b = await import('./app/s/schedule_base.js'); const p = b.R.m.DATA.personas[0]; return b.enviar(b.R.c, 'Turno', 'prueba', { k: 'ov', cambios: [{ nombre: p.nombre, fecha: b.R.m.DATA.fechas[0], code: 'V' }] }); })()"), 'registra un movimiento en la base falsa')
    ok(F['llamadas'].count('registrar_movimiento') == 1 and F['filas'][0]['por'] == 'Administrador falso', 'una sola escritura, a nombre de quien ingresó', F['llamadas']); await n.js("(async () => { const b = await import('./app/s/schedule_base.js'); await b.borrarMovimientos(b.R.c, [1]); })()"); ok(F['filas'] == [] and await n.js(f"{SCH}.m.ED.log.length") == 0, 'el administrador borra movimientos')
    await n.clic('#bses'); await n.clic('[data-a=ses-salir]'); await asyncio.sleep(.3); ok(await n.js(CC) == 0 and not await n.js(EDITA) and not await n.js(f"{SCH}.ccOK"), 'salir arriba limpia cédulas y correos y cierra la edición')
    F['llamadas'].clear(); await entra_real(n, 'clave-encargado-falsa'); await n.hasta(f"{SCH}.online && !!document.querySelector('.sch-g')", 15); await asyncio.sleep(.4); await n.js("(async () => { const b = await import('./app/s/schedule_base.js'); await b.cargarCC(b.R.c, true); await b.enviar(b.R.c, 'Turno', 'no debe', { k: 'ov', cambios: [] }); await b.borrarMovimientos(b.R.c, [1]); })()")
    ok(set(F['llamadas']) <= {'mi_usuario', 'GET'} and await n.js(CC) == 0, 'encargado: no pide cédulas, ni escribe, ni borra en la base', F['llamadas']); ok(await n.js(f"!!{SES}.usuario()"), 'y su sesión sigue abierta')
    await galleta(n, True); await n.clic('#bses'); await n.clic('[data-a=ses-salir]'); await asyncio.sleep(.3); await n.clic('[data-a=edita]'); await n.hasta("!!document.querySelector('#dlg[open] #ses-clave')", 5); await n.js("document.getElementById('ses-clave').value = 'clave-editor-falsa'; document.getElementById('ses-f').requestSubmit()"); ok(await n.hasta(EDITA + " && document.getElementById('ses').innerText.includes('Editor falso')", 6), 'ingresar desde «Modo edición» entra también arriba'); await asyncio.sleep(.5); ok(await n.js(CC) == 1, 'y carga cédulas y correos')
    SIEMPRE.pop('clave-editor-falsa'); await n.js("(async () => { const b = await import('./app/s/schedule_base.js'); await b.enviar(b.R.c, 'Turno', 'no debe', { k: 'ov', cambios: [] }); })()"); await asyncio.sleep(.3); ok(await n.js(f"{SES}.usuario() === null") and await n.js(CC) == 0 and not await n.js(EDITA), 'si la base rechaza la clave al escribir, se cierra todo'); SIEMPRE['clave-editor-falsa'] = g
    parte('Schedule con la base falsa')
    esperados = [e for e in n.errores if re.search(r'registro: .*(status of (400|404|503)).*rest/v1', e)]; ok(len(esperados) == len(n.errores), 'sin errores de consola fuera de los rechazos provocados', [e for e in n.errores if e not in esperados]); ok(not n.fuera, '0 peticiones a supabase', n.fuera)

async def main():
    for x in PARTES:
        async with Nav() as n: await globals()['parte_' + x](n)
srv = ThreadingHTTPServer(('127.0.0.1', 0), Falso); srv.daemon_threads = True; BASE = f'http://127.0.0.1:{srv.server_port}/'
threading.Thread(target=srv.serve_forever, daemon=True).start()
try: asyncio.run(main())
finally: srv.shutdown()
print(f'FIN · {len(BIEN)} comprobaciones bien · {len(MAL)} mal · capturas en {FOTOS}'); sys.exit(1 if MAL else 0)
