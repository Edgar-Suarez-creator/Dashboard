# Prueba del asistente (Edge sin ventana, sin Node).
#   python app/prueba_asistente.py [carpeta para las capturas] [--solo=preguntas|navegacion|muestra] [--areas=garantias,qa] [--app=otra copia de app.js]
# Necesita: pip install websockets
#
# 1. Las preguntas de cada área y las generales (app/asis/prueba_asis.html): la respuesta se compara con el dato calculado aparte.
# 2. Navegación real en nuevo.html: escribe en el panel como lo haría una persona y revisa a dónde llegó, con qué filtro y qué ficha abrió.
# Levanta su propio servidor en 127.0.0.1:8812 y abre siempre con ?sinbase=1. Edge bloquea la base; además se cuenta todo intento.
import asyncio, base64, functools, json, os, re, shutil, subprocess, sys, tempfile, threading, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import websockets
ThreadingHTTPServer.request_queue_size = 256   # con 5, el valor de fábrica, el navegador pierde archivos y la app no abre
sys.stdout.reconfigure(encoding='utf-8')
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OPC = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
LIBRES = [a for a in sys.argv[1:] if not a.startswith('--')]
FOTOS = os.path.abspath(LIBRES[0]) if LIBRES else tempfile.mkdtemp(prefix='asistente_cse_')
os.makedirs(FOTOS, exist_ok=True)
PUERTO, PUERTO_EDGE = int(OPC.get('puerto', 8812)), int(OPC.get('edge', 8813))
BASE = f'http://127.0.0.1:{PUERTO}/'
EDGE = next((p for p in (os.path.join(os.environ.get(v, ''), 'Microsoft', 'Edge', 'Application', 'msedge.exe') for v in ('ProgramFiles(x86)', 'ProgramFiles')) if os.path.exists(p)), None)

