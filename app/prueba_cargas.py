# Prueba de «Subir datos» (cargas.js) con Edge sin ventana y servidor propio. Todo con ?sim=1: no toca la base ni el buzón.
#   python app/prueba_cargas.py                    todo
#   python app/prueba_cargas.py --fotos CARPETA    además guarda una captura de cada ventana, en claro y oscuro, a 1.280 y 390 px
#   python app/prueba_cargas.py --puerto 9471      puerto de Edge (por defecto, uno libre)
# Necesita: pip install websockets. Los libros de Excel de la prueba se fabrican aquí y miden unos pocos cientos de bytes.
# Comprueba: el botón o la explicación de las 16 pestañas · los cuatro roles · cada validación · el flujo completo · fallo en cada paso
# y reintento · anular · cerrar a mitad · claro y oscuro sin desbordes · 0 errores de consola · 0 peticiones fuera de este servidor.
import asyncio, base64, datetime, http.server, io, json, os, re, shutil, socket, struct, subprocess, sys, tempfile, threading, urllib.request, zipfile
import websockets
sys.stdout.reconfigure(encoding='utf-8')
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDGE = next((p for p in (os.path.join(os.environ.get(v, ''), 'Microsoft', 'Edge', 'Application', 'msedge.exe') for v in ('ProgramFiles(x86)', 'ProgramFiles')) if os.path.exists(p)), None)
arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
FOTOS = arg('--fotos')
def libre():
    with socket.socket() as s: s.bind(('127.0.0.1', 0)); return s.getsockname()[1]
PUERTO = int(arg('--puerto', libre()))

