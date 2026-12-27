"""Recoge los archivos que se subieron por la página y los deja en la carpeta del buzón, para que run.py los valide y publique.

Corre en el computador de Edgar, justo antes de run.py. Solo biblioteca estándar. Pasos de cada corrida:
  1. Pide a la base las cargas pendientes.
  2. A las que ya estaban en el buzón les busca el resultado en state.json: publicada o rechazada (con el motivo del log).
  3. Baja cada archivo nuevo a un temporal, comprueba tamaño y SHA-256, y lo mueve a su carpeta sin sobrescribir nada.
  4. Marca «en_buzon» y borra el archivo del depósito. También borra lo que quedó suelto (anuladas, vencidas).

Uso:
  python recibir_cargas.py                 corrida normal
  python recibir_cargas.py --prueba        muestra qué haría; no baja, no escribe y no marca nada
  python recibir_cargas.py --crear-cuenta  crea (o renueva) la cuenta «rutina» con una clave al azar y la guarda cifrada
  python recibir_cargas.py --guardar-clave guarda cifrada una clave de rutina que ya existe
Sale con 0 si todo fue bien y con 1 si algo quedó pendiente. No pasa nada si falla: se intenta en la siguiente corrida.
"""
import argparse, ast, ctypes, datetime, getpass, hashlib, http.client, json, ntpath, os, re, secrets, shutil, sys, tempfile, time
import unicodedata, urllib.error, urllib.parse, urllib.request
from ctypes import wintypes

MAXIMO = 50 * 1024 * 1024
EXT = (".xlsx", ".xlsm", ".xlsb")
CASA = os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "CargasDashboards")
# Fuentes que llegan al buzón pero no pasan por run.py (no están en config.json)
A_MANO = {"ida": {"carpeta": "Incorporación de Activos (IDA)", "patron": "."}}
RUTA = re.compile(r"[a-z_]{2,30}/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.xls[xmb]")
MES3 = {"ene": 1, "feb": 2, "mar": 3, "abr": 4, "may": 5, "jun": 6, "jul": 7, "ago": 8, "sep": 9, "set": 9, "oct": 10, "nov": 11, "dic": 12}
RESERVADOS = {"con", "prn", "aux", "nul", *(f"com{i}" for i in range(1, 10)), *(f"lpt{i}" for i in range(1, 10))}


class Red(Exception):
    """No se llegó a la base o esta no pudo responder: se reintenta en la próxima corrida."""


class Base(Exception):
    """La base respondió que no."""


class Danado(Exception):
    """El archivo del depósito no es el que se subió, o no se puede recibir."""


# ---------- clave cifrada con el usuario de Windows (DPAPI) ----------
class _Blob(ctypes.Structure):
    _fields_ = [("n", wintypes.DWORD), ("p", ctypes.POINTER(ctypes.c_char))]


def _dpapi(nombre, datos):
    buf = ctypes.create_string_buffer(datos, len(datos)); ent = _Blob(len(datos), ctypes.cast(buf, ctypes.POINTER(ctypes.c_char))); sal = _Blob()
    f = getattr(ctypes.WinDLL("crypt32", use_last_error=True), nombre)
    f.argtypes = [ctypes.POINTER(_Blob), ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(_Blob)]
    f.restype = wintypes.BOOL
    if not f(ctypes.byref(ent), None, None, None, None, 1, ctypes.byref(sal)):   # 1 = sin ventanas
        raise OSError(f"Windows no pudo cifrar o descifrar la clave (error {ctypes.get_last_error()})")
    try: return ctypes.string_at(sal.p, sal.n)
    finally:
        k = ctypes.WinDLL("kernel32"); k.LocalFree.argtypes = [ctypes.c_void_p]; k.LocalFree(ctypes.cast(sal.p, ctypes.c_void_p))


def guardar_clave(ruta, clave):
    os.makedirs(os.path.dirname(os.path.abspath(ruta)), exist_ok=True)
    tmp = ruta + ".nueva"
    with open(tmp, "wb") as f: f.write(_dpapi("CryptProtectData", clave.encode("utf-8")))
    os.replace(tmp, ruta)


def leer_clave(ruta):
    with open(ruta, "rb") as f: return _dpapi("CryptUnprotectData", f.read()).decode("utf-8")


