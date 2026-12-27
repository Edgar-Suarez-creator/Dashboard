# Pulsa los botones propios de cada tablero y guarda de verdad los archivos que descargan (Edge sin ventana, sin Node).
# Complementa a prueba.ps1, que pinta las pantallas pero no ejecuta acciones.
#   python -m http.server 8791 --bind 127.0.0.1          (en la raíz del repositorio)
#   python app/prueba_acciones.py                        todos los tableros
#   python app/prueba_acciones.py garantias,equipo/schedule [carpeta de descargas] [puerto de Edge] [milisegundos por tablero]
# Necesita: pip install websockets
# Schedule: abre siempre con ?sinbase=1, no pulsa nada que edite, pida clave o borre (lista NO), la base queda bloqueada
# por nombre y toda petición que no sea GET a este servidor o a la biblioteca de Excel se rechaza.
import asyncio, base64, json, os, shutil, subprocess, sys, tempfile, urllib.request
import websockets
sys.stdout.reconfigure(encoding='utf-8')
EDGE = next((p for p in (os.path.join(os.environ.get(v, ''), 'Microsoft', 'Edge', 'Application', 'msedge.exe') for v in ('ProgramFiles(x86)', 'ProgramFiles')) if os.path.exists(p)), None)
BASE = "http://127.0.0.1:8791/"
RUTAS = "inicio,ruta,planeacion/taladro,planeacion/panorama,planeacion/estaciones,suministro/tracking,suministro/inventarios,suministro/preservacion,asistencias,certificacion/dossieres,certificacion/facilidades,certificacion/ida,certificacion/qa,garantias,equipo/organigrama,equipo/schedule"
rutas = (sys.argv[1] if len(sys.argv) > 1 else RUTAS).split(',')
DEST = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else tempfile.mkdtemp(prefix='descargas_cse_')
puerto = int(sys.argv[3]) if len(sys.argv) > 3 else 9333
TIEMPO = int(sys.argv[4]) if len(sys.argv) > 4 else 15000   # milisegundos por tablero; Schedule necesita unos 60000
os.makedirs(DEST, exist_ok=True)
class Nav:
    def __init__(self, ancho=1440, alto=1600, puerto=9333):
        self.a, self.h, self.p = ancho, alto, puerto
    async def __aenter__(self):
        self.perfil = tempfile.mkdtemp(prefix="edge_prueba_cse_")
        self.proc = subprocess.Popen([EDGE, "--headless=new", "--disable-gpu", "--no-first-run", "--disable-extensions", "--disable-sync", f"--remote-debugging-port={self.p}", "--remote-allow-origins=*",
            "--host-resolver-rules=MAP *.supabase.co ~NOTFOUND , MAP *.supabase.in ~NOTFOUND", f"--user-data-dir={self.perfil}", f"--window-size={self.a},{self.h}", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(60):
            try:
                t = [x for x in json.load(urllib.request.urlopen(f"http://127.0.0.1:{self.p}/json")) if x["type"] == "page" and x["url"].startswith("about:blank")]
                if t: break
            except Exception: pass
            await asyncio.sleep(.3)
        await asyncio.sleep(1.5); t = [json.load(urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{self.p}/json/new?about:blank", method="PUT")))]; self.ws = await websockets.connect(t[0]["webSocketDebuggerUrl"], max_size=None)
        self.n = 0; self.ev = []
        for m, q in [("Page.enable", {}), ("Runtime.enable", {}), ("Network.enable", {}), ("Network.setBlockedURLs", {"urls": ["*supabase.co/*", "*supabase.in/*"]}), ("Network.setCacheDisabled", {"cacheDisabled": True})]: await self.cmd(m, q)
        return self
    async def __aexit__(self, *a):
        try: await self.cmd("Browser.close")
        except Exception: pass
        try: self.proc.wait(8)
        except Exception: self.proc.kill()
        shutil.rmtree(self.perfil, ignore_errors=True)
    async def cmd(self, m, q=None):
        self.n += 1; i = self.n
        await self.ws.send(json.dumps({"id": i, "method": m, "params": q or {}}))
        while True:
            r = json.loads(await asyncio.wait_for(self.ws.recv(), 90))
            if r.get("id") == i:
                if "error" in r: raise RuntimeError(r["error"])
                return r["result"]
            if r.get("method") in ("Runtime.exceptionThrown", "Network.responseReceived"): self.ev.append(r)
    async def js(self, e):
        r = await self.cmd("Runtime.evaluate", {"expression": e, "awaitPromise": True, "returnByValue": True, "replMode": True})
        if "exceptionDetails" in r: raise RuntimeError(json.dumps(r["exceptionDetails"])[:600])
        return r["result"].get("value")
    async def ir(self, url, s=2.5):
        await self.cmd("Page.navigate", {"url": url if url.startswith(("http", "about")) else BASE + url}); await asyncio.sleep(s)

NO = "salir masivo hnueva hren hasg hedita hquita mover quitaPer pnueva borraSel vclave vdir si pcod moverA asgA vvolver edita notif selx ir tema panel lado sug versug".split()
PREP = r"""(()=>{window.__e=[];addEventListener('error',e=>__e.push('error: '+e.message));addEventListener('unhandledrejection',e=>__e.push('promesa: '+(e.reason&&e.reason.message||e.reason)));
const ce=console.error;console.error=(...a)=>{__e.push('consola: '+a.join(' ').slice(0,200));ce(...a)};window.confirm=()=>false;window.prompt=()=>null;window.print=()=>{};window.__f=[];
const f=fetch;window.fetch=(u,o)=>{const x=new URL(typeof u==='string'?u:u.url,location.href);if((o&&o.method&&o.method!=='GET')||(x.origin!==location.origin)){__f.push((o&&o.method||'GET')+' '+x.host);return Promise.reject(new Error('bloqueado por la prueba'))}return f(u,o)}})()"""
PULSA = r"""await (async()=>{const no=new Set(%s),hechas={},probadas={},mal=[];const q=s=>[...document.querySelectorAll(s)];const espera=t=>new Promise(r=>setTimeout(r,t));const dlg=document.getElementById('dlg');
const firma=b=>{const d=b.dataset;return d.a+'|'+(d.k||'')+'|'+(d.t||'')+'|'+(['pon'].includes(d.a)?d.val:'')+(d.a==='ficha'?d.tipo||'':'')+(d.v&&d.v.length<8?d.v:'')};
const fin=Date.now()+%d;
const tabs=()=>q('#vista .tabs:not(.sub) button');const n=Math.max(1,tabs().length);
for(let i=0;i<n;i++){const ir=()=>{const t=tabs()[i];if(t&&t.getAttribute('aria-selected')!=='true')t.click()};ir();await espera(60);
 for(let v=0;v<140&&Date.now()<fin;v++){ir();const b=q('#vista [data-a]').find(b=>!b.disabled&&!b.matches('select,input,textarea')&&!no.has(b.dataset.a)&&!b.closest('.tabs')&&!hechas[i+firma(b)]);if(!b)break;const s=firma(b);hechas[i+s]=1;probadas[b.dataset.a]=(probadas[b.dataset.a]||0)+1;const h0=location.hash,a=__e.length;
  try{b.click()}catch(e){__e.push('clic '+e.message)}await espera(b.dataset.a.match(/csv|xls|json/)?1200:25);
  if(location.hash!==h0){history.replaceState(null,'',h0);dispatchEvent(new HashChangeEvent('hashchange'));await espera(400)}
  const tx=document.getElementById('vista').innerText+(dlg.open?dlg.innerText:'');const m=tx.match(/.{0,40}(undefined|NaN|\[object Object\]|Invalid Date).{0,30}/);if(m)mal.push(s+' '+JSON.stringify({...b.dataset})+' → '+m[0]);if(document.getElementById('vista').innerText.length<60)mal.push(s+' → vista vacía');
  if(__e.length>a)mal.push(s+' → '+__e.slice(a).join(' / '));
  if(dlg.open){const ds=[...dlg.querySelectorAll('[data-a]')].filter(b=>!b.disabled&&!b.matches('select,input,textarea')&&!no.has(b.dataset.a)&&!['cerrar','ir','abrir'].includes(b.dataset.a)&&!hechas['d'+firma(b)]).slice(0,3);for(const x of ds){if(!x.isConnected)continue;hechas['d'+firma(x)]=1;const a2=__e.length;probadas['▸'+x.dataset.a]=(probadas['▸'+x.dataset.a]||0)+1;x.click();await espera(x.dataset.a.match(/csv|xls|json/)?1200:25);if(__e.length>a2)mal.push('en ventana '+firma(x)+' → '+__e.slice(a2).join(' / '))}if(dlg.open)dlg.close()}
 }}
return JSON.stringify({probadas,mal,red:[...new Set(__f)],tiempo:Date.now()>=fin})})()"""
async def main():
    malos = 0
    async with Nav(1280, 900, puerto) as n:
        await n.cmd("Browser.setDownloadBehavior", {"behavior": "allow", "downloadPath": DEST})
        await n.cmd("Page.addScriptToEvaluateOnNewDocument", {"source": PREP})
        for r in rutas:
            await n.ir('about:blank', .2); await n.ir(f'nuevo.html?sinbase=1#{r}', 3)
            await n.cmd('Page.reload'); await asyncio.sleep(3)
            for _ in range(20):
                if await n.js("!!document.querySelector('#vista [data-a]') && !document.querySelector('#vista .cargando') && !/No se pudieron leer/.test(document.getElementById('vista').innerText)"): break
                await asyncio.sleep(1)
            res = json.loads(await n.js(PULSA % (json.dumps(NO), TIEMPO)))
            if not res['probadas']: await asyncio.sleep(4); res = json.loads(await n.js(PULSA % (json.dumps(NO), TIEMPO)))   # aún estaba cargando
            if not res['probadas']: res['mal'].append('no se pudo pulsar ningún botón')
            malos += len(res['mal']); print(f'## {r} · {sum(res["probadas"].values())} pulsaciones · {len(res["mal"])} fallos' + (' · se acabó el tiempo' if res['tiempo'] else ''), *res['mal'], sep='\n   ', flush=True)
        await asyncio.sleep(2)
    print(f'FIN · {len(rutas)} tableros · {malos} fallos · descargas en {DEST}')
    for f in sorted(os.listdir(DEST)): print('  archivo', f, os.path.getsize(os.path.join(DEST, f)))
    return malos
sys.exit(1 if asyncio.run(main()) else 0)