class Sirve(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def translate_path(self, p): return OPC['app'] if 'app' in OPC and p.split('?')[0] == '/app/app.js' else super().translate_path(p)

class Nav:
    async def __aenter__(self):
        self.perfil = tempfile.mkdtemp(prefix='edge_asistente_cse_'); p = PUERTO_EDGE
        self.proc = subprocess.Popen([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-sync', f'--remote-debugging-port={p}', '--remote-allow-origins=*',
            '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND , MAP *.supabase.in ~NOTFOUND', f'--user-data-dir={self.perfil}', '--window-size=1440,900', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(60):
            try: json.load(urllib.request.urlopen(f'http://127.0.0.1:{p}/json')); break
            except Exception: await asyncio.sleep(.3)
        await asyncio.sleep(1.2); t = json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{p}/json/new?about:blank', method='PUT')))
        self.ws = await websockets.connect(t['webSocketDebuggerUrl'], max_size=None); self.n = 0; self.errores = []; self.base = []
        for m, q in [('Page.enable', {}), ('Runtime.enable', {}), ('Log.enable', {}), ('Network.enable', {}), ('Network.setBlockedURLs', {'urls': ['*supabase.co/*', '*supabase.in/*']}), ('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'reduce'}]})]: await self.cmd(m, q)
        return self
    async def __aexit__(self, *a):
        try: await self.cmd('Browser.close')
        except Exception: pass
        try: self.proc.wait(8)
        except Exception: self.proc.kill()
        shutil.rmtree(self.perfil, ignore_errors=True)
    def evento(self, r):
        m, p = r.get('method'), r.get('params', {})
        if m == 'Runtime.exceptionThrown': self.errores.append('excepción: ' + str(p['exceptionDetails'].get('exception', {}).get('description', p['exceptionDetails'].get('text')))[:300])
        elif m == 'Runtime.consoleAPICalled' and p['type'] in ('error', 'warning'): self.errores.append(p['type'] + ': ' + ' '.join(str(x.get('value', x.get('description', ''))) for x in p['args'])[:300])
        elif m == 'Log.entryAdded' and p['entry']['level'] == 'error' and 'favicon' not in p['entry'].get('url', ''): self.errores.append('registro: ' + p['entry']['text'][:200])
        elif m == 'Network.requestWillBeSent' and 'supabase' in p['request']['url']: self.base.append(p['request']['method'])
    async def cmd(self, m, q=None):
        self.n += 1; i = self.n; await self.ws.send(json.dumps({'id': i, 'method': m, 'params': q or {}}))
        while True:
            r = json.loads(await asyncio.wait_for(self.ws.recv(), 120))
            if r.get('id') == i:
                if 'error' in r: raise RuntimeError(r['error'])
                return r['result']
            self.evento(r)
    async def js(self, e):
        r = await self.cmd('Runtime.evaluate', {'expression': e, 'awaitPromise': True, 'returnByValue': True, 'replMode': True})
        if 'exceptionDetails' in r: raise RuntimeError(json.dumps(r['exceptionDetails'], ensure_ascii=False)[:600])
        return r['result'].get('value')
    async def hasta(self, e, s=30):
        for _ in range(int(s / .05)):
            if await self.js(e): return True
            await asyncio.sleep(.05)
        return False
    async def ir(self, url): await self.cmd('Page.navigate', {'url': 'about:blank'}); await self.cmd('Page.navigate', {'url': BASE + url})
    async def abrir(self, url='nuevo.html?sinbase=1'):
        await self.ir(url)
        if not await self.hasta("!!document.querySelector('#vista .cab') && !document.querySelector('#vista > .cargando')", 40): raise RuntimeError('no abrió ' + url)
    async def medida(self, w, h): await self.cmd('Emulation.setDeviceMetricsOverride', {'width': w, 'height': h, 'deviceScaleFactor': 1, 'mobile': False}); await asyncio.sleep(.25)
    async def foto(self, nombre):
        r = await self.cmd('Page.captureScreenshot', {'format': 'png'}); open(os.path.join(FOTOS, nombre + '.png'), 'wb').write(base64.b64decode(r['data']))
    # Escribe la pregunta en el panel y espera la respuesta. Devuelve cómo quedó la pantalla.
    async def pide(self, q):
        await self.js(f"(() => {{ const a = document.querySelector('.app'); if (!a.classList.contains('con-panel')) document.querySelector('.asis-b').click(); const q = document.getElementById('q'); q.value = {json.dumps(q)}; document.getElementById('fchat').requestSubmit(); }})()")
        if not await self.hasta("(() => { const m = document.querySelector('#msgs').lastElementChild; return m && m.classList.contains('bot') && m.textContent.trim() !== 'Buscando…'; })()", 60): return {'t': '(sin respuesta)'}
        await asyncio.sleep(.35)
        return await self.js(r"""(() => { const v = document.getElementById('vista'), d = document.getElementById('dlg'), m = document.querySelector('#msgs').lastElementChild, tx = x => x.textContent.replace(/\s+/g, ' ').trim();
          return { hash: location.hash.slice(1), t: tx(m), tabs: [...v.querySelectorAll('.tabs [aria-selected=true], .tabs [aria-pressed=true], .sel-c [aria-pressed=true]')].map(tx).join(' | '), filtros: [...v.querySelectorAll('select.tf, select.loc')].filter(s => s.value).map(s => tx(s.selectedOptions[0] || s)).concat([...v.querySelectorAll('.tq, input.loc')].filter(s => s.type !== 'checkbox' && s.value).map(s => s.value)).join(' | '), chips: [...v.querySelectorAll('.chip[aria-pressed=true], .chip.on, .chip.sel')].map(tx).join(' | '),
            orden: [...v.querySelectorAll('th[aria-sort]')].filter(x => x.getAttribute('aria-sort') !== 'none').map(tx).join(' | '), ficha: d.open ? tx(d).slice(0, 200) : '', tema: document.documentElement.dataset.theme, panel: document.querySelector('.app').classList.contains('con-panel'), cargando: !!v.querySelector('.cargando'), aviso: tx(document.getElementById('avisos')) }; })()""")

BIEN, MAL = [], []
def ok(cond, texto, extra=''):
    (BIEN if cond else MAL).append(texto)
    if not cond: print('   ✗', texto, '·', str(extra)[:420], flush=True)
def llano(s):
    import unicodedata
    return ''.join(c for c in unicodedata.normalize('NFD', str(s).lower()) if not unicodedata.combining(c))
def cumple(r, e):   # e: hash, y textos que deben estar en t, tabs, filtros, chips, orden, ficha, aviso; `no_…` para lo que debe estar vacío
    mal = []
    if r.get('cargando'): mal.append('la pantalla sigue cargando')
    for k, v in e.items():
        if k == 'hash':
            if r.get('hash') != v: mal.append(f"quedó en {r.get('hash')}")
        elif k.startswith('no_'):
            if r.get(k[3:]): mal.append(f"{k[3:]} no quedó vacío: {r.get(k[3:])}")
        elif k == 'panel':
            if r.get('panel') != v: mal.append(f"panel {r.get('panel')}")
        elif not all(llano(x) in llano(r.get(k, '')) for x in ([v] if isinstance(v, str) else v)): mal.append(f'{k}: «{str(r.get(k))[:160]}» no trae {v}')
    return mal

async def preguntas(n):
    await n.ir('app/asis/prueba_asis.html?sinbase=1' + (f"&areas={OPC['areas']}" if 'areas' in OPC else ''))
    if not await n.hasta("document.title.startsWith('FIN')", 400): return ok(False, 'las preguntas no terminaron', await n.js('document.title'))
    R = await n.js('JSON.stringify(window.RESULTADO)'); R = json.loads(R)
    for k, o in R['porArea'].items(): print(f"   {k}: {o['bien']} de {o['total']}" + (' · FALTA el módulo' if o.get('falta') else ''))
    for f in R['fallos']: ok(False, f"[{f['area']}] {f['q']}", f"esperaba {f.get('espera')} · dio {f['dio']}")
    BIEN.extend(['pregunta'] * R['bien']); print(f"   primera respuesta {R['ms']['primera']} ms · media {R['ms']['media']} ms · la más lenta {R['ms']['peor']} ms"); ok(not R['errores'], 'sin avisos de consola en las preguntas', R['errores'][:4])

# Cada recorrido empieza con la app recién abierta en el tablero indicado. (pregunta, lo que debe quedar en pantalla)
RECORRIDOS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'asis', 'recorridos.json'), encoding='utf-8'))
async def navegacion(n):
    for rec in RECORRIDOS:
        ancho = rec.get('ancho', 1440); await n.medida(ancho, 844 if ancho < 500 else 900)
        await n.abrir('nuevo.html?sinbase=1' + rec.get('url', '') + '#' + rec['desde'])
        for i, (q, e) in enumerate(rec['pasos']):
            r = await n.pide(q); mal = cumple(r, e); ok(not mal, f"{rec['nombre']} › {q}", ' · '.join(mal) + ' | ' + r.get('t', '')[:200])
        if rec.get('foto'): await n.foto(rec['foto'])
    # Cuánto tarda la primera respuesta con la app recién abierta, sin nada en memoria del motor.
    await n.medida(1440, 900)
    for t, q in (('garantias', '¿Cuántas garantías abiertas hay?'), ('inicio', '¿Qué ODB están atrasadas?'), ('inicio', 'Todo sobre CASE-0610')):
        await n.abrir('nuevo.html?sinbase=1#' + t); r = await n.js(f"(async () => {{ const t0 = performance.now(); document.querySelector('.asis-b').click(); const q = document.getElementById('q'); q.value = {json.dumps(q)}; document.getElementById('fchat').requestSubmit(); while (document.querySelector('#msgs').lastElementChild.textContent.trim() === 'Buscando…') await new Promise(r => setTimeout(r, 10)); return Math.round(performance.now() - t0); }})()".replace('(async', 'await (async', 1))
        print(f'   primera respuesta desde {t}: {r} ms · {q}'); ok(r < 6000, f'primera respuesta en menos de 6 s: {q}', r)

# Una muestra de las preguntas de cada área, hechas en el panel de nuevo.html desde Inicio, y «ir a hoy» en todos los tableros.
async def muestra(n):
    await n.medida(1440, 900); await n.abrir('nuevo.html?sinbase=1#inicio')
    P = json.loads(await n.js('''await (async () => { const { _prueba } = await import('./app/asis/motor.js'), { TABLEROS } = await import('./app/secciones.js'), o = []; for (const k of ['general', ...TABLEROS.map(t => t.clave).filter(k => k !== 'inicio')]) { const a = await _prueba.area(k, {}), ps = (a.m.pruebas ? await a.m.pruebas(a.D, a.P) : []).filter(p => !p.antes && !p.espera.accion && !/^(?:lleve|abra|muestre|vamos|ir )/i.test(p.q)), n = 6; o.push({ k, sec: k === 'general' ? 'inicio' : TABLEROS.find(t => t.clave === k).seccion, ps: ps.filter((p, i) => i % Math.max(1, Math.floor(ps.length / n)) === 0).slice(0, n).map(p => ({ q: p.q, c: p.espera.contiene || [], v: Number.isInteger(p.espera.valor) ? p.espera.valor : null, s: !!p.espera.sinDatos })) }); } return JSON.stringify(o); })()'''))
    await n.abrir('nuevo.html?sinbase=1#inicio')
    for a in P:
        b = 0
        for p in a['ps']:
            await n.js("location.hash = '#inicio'"); await asyncio.sleep(.15); r = await n.pide(p['q']); t = llano(r.get('t', '')); falta = [x for x in p['c'] if llano(x) not in t]; mal = falta or t.startswith('(sin respuesta') or 'no pude responder' in t or ('no tengo ese dato' in t and not p['s'])
            b += not mal; ok(not mal, f"muestra {a['k']} › {p['q']}", f"falta {falta} · {r.get('hash')} · {r.get('t', '')[:200]}")
        print(f"   {a['k']}: {b} de {len(a['ps'])} en nuevo.html")
    for a in P:
        k = 'inicio' if a['k'] == 'general' else a['k'] if a['sec'] == a['k'] else a['sec'] + '/' + a['k']
        await n.js(f"location.hash = '#{k}'"); await n.hasta("!document.querySelector('#vista > .cargando')", 40); await asyncio.sleep(.3)
        h0 = await n.js("location.hash.slice(1)"); r = await n.pide('ir a hoy'); t = r.get('t', ''); ok(r.get('hash') == h0 and re.search('línea de tiempo|Fui a hoy|línea de hoy', t) and ' 0 ' not in t, f'ir a hoy en {k}', f"{r.get('hash')} · {t[:160]}"); print(f'   ir a hoy en {k}: {t[:90]}')

async def main():
    s = ThreadingHTTPServer(('127.0.0.1', PUERTO), functools.partial(Sirve, directory=RAIZ)); threading.Thread(target=s.serve_forever, daemon=True).start()
    try:
        async with Nav() as n:
            if OPC.get('solo', 'preguntas') == 'preguntas': print('## Preguntas'); await preguntas(n)
            if OPC.get('solo', 'navegacion') == 'navegacion': print('## Navegación'); n.errores.clear(); await navegacion(n); ok(not n.errores, 'sin errores de consola en la navegación', n.errores[:5])
            if OPC.get('solo', 'muestra') == 'muestra': print('## Muestra de cada área en nuevo.html'); n.errores.clear(); await muestra(n); ok(not n.errores, 'sin errores de consola en la muestra', n.errores[:5])
            ok(not n.base, 'ninguna petición a la base', len(n.base))
    finally: s.shutdown(); s.server_close()
    print(f'\nFIN · {len(BIEN)} bien, {len(MAL)} mal · capturas en {FOTOS}'); sys.exit(1 if MAL else 0)
asyncio.run(main())