# ---------- registro ----------
class Registro:
    def __init__(self, ruta, escribir=True): self.ruta, self.escribir, self.tapar = ruta, escribir, []

    def __call__(self, msg):
        msg = str(msg)
        for s in self.tapar:
            if s: msg = msg.replace(s, "***")
        linea = f"{datetime.datetime.now():%Y-%m-%d %H:%M:%S}  Cargas: {' '.join(msg.split())}"
        print(linea)
        if not self.escribir: return
        try:
            os.makedirs(os.path.dirname(os.path.abspath(self.ruta)), exist_ok=True)
            if os.path.exists(self.ruta) and os.path.getsize(self.ruta) > 1_000_000: os.replace(self.ruta, self.ruta + ".anterior")
            with open(self.ruta, "a", encoding="utf-8") as f: f.write(linea + "\n")
        except OSError as e: print(f"(no se pudo escribir el registro: {e.strerror})")


# ---------- base y depósito ----------
def leer_pagina(ruta):
    """Dirección y clave pública, tal como están en la página publicada de Schedule. No se muestran nunca."""
    with open(ruta, encoding="utf-8") as f: t = f.read()
    u, k = re.search(r'\bSB_URL\s*=\s*"([^"]+)"', t), re.search(r'\bSB_KEY\s*=\s*"([^"]+)"', t)
    if not u or not k: raise ValueError("la página de Schedule no trae la dirección o la clave pública de la base")
    return u.group(1), k.group(1)