# --- Servidor: el repositorio tal como está. Solo a `subirObjeto` se le agrega cómo fallar cuando la prueba lo pide. -----------
GANCHO = "if (globalThis.__falla) { alAvanzar(.4); await new Promise(r => setTimeout(r, 120)); return { error: { message: globalThis.__falla } }; } if (globalThis.__lento) for (let i = 1; i <= 60 && !globalThis.__suelta; i++) { alAvanzar(i / 100); await new Promise(r => setTimeout(r, 100)); }"
class Pagina(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=RAIZ, **k)
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(self):
        if self.path.split('?')[0] == '/favicon.ico': self.send_response(204); self.end_headers(); return
        ruta = self.path.split('?')[0]
        if ruta == '/index.html':   # los cortes de las tarjetas pasan a hace 20 días: así la prueba da lo mismo cualquier día
            d = datetime.date.today() - datetime.timedelta(days=20); c = f'{d.day:02d}\u2011{"ene feb mar abr may jun jul ago sep oct nov dic".split()[d.month - 1]}'
            t = re.sub(r'(<small>[^<]*?corte )\d{2}\u2011\w{3}', lambda m: m.group(1) + c, open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read())
            return self.manda(t, 'text/html')
        if ruta != '/app/sesion.js': return super().do_GET()
        t = open(os.path.join(RAIZ, 'app', 'sesion.js'), encoding='utf-8').read()
        t, n = re.subn(r'(export async function subirObjeto\([^\n]*?\) \{)', lambda m: m.group(1) + ' ' + GANCHO, t, count=1)
        self.manda(t if n else 'throw new Error("la prueba no encontró subirObjeto en sesion.js")', 'text/javascript')
    def manda(self, t, tipo):
        b = t.encode('utf-8'); self.send_response(200); self.send_header('Content-Type', tipo + '; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)

# --- Libros fabricados ------------------------------------------------------------------------------------------------------
def zipear(partes, metodo=zipfile.ZIP_DEFLATED):
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w', metodo) as z:
        for n, d in partes: z.writestr(zipfile.ZipInfo(n, (2026, 1, 1, 0, 0, 0)), d, metodo)   # con hora fija, el mismo libro da siempre la misma huella
    return b.getvalue()
def xlsx(*hojas, metodo=zipfile.ZIP_DEFLATED, relleno=0):
    esc = lambda s: s.replace('&', '&amp;').replace('"', '&quot;')
    w = '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns:r="r"><sheets>' + ''.join(f'<sheet name="{esc(n)}" sheetId="{i}" r:id="rId{i}"/>' for i, n in enumerate(hojas, 1)) + '</sheets>' + '<definedNames>' + '<definedName name="Lista">Hoja!$A$1</definedName>' * relleno + '</definedNames></workbook>'
    return zipear([('[Content_Types].xml', '<Types/>'), ('xl/workbook.xml', w)], metodo)
def xlsb(*hojas):
    txt = lambda s: struct.pack('<I', len(s)) + s.encode('utf-16-le')
    def reg(t, d):
        n, k = len(d), b''
        while True:
            k += bytes([(n & 127) | (128 if n > 127 else 0)]); n >>= 7
            if not n: break
        return (bytes([(t & 127) | 128, t >> 7]) if t > 127 else bytes([t])) + k + d
    return zipear([('[Content_Types].xml', '<Types/>'), ('xl/workbook.bin', reg(131, b'') + reg(128, b'x' * 200) + reg(143, b'') + b''.join(reg(156, struct.pack('<II', 0, i) + txt(f'rId{i}') + txt(n)) for i, n in enumerate(hojas, 1)) + reg(144, b''))])
HOJAS = {
    'taladro': ['DATA', 'CAÑO SUR'], 'taladro_ruta': ['Ruta-CSE M3  '], 'tracking': ['GENERAL', 'ESTADO ODB', 'ALERTAS'], 'inventarios': ['Hoja1', 'Inventario General'], 'preservacion': ['Base de datos', 'Actividades'],
    'estaciones': ['TECNITANQUES', 'DIATECO', 'PETROLABIN 007', 'BIOCAMPAMENTOS', 'MTZ 08', 'DISCON 17', 'GTC 010', 'PYC ANDINOS 08'], 'consolidado_qa': ['ASPEC RELEV ', 'SOL_TEC', 'NCRs-OBS-PNC', 'DOSSIERES'], 'garantias': ['MATRIZ', 'ANTIGUAS'],
    'dossieres_ext': ['HOME', 'RSPA-ARRANQUE', 'TASK_IMPORT', 'SUBSISTEMAS', 'LISTA SISTEMAS Y SUBSISTEMAS'], 'dossieres_fac': ['HOME', 'LISTA SISTEMAS Y SUBSISTEMAS', 'TASK_IMPORT'], 'ida': ['DATABASE', 'IDA'],
}

# --- Edge -------------------------------------------------------------------------------------------------------------------
class Nav:
    def __init__(self, base): self.base = base; self.fuera = []; self.errores = []
    async def __aenter__(self):
        self.perfil = tempfile.mkdtemp(prefix='edge_cargas_')
        self.proc = subprocess.Popen([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-sync', f'--remote-debugging-port={PUERTO}', '--remote-allow-origins=*',
            '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', f'--user-data-dir={self.perfil}', '--window-size=1280,900', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(80):
            try: t = json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{PUERTO}/json/new?about:blank', method='PUT'))); break
            except Exception: await asyncio.sleep(.3)
        self.ws = await websockets.connect(t['webSocketDebuggerUrl'], max_size=None); self.n = 0; self.dialogos = 0
        for m in ('Page.enable', 'Runtime.enable', 'Network.enable', 'Log.enable'): await self.cmd(m)
        return self
    async def __aexit__(self, *a):
        try: await self.cmd('Browser.close')
        except Exception: pass
        try: self.proc.wait(8)
        except Exception: self.proc.kill()
        shutil.rmtree(self.perfil, ignore_errors=True)
    def evento(self, r):
        m, p = r.get('method'), r.get('params', {})
        if m == 'Network.requestWillBeSent':
            u = p['request']['url']
            if not u.startswith((self.base, 'data:', 'blob:', 'about:')) and 'fonts.g' not in u: self.fuera.append(re.sub(r'\?.*', '', u)[:80])   # la letra de Google no cuenta: aquí no resuelve
        elif m == 'Runtime.exceptionThrown': self.errores.append('excepción: ' + str(p['exceptionDetails'].get('exception', {}).get('description', p['exceptionDetails']['text']))[:200])
        elif m == 'Runtime.consoleAPICalled' and p['type'] in ('error', 'warning'): self.errores.append(p['type'] + ': ' + ' '.join(str(a.get('value', a.get('description', ''))) for a in p['args'])[:200])
        elif m == 'Log.entryAdded' and p['entry']['level'] == 'error' and 'fonts.g' not in p['entry'].get('url', ''): self.errores.append('registro: ' + p['entry']['text'][:160] + ' ' + p['entry'].get('url', '')[:80])
    async def cmd(self, m, q=None):
        self.n += 1; i = self.n
        await self.ws.send(json.dumps({'id': i, 'method': m, 'params': q or {}}))
        while True:
            r = json.loads(await asyncio.wait_for(self.ws.recv(), 60))
            if r.get('id') == i:
                if 'error' in r: raise RuntimeError(r['error'])
                return r['result']
            if r.get('method') == 'Page.javascriptDialogOpening': self.dialogos += 1; self.n += 1; await self.ws.send(json.dumps({'id': self.n, 'method': 'Page.handleJavaScriptDialog', 'params': {'accept': True}}))
            self.evento(r)
    async def js(self, e):
        r = await self.cmd('Runtime.evaluate', {'expression': e, 'awaitPromise': True, 'returnByValue': True, 'replMode': True, 'userGesture': True})
        if 'exceptionDetails' in r: raise RuntimeError(json.dumps(r['exceptionDetails'], ensure_ascii=False)[:500])
        return r['result'].get('value')
    async def espera(self, cond, s=12):
        for _ in range(int(s / .1)):
            if await self.js(f'!!({cond})'): return True
            await asyncio.sleep(.1)
        return False
    async def tecla(self, k, cod, **q):
        for t in ('keyDown', 'keyUp'): await self.cmd('Input.dispatchKeyEvent', {'type': t, 'key': k, 'code': k, 'windowsVirtualKeyCode': cod, **q})
    async def tamano(self, w, h): await self.cmd('Emulation.setDeviceMetricsOverride', {'width': w, 'height': h, 'deviceScaleFactor': 1, 'mobile': False})
    async def foto(self, f): open(f, 'wb').write(base64.b64decode((await self.cmd('Page.captureScreenshot', {'format': 'png'}))['data']))

AYUDA = r"""globalThis.T = { S: await import('./app/sesion.js'), F: await import('./app/cargas_fuentes.js'), C: await import('./app/cargas.js'), U: await import('./app/secciones.js') };
T.q = s => document.querySelector(s); T.qs = s => [...document.querySelectorAll(s)]; T.d = T.q('#dlg'); T.pausa = t => new Promise(r => setTimeout(r, t));
T.hasta = async (f, t = 9000) => { const fin = Date.now() + t; while (Date.now() < fin) { const v = f(); if (v) return v; await T.pausa(20); } throw new Error('no llegó: ' + f); };
T.archivo = (n, b64, tam) => new File([b64 ? Uint8Array.from(atob(b64), x => x.charCodeAt(0)) : new Uint8Array(tam || 0)], n);
T.elige = (...fs) => { const d = new DataTransfer(); fs.forEach(f => d.items.add(f)); const i = T.q('#cg-archivo'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); };
T.lista = () => T.hasta(() => T.q('.cg-r') || T.q('.cg-e'));
T.puntos = () => T.qs('.cg-r li').map(l => ({ e: l.className, t: l.querySelector('b').firstChild.textContent, d: l.querySelector('p > span').textContent }));
T.a = n => T.q(`[data-a="${n}"]`); T.cierra = async () => { if (T.d.open) { T.d.close(); await T.pausa(30); } };
T.entra = async u => { T.S.salir(); await T.cierra(); T.a('ses-entrar').click(); (await T.hasta(() => T.q(`[data-u="${u}"]`))).click(); await T.hasta(() => T.S.usuario() && !T.d.open); };
T.va = async (s, t) => { await T.cierra(); location.hash = s === t ? s : s + '/' + t; await T.hasta(() => T.q('#vista').classList.contains('s-' + t) && !T.q('#vista .cargando'), 20000); };
T.abre = async () => { await T.cierra(); T.a('cg-abrir').click(); await T.hasta(() => T.q('#cg-c')); await T.hasta(() => !/Leyendo/.test(T.q('#cg-h').textContent)); };
T.estados = async f => (await T.S.rpc('cargas_ver', { p_fuente: f, p_limite: 20 })).data; 'ok'"""

fallos, hechas = [], 0
def ve(ok, que, det=''):
    global hechas
    hechas += 1
    if not ok: fallos.append(f'{que}{" · " + str(det)[:400] if det not in ("", None) else ""}'); print('   MAL', fallos[-1], flush=True)
    return ok
b64 = lambda b: base64.b64encode(b).decode()
CARGA = {'taladro': ['taladro', 'taladro_ruta'], 'estaciones': ['estaciones'], 'tracking': ['tracking'], 'inventarios': ['inventarios'], 'preservacion': ['preservacion'], 'dossieres': ['dossieres_ext'], 'facilidades': ['dossieres_fac'], 'qa': ['consolidado_qa'], 'garantias': ['garantias'], 'ida': ['ida']}
SIN = ['ruta', 'panorama', 'asistencias', 'organigrama', 'schedule']
ROLES = {'admin.prueba': list(HOJAS), 'editor.prueba': ['estaciones'], 'encargado.prueba': ['inventarios', 'preservacion'], 'consulta.prueba': []}

async def abrir(n, extra='', ruta='inicio'):
    await n.cmd('Page.navigate', {'url': 'about:blank'}); await asyncio.sleep(.3)
    await n.cmd('Page.navigate', {'url': f'{n.base}nuevo.html?sim=1{extra}#{ruta}'})
    if not await n.espera("document.querySelector('#vista h1') && document.querySelector('[data-a=ses-entrar]') && !document.querySelector('#vista .cargando')", 25): raise RuntimeError('la app no abrió')
    await n.js(AYUDA)

async def pestanas(n):
    print('1. Las 16 pestañas'); await abrir(n)
    tab = json.loads(await n.js('JSON.stringify(T.U.TABLEROS.map(t => [t.seccion, t.clave, t.nombre]))')); ve(len(tab) == 16, 'son 16 tableros', len(tab))
    ve(sorted(json.loads(await n.js("JSON.stringify(Object.keys(T.F.FUENTES))"))) == sorted(HOJAS), 'las fuentes son las del contrato')
    for s, t, nombre in tab:
        await n.js(f"await T.va('{s}', '{t}')")
        b = json.loads(await n.js("JSON.stringify(T.qs('#vista .cab .cg-b').map(b => [b.dataset.a, b.textContent.trim()]))"))
        ve(b == ([] if t == 'inicio' else [['cg-origen', 'De dónde salen']] if t in SIN else [['cg-abrir', 'Subir datos']]), f'botón de {t}', b)
        if t in SIN:
            x = json.loads(await n.js("T.a('cg-origen').click(); JSON.stringify([T.d.open, T.d.innerText, T.qs('#dlg [data-a=cg-ir]').length])"))
            ve(x[0] and nombre in x[1] and 'Para que cambien' in x[1], f'explicación de {t}', x); ve((x[2] > 0) == (t in ('ruta', 'panorama')), f'tableros que alimentan a {t}', x[2])
    await n.js("await T.va('ruta', 'ruta'); T.a('cg-origen').click(); T.q('[data-a=cg-ir][data-t=garantias]').click(); await T.hasta(() => location.hash === '#garantias')")
    ve(await n.js("!T.d.open"), 'de la explicación se llega al tablero')

async def roles(n):
    print('2. Sin sesión y los cuatro roles'); await n.js("T.S.salir(); await T.va('suministro', 'inventarios'); T.a('cg-abrir').click(); await T.hasta(() => T.q('[data-u]'))")
    await n.js("T.a('cerrar').click(); await T.pausa(80)"); ve(await n.js("!T.d.open && !T.S.usuario()"), 'si no ingresa, no se abre nada')
    await n.js("T.a('cg-abrir').click(); (await T.hasta(() => T.q('[data-u=\"encargado.prueba\"]'))).click()"); ve(await n.espera("T.q('#cg-c .cg-z')"), 'sin sesión: ingresa y sigue a la ventana de carga')
    donde = {c: s for s, c, _ in json.loads(await n.js('JSON.stringify(T.U.TABLEROS.map(t => [t.seccion, t.clave, t.nombre]))'))}
    for u, suyas in ROLES.items():
        await n.js(f"await T.entra('{u}')")
        for t, fs in CARGA.items():
            await n.js(f"await T.va('{donde[t]}', '{t}'); await T.abre()"); pudo = [f for f in fs if f in suyas]
            x = json.loads(await n.js("JSON.stringify({ zona: !!T.q('.cg-z'), no: /no sube datos/.test(T.d.innerText), n: T.qs('.cg-l li').length, h2: T.q('#dlg h2').textContent, b: T.q('.cg-b').textContent.trim(), anular: T.qs('.cg-x').length, chips: T.qs('.cg-f .chip:not(:disabled)').length })"))
            ve(x['zona'] == bool(pudo) and x['no'] == (not pudo) and x['h2'] == ('Subir datos' if pudo else 'Cargas') and x['b'] == ('Subir datos' if pudo else 'Ver cargas'), f'{u} en {t}', x)
            ve(x['n'] == 4, f'{u} ve el historial de {t}', x['n']); ve(x['chips'] == (len(pudo) if len(fs) > 1 and pudo else 0), f'{u}: fuentes que puede elegir en {t}', x['chips'])
            ve((x['anular'] > 0) == (u in ('admin.prueba', 'encargado.prueba')), f'{u}: anular en {t}', x['anular'])
    r = await n.js("await T.entra('consulta.prueba'); (await T.S.rpc('carga_abrir', { p_fuente: 'garantias', p_nombre: 'x.xlsx', p_tamano: 5, p_corte: null, p_huella: '0'.repeat(64) })).error.message"); ve('permiso' in r, 'el simulador también niega la carga', r)

# (fuente, nombre, contenido, {punto: estado}, texto que debe salir)
def casos():
    ok = lambda f: xlsb(*HOJAS[f]) if f.startswith('dossieres') else xlsx(*HOJAS[f])
    G = 'SEGUIMIENTO_GARANTIAS_CANO_SUR_{}.xlsx'
    return [
        ('garantias', G.format('+1'), ok('garantias'), {'Fecha de corte': 'ok', 'Hojas': 'ok', 'Nombre': 'ok'}, 'Se puede enviar'),
        ('garantias', G.format('+0'), ok('garantias'), {'Fecha de corte': 'aviso'}, 'mismo corte publicado'), ('garantias', G.format('-1'), ok('garantias'), {'Fecha de corte': 'mal'}, 'Suba el más reciente'),
        ('garantias', 'garantias.xlsx', ok('garantias'), {'Fecha de corte': 'aviso'}, 'no trae una fecha'), ('garantias', G.format('+400'), ok('garantias'), {'Fecha de corte': 'aviso'}, 'aún no llega'),
        ('garantias', 'garantias.pdf', b'%PDF-1.7', {'Tipo de archivo': 'mal'}, '.xlsx o .xlsm'), ('garantias', 'garantias', b'x', {'Tipo de archivo': 'mal'}, 'sin extensión'), ('garantias', 'garantias.xlsb', xlsb('MATRIZ'), {'Tipo de archivo': 'mal'}, 'Es .xlsb'),
        ('garantias', G.format('+1'), b'esto no es un libro de Excel', {'Libro de Excel': 'mal'}, 'no es un libro de Excel'), ('garantias', G.format('+1'), b'', {'Libro de Excel': 'mal'}, 'vacío'),
        ('garantias', G.format('+1'), bytes.fromhex('D0CF11E0A1B11AE1') + b'\0' * 600, {'Libro de Excel': 'mal'}, 'contraseña'), ('garantias', G.format('+1'), zipear([('fotos/a.txt', 'hola')]), {'Libro de Excel': 'mal'}, 'no un ZIP'),
        ('garantias', G.format('+1'), ok('garantias')[:-30], {'Libro de Excel': 'mal'}, 'incompleto'), ('garantias', G.format('+1'), xlsb('MATRIZ'), {'Libro de Excel': 'mal'}, 'otro tipo'),
        ('garantias', G.format('+1'), xlsx('Hoja1', 'Hoja2'), {'Hojas': 'mal'}, 'Falta la hoja «MATRIZ»'), ('garantias', G.format('+1'), xlsx('Matriz '), {'Hojas': 'mal'}, 'Hay una parecida'),
        ('garantias', G.format('+1'), xlsx('A & B', 'MATRIZ', metodo=zipfile.ZIP_STORED), {'Hojas': 'ok'}, 'MATRIZ'), ('garantias', G.format('+1'), xlsx('MATRIZ', relleno=60000), {'Hojas': 'ok'}, 'MATRIZ'),
        ('garantias', '~$garantias.xlsx', b'x' * 165, {'Nombre': 'mal'}, 'temporal'), ('garantias', 'a' * 150 + '.xlsx', ok('garantias'), {'Nombre': 'mal'}, 'Acórtelo'), ('garantias', 'garantias .xlsx', ok('garantias'), {'Nombre': 'mal'}, 'espacio o un punto'),
        ('garantias', G.format('+1'), 52428801, {'Tamaño': 'mal'}, 'el tope es 50 MB'),
        ('preservacion', 'Anexo 2 {}.xlsx', xlsx('Base de datos'), {'Hojas': 'mal'}, '«Actividades»'), ('inventarios', 'Informe {}.xlsx', xlsx('Inventario'), {'Hojas': 'mal'}, '«Inventario General»'),
        ('consolidado_qa', 'Consolidado QA - 2026-13-04.xlsx', ok('consolidado_qa'), {'Fecha de corte': 'mal'}, 'no existe'), ('consolidado_qa', 'QA {}.xlsx', ok('consolidado_qa'), {'Nombre': 'mal'}, 'Consolidado QA'), ('consolidado_qa', 'Consolidado QA {}.xlsx', xlsx('ASPEC RELEV', 'DOSSIERES'), {'Hojas': 'mal'}, 'NCRs-OBS-PNC'),
        ('estaciones', '2026.02.31 Lookahead.xlsx', ok('estaciones'), {'Fecha de corte': 'mal'}, 'no existe'), ('estaciones', 'Resumen {}.xlsx', ok('estaciones'), {'Nombre': 'mal'}, 'Lookahead'),
        ('dossieres_ext', 'BD GENERAL FACILIDADES {}.xlsb', ok('dossieres_fac'), {'Nombre': 'mal', 'Hojas': 'mal'}, 'Dossieres · Facilidades'), ('dossieres_fac', 'BD GENERAL {}.xlsb', ok('dossieres_ext'), {'Hojas': 'mal'}, 'Dossieres · Exteriores'),
        ('dossieres_ext', 'BD {}.xlsb', xlsx('RSPA-ARRANQUE', 'SUBSISTEMAS'), {'Libro de Excel': 'mal'}, '«Guardar como» con .xlsb'),
        ('tracking', 'M4 {}.xlsx', ok('tracking'), {'Nombre': 'mal'}, 'ECU17049'), ('tracking', 'ECU21212 MODULO 4_P 01-01-26.xlsx', ok('tracking'), {'Fecha de corte': 'mal'}, 'M4 P'), ('tracking', 'ECU21212 MODULO 4_P.xlsx', ok('tracking'), {'Fecha de corte': 'aviso'}, 'Indíquela abajo'), ('tracking', 'ECU21212 MODULO 4_P 31-02-26.xlsx', ok('tracking'), {'Fecha de corte': 'mal'}, 'no existe'), ('tracking', 'ECU21212 MODULO 4_P 31-12-39.xlsx', ok('tracking'), {'Fecha de corte': 'mal'}, 'aún no llega'), ('tracking', 'ECU21212 MODULO 4_P 2026-12-23.xlsx', ok('tracking'), {'Fecha de corte': 'aviso'}, 'Indíquela abajo'),
        ('garantias', 'g 31-02-2026.xlsx', ok('garantias'), {'Fecha de corte': 'mal'}, 'no existe'),
        ('tracking', 'ECU21212 MODULO 4_P {hoy}.xlsx', ok('tracking'), {'Fecha de corte': 'aviso'}, 'dos cifras'), ('tracking', 'ECU21212 X.xlsx', xlsx('GENERAL'), {'Hojas': 'aviso'}, 'ALERTAS'),
        ('ida', 'IDA 01-01-2026.xlsb', xlsb('IDA'), {'Fecha de corte': 'aviso'}, 'se arma a mano'), ('ida', 'IDA {}.xlsb', xlsb('Hoja1'), {'Hojas': 'aviso'}, '«IDA»'),
    ]
DONDE = {f: t for t, fs in CARGA.items() for f in fs}
async def validaciones(n):
    print('3. Validaciones'); await n.js("await T.entra('admin.prueba')")
    donde = {c: s for s, c, _ in json.loads(await n.js('JSON.stringify(T.U.TABLEROS.map(t => [t.seccion, t.clave, t.nombre]))'))}
    # Fechas relativas a lo publicado: {+1} un día después del corte de la tarjeta. {} es ese mismo día siguiente.
    await n.js(r"""T.nombre = async (f, n) => { const P = await (await import('./app/datos.js')).portada(), t = T.U.tableroDe(T.F.FUENTES[f].tablero), p = P.tableros.find(x => decodeURIComponent(x.href) === decodeURIComponent(t.href)), corte = p.corte || T.F.hoyLocal();
      return n.replace(/\{([^}]*)\}/, (_, k) => k === 'hoy' ? T.F.hoyLocal().split('-').reverse().join('-') : new Date(Date.parse(corte) + (k === '' ? 1 : +k) * 864e5).toISOString().slice(0, 10).split('-').reverse().join('-')); }""")
    hoy = await n.js("T.F.hoyLocal()"); ant = ''
    for f, nombre, dato, esp, texto in casos():
        nombre = re.sub(r'_([+-]\d+)\.xlsx$', r'_{\1}.xlsx', nombre)
        if DONDE[f] != ant: ant = DONDE[f]; await n.js(f"await T.va('{donde[ant]}', '{ant}')")
        cont = f"'', {dato}" if isinstance(dato, int) else f"'{b64(dato)}'"
        x = json.loads(await n.js(f"await T.abre(); T.elige(T.archivo(await T.nombre('{f}', {json.dumps(nombre)}), {cont})); await T.lista(); JSON.stringify({{ p: T.puntos(), t: T.d.innerText, env: !!T.a('cg-enviar') }})"))
        real = {p['t']: p['e'] for p in x['p']}
        ve(all(real.get(k) == v for k, v in esp.items()), f'{f} · {nombre[:60]} · {esp}', x['p']); ve(texto in x['t'], f'{f} · {nombre[:60]} dice «{texto}»', x['p'])
        ve(x['env'] == ('mal' not in real.values()), f'{f} · {nombre[:60]}: el botón Enviar solo sale si se puede', real)
    # Taladros: dos fuentes que se reconocen por el nombre
    await n.js("await T.va('planeacion', 'taladro')"); v = await n.js("const DT = await import('./app/datos.js'); T.F.versionRuta('_' + DT.constante(await DT.texto(T.U.tableroDe('taladro').href), 'RUTA').version)")
    for nombre, hojas, f, e, texto in [('RyC_ANDINA y ORIENTE_20260101.xlsm', ['CAÑO SUR'], 'taladro', 'mal', 'Suba el más reciente'), ('RyC_ANDINA y ORIENTE_20261345.xlsm', ['CAÑO SUR'], 'taladro', 'mal', 'no existe'), ('RyC_' + hoy.replace('-', '') + '.xlsm', ['CAÑO SUR'], 'taladro', 'ok', 'posterior al publicado'),
                                          (f'RUTA PERFORACION- CSE_V{v - 1}.xlsx', ['Ruta'], 'taladro_ruta', 'mal', 'la publicada es la'), (f'RUTA PERFORACION- CSE_V{v}.xlsx', ['Ruta'], 'taladro_ruta', 'aviso', 'misma versión'), (f'RUTA PERFORACION- CSE_V{v + 1}.xlsx', ['Ruta'], 'taladro_ruta', 'ok', 'posterior a la V'), ('RUTA PERFORACION.xlsx', ['Ruta'], 'taladro_ruta', 'aviso', 'no trae la versión')]:
        x = json.loads(await n.js(f"await T.abre(); T.elige(T.archivo({json.dumps(nombre)}, '{b64(xlsx(*hojas))}')); await T.lista(); JSON.stringify({{ f: T.q('.cg-f [aria-pressed=true]')?.dataset.f, p: T.puntos().slice(-1)[0], t: T.d.innerText }})"))
        ve(x['f'] == f, f'{nombre} se reconoce como {f}', x['f']); ve(x['p']['e'] == e and texto in x['t'], f'{nombre}: {e}', x['p'])
    ve('No se reconoce' in await n.js("await T.abre(); T.elige(T.archivo('otro.xlsx', '', 9)); await T.lista(); T.d.innerText"), 'taladros: un nombre desconocido pide elegir')
    x = await n.js(f"T.q('[data-f=taladro]').click(); T.elige(T.archivo('otro.xlsm', '{b64(xlsx('CAÑO SUR'))}')); await T.hasta(() => T.q('.cg-r')); T.d.innerText"); ve('debe empezar por «RyC»' in x, 'taladros: con la fuente elegida dice qué nombre va', x)
    ve('un archivo a la vez' in await n.js("await T.abre(); T.elige(T.archivo('a.xlsx', '', 9), T.archivo('b.xlsx', '', 9)); await T.lista(); T.d.innerText"), 'dos archivos a la vez')
    # Los nombres de ejemplo que se le dan a la gente cumplen todas las reglas (con fecha de hoy)
    for f, hs in HOJAS.items():
        c = b64(xlsb(*hs) if f in ('dossieres_ext', 'dossieres_fac', 'ida') else xlsx(*hs))
        x = json.loads(await n.js(f"const nn = T.F.ejemploDe('{f}'), rr = await T.C.revisar('{f}', T.archivo(nn, '{c}'), {{ corte: '2020-01-01', version: 1 }}); JSON.stringify([nn, rr])"))
        ve(all(p['e'] == 'ok' for p in x[1]['puntos']) and (x[1]['corte'] == hoy or f == 'taladro_ruta'), f'el nombre de ejemplo de {f} es válido', x)
    # Un nombre con HTML se muestra como texto. Sin DecompressionStream se dice y se deja pasar.
    x = json.loads(await n.js(f"await T.va('garantias', 'garantias'); await T.abre(); T.elige(T.archivo(`<img src=x onerror=\"window.__xss=1\">.xlsx`, '{b64(xlsx('MATRIZ'))}')); await T.lista(); await T.pausa(200); JSON.stringify([!!window.__xss, T.qs('#dlg img').length, T.d.innerText.includes('<img src=x')])")); ve(x == [False, 0, True], 'el nombre del archivo se escapa', x)
    x = await n.js(f"const DS = globalThis.DecompressionStream; delete globalThis.DecompressionStream; const r3 = await T.C.revisar('garantias', T.archivo('g.xlsx', '{b64(xlsx('MATRIZ'))}'), {{}}); globalThis.DecompressionStream = DS; JSON.stringify(r3)"); x = json.loads(x); ve(x['sirve'] and any(p['e'] == 'salto' for p in x['puntos']), 'sin DecompressionStream se omite y se dice', x)
    # Fechas: las mismas reglas que `cut_of`, con su tolerancia de un día
    F = [('garantias', 'x 05-06-2026', '2026-06-05', 'nombre'), ('garantias', 'x 31-02-2026', '2026-12-27', 'sin'), ('inventarios', 'Inventario 18 -OCTUBRE-2026 - C', '2026-10-18', 'nombre'), ('preservacion', '4Q_CSE 22 OCT', '2026-10-22', 'nombre'), ('preservacion', 'CSE-21-10-2026', '2026-10-21', 'nombre'), ('garantias', 'x 28-12-2026', '2026-12-28', 'nombre'), ('garantias', 'x 29-12-2026', '2026-12-27', 'futura'), ('garantias', 'x 23112026', '2026-12-27', 'sin'), ('garantias', 'x 04-12-26', '2026-12-27', 'sin'),
         ('consolidado_qa', 'QA 2026-11-15', '2026-11-15', 'nombre'), ('consolidado_qa', 'QA 13-12-2026', '2026-12-13', 'nombre'), ('consolidado_qa', 'QA 2026-13-01', None, 'imposible'), ('estaciones', '2026.12.03 x', '2026-12-03', 'nombre'), ('estaciones', 'x 2026.12.03', '2026-12-27', 'sin'), ('taladro', 'RyC_20261208', '2026-12-08', 'nombre'), ('taladro_ruta', 'RUTA_V39', '2026-12-27', 'dia'), ('garantias', 'x 29-02-2024', '2024-02-29', 'nombre')]
    for f, nombre, fecha, via in F:
        r = json.loads(await n.js(f"JSON.stringify(T.F.corteDe('{f}', '{nombre}.' + T.F.FUENTES['{f}'].ext[0], '2026-12-27'))")); ve((r['fecha'], r['via']) == (fecha, via), f'fecha de «{nombre}» en {f}', r)

async def flujo(n):
    print('4. Envío, fallos, reintento y anulación'); await n.js("await T.entra('encargado.prueba'); await T.va('suministro', 'inventarios'); await T.abre()")
    bueno = f"T.archivo(T.F.ejemploDe('inventarios'), '{b64(xlsx(*HOJAS['inventarios']))}')"
    antes = await n.js("(await T.estados('inventarios')).length")
    # soltar el archivo encima, no solo elegirlo
    await n.js(f"const dt = new DataTransfer(); dt.items.add({bueno}); T.q('.cg-z').dispatchEvent(new DragEvent('dragover', {{ bubbles: true, cancelable: true, dataTransfer: dt }})); globalThis.__sobre = T.q('.cg-z').classList.contains('sobre'); T.q('.cg-z').dispatchEvent(new DragEvent('drop', {{ bubbles: true, cancelable: true, dataTransfer: dt }})); await T.lista()"); ve(await n.js('__sobre && !!T.a("cg-enviar")'), 'arrastrar y soltar')
    x = (await n.js('T.d.innerText')).replace('\xa0', ' '); ve(all(t in x for t in ('Corte del archivo', 'Corte publicado', 'guardado en privado', 'cada hora entre las 6:00 a. m. y las 8:00 p. m.', 'encendido')), 'la confirmación dice qué va a pasar', x)
    ve(await n.js("document.activeElement.id === 'cg-foco'"), 'el foco pasa al resultado de la revisión')
    await n.js("globalThis.__vivo = []; new MutationObserver(() => __vivo.push(T.q('#cg-vivo')?.textContent)).observe(T.q('#cg-vivo'), { childList: true }); globalThis.__max = 0; const bb = T.a('cg-enviar'); bb.click(); bb.click(); T.a('cg-enviar')?.click(); await T.hasta(() => { __max = Math.max(__max, +(T.q('#cg-barra')?.getAttribute('aria-valuenow') || 0)); return /Archivo recibido/.test(T.d.innerText); })")
    ve(await n.js('__max') >= 50, 'la barra avanza', await n.js('__max')); v = await n.js('__vivo.join("|")'); ve('Enviando' in v and 'Archivo recibido' in v, 'el lector de pantalla oye el avance', v)
    await n.js("await T.hasta(() => /por recoger/.test(T.q('.cg-l li')?.innerText || ''))"); r = json.loads(await n.js("JSON.stringify(await T.estados('inventarios'))"))
    ve(len(r) == antes + 1, 'tres clics seguidos hacen una sola carga', len(r) - antes); ve(r[0]['estado'] == 'recibida' and r[0]['mia'] and r[0]['corte'] == await n.js('T.F.hoyLocal()'), 'queda recibida, con su corte', r[0])
    ve('Todavía no está publicado' in await n.js('T.d.innerText'), 'no promete publicación inmediata')
    # anular la propia
    await n.js("T.q('.cg-l li .cg-x').click(); T.a('cg-noanular').click()"); ve(await n.js("!!T.q('.cg-l li .cg-x') && document.activeElement === T.q('.cg-l li .cg-x')"), 'anular: «No» devuelve el botón y el foco')
    await n.js("T.q('.cg-l li .cg-x').click(); T.a('cg-sianular').click(); await T.hasta(() => /Anulada/.test(T.q('.cg-l li').innerText))"); ve(await n.js("(await T.estados('inventarios'))[0].estado") == 'anulada', 'anular la propia')
    # fallo en cada paso: queda anulada, se reintenta sin volver a elegir
    for paso, pone, quita, dice in [('carga_abrir', "T.S.simular('carga_abrir', () => { throw new Error('No se pudo abrir <b>x</b>'); })", '', 'No se pudo abrir <b>x</b>'), ('subirObjeto', "globalThis.__falla = 'Se cortó la conexión'", 'globalThis.__falla = null', 'Se cortó la conexión'), ('permiso', "globalThis.__falla = 'new row violates row-level security policy'", 'globalThis.__falla = null', 'no dio permiso'), ('carga_cerrar', "T.S.simular('carga_cerrar', () => { throw new Error('El archivo no llegó completo'); })", '', 'no llegó completo')]:
        await abrir(n, ruta='suministro/inventarios'); await n.js("await T.entra('encargado.prueba'); await T.abre()"); antes = await n.js("(await T.estados('inventarios')).length")
        await n.js(f"{pone}; T.elige({bueno}); await T.hasta(() => T.a('cg-enviar')); T.a('cg-enviar').click(); await T.hasta(() => T.q('.cg-av.mal'))"); x = await n.js('T.d.innerText'); ve(dice in x and 'sigue elegido' in x, f'fallo en {paso}: lo dice', x)
        r = json.loads(await n.js("JSON.stringify(await T.estados('inventarios'))")); ve(not any(q['estado'] == 'abierta' for q in r) and len(r) == antes + (paso != 'carga_abrir'), f'fallo en {paso}: la carga abierta se anula', r[0])
        if quita:
            await n.js(f"{quita}; T.a('cg-enviar').click(); await T.hasta(() => /Archivo recibido/.test(T.d.innerText))"); r = json.loads(await n.js("JSON.stringify(await T.estados('inventarios'))"))
            ve([q['estado'] for q in r[:2]] == ['recibida', 'anulada'], f'reintento después de {paso}', [q['estado'] for q in r[:3]])
        else:
            await n.js(f"T.S.simular('{paso}', () => ({'{ id: `otra`, ruta: `inventarios/otra` }' if paso == 'carga_abrir' else '({ ok: true })'})); {'T.S.simular(`carga_cerrar`, () => 1);' if paso == 'carga_abrir' else ''} T.a('cg-enviar').click(); await T.hasta(() => /Archivo recibido/.test(T.d.innerText))"); ve(True, f'reintento después de {paso}')
    # la fecha que el nombre no trae la indica la persona; la de Tracking, con el año de dos cifras, se confirma
    await abrir(n, ruta='planeacion/taladro'); hoy = await n.js("T.F.hoyLocal()")
    await n.js(f"await T.entra('admin.prueba'); await T.abre(); T.elige(T.archivo('RUTA PERFORACION- CSE_V99.xlsx', '{b64(xlsx('Ruta'))}')); await T.hasta(() => T.a('cg-enviar')); T.a('cg-enviar').click()")
    ve(await n.js("!T.q('#cg-barra') && /Indique la fecha/.test(T.q('#cg-ef').textContent) && document.activeElement.id === 'cg-corte'"), 'ruta: sin fecha indicada no se envía')
    await n.js("T.pone = v => { const i = T.q('#cg-corte'); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }; T.pone('2099-01-01'); T.a('cg-enviar').click()"); ve(await n.js("!T.q('#cg-barra') && /aún no llega/.test(T.q('#cg-ef').textContent)"), 'ruta: una fecha futura no se envía')
    await n.js(f"T.pone('{hoy}'); T.a('cg-enviar').click(); await T.hasta(() => /Archivo recibido/.test(T.d.innerText))"); ve(await n.js("(await T.estados('taladro_ruta'))[0].corte") == hoy, 'ruta: se envía el corte indicado')
    await n.js(f"T.a('cg-otro').click(); T.elige(T.archivo('RUTA PERFORACION- CSE_V99.xlsx', '{b64(xlsx('Ruta'))}')); await T.hasta(() => T.a('cg-enviar')); T.pone('{hoy}'); T.a('cg-enviar').click(); await T.hasta(() => T.q('.cg-av.mal'))"); ve('Ese mismo archivo ya se recibió y está en espera' in await n.js('T.d.innerText'), 'el mismo archivo dos veces: se muestra el mensaje de la base')
    await n.js("await T.va('suministro', 'tracking'); await T.abre(); T.elige(T.archivo(T.F.ejemploDe('tracking'), '" + b64(xlsx(*HOJAS['tracking'])) + "')); await T.hasta(() => T.a('cg-enviar')); T.a('cg-enviar').click()"); ve(await n.js("!T.q('#cg-barra') && /Confirme la fecha/.test(T.q('#cg-ef').textContent)"), 'tracking: pide confirmar el corte leído')
    await n.js("T.q('#cg-conf').click(); T.a('cg-enviar').click(); await T.hasta(() => /Archivo recibido/.test(T.d.innerText))"); ve(await n.js("(await T.estados('tracking'))[0].corte") == hoy, 'tracking: se envía el corte confirmado')
    await n.js(f"await T.va('garantias', 'garantias'); await T.abre(); T.elige(T.archivo('garantias.xlsx', '{b64(xlsx('MATRIZ'))}')); await T.hasta(() => T.a('cg-enviar')); T.pone('2026-01-01'); T.a('cg-enviar').click()"); ve(await n.js("!T.q('#cg-barra') && /anterior al corte publicado/.test(T.q('#cg-ef').textContent)"), 'fecha indicada anterior a la publicada: no se envía')
    for m in ('Tiene varias cargas sin terminar: anúlelas o espere 30 minutos', 'El depósito está lleno: espere a que se recojan los archivos anteriores', 'Demasiados intentos fallidos. Espere unos minutos.'):
        await n.js(f"T.S.simular('carga_abrir', () => {{ throw new Error('{m}'); }}); await T.abre(); T.elige(T.archivo('garantias.xlsx', '{b64(xlsx('MATRIZ'))}')); await T.hasta(() => T.a('cg-enviar')); T.pone('{hoy}'); T.a('cg-enviar').click(); await T.hasta(() => T.q('.cg-av.mal'))"); ve(m in await n.js('T.d.innerText'), f'mensaje de la base: {m}')
    # la base sin el código SQL, y la clave que dejó de servir
    await abrir(n, ruta='suministro/inventarios'); await n.js("await T.entra('encargado.prueba'); for (const f of ['cargas_ver', 'carga_abrir']) T.S.simular(f, () => { throw new Error('Could not find the function public.' + f + '(p_clave) in the schema cache'); }); await T.abre()"); ve('código SQL' in await n.js("T.q('#cg-h').innerText"), 'sin el SQL: lo dice en el historial')
    await n.js(f"T.elige({bueno}); await T.hasta(() => T.a('cg-enviar')); T.a('cg-enviar').click(); await T.hasta(() => T.q('.cg-av.mal'))"); ve('código SQL' in await n.js("T.q('.cg-av.mal').innerText"), 'sin el SQL: lo dice al enviar')
    await n.js("T.S.simular('carga_abrir', () => { throw new Error('Clave incorrecta'); }); T.a('cg-enviar').click(); await T.hasta(() => T.a('cg-reingresar')); T.S.simular('carga_abrir', () => ({ id: 'k', ruta: 'inventarios/k' })); T.S.simular('carga_cerrar', () => 1); T.a('cg-reingresar').click(); (await T.hasta(() => T.q('[data-u=\"encargado.prueba\"]'))).click(); await T.hasta(() => T.a('cg-enviar')); T.a('cg-enviar').click()"); ve(await n.espera("/Archivo recibido/.test(T.d.innerText)"), 'clave vencida: ingresa de nuevo y sigue con el mismo archivo')
    # cerrar a mitad: con la equis, con clic fuera y con Escape
    await abrir(n, ruta='suministro/inventarios'); await n.js(f"await T.entra('encargado.prueba'); await T.abre(); globalThis.__lento = 1; T.elige({bueno}); await T.hasta(() => T.a('cg-enviar')); T.a('cg-enviar').click(); await T.hasta(() => T.q('#cg-barra') && +T.q('#cg-barra').getAttribute('aria-valuenow') > 2)")
    preg = "!!T.q('[role=alertdialog]') && T.d.open"
    await n.js("T.q('#dlg .fd-c [data-a=cerrar]').click()"); ve(await n.js(preg) and await n.js("document.activeElement === T.a('cg-seguir')"), 'cerrar a mitad con la equis: pregunta'); await n.js("T.a('cg-seguir').click()"); ve(await n.js("!T.q('[role=alertdialog]') && !!T.q('#cg-barra')"), 'seguir enviando')
    await n.js("T.d.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))"); ve(await n.js(preg), 'clic fuera: pregunta'); await n.js("T.a('cg-seguir').click()")
    for _ in range(3): await n.tecla('Escape', 27)
    ve(await n.js(preg), 'Escape tres veces: pregunta y no se cierra')
    await n.js("T.a('cg-cancelar').click(); await T.pausa(150)"); ve(await n.js("!T.d.open"), 'cerrar y cancelar'); await n.js("globalThis.__suelta = 1; await T.pausa(900)"); ve(await n.js("(await T.estados('inventarios'))[0].estado") == 'anulada', 'la carga cancelada queda anulada', await n.js("(await T.estados('inventarios'))[0].estado")); ve(await n.js("!T.d.open"), 'y la ventana no reaparece')
    # el botón de la cabecera cambia al salir
    await n.js("await T.entra('consulta.prueba')"); ve('Ver cargas' in await n.js("T.q('.cg-b').innerText"), 'el botón cambia con la sesión'); await n.js("T.S.salir(); await T.pausa(60)"); ve('Subir datos' in await n.js("T.q('.cg-b').innerText"), 'y vuelve al salir')

DESBORDA = r"""(() => { const d = T.d, r = d.getBoundingClientRect(), mal = []; if (r.left < 0 || r.right > innerWidth + 1) mal.push('la ventana se sale'); if (d.scrollWidth > d.clientWidth + 1) mal.push('la ventana se desplaza de lado');
 d.querySelectorAll('*').forEach(e => { if (e.closest('.cg-lec, svg') || e.matches('input') || !e.offsetWidth) return; const b = e.getBoundingClientRect(); if (b.right > r.right + 1 || b.left < r.left - 1) mal.push('se sale: ' + e.className + ' ' + e.textContent.slice(0, 40)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') mal.push('desborda: ' + (e.className || e.tagName) + ' ' + e.textContent.slice(0, 40)); });
 if (document.documentElement.scrollWidth > innerWidth) mal.push('la página se desplaza de lado'); const b = document.querySelector('.cg-b'); if (b) { const q = b.getBoundingClientRect(); if (q.right > innerWidth || q.left < 0) mal.push('el botón se sale'); } return JSON.stringify([...new Set(mal)].slice(0, 6)); })()"""
async def pantallas(n):
    print('5. Claro y oscuro, 1.280 y 390 px')
    if FOTOS: os.makedirs(FOTOS, exist_ok=True)
    for tema in ('light', 'dark'):
        for w, alto in ((1280, 900), (390, 844)):
            await n.tamano(w, alto); await abrir(n, f'&tema={tema}', 'garantias'); await n.js("await T.entra('admin.prueba')")
            async def mira(que):
                await asyncio.sleep(.35); m = json.loads(await n.js(DESBORDA)); ve(not m, f'{que} · {tema} · {w} px', m)
                if FOTOS: await n.foto(os.path.join(FOTOS, f'{que}_{tema}_{w}.png'))
            g = lambda *h: b64(xlsx(*h))
            await n.js("await T.abre()"); await mira('1_elegir')
            await n.js(f"T.elige(T.archivo(await (async () => T.F.ejemploDe('garantias'))(), '{g('MATRIZ')}')); await T.lista()"); await mira('2_revisado'); await n.js("T.d.scrollTop = 9999"); await mira('3_confirmar')
            await n.js("globalThis.__falla = 'Se cortó la conexión mientras se enviaba el archivo.'; T.a('cg-enviar').click(); await T.hasta(() => T.q('.cg-av.mal'))"); await mira('4_fallo')
            await n.js("globalThis.__falla = null; globalThis.__lento = 1; globalThis.__suelta = 0; T.a('cg-enviar').click(); await T.hasta(() => +(T.q('#cg-barra')?.getAttribute('aria-valuenow') || 0) > 8); T.q('#dlg .fd-c [data-a=cerrar]').click()"); await mira('5_enviando'); await n.js("T.a('cg-seguir').click(); globalThis.__suelta = 1; await T.hasta(() => /Archivo recibido/.test(T.d.innerText)); await T.hasta(() => /por recoger/.test(T.q('.cg-l li')?.innerText || ''))"); await mira('6_recibido')
            await n.js("T.a('cg-todo').click(); T.q('.cg-x').click()"); await mira('7_historial')
            await n.js(f"await T.abre(); T.elige(T.archivo('SEGUIMIENTO_GARANTIAS_CANO_SUR_VERSION_CORREGIDA_POR_EL_EQUIPO_01-01-2026.xlsx', '{g('Hoja1', 'RESUMEN GENERAL', 'ABIERTAS A LA FECHA')}')); await T.lista()"); await mira('8_corregir')
            await n.js(f"await T.va('suministro', 'tracking'); await T.abre(); T.elige(T.archivo(T.F.ejemploDe('tracking'), '{b64(xlsx(*HOJAS['tracking']))}')); await T.hasta(() => T.a('cg-enviar')); T.a('cg-enviar').click()"); await mira('9_tracking_confirma')
            await n.js(f"await T.va('planeacion', 'taladro'); await T.abre(); T.elige(T.archivo('RUTA PERFORACION- CSE M3-M4-M5_V99.xlsx', '{b64(xlsx('Ruta'))}')); await T.hasta(() => T.a('cg-enviar')); T.a('cg-enviar').click()"); await mira('9_ruta_fecha')
            await n.js("await T.abre()"); await mira('9_taladros'); await n.js("T.elige(T.archivo('otro nombre.xlsx', '', 9)); await T.lista()"); await mira('10_no_se_reconoce')
            await n.js("await T.va('ruta', 'ruta'); T.a('cg-origen').click()"); await mira('11_origen'); await n.js("await T.entra('consulta.prueba'); await T.va('certificacion', 'ida'); await T.abre()"); await mira('12_consulta')
            for s, t in (('suministro', 'preservacion'), ('certificacion', 'facilidades'), ('equipo', 'schedule')):   # cabeceras con más cosas al lado del botón
                await n.js(f"await T.va('{s}', '{t}')"); await mira(f'13_cabecera_{t}')

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Pagina); threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        async with Nav(f'http://127.0.0.1:{srv.server_address[1]}/') as n:
            await n.tamano(1280, 900)
            for paso in (pestanas, roles, validaciones, flujo, pantallas): await paso(n)
            await asyncio.sleep(.3); await n.js('1')
            print('6. Consola y red'); ve(not n.errores, 'sin errores de consola', n.errores[:6]); ve(not n.fuera, 'sin peticiones fuera de este servidor', n.fuera[:6]); ve(not await n.js("Object.keys(localStorage).some(k => /^cse-sch\\.(clave|editor|admin|usuario|rol|fuentes)$/.test(k))"), 'en simulación no se guarda la sesión')
    finally: srv.shutdown(); srv.server_close()
    print(f'FIN · {hechas} comprobaciones · {len(fallos)} fallos'); return len(fallos)
if __name__ == '__main__': sys.exit(1 if asyncio.run(main()) else 0)
