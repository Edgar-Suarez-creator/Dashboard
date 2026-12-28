"""Arma la carpeta _sitio para Cloudflare Pages. No modifica los tableros originales.
- Copia solo lo que usa la página (deja por fuera scripts y código fuente).
- Cloudflare no acepta archivos de más de 25 MB: en los HTML de más de 24 MB saca "const DATA = {...}" a varios archivos .js.
Uso: python3 build_cloudflare.py   ·   carpeta de salida: _sitio"""
import os, re, json, shutil, subprocess, sys
RAIZ = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(RAIZ, "_sitio")
SIRVE = {".html", ".js", ".css", ".json", ".webp", ".png", ".jpg", ".jpeg", ".svg", ".ico", ".woff", ".woff2", ".pdf", ".xlsx"}
FUERA = ("Horas_Hombre/Ejecutable/Horas_Hombre_APP/", "app/inventario/", "app/servidor/", "app/prueba", "app/asis/prueba", "app/asis/recorridos.json")   # app de celular, notas y pruebas
DIVIDIR, TOPE, PARTE = 24 * 2**20, 25 * 2**20, 8_000_000


def dividir(html, nombre):
    m = re.search(r"const DATA = (?=\{)", html)
    if not m: return html, []
    datos, fin = json.JSONDecoder().raw_decode(html, m.end())
    ini = html.rfind("<script>", 0, m.start())
    if ini < 0 or html[ini + 8:m.start()].strip(): return html, []
    txt = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
    partes = [txt[i:i + PARTE] for i in range(0, len(txt), PARTE)]
    arch = [(f"{nombre}.datos{i}.js", "(window.__D=window.__D||[]).push(" + json.dumps(p, ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") + ");") for i, p in enumerate(partes, 1)]
    tags = "".join(f'<script src="{n}"></script>' for n, _ in arch)
    return html[:ini] + tags + html[ini:m.start()] + 'const DATA = JSON.parse(window.__D.join(""));window.__D=null' + html[fin:], arch


def base_de_schedule():
    """_sitio/app/base.json: con esto functions/_middleware.js revisa el usuario y la clave de cada persona. Se lee de la página ya publicada."""
    t = open(os.path.join(RAIZ, "Schedule", "Avisos", "Schedule_ATIP_Publico.html"), encoding="utf-8").read()
    d = {k: (re.search(r"\b" + v + r'\s*=\s*"([^"]+)"', t) or [None, ""])[1] for k, v in (("url", "SB_URL"), ("key", "SB_KEY"))}
    if not (d["url"] and d["key"]): print("AVISO: la página de Schedule no trae los datos de conexión; solo se podrá entrar con la cuenta de la página"); return
    json.dump(d, open(os.path.join(OUT, "app", "base.json"), "w", encoding="utf-8"))


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    lista = subprocess.run(["git", "ls-files", "-z"], cwd=RAIZ, capture_output=True, check=True).stdout.decode("utf-8").split("\0")
    n = 0
    for rel in filter(None, lista):
        o, d = os.path.join(RAIZ, rel), os.path.join(OUT, rel)
        if os.path.splitext(rel)[1].lower() not in SIRVE or rel.startswith(FUERA) or not os.path.exists(o): continue
        os.makedirs(os.path.dirname(d), exist_ok=True); n += 1
        if rel.endswith(".html") and os.path.getsize(o) > DIVIDIR:
            html, arch = dividir(open(o, encoding="utf-8", newline="").read(), os.path.splitext(os.path.basename(rel))[0])
            open(d, "w", encoding="utf-8", newline="").write(html)
            for a, js in arch: open(os.path.join(os.path.dirname(d), a), "w", encoding="utf-8", newline="").write(js)
            print("dividido" if arch else "sin dividir", rel, len(arch), "partes")
        else: shutil.copyfile(o, d)
    base_de_schedule()
    gr = [(os.path.getsize(os.path.join(b, f)), os.path.join(b, f)) for b, _, fs in os.walk(OUT) for f in fs]
    mal = [f"{os.path.relpath(p, OUT)}: {s / 2**20:.1f} MB" for s, p in gr if s >= TOPE]
    print(n, "archivos ·", round(sum(s for s, _ in gr) / 2**20, 1), "MB · mayor", round(max(gr)[0] / 2**20, 1), "MB")
    if mal: sys.exit("Pasan de 25 MB: " + "; ".join(mal))


if __name__ == "__main__": main()