class _SinDesvio(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None   # las claves no se mandan a otra dirección


class Servidor:
    def __init__(self, url, publica, clave, espera=60):
        p = urllib.parse.urlsplit(url); local = p.hostname in ("127.0.0.1", "localhost")
        if p.scheme != "https" and not (p.scheme == "http" and local): raise ValueError("la dirección de la base debe ser https")
        self.url, self.clave, self.espera = url.rstrip("/"), clave, espera
        self.cab = {"apikey": publica, **({"Authorization": "Bearer " + publica} if publica.startswith("eyJ") else {})}
        self.abre = urllib.request.build_opener(_SinDesvio, *([urllib.request.ProxyHandler({})] if local else []))

    def _pide(self, metodo, camino, cuerpo=None):
        cab = dict(self.cab, **({"Content-Type": "application/json"} if cuerpo is not None else {}))
        r = urllib.request.Request(self.url + camino, method=metodo, headers=cab, data=None if cuerpo is None else json.dumps(cuerpo).encode("utf-8"))
        try: return self.abre.open(r, timeout=self.espera)
        except urllib.error.HTTPError as e:
            try: d = json.loads(e.read(20000).decode("utf-8", "replace")); msg = str(d.get("message") or d.get("error") or "")
            except Exception: msg = ""
            # una función que rechaza responde 400 con su texto; lo demás de 5xx, 408 y 429 es que la base no pudo
            if e.code >= 500 or e.code in (408, 429): raise Red(f"la base respondió {e.code} {msg[:200]}") from None
            raise Base(msg[:300] or f"la base respondió {e.code}") from None
        except (OSError, http.client.HTTPException) as e:
            raise Red(f"sin conexión con la base ({type(getattr(e, 'reason', e)).__name__})") from None

    def rpc(self, nombre, intentos=2, **args):
        while True:
            try:
                with self._pide("POST", "/rest/v1/rpc/" + nombre, {"p_clave": self.clave, **args}) as r: return json.loads(r.read() or b"null")
            except (OSError, http.client.HTTPException, ValueError) as e: fallo = Red(f"respuesta incompleta de la base ({type(e).__name__})")
            except Red as e: fallo = e
            intentos -= 1
            if intentos <= 0: raise fallo
            time.sleep(1)

    def bajar(self, ruta, tamano, destino):
        """Baja el objeto a `destino` y devuelve su SHA-256. Nunca escribe más de lo que debía pesar."""
        h, n = hashlib.sha256(), 0
        try:
            with self._pide("GET", "/storage/v1/object/authenticated/cargas/" + urllib.parse.quote(ruta)) as r, open(destino, "wb") as f:
                largo = r.headers.get("Content-Length")
                if largo is not None and int(largo) != tamano: raise Danado(f"el archivo pesa {largo} bytes y debía pesar {tamano}")
                while b := r.read(1 << 18):
                    n += len(b)
                    if n > tamano: raise Danado(f"el archivo pesa más de los {tamano} bytes esperados")
                    h.update(b); f.write(b)
        except (OSError, http.client.HTTPException) as e: raise Red(f"la bajada se cortó en {n} de {tamano} bytes ({type(e).__name__})") from None
        if n < tamano: raise Red(f"la bajada se cortó en {n} de {tamano} bytes")
        return h.hexdigest()

    def borrar(self, ruta):
        with self._pide("DELETE", "/storage/v1/object/cargas/" + urllib.parse.quote(ruta)): pass


# ---------- nombres, fechas y carpetas ----------
def sha256(ruta):
    h = hashlib.sha256()
    with open(ruta, "rb") as f:
        while b := f.read(1 << 20): h.update(b)
    return h.hexdigest()


def nombre_seguro(n):
    """El nombre tal cual, o Danado si podría salirse de la carpeta o confundir a Windows o a run.py."""
    n = unicodedata.normalize("NFC", str(n or ""))
    raiz, ext = os.path.splitext(n)
    malo = (n != n.strip() or ntpath.basename(n) != n or re.search(r'[\x00-\x1f\x7f\\/:*?"<>|]', n) or n[:1] in (".", "~") or not raiz.strip(" .")
            or any(unicodedata.category(c) in ("Cf", "Cc", "Cs", "Co", "Zl", "Zp") for c in n) or raiz.split(".")[0].strip().lower() in RESERVADOS or len(n) > 150)
    if malo: raise Danado("el nombre del archivo no se permite")
    if ext.lower() not in EXT: raise Danado("solo se reciben archivos .xlsx, .xlsm o .xlsb")
    return n


def revisar_fecha(fuente, n):
    """Los módulos est, qa y tal leen la fecha del nombre sin comprobarla, y una imposible (20261399) tumbaría la corrida completa de run.py."""
    pat = {"estaciones": r"^(\d{4})\.(\d{2})\.(\d{2})", "consolidado_qa": r"(\d{4})[-_.](\d{2})[-_.](\d{2})", "taladro": r"_(20\d{2})(\d{2})(\d{2})\.xls"}.get(fuente)
    m = re.search(pat, n) if pat else None
    if m:
        try: datetime.date(*map(int, m.groups()))
        except ValueError: raise Danado("la fecha del nombre del archivo no existe") from None


def fecha_nombre(fuente, n, anio):
    """Fecha de corte que run.py tomará del nombre, o None si usará la de modificación (`taladro_ruta` siempre usa esa).
    Es la misma lectura de common.date_from_name y de los cut_of de est, qa y tal. Un año de dos cifras no cuenta como fecha."""
    if fuente == "taladro_ruta": return None
    r = os.path.splitext(n)[0]
    pat = {"estaciones": r"^(\d{4})\.(\d{2})\.(\d{2})", "consolidado_qa": r"(\d{4})[-_.](\d{2})[-_.](\d{2})", "taladro": r"_(20\d{2})(\d{2})(\d{2})$"}.get(fuente)
    if pat and (m := re.search(pat, r)): return datetime.date(*map(int, m.groups()))   # ya la comprobó revisar_fecha
    if m := re.search(r"(?<!\d)(\d{1,2})[-_ ./]+(\d{1,2})[-_ ./]+(\d{4})(?!\d)", r):
        try: return datetime.date(int(m[3]), int(m[2]), int(m[1]))
        except ValueError: pass
    if m := re.search(rf"(?<!\d)(\d{{1,2}})\s*[-_ ]*\s*({'|'.join(MES3)})[a-záéíóú]*\.?(?:\s*[-_ ]*\s*(\d{{4}}))?", r, re.I):
        try: return datetime.date(int(m[3] or anio), MES3[m[2].lower()], int(m[1]))
        except ValueError: pass
    return None


def otro_nombre(n, i):
    """«Nombre (2).xlsx». Si termina en _AAAAMMDD el número va antes de la fecha, porque run.py la busca pegada a la extensión."""
    r, e = os.path.splitext(n); m = re.search(r"_20\d{6}$", r)
    return f"{r[:m.start()]} ({i}){m.group()}{e}" if m else f"{r} ({i}){e}"


def carpeta_de(buzon, c):
    """Carpeta de la fuente, siempre dentro del buzón. No se crea: si falta, algo está mal configurado."""
    base = os.path.realpath(buzon); d = os.path.realpath(os.path.join(base, c["carpeta"]))
    if d == base or os.path.commonpath([base, d]) != base: raise OSError("la carpeta de la fuente queda por fuera del buzón")
    if not os.path.isdir(d): raise OSError(f"no existe la carpeta del buzón «{c['carpeta']}»")
    return d


def fecha_iso(s): return datetime.datetime.fromisoformat(str(s).replace("Z", "+00:00")).astimezone()


def fecha_archivo(x, fuente, nombre, carpeta, patron, minutos):
    """Fecha de modificación que se le pone al archivo. run.py la usa de dos maneras: espera unos minutos si es muy reciente
    (por eso nunca queda en «ahora», o el archivo no se tomaría hasta la corrida siguiente) y, si el nombre no trae fecha, es la de corte."""
    tope = time.time() - (minutos + 2) * 60
    creada = fecha_iso(x["creada"])
    if fecha_nombre(fuente, nombre, creada.year) or not x.get("corte"): return min(creada.timestamp(), tope)
    dia = datetime.date.fromisoformat(x["corte"]); t = datetime.datetime.combine(dia, creada.time().replace(tzinfo=None)).timestamp()
    fin = datetime.datetime.combine(dia, datetime.time(23, 59, 59)).timestamp()
    for fn in os.listdir(carpeta):   # a igual corte gana el último: una corrección debe quedar después de lo que ya hay de ese día
        if fn.lower().endswith(EXT) and re.search(patron, fn):
            o = os.path.getmtime(os.path.join(carpeta, fn))
            if t <= o < fin: t = min(o + 60, fin)
    return min(t, tope)


def colocar(tmp, carpeta, nombre, huella):
    """Mueve el temporal a la carpeta sin sobrescribir. Devuelve (ruta, puesto): puesto=False si ya había uno idéntico."""
    for i in range(1, 100):
        d = os.path.join(carpeta, nombre if i == 1 else otro_nombre(nombre, i))
        if os.path.commonpath([os.path.realpath(carpeta), os.path.realpath(d)]) != os.path.realpath(carpeta): raise Danado("el nombre del archivo no se permite")
        if os.path.lexists(d):
            if os.path.isfile(d) and sha256(d) == huella: return d, False
            continue
        try: os.rename(tmp, d)   # en Windows falla si el destino ya existe: no hay forma de pisar otro archivo
        except FileExistsError: continue
        except OSError as e:
            if getattr(e, "winerror", None) != 17: raise
            puente = os.path.join(carpeta, f"~$carga_{secrets.token_hex(6)}.tmp")   # otro disco: copia aparte y cambio de nombre
            try:
                shutil.copy2(tmp, puente)
                try: os.rename(puente, d)
                except FileExistsError: continue
            finally:
                if os.path.exists(puente): os.remove(puente)
        return d, True
    raise OSError("hay demasiados archivos con ese nombre en la carpeta")


# ---------- qué pasó en run.py con lo que ya estaba en el buzón ----------
def leer_log(estado_ruta):
    """Líneas de los dos últimos meses del log de run.py (carpeta logs, junto a state.json)."""
    d = os.path.join(os.path.dirname(os.path.abspath(estado_ruta)), "logs"); lineas = []
    if os.path.isdir(d):
        for fn in sorted(f for f in os.listdir(d) if re.fullmatch(r"\d{4}-\d{2}\.log", f))[-2:]:
            with open(os.path.join(d, fn), encoding="utf-8", errors="replace") as f: lineas += f.read().splitlines()
    return lineas


def motivo(fuente, archivo, lineas):
    """Texto del rechazo para mostrarle a quien subió. De un error interno no se muestra el detalle."""
    i = max((k for k, l in enumerate(lineas) if l.endswith(f"  {fuente}: archivo nuevo {archivo}")), default=None)
    for l in lineas[i + 1:] if i is not None else []:
        if f"  {fuente}: archivo nuevo " in l: break
        if m := re.search(rf"  {re.escape(fuente)}: RECHAZADO (\[.*\])\s*$", l):
            try: return "No pasó la validación: " + "; ".join(map(str, ast.literal_eval(m.group(1))))
            except (ValueError, SyntaxError): break
        if f"  {fuente}: ERROR " in l: return "El actualizador tuvo un error con este archivo; lo revisa el administrador"
    return "No pasó la validación del actualizador"


def resultado(x, st, lineas):
    """(estado, detalle) según state.json, o None si run.py todavía no lo ha tomado."""
    s, f, h = st.get(x["fuente"]) or {}, x["fuente"], x["huella"]
    if s.get("sha") == h:
        i = max((k for k, l in enumerate(lineas) if f"  {f}: actualizado al corte " in l), default=None)
        sigue = lineas[i + 1:] if i is not None else []
        # run.py registra el archivo aunque falle el envío a GitHub: mientras no haya un envío bueno después, no se dice «publicada»
        if any("ATENCIÓN: no se pudo publicar en GitHub" in l for l in sigue) and not any(l.endswith("  Publicado en GitHub.") for l in sigue):
            return "en_buzon", "Procesado en el computador; falta que se publique en la página"
        return "publicada", f"Publicada con corte {s.get('corte')}"
    if s.get("rechazado_sha") == h: return "rechazada", motivo(f, x["_archivo"], lineas)
    ant = s.get("base_ant") or {}
    if ant.get("hist") and os.path.isfile(ant["hist"]) and sha256(ant["hist"]) == h: return "publicada", f"Publicada con corte {ant.get('corte')}; ya hay un corte más nuevo"
    d = fecha_nombre(f, x["_archivo"], fecha_iso(x["creada"]).year); corte = d.isoformat() if d else x.get("corte")
    if corte and s.get("corte") and corte < s["corte"]:
        return "rechazada", f"No se publicó: su corte ({corte}) es anterior al que ya está publicado ({s['corte']})"
    try: despues = datetime.datetime.strptime(s["procesado"], "%Y-%m-%d %H:%M") > fecha_iso(x["cambiada"]).replace(tzinfo=None)
    except (KeyError, ValueError, TypeError): despues = False
    if despues: return "rechazada", "No se publicó: en la misma carpeta había un archivo con corte más reciente"
    return None


# ---------- corrida ----------
class Rutina:
    def __init__(self, a, log):
        self.a, self.log, self.pendiente = a, log, 0
        with open(a.config, encoding="utf-8-sig") as f: cfg = json.load(f)
        self.fuentes = {**A_MANO, **cfg["dashboards"]}
        self.buzon, self.minutos = a.buzon or cfg["buzon"], cfg.get("minutos_estable", 3)
        self.estado = a.estado or os.path.join(os.path.dirname(os.path.abspath(a.config)), "state.json")
        pagina = a.pagina or os.path.join(cfg["repo"], "Schedule", "Avisos", "Schedule_ATIP_Publico.html")
        url, pub = (a.direccion, a.clave_publica) if a.direccion and a.clave_publica else leer_pagina(pagina)
        log.tapar += [a.clave_publica or pub, a.direccion or url, urllib.parse.urlsplit(a.direccion or url).hostname]
        self.srv = Servidor(a.direccion or url, a.clave_publica or pub, None, a.espera)

    def con_clave(self, clave): self.log.tapar.append(clave); self.srv.clave = clave

    def marcar(self, x, estado, detalle):
        if (x["estado"], x.get("detalle")) != (estado, detalle): self.srv.rpc("carga_resultado", p_id=x["id"], p_estado=estado, p_detalle=detalle)
        x["estado"], x["detalle"] = estado, detalle

    def limpiar(self, x):
        """Borra el objeto del depósito. Si no se puede, la base lo vuelve a pedir en la próxima corrida."""
        try: self.srv.rpc("carga_bajar", p_id=x["id"]); self.srv.borrar(x["ruta"])
        except (Red, Base) as e: self.pendiente = 1; self.log(f"no se pudo borrar del depósito la carga {x['id'][:8]}: {e}")

    def recibir(self, x):
        quien = f"{x['fuente']} «{str(x['nombre'])[:80]}»"
        try:
            c = self.fuentes.get(x["fuente"])
            if c is None: raise Danado("la fuente no existe en la configuración")
            nombre = nombre_seguro(x["nombre"]); revisar_fecha(x["fuente"], nombre)
            if not re.search(c["patron"], nombre): raise Danado("el nombre no corresponde a este tablero y el actualizador no lo tomaría")
            if not 0 < int(x["tamano"]) <= MAXIMO: raise Danado("el tamaño no se permite")
            if not RUTA.fullmatch(x["ruta"]): raise Danado("la ruta del depósito no es válida")
            carpeta = carpeta_de(self.buzon, c)
            if not x["en_deposito"]: raise Danado("el archivo ya no está en el depósito; súbalo de nuevo")
            if self.a.prueba: self.log(f"(prueba) {quien}: se bajaría a «{c['carpeta']}»"); return
            os.makedirs(self.a.temporal, exist_ok=True)
            with tempfile.TemporaryDirectory(prefix="carga_", dir=self.a.temporal) as d:
                tmp = os.path.join(d, "archivo.tmp")
                self.srv.rpc("carga_bajar", p_id=x["id"])
                if self.srv.bajar(x["ruta"], int(x["tamano"]), tmp) != x["huella"]: raise Danado("el archivo llegó cambiado (la huella no coincide); súbalo de nuevo")
                with open(tmp, "rb") as f:
                    if f.read(4) != b"PK\x03\x04": raise Danado("no es un libro de Excel, o tiene contraseña")
                t = fecha_archivo(x, x["fuente"], nombre, carpeta, c["patron"], self.minutos); os.utime(tmp, (t, t))
                destino, puesto = colocar(tmp, carpeta, nombre, x["huella"])
        except Danado as e:
            if self.a.prueba: self.log(f"(prueba) {quien}: se rechazaría: {e}"); return
            self.log(f"{quien}: rechazada: {e}"); self.marcar(x, "rechazada", f"No se recibió: {e}")
            if x["en_deposito"] and RUTA.fullmatch(x["ruta"]): self.limpiar(x)
            return
        det = ("Llegó a la carpeta; este tablero se arma a mano" if x["fuente"] in A_MANO else "En la carpeta del buzón; falta la próxima actualización")
        if os.path.basename(destino) != nombre: det += f". Se guardó como «{os.path.basename(destino)}» porque ya había otro con ese nombre"
        try: self.marcar(x, "en_buzon", det)
        except Base as e:   # la anularon mientras se bajaba: se deshace solo lo que se acaba de poner
            if puesto and re.search(r"ya está (anulada|rechazada)", str(e)): os.remove(destino); self.log(f"{quien}: {e}; no se dejó en el buzón"); self.limpiar(x); return
            raise
        self.log(f"{quien}: {'puesto en' if puesto else 'ya estaba en'} «{os.path.basename(carpeta)}»"); self.limpiar(x)

    def correr(self):
        fin = time.time() + self.a.limite_min * 60
        filas = self.srv.rpc("cargas_pendientes") or []
        try:
            with open(self.estado, encoding="utf-8") as f: st = json.load(f)
        except FileNotFoundError: st = {}
        except ValueError: st = {}; self.pendiente = 1; self.log("state.json no se pudo leer; los resultados se revisan en la próxima corrida")
        lineas = leer_log(self.estado)
        for x in filas:   # primero lo que ya estaba: así lo que se ponga ahora no se confunde con lo procesado antes
            try:
                if x["estado"] == "recibida": continue
                if x["estado"] == "en_buzon" and x["fuente"] not in A_MANO:
                    m = re.search(r"Se guardó como «(.+?)»", x.get("detalle") or ""); x["_archivo"] = m.group(1) if m else unicodedata.normalize("NFC", x["nombre"])
                    r = resultado(x, st, lineas)
                    if r and self.a.prueba: self.log(f"(prueba) {x['fuente']} «{x['nombre']}»: quedaría {r[0]}: {r[1]}")
                    elif r and r != (x["estado"], x.get("detalle")): self.marcar(x, *r); self.log(f"{x['fuente']} «{x['nombre']}»: {r[0]}: {r[1]}")
                if x["en_deposito"] and RUTA.fullmatch(x["ruta"]):
                    if self.a.prueba: self.log(f"(prueba) se borraría del depósito la carga {x['id'][:8]} ({x['estado']})")
                    else: self.limpiar(x)
            except (Red, Base, OSError) as e: self.pendiente = 1; self.log(f"{x['fuente']}: {e}")
        for x in [x for x in filas if x["estado"] == "recibida"]:
            if time.time() > fin: self.pendiente = 1; self.log("se acabó el tiempo; lo que falta queda para la próxima corrida"); break
            try: self.recibir(x)
            except (Red, Base, OSError) as e: self.pendiente = 1; self.log(f"{x['fuente']} «{str(x['nombre'])[:80]}»: queda para la próxima corrida: {e}")
        if not filas: self.log("nada pendiente")
        return self.pendiente


def argumentos(argv):
    p = argparse.ArgumentParser(description="Recoge las cargas de la página y las deja en el buzón.")
    p.add_argument("--prueba", action="store_true", help="muestra qué haría, sin escribir nada")
    p.add_argument("--crear-cuenta", action="store_true", help="crea o renueva la cuenta «rutina» (pide la clave del administrador)")
    p.add_argument("--guardar-clave", action="store_true", help="guarda cifrada una clave de rutina que ya existe")
    p.add_argument("--config", default=os.path.join(os.path.expanduser("~"), "dashboard_pipeline", "config.json"))
    p.add_argument("--buzon", help="por omisión, el de config.json")
    p.add_argument("--estado", help="por omisión, state.json junto a config.json")
    p.add_argument("--pagina", help="página de Schedule de donde se leen la dirección y la clave pública")
    p.add_argument("--direccion", help="otra dirección de la base (para pruebas)")
    p.add_argument("--clave-publica", help="otra clave pública (para pruebas)")
    p.add_argument("--archivo-clave", default=os.path.join(CASA, "rutina.clave"))
    p.add_argument("--registro", default=os.path.join(CASA, "recibir_cargas.log"))
    p.add_argument("--temporal", default=os.path.join(CASA, "temporal"))
    p.add_argument("--espera", type=float, default=60, help="segundos sin respuesta antes de rendirse")
    p.add_argument("--limite-min", type=float, default=8, help="minutos máximos por corrida (la tarea completa tiene 30)")
    return p.parse_args(argv)


def principal(argv=None):
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"): s.reconfigure(encoding="utf-8")
    a = argumentos(argv); log = Registro(a.registro, escribir=not a.prueba); candado = None
    try:
        r = Rutina(a, log)
        if a.crear_cuenta:
            r.con_clave(getpass.getpass("Clave de administrador (no se guarda): ").strip()); nueva = secrets.token_urlsafe(24)
            guardar_clave(a.archivo_clave + ".pendiente", nueva)   # primero se asegura que Windows la puede guardar
            log.tapar.append(nueva)
            try: r.srv.rpc("usuario_guardar", intentos=1, p_usuario="rutina", p_nombre="Rutina del computador", p_rol="rutina", p_fuentes=[], p_activo=True, p_clave_nueva=nueva)
            except (Red, Base): os.remove(a.archivo_clave + ".pendiente"); raise
            os.replace(a.archivo_clave + ".pendiente", a.archivo_clave)
            r.con_clave(nueva); r.srv.rpc("cargas_pendientes"); log("cuenta «rutina» lista y clave guardada cifrada"); return 0
        if a.guardar_clave:
            r.con_clave(getpass.getpass("Clave de la rutina: ").strip()); r.srv.rpc("cargas_pendientes")
            guardar_clave(a.archivo_clave, r.srv.clave); log("clave comprobada y guardada cifrada"); return 0
        if not os.path.exists(a.archivo_clave): log("falta la clave de la rutina: corra una vez con --crear-cuenta"); return 1
        r.con_clave(leer_clave(a.archivo_clave))
        if not a.prueba:   # dos corridas a la vez podrían poner dos veces el mismo archivo
            c = os.path.join(os.path.dirname(os.path.abspath(a.registro)), "recibir_cargas.lock"); os.makedirs(os.path.dirname(c), exist_ok=True)
            if os.path.exists(c) and time.time() - os.path.getmtime(c) > 35 * 60: os.remove(c)
            try: os.close(os.open(c, os.O_CREAT | os.O_EXCL)); candado = c
            except FileExistsError: log("otra corrida sigue en curso; se omite esta"); return 1
        return r.correr()
    except (Red, Base) as e: log(e); return 1
    except Exception as e: log(f"no se pudo correr: {type(e).__name__}: {e}"); return 1
    finally:
        if candado:
            try: os.remove(candado)
            except OSError: pass


if __name__ == "__main__":
    sys.exit(principal())
