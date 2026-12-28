"""Pruebas del lado del servidor: python prueba_servidor.py [carpeta temporal]

1. recibir_cargas.py contra una base y un depósito falsos en 127.0.0.1, con buzón y pipeline temporales. No toca nada real.
2. usuarios_y_cargas.sql: revisión estática (no hay Postgres en este equipo). Que pase NO prueba que el SQL corra.
"""
import contextlib, datetime, hashlib, io, json, os, re, shutil, subprocess, sys, tempfile, threading, time, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
sys.stdout.reconfigure(encoding="utf-8"); sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import recibir_cargas as RC

BIEN, MAL = 0, []
def ok(cond, que):
    global BIEN
    if cond: BIEN += 1
    else: MAL.append(que); print("  FALLA:", que)

CLAVE, PUB, ADMIN = "clave-ficticia-de-la-rutina", "sb_publishable_ficticia_123456", "clave-ficticia-de-administrador"
LIBRO = lambda txt: b"PK\x03\x04" + txt.encode() * 4000
sha = lambda b: hashlib.sha256(b).hexdigest()
ahora = lambda: datetime.datetime.now(datetime.timezone.utc)


class Falso:
    """Base y depósito de mentira: lo mínimo de los RPC de la rutina, con las mismas reglas del SQL."""
    def __init__(self):
        self.cargas, self.objetos, self.ventana, self.fallas, self.llamadas, self.cabeceras = {}, {}, {}, {}, [], []
        self.clave, self.caida, self.al_bajar = CLAVE, False, None
        falso = self

        class M(BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"
            def log_message(self, *a): pass
            def responde(self, cod, obj=None, crudo=None, largo=None):
                b = crudo if crudo is not None else json.dumps(obj, ensure_ascii=False).encode()
                self.send_response(cod); self.send_header("Content-Length", str(largo or len(b))); self.end_headers(); self.wfile.write(b)
                if largo and largo > len(b): self.wfile.flush(); self.close_connection = True; self.connection.shutdown(2)
            def error(self, msg, cod=400): self.responde(cod, {"code": "P0001", "message": msg})
            def do_POST(self):
                n = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"{}"); f = self.path.rsplit("/", 1)[-1]
                falso.llamadas.append(f); falso.cabeceras.append(dict(self.headers))
                if falso.caida: return self.error("upstream", 503)
                if f in falso.fallas and falso.fallas[f] > 0: falso.fallas[f] -= 1; return self.error("sin respuesta", 503)
                if f == "usuario_guardar":
                    if n["p_clave"] != ADMIN: return self.error("Clave incorrecta")
                    falso.clave = n["p_clave_nueva"]; falso.alta = n; return self.responde(200, [{"usuario": n["p_usuario"]}])
                if n.get("p_clave") != falso.clave: return self.error("Clave incorrecta")
                if f == "cargas_pendientes":
                    return self.responde(200, [{**{k: v for k, v in c.items() if k != "vista"}, "en_deposito": c["ruta"] in falso.objetos} for c in falso.cargas.values()
                        if c["estado"] in ("recibida", "en_buzon") or c["ruta"] in falso.objetos])
                c = falso.cargas.get(n.get("p_id"))
                if not c: return self.error("No se encontró esa carga")
                if f == "carga_bajar": falso.ventana[c["ruta"]] = time.time() + 600; return self.responde(200, {"id": c["id"], "ruta": c["ruta"], "estado": c["estado"]})
                if f == "carga_resultado":
                    e = n["p_estado"]
                    if not (c["estado"] == e or (c["estado"] == "recibida" and e in ("en_buzon", "rechazada")) or c["estado"] == "en_buzon"): return self.error("La carga ya está " + c["estado"])
                    if c["estado"] != e: c["cambiada"] = ahora().isoformat()
                    c.update(estado=e, detalle=n["p_detalle"]); return self.responde(200, {"id": c["id"], "estado": e})
                self.error("función desconocida", 404)
            def ruta(self, pre): r = self.path.removeprefix(pre); return r if r != self.path and falso.ventana.get(r, 0) > time.time() and r in falso.objetos else None
            def do_GET(self):
                falso.llamadas.append("GET"); r = self.ruta("/storage/v1/object/authenticated/cargas/")
                if r is None: return self.error("Object not found")
                b = falso.objetos[r]
                if falso.al_bajar: falso.al_bajar(r)
                if falso.fallas.get("corte", 0) > 0: falso.fallas["corte"] -= 1; return self.responde(200, crudo=b[:len(b) // 2], largo=len(b))
                self.responde(200, crudo=b)
            def do_DELETE(self):
                falso.llamadas.append("DELETE"); r = self.ruta("/storage/v1/object/cargas/")
                if r is None: return self.error("Object not found")
                del falso.objetos[r]; self.responde(200, {"message": "Successfully deleted"})
        self.http = ThreadingHTTPServer(("127.0.0.1", 0), M); self.url = f"http://127.0.0.1:{self.http.server_port}"
        threading.Thread(target=self.http.serve_forever, daemon=True).start()

    def subir(self, fuente, nombre, datos, corte=None, estado="recibida", creada=None, **cambia):
        i = str(uuid.uuid4()); ext = os.path.splitext(nombre)[1].lower() or ".xlsx"; t = (creada or ahora()).isoformat()
        c = {"id": i, "fuente": fuente, "nombre": nombre, "ruta": f"{fuente}/{i}{ext}", "tamano": len(datos), "corte": corte, "huella": sha(datos), "creada": t,
             "estado": estado, "detalle": "", "cambiada": t, **cambia}
        self.cargas[i] = c; self.objetos[c["ruta"]] = datos; return c


class Mesa:
    """Buzón, pipeline y página temporales, con su propia base falsa."""
    def __init__(self, base):
        self.d = tempfile.mkdtemp(prefix="mesa_", dir=base); p = lambda *a: os.path.join(self.d, *a); self.p = p
        for c in ("Inventarios", "Timeline Taladro", "Consolidado QA", "Tracking_Equipos", "Incorporación de Activos (IDA)"): os.makedirs(p("buzon", c))
        os.makedirs(p("pipe", "logs")); os.makedirs(p("repo", "Schedule", "Avisos")); self.F = Falso()
        D = {"inventarios": ("Inventarios", "."), "taladro": ("Timeline Taladro", r"(?i)^ryc.*\.xlsm$"), "taladro_ruta": ("Timeline Taladro", r"(?i)^ruta\s*perforaci.*\.xlsx$"),
             "consolidado_qa": ("Consolidado QA", r"(?i)consolidado qa.*\.xlsx$"), "tracking": ("Tracking_Equipos", r"(?i)^ECU.*\.xlsx$"), "garantias": ("No_Existe", "."), "preservacion": ("..\\fuera", ".")}
        self.json("pipe/config.json", {"repo": p("repo"), "buzon": p("buzon"), "minutos_estable": 3, "dashboards": {k: {"carpeta": a, "patron": b} for k, (a, b) in D.items()}})
        os.makedirs(p("fuera")); self.json("pipe/state.json", {})
        with open(p("repo", "Schedule", "Avisos", "Schedule_ATIP_Publico.html"), "w", encoding="utf-8") as f: f.write(f'<script>const SB_URL="{self.F.url}",SB_KEY="{PUB}",TBL="x";</script>')
        self.args = ["--config", p("pipe", "config.json"), "--archivo-clave", p("casa", "rutina.clave"), "--registro", p("casa", "r.log"), "--temporal", p("casa", "tmp"), "--espera", "5"]
        RC.guardar_clave(p("casa", "rutina.clave"), CLAVE)
    def json(self, r, o):
        with open(self.p(*r.split("/")), "w", encoding="utf-8") as f: json.dump(o, f, ensure_ascii=False)
    def corre(self, *mas):
        s = io.StringIO()
        with contextlib.redirect_stdout(s): r = RC.principal(self.args + list(mas))
        self.sal = s.getvalue(); return r
    def log(self): return open(self.p("casa", "r.log"), encoding="utf-8").read() if os.path.exists(self.p("casa", "r.log")) else ""
    def hay(self, c="Inventarios"): return sorted(os.listdir(self.p("buzon", c)))
    def lee(self, *r):
        with open(self.p("buzon", *r), "rb") as f: return f.read()
    def pone(self, datos, *r, mt=None):
        with open(self.p("buzon", *r), "wb") as f: f.write(datos)
        if mt: os.utime(self.p("buzon", *r), (mt, mt))
    def foto(self): return sorted((os.path.relpath(os.path.join(a, f), self.d), os.path.getmtime(os.path.join(a, f)), os.path.getsize(os.path.join(a, f))) for a, _, fs in os.walk(self.d) for f in fs)
    def cierra(self): self.F.http.shutdown(); self.F.http.server_close()


def pruebas_rutina(base):
    casos = []
    def caso(f): casos.append(f); return f

    @caso
    def bueno(m):
        c = m.F.subir("inventarios", "Informe Inventario 27-12-2026 ñandú.xlsx", LIBRO("a")); ok(m.corre() == 0, "caso bueno: sale con 0")
        ok(m.hay() == ["Informe Inventario 27-12-2026 ñandú.xlsx"] and m.lee("Inventarios", m.hay()[0]) == LIBRO("a"), "caso bueno: archivo igual en la carpeta")
        ok(c["estado"] == "en_buzon" and not m.F.objetos, "caso bueno: en_buzon y depósito vacío")
        ok(time.time() - os.path.getmtime(m.p("buzon", "Inventarios", m.hay()[0])) > 3 * 60, "caso bueno: run.py no lo deja esperando 3 minutos")
        ok(os.listdir(m.p("casa", "tmp")) == [], "caso bueno: sin temporales"); ok(all("Authorization" not in h and h.get("Apikey", h.get("apikey")) == PUB for h in m.F.cabeceras), "clave sb_publishable_ solo en apikey")
        n = len(m.F.llamadas); ok(m.corre() == 0 and "GET" not in m.F.llamadas[n:] and len(m.hay()) == 1, "segunda corrida: no lo baja otra vez")
        L = m.log() + m.sal; ok(not any(x in L for x in (CLAVE, PUB, m.F.url, "127.0.0.1")), "el registro no trae claves ni dirección"); ok(CLAVE.encode() not in open(m.p("casa", "rutina.clave"), "rb").read(), "la clave en disco está cifrada")

    @caso
    def danados(m):
        a = m.F.subir("inventarios", "a.xlsx", LIBRO("a"), tamano=len(LIBRO("a")) + 5); b = m.F.subir("inventarios", "b.xlsx", LIBRO("b"), huella="0" * 64)
        c = m.F.subir("inventarios", "c.xlsx", b"<html>no soy excel</html>" * 10); d = m.F.subir("inventarios", "d.xlsx", LIBRO("d"), tamano=RC.MAXIMO + 1); m.corre()
        ok([x["estado"] for x in (a, b, c, d)] == ["rechazada"] * 4, "tamaño, huella, contenido y peso malos: rechazadas"); ok(m.hay() == [] and not m.F.objetos, "dañados: nada en el buzón y depósito limpio")
        ok("pesa" in a["detalle"] and "huella" in b["detalle"] and "Excel" in c["detalle"], "dañados: cada uno con su motivo")

    @caso
    def rutas(m):
        malos = ["..\\..\\fuera\\x.xlsx", "../x.xlsx", "C:\\x.xlsx", "C:x.xlsx", "\\\\servidor\\x.xlsx", "a.xlsx:oculto.xlsx", "con.xlsx", "NUL.b.xlsx", ".x.xlsx", "~$x.xlsx", "x\n.xlsx", "x\u202exslx.xlsx", "x.exe", "x.xlsx.exe",
                 "x.xlsx ", "x.xlsx.", " .xlsx", "a" * 160 + ".xlsx", "x|y.xlsx", ""]
        cs = [m.F.subir("inventarios", n, LIBRO("a")) for n in malos]; antes = [f for f in m.foto() if not f[0].startswith("casa")]; m.corre()
        ok(all(c["estado"] == "rechazada" for c in cs), "nombres maliciosos rechazados: " + str([c["nombre"] for c in cs if c["estado"] != "rechazada"]))
        ok(antes == [f for f in m.foto() if not f[0].startswith("casa")], "nombres maliciosos: ningún archivo nuevo en ninguna parte"); ok("GET" not in m.F.llamadas, "nombres maliciosos: ni siquiera se bajan")
        r = m.F.subir("inventarios", "ok.xlsx", LIBRO("a"), ruta="inventarios/../otro/secreto.xlsx"); m.corre(); ok(r["estado"] == "rechazada" and m.hay() == [], "ruta de depósito rara: rechazada")
        f = m.F.subir("preservacion", "x.xlsx", LIBRO("a")); g = m.F.subir("garantias", "x.xlsx", LIBRO("a")); ok(m.corre() == 1 and f["estado"] == g["estado"] == "recibida" and os.listdir(m.p("fuera")) == [], "carpeta fuera del buzón o inexistente: no se escribe y queda pendiente")

    @caso
    def existentes(m):
        m.pone(LIBRO("a"), "Inventarios", "i 20-12-2026.xlsx"); c = m.F.subir("inventarios", "i 20-12-2026.xlsx", LIBRO("a")); m.corre()
        ok(len(m.hay()) == 1 and c["estado"] == "en_buzon", "igual al existente: no se duplica")
        d = m.F.subir("inventarios", "i 20-12-2026.xlsx", LIBRO("b")); m.corre()
        ok(m.lee("Inventarios", "i 20-12-2026.xlsx") == LIBRO("a") and m.lee("Inventarios", "i 20-12-2026 (2).xlsx") == LIBRO("b"), "distinto con el mismo nombre: va a (2) y el viejo queda intacto"); ok("(2)" in d["detalle"], "distinto: lo dice en el detalle")
        m.pone(LIBRO("a"), "Timeline Taladro", "RyC_X_20261208.xlsm"); m.F.subir("taladro", "RyC_X_20261208.xlsm", LIBRO("c")); m.corre(); ok("RyC_X (2)_20261208.xlsm" in m.hay("Timeline Taladro"), "taladro: el (2) va antes de la fecha")

    @caso
    def fechas(m):
        c = m.F.subir("taladro_ruta", "RUTA PERFORACION V40.xlsx", LIBRO("a"), corte="2026-12-20", creada=datetime.datetime(2026, 12, 22, 15, tzinfo=datetime.timezone.utc)); m.corre()
        f = m.p("buzon", "Timeline Taladro", c["nombre"]); ok(datetime.date.fromtimestamp(os.path.getmtime(f)) == datetime.date(2026, 12, 20), "sin fecha en el nombre: la de modificación es el corte declarado")
        d = m.F.subir("taladro_ruta", "RUTA PERFORACION V40b.xlsx", LIBRO("b"), corte="2026-12-20", creada=datetime.datetime(2026, 12, 23, 13, tzinfo=datetime.timezone.utc)); m.corre()
        ok(os.path.getmtime(m.p("buzon", "Timeline Taladro", d["nombre"])) > os.path.getmtime(f), "mismo corte: la corrección queda más nueva que lo anterior")
        e = m.F.subir("consolidado_qa", "Consolidado QA 2026-13-45.xlsx", LIBRO("a")); g = m.F.subir("taladro", "RyC_20261399.xlsm", LIBRO("a")); h = m.F.subir("tracking", "OTRO.xlsx", LIBRO("a")); m.corre()
        ok(e["estado"] == g["estado"] == "rechazada", "fecha imposible en el nombre: rechazada (tumbaría run.py)"); ok(h["estado"] == "rechazada" and "no corresponde" in h["detalle"], "nombre que no cumple el patrón: rechazada")
        N = lambda f, n: str(RC.fecha_nombre(f, n, 2026))
        ok([N("inventarios", "Informe 27 -DICIEMBRE-2026 - C.xlsx"), N("tracking", "ECU 23-12-26.xlsx"), N("estaciones", "2026.12.03 R.xlsx"), N("taladro", "RyC_A_20261208.xlsm"), N("taladro_ruta", "RUTA 01-01-2026.xlsx")]
           == ["2026-12-27", "None", "2026-12-03", "2026-12-08", "None"], "lectura de fechas de los nombres")
        try:   # si está el pipeline real, se compara con su propia lectura (solo se importa common, no escribe nada)
            sys.path.append(os.path.join(os.path.expanduser("~"), "dashboard_pipeline")); from common import date_from_name
            ns = ["i 20-12-2026.xlsx", "i 20 oct.xlsx", "18 -OCTUBRE-2026.xlsx", "a 31-02-2026.xlsx", "a 5.6.2026 (2).xlsx", "sin fecha V39.xlsx", "x 23-12-26.xlsx", "x 4 de mayo.xlsx", "3 sept. 2026.xlsx"]
            ok(all(date_from_name(n, 2026) == RC.fecha_nombre("inventarios", n, 2026) for n in ns), "misma lectura que common.date_from_name")
        except ImportError: print("  (sin pipeline en este equipo: no se comparó con common.date_from_name)")

    @caso
    def cortes(m):
        c = m.F.subir("inventarios", "a.xlsx", LIBRO("a")); m.F.fallas["corte"] = 1; ok(m.corre() == 1 and c["estado"] == "recibida" and m.hay() == [] and m.F.objetos, "corte a mitad: sale con 1, nada en el buzón, sigue recibida")
        ok(os.listdir(m.p("casa", "tmp")) == [], "corte a mitad: sin temporales"); ok(m.corre() == 0 and c["estado"] == "en_buzon" and m.hay() == ["a.xlsx"], "corte a mitad: la siguiente corrida lo recibe")
        d = m.F.subir("inventarios", "d.xlsx", LIBRO("d")); m.F.fallas["carga_resultado"] = 2; ok(m.corre() == 1 and d["estado"] == "recibida" and "d.xlsx" in m.hay(), "falla al marcar: el archivo queda y se reintenta")
        ok(m.corre() == 0 and d["estado"] == "en_buzon" and m.hay() == ["a.xlsx", "d.xlsx"], "falla al marcar: después marca sin duplicar")
        m.F.fallas["cargas_pendientes"] = 1; ok(m.corre() == 0, "un tropiezo suelto se reintenta en la misma corrida")

    @caso
    def base_mala(m):
        m.F.subir("inventarios", "a.xlsx", LIBRO("a")); m.F.caida = True; ok(m.corre() == 1 and m.hay() == [], "base caída (503): sale con 1 sin tocar nada"); m.F.caida = False
        m.F.clave = "otra"; n = len(m.F.llamadas); ok(m.corre() == 1 and m.hay() == [] and "Clave incorrecta" in m.sal and len(m.F.llamadas) == n + 1, "clave mala: un solo intento y sale con 1"); m.F.clave = CLAVE
        m.F.http.shutdown(); m.F.http.server_close(); ok(m.corre() == 1 and "sin conexión" in m.sal, "servidor apagado: sale con 1"); m.F.http = ThreadingHTTPServer(("127.0.0.1", 0), BaseHTTPRequestHandler); threading.Thread(target=m.F.http.serve_forever, daemon=True).start()
        os.remove(m.p("casa", "rutina.clave")); ok(m.corre() == 1 and "--crear-cuenta" in m.sal, "sin clave guardada: lo dice")
        ok(m.corre("--direccion", "http://ejemplo.invalid", "--clave-publica", "x") == 1 and "https" in m.sal, "no acepta direcciones sin https")
        with contextlib.redirect_stdout(io.StringIO()): open(m.p("casa", "recibir_cargas.lock"), "w").close()
        RC.guardar_clave(m.p("casa", "rutina.clave"), CLAVE); ok(m.corre() == 1 and "otra corrida" in m.sal, "dos corridas a la vez: la segunda se omite")

    @caso
    def anulada(m):
        c = m.F.subir("inventarios", "a.xlsx", LIBRO("a")); m.F.al_bajar = lambda r: c.update(estado="anulada"); m.corre(); ok(m.hay() == [] and c["estado"] == "anulada" and not m.F.objetos, "anulada mientras se bajaba: se retira y se borra del depósito")
        m.pone(LIBRO("b"), "Inventarios", "b.xlsx"); d = m.F.subir("inventarios", "b.xlsx", LIBRO("b")); m.F.al_bajar = lambda r: d.update(estado="anulada"); m.corre(); ok(m.hay() == ["b.xlsx"], "anulada, pero el archivo ya estaba de antes: no se borra")
        m.F.al_bajar = None; m.F.subir("inventarios", "z.xlsx", LIBRO("z"), estado="anulada"); m.corre(); ok(not m.F.objetos and m.hay() == ["b.xlsx"], "sobrante de una anulada: se borra del depósito")
        i = m.F.subir("ida", "IDA.xlsb", LIBRO("i")); m.corre(); m.corre(); ok(i["estado"] == "en_buzon" and "a mano" in i["detalle"] and m.hay("Incorporación de Activos (IDA)") == ["IDA.xlsb"], "ida: llega y avisa que se arma a mano")

    @caso
    def resultados(m):
        S = lambda **k: m.json("pipe/state.json", {"inventarios": k})
        def L(*l):
            with open(m.p("pipe", "logs", "2026-12.log"), "w", encoding="utf-8") as f: f.write("".join("2026-12-27 09:00:05  " + x + "\n" for x in l))
        nueva = lambda n, t, **k: (m.F.subir("inventarios", n, LIBRO(t), **k), m.corre())[0]
        a = nueva("a 27-12-2026.xlsx", "a"); ok(a["estado"] == "en_buzon", "sin procesar: sigue en_buzon")
        S(sha=a["huella"], corte="2026-12-27", procesado="2026-12-27 09:00"); L("inventarios: archivo nuevo a 27-12-2026.xlsx", "inventarios: actualizado al corte 2026-12-27", "ATENCIÓN: no se pudo publicar en GitHub (red). Los archivos quedaron"); m.corre()
        ok(a["estado"] == "en_buzon" and "falta que se publique" in a["detalle"], "procesada pero sin envío a GitHub: no dice publicada")
        L("inventarios: archivo nuevo a 27-12-2026.xlsx", "inventarios: actualizado al corte 2026-12-27", "ATENCIÓN: no se pudo publicar en GitHub (red).", "Publicado en GitHub."); m.corre(); ok(a["estado"] == "publicada" and "2026-12-27" in a["detalle"], "publicada")
        b = nueva("b 28-12-2026.xlsx", "b"); S(sha=a["huella"], corte="2026-12-27", rechazado_sha=b["huella"]); L("inventarios: archivo nuevo b 28-12-2026.xlsx", "inventarios: RECHAZADO ['Falta la hoja BASE', \"Falta la columna 'X'\"]"); m.corre()
        ok(b["estado"] == "rechazada" and "Falta la hoja BASE; Falta la columna 'X'" in b["detalle"], "rechazada con el motivo del log")
        c = nueva("c 28-12-2026.xlsx", "c"); S(rechazado_sha=c["huella"]); L("inventarios: archivo nuevo c 28-12-2026.xlsx", "inventarios: ERROR Traceback (most recent call last): C:\\privado"); m.corre(); ok(c["estado"] == "rechazada" and "Traceback" not in c["detalle"] and "privado" not in c["detalle"], "error interno: no se muestra el detalle")
        d = nueva("d 20-12-2026.xlsx", "d"); S(sha="f" * 64, corte="2026-12-27", procesado="2026-12-27 09:00"); m.corre(); ok(d["estado"] == "rechazada" and "anterior" in d["detalle"], "corte más viejo que el publicado: se dice")
        S(); e = nueva("e 29-12-2026.xlsx", "e"); S(sha="f" * 64, corte="2026-12-29", procesado=(datetime.datetime.now() + datetime.timedelta(minutes=5)).strftime("%Y-%m-%d %H:%M")); m.corre(); ok(e["estado"] == "rechazada", "se tomó otro archivo después: se dice")
        S(); g = nueva("g 30-12-2026.xlsx", "g"); S(sha="f" * 64, corte="2026-12-31", base_ant={"hist": m.p("buzon", "Inventarios", "g 30-12-2026.xlsx"), "corte": "2026-12-30"}); m.corre(); ok(g["estado"] == "publicada" and "más nuevo" in g["detalle"], "publicada y ya reemplazada por un corte más nuevo")
        with open(m.p("pipe", "state.json"), "w") as f: f.write("{roto")
        h = m.F.subir("inventarios", "h 31-12-2026.xlsx", LIBRO("h")); ok(m.corre() == 1 and h["estado"] == "en_buzon", "state.json roto: igual recibe y avisa")

    @caso
    def en_prueba(m):
        c = m.F.subir("inventarios", "a.xlsx", LIBRO("a")); m.F.subir("inventarios", "../b.xlsx", LIBRO("b")); m.F.subir("inventarios", "z.xlsx", LIBRO("z"), estado="anulada"); antes = m.foto(); ok(m.corre("--prueba") == 0, "--prueba sale con 0")
        ok(antes == m.foto() and set(m.F.llamadas) == {"cargas_pendientes"} and c["estado"] == "recibida", "--prueba: no escribe, no baja y no marca"); ok("se bajaría" in m.sal and "se rechazaría" in m.sal and "se borraría" in m.sal, "--prueba: dice qué haría")

    @caso
    def cuenta(m):
        os.remove(m.p("casa", "rutina.clave")); viejo = RC.getpass.getpass
        try:
            RC.getpass.getpass = lambda *a: "mala"; ok(m.corre("--crear-cuenta") == 1 and os.listdir(m.p("casa")) == ["r.log"], "crear cuenta con clave mala: no deja archivos")
            RC.getpass.getpass = lambda *a: ADMIN; ok(m.corre("--crear-cuenta") == 0, "crear cuenta"); k = RC.leer_clave(m.p("casa", "rutina.clave"))
            ok(len(k) >= 32 and k == m.F.clave and m.F.alta["p_rol"] == "rutina" and k not in m.log() + m.sal and ADMIN not in m.log() + m.sal, "crear cuenta: clave al azar, cifrada y sin mostrarse")
            RC.getpass.getpass = lambda *a: "equivocada"; ok(m.corre("--guardar-clave") == 1 and RC.leer_clave(m.p("casa", "rutina.clave")) == k, "guardar una clave mala: conserva la buena"); RC.getpass.getpass = lambda *a: k; ok(m.corre("--guardar-clave") == 0, "guardar clave")
        finally: RC.getpass.getpass = viejo
        m.F.subir("inventarios", "a.xlsx", LIBRO("a")); r = subprocess.run([sys.executable, "-B", os.path.join(AQUI, "recibir_cargas.py"), *m.args], capture_output=True, text=True, encoding="utf-8", timeout=60); ok(r.returncode == 0 and m.hay() == ["a.xlsx"], "como programa aparte: " + r.stderr[-300:])

    for f in casos:
        m = Mesa(base)
        try: f(m)
        except Exception as e: ok(False, f"{f.__name__}: {type(e).__name__}: {e}")
        finally: m.cierra()
    return len(casos)


# ---------- revisión estática del SQL ----------
def trocear(t):
    """Separa en sentencias, sin comentarios. De cada una: texto con los literales vacíos y los cuerpos $…$ aparte."""
    sal, cur, cuerpos, i, par = [], "", [], 0, 0
    while i < len(t):
        if t.startswith("--", i): i = t.find("\n", i) if "\n" in t[i:] else len(t); continue
        if t.startswith("/*", i):
            n = 1; i += 2
            while n:
                a, b = t.find("/*", i), t.find("*/", i)
                if b < 0: raise ValueError("comentario /* sin cerrar")
                if 0 <= a < b: n += 1; i = a + 2
                else: n -= 1; i = b + 2
            continue
        if t[i] in "'\"":
            q = t[i]; j = i + 1
            while True:
                j = t.find(q, j)
                if j < 0: raise ValueError("comilla sin cerrar: " + t[i:i + 60])
                if t[j + 1:j + 2] == q: j += 2; continue
                break
            cur += "''" if q == "'" else t[i:j + 1]; i = j + 1; continue
        if t[i] == "$" and (m := re.match(r"\$(\w*)\$", t[i:])):
            j = t.find(m[0], i + len(m[0]))
            if j < 0: raise ValueError(m[0] + " sin cerrar")
            cuerpos.append(t[i + len(m[0]):j]); cur += " $$ "; i = j + len(m[0]); continue
        if t[i] == "(": par += 1
        if t[i] == ")": par -= 1
        if par < 0: raise ValueError("paréntesis de más: " + cur[-80:])
        if t[i] == ";":
            if par: raise ValueError("paréntesis sin cerrar: " + cur[:80])
            sal.append((" ".join(cur.split()), cuerpos)); cur, cuerpos = "", []; i += 1; continue
        cur += t[i]; i += 1
    if par: raise ValueError("paréntesis sin cerrar al final")
    if cur.strip(): sal.append((" ".join(cur.split()), cuerpos))
    return sal


CONTRATO = {"entrar": "p_usuario p_clave", "pase_vigente": "p_sello", "clave_cambiar": "p_clave p_clave_nueva", "actividad_ver": "p_clave p_limite",
            "mi_usuario": "p_clave", "usuarios_lista": "p_clave", "usuario_guardar": "p_clave p_usuario p_nombre p_rol p_fuentes p_activo p_clave_nueva", "carga_abrir": "p_clave p_fuente p_nombre p_tamano p_corte p_huella",
            "carga_cerrar": "p_clave p_id", "cargas_ver": "p_clave p_fuente p_limite", "carga_anular": "p_clave p_id", "cargas_pendientes": "p_clave", "carga_bajar": "p_clave p_id", "carga_resultado": "p_clave p_id p_estado p_detalle"}
PUBLICADAS = {"quien_soy", "registrar_movimiento", "borrar_movimientos", "ver_cedulas", "ver_directorio", "_editor"}
DE_POLITICA = {"interno.puede_subir", "interno.puede_bajar"}


def revisar_sql(t):
    p = []
    try:
        S = trocear(t)
        for _, cs in S:
            for c in cs:
                trocear(c); b = " ".join(x for x, _ in trocear(c))
                for abre, cierra, que in ((r"(?<!end )\bif\b", r"\bend if\b", "if"), (r"(?<!end )\bloop\b", r"\bend loop\b", "loop"), (r"\bbegin\b|\bcase\b", r"\bend\b(?! (?:if|loop)\b)", "begin/case")):
                    if len(re.findall(abre, b)) != len(re.findall(cierra, b)): p.append(f"{que} desbalanceado en un cuerpo: {b[:60]}")
    except ValueError as e: return [str(e)]
    A = [a.lower() for a, _ in S]; tx = [i for i, a in enumerate(A) if a in ("begin", "commit")]
    if [A[i] for i in tx] != ["begin", "commit"]: p.append("no hay una sola transacción")
    elif any(re.match(r"(create|alter|drop|grant|revoke|insert|update|delete|do)\b", a) for a in A[tx[1]:]): p.append("hay cambios después del commit")
    F = {}
    for (a, cs) in S:
        m = re.match(r"create (or replace )?function ([\w.]+) ?\((.*?)\) returns (.*)", a, re.I)
        if m:
            n = m[2].lower(); F[n] = [re.sub(r"\s+default.*", "", x.strip()) for x in m[3].split(",") if x.strip()]
            if "security definer" not in m[4].lower() or "set search_path = ''" not in m[4].lower(): p.append(f"{n}: falta security definer o search_path fijo")
            if "." not in n: p.append(f"{n}: sin esquema")
            for c in cs:   # con search_path vacío, toda tabla va con su esquema
                for x in re.findall(r"\b(?:from|join|update|into)\s+([a-z_]\w*)(?![\w.(])", " ".join(y for y, _ in trocear(c)), re.I):
                    if x.lower() in ("schedule_editores", "cargas", "plataforma_registro", "schedule_movimientos", "schedule_cedulas", "objects", "buckets"): p.append(f"{n}: {x} sin esquema")
    firma = lambda n: f"{n}({', '.join(x.split(' ', 1)[1] for x in F[n])})"
    rev = {re.sub(r"revoke all on function (.*?\)) from .*", r"\1", a) for a in A if re.match(r"revoke all on function .* from public, anon, authenticated$", a)}
    gra = {}
    for a in A:
        if m := re.match(r"grant (.*?) on (.*) to (.*)$", a):
            if m[3] != "anon": p.append("permiso a alguien distinto de anon: " + a)
            if m[2].startswith("function "): gra[m[2][9:]] = m[1]
            elif a != "grant usage on schema interno to anon": p.append("permiso inesperado: " + a)
    for n in F:
        if firma(n) not in rev: p.append(f"{firma(n)}: sin revoke de public, anon, authenticated")
        debe = n.removeprefix("public.") in CONTRATO or n in DE_POLITICA
        if debe != (firma(n) in gra): p.append(f"{firma(n)}: {'falta' if debe else 'SOBRA'} el grant a anon")
    for g in gra:
        if g not in {firma(n) for n in F}: p.append("grant a una firma que no existe: " + g)
    for n, args in CONTRATO.items():
        if [x.split()[0] for x in F.get("public." + n, [])] != args.split(): p.append(f"{n}: no coincide con el contrato")
    limpio = " ".join(A) + " ".join(" ".join(c.split()) for _, cs in S for c in cs)
    for n in PUBLICADAS - {"_editor"}:
        if re.search(rf"function[^;]*\b{n}\b\(", " ".join(A[:tx[1]] if len(tx) > 1 else A)): p.append(n + ": la usa la página publicada y no se debe tocar")
    if m := re.search(r"p\.proname = any \(array\[(.*?)\]\)\)\s+or", " ".join(t.split())):
        if PUBLICADAS & set(re.findall(r"'(\w+)'", m[1])): p.append("se borra una función publicada")
    if not any(re.match(r"create or replace function public\._editor", a) for a in A): p.append("_editor debe ser create or replace")
    pol = [a for a in A if a.startswith("create policy")]
    if len(pol) != 3 or any("on storage.objects" not in a or "bucket_id = ''" not in a or "to anon" not in a or not re.search(r"interno\.puede_(subir|bajar)\(name\)", a) for a in pol): p.append("políticas del depósito")
    for a in pol:
        n = a[14:].split(" on storage")[0]
        if not any(x == f"drop policy if exists {n} on storage.objects" for x in A): p.append(f"política sin drop previo: {n}")
    for tabla in ("public.cargas", "public.schedule_editores", "public.plataforma_registro"):
        if f"alter table {tabla} enable row level security" not in A: p.append(tabla + ": sin seguridad por filas")
        if f"revoke all on table {tabla} from public, anon, authenticated" not in A: p.append(tabla + ": sin revoke")
    if re.search(r"\b(delete from|truncate|drop table|drop column)\b", limpio): p.append("borra datos")
    if re.search(r"[\w.+-]+@[\w-]+\.\w{2,}|https?://|\bsb_(?:publishable|secret)_\w|eyJ\w{10}", t): p.append("trae un correo, una dirección o una clave")
    if re.search(r"crypt\(\s*'", t): p.append("trae una clave escrita")
    return p


def pruebas_sql():
    t = open(os.path.join(AQUI, "usuarios_y_cargas.sql"), encoding="utf-8").read(); p = revisar_sql(t); ok(not p, "SQL: " + "; ".join(p))
    atras = t[t.rindex("\nbegin;"):t.rindex("*/")]
    try: S = trocear(atras); [trocear(c) for _, cs in S for c in cs]; ok(True, "")
    except ValueError as e: ok(False, f"SQL de volver atrás: {e}")
    # que el revisor de verdad detecta: cada daño a propósito debe dar problemas
    danos = [("revoke all on function public._usuario(text, text[]) from public, anon, authenticated;", ""), ("grant execute on function public.carga_abrir(text, text, text, bigint, date, text) to anon;", ""),
             ("notify pgrst", "grant execute on function interno.dueno(text) to anon;\nnotify pgrst"), ("set search_path = '' as $$\ndeclare e public.schedule_editores; c", "as $$\ndeclare e public.schedule_editores; c"), ("end $$;", "end;"),
             ("commit;", ""), ("(bucket_id = 'cargas' and interno.puede_subir(name))", "(true)"), ("'_usuario', 'mi_usuario'", "'quien_soy', 'mi_usuario'"), ("on public.cargas (estado)", "on public.cargas (estado"),
             ("alter table public.cargas enable row level security;", ""), ("to anon;", "to authenticated;"), ("p_huella text)", "p_sha text)"), ("from public.schedule_editores s where s.activo and", "from schedule_editores where s.activo and")]
    for a, b in danos: ok(a in t and revisar_sql(t.replace(a, b, 1)), f"el revisor no detecta el daño: {a[:60]!r}")
    return len(danos)


if __name__ == "__main__":
    base = tempfile.mkdtemp(prefix="prueba_servidor_", dir=sys.argv[1] if len(sys.argv) > 1 else None)
    try: n = pruebas_rutina(base)
    finally: shutil.rmtree(base, ignore_errors=True)
    print(f"Rutina: {n} grupos contra el servidor falso"); d = pruebas_sql()
    print(f"SQL: revisión estática y {d} daños a propósito. NO se ejecutó en Postgres.")
    print(f"{BIEN} comprobaciones bien, {len(MAL)} mal"); sys.exit(bool(MAL))
