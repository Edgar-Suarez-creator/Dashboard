# Guía para construir un tablero de la app nueva

La app nueva (`nuevo.html` + `app/`) rehace los tableros ATIP CSE con el diseño de **Orinoco SRM**. Cada tablero es un módulo en `app/s/<clave>.js`. El modelo terminado es `app/s/garantias.js` (y `app/s/garantias.css`); `app/s/inicio.js` es el caso mínimo. **Léalos completos antes de escribir.**

## Qué se pide

1. **Todas las funciones del tablero, ninguna de su diseño.** La lista de funciones es `app/inventario/<NN>_<nombre>.md`: es el contrato. No mire el CSS ni la estructura visual del tablero anterior; su JavaScript solo sirve para confirmar un cálculo.
2. **Lo que el inventario marca como OCULTO o INACTIVO no se reconstruye.** Solo lo que hoy se ve.
3. **Los errores que el inventario anota se corrigen**: se hace lo que la función pretendía (por ejemplo, un clic anunciado sí filtra; un rótulo fijo sale de los datos).
4. **Compacto, amigable, organizado y limpio.** Si una pantalla queda larga, se reparte en pestañas internas (`pestanas`). Nada de bloques de adorno: cada pieza sirve para ver o decidir algo.

## Contrato del módulo

```js
export async function cargar({ texto, constante, json, P, tablero })   // → D, los datos del tablero
export function vista(c)          // → HTML de la pantalla (sin <h1>: el título lo pone el armazón)
export const cabecera = c => ''   // opcional → HTML a la derecha del título: corte, botón de exportar
export function ficha(d, c)       // opcional → HTML de la ventana, o { html, clase: 'ancha' }
export const acciones = { nombre: (d, c, el) => {} }   // opcional: data-a="nombre" que no sea del armazón
export const estilos = true       // opcional: carga app/s/<clave>.css
export function despues(c, el)    // opcional: se llama con el DOM ya pintado (solo en el navegador)
```

- `cargar`: `texto(ruta)` lee un archivo del repositorio; `constante(html, 'DATA')` saca el JSON de la línea `const DATA = {...};` de una página; `json(ruta)` lee un JSON. `tablero.href` es la página publicada del tablero. Calcule aquí los campos derivados, una sola vez. **No use `document` ni `DOMParser` en `cargar` ni en `vista`**: deben correr en Node (use expresiones regulares si hay que leer HTML).
- `c` (contexto): `c.D` datos · `c.v` estado de la vista (`c.v.t` tablas) · `c.e` **estado propio del tablero** (pestaña interna, modo, zoom; léalo con valor por defecto: `c.e.tab || 'resumen'`) · `c.tabla(id, cambios, foco)` cambia una tabla · `c.pintar()` · `c.dialogo(html, clase)` · `c.cerrar()` · `c.aviso(texto, esError)` · `c.ir(seccion, tablero)` · `c.P` portada.
- `vista` es una función pura de `c`: no guarda nada fuera de `c.e` y `c.v`. Todo texto que venga de los datos pasa por `h()`.
- Los identificadores de tabla empiezan por la clave del tablero (`gar`, `trk-lineas`…) para no chocar con otros.

## Acciones del armazón (atributo `data-a`)

| `data-a` | Otros atributos | Hace |
|---|---|---|
| `pon` | `data-k`, `data-val` | `c.e[k] = val` y repinta. Use `pon(k, val)` de `comun.js` |
| `alt` | `data-k` | alterna `c.e[k]`. Use `alterna(k)` |
| `ficha` | `data-id`, `data-tipo` | abre la ventana con lo que devuelva `ficha(d, c)`. Use `abre(id, tipo)` |
| `cerrar` | | cierra la ventana |
| `tfil` | `data-t`, `data-k`, `data-val` | pone o quita un filtro de una tabla. Use `filtra(tabla, k, valor)` de `util.js` |
| `tch` | `data-t`, `data-k` | alterna un interruptor (`chips`) de una tabla |
| `tor` · `tpg` · `tlim` · `tquita` | | orden, página, quitar filtros (los pone `tabla.js`) |
| `ir` | `data-s`, `data-t` | va a otra sección o tablero |
| `abrir` | `data-href` | abre el tablero cuya página publicada es `href` |

Además: `<select class="loc" data-k="x">` y `<input class="loc" data-k="x">` (texto o casilla) guardan su valor en `c.e.x` y repintan; dele `id` al campo de texto para que conserve el foco. Un `<form data-a="nombre">` llama a `acciones.nombre` al enviarse.

## Piezas disponibles

**`util.js`**: `h` · `num(n, decimales)` (1.234,5) · `ico(nombre)` · `mu(clase, texto)` muestra de color con su nombre (`on` negro, `acento`, `pend` rayado, `gris`, `resto`) · `filtra(tabla, k, valor)`. Iconos: resumen, doc, barras, lista, escudo, chat, bajar, subir, x, mas, flecha, ok, alerta, copia, no, rayo, reloj, ojo, moneda, ahorro, info, candado, usuario, equipo, tabla, reinicio, visto, abajo, arriba, filtro, buscar, atras, grafico, ruta, calendario, caja, llave. **Sin emojis.**

**`tabla.js`**: `barraFiltros(v, def)` · `tarjetaTabla(v, def, ancho)` · `tabla(v, def)` · `filtrar(v, def, salvo)` · `opciones(filas, de, texto)` · `estadoTabla(v, id)` · `filtroFecha(meses, etiqueta, de, k)`.
`def = { id, cosa, titulo, icono, filas, por, sinBarra, orden: [col, dir], cols: [{k, t, n, clase, val, html}], filtros: [{k, t, ops: [[valor, texto]], test, oculto, nombre}], chips: [{k, t, test}], busca, fila, cabecera, vacio }`. Un filtro con `oculto: true` no se dibuja hasta que se pone con un clic (sirve para los filtros que solo salen de una gráfica).
La barra de arriba filtra a la vez cifras, gráficos y tabla: calcule todo con `filtrar(c.v, def)`, y cada gráfico con `filtrar(c.v, def, ['su-filtro'])` para que lo elegido se vea junto a lo demás.

**`graficos.js`** (de Orinoco): `barras(items, {max, marca, ticks, fmt})` horizontales, con `partes` apiladas · `columnas(items)` · `series(items, {tope, ticks})` · `cambios(items)` · `dona(items, {centro, sub})` · `anillos(items, {max, clase})` · `medidores` · `plazos` · `chispa(vals)` · `puntos` · `minicols(items)` · `partida(partes)`. Lea la cabecera de cada función para ver sus campos.

**`comun.js`**: `cifra({titulo, icono, valor, sufijo, grafico, pie, tip, attr, sel})` · `tarjeta({id, ancho, titulo, icono, extra, cuerpo})` · `nada(texto)` · `pestanas(k, activa, [[valor, texto, cuenta]])` · `selector(k, activa, [[valor, texto]])` · `datos([[rótulo, html]])` · `texto(titulo, t)` · `ficha({titulo, sub, insignias, cuerpo})` · `descargarCSV(nombre, [[título, fila => valor]], filas)` · `lineas(series, {etiquetas, fmt, max, marca, attr})` curva S y evoluciones · `columnasPar(items, {tipoA, tipoB})` dos columnas por mes · `matriz(filas, cols, celda, {esquina, total})` · `gantt(filas, {desde, hasta, hoy, px, marcas})` · `fechaCorta` · `mesCorto` · `diasEntre` · `masDias` · `millones` · `porc` · `plural` · `agrupar` · `suma` · `pon` · `alterna` · `abre` · `boton`.

Si falta un gráfico, escríbalo dentro del módulo con las mismas fichas de color; **no cargue bibliotecas** (nada de ApexCharts) y **no toque los archivos compartidos** (`app.js`, `comun.js`, `util.js`, `tabla.js`, `graficos.js`, `estilo.css`, `secciones.js`, `datos.js`). Lo que necesite de estilo va en `app/s/<clave>.css`, con cada regla bajo `.s-<clave>` (o dentro de `#dlg` para la ventana).

## Reglas de diseño (son las de Orinoco SRM)

- **Primero la decisión.** Cada gráfico responde algo que alguien tiene que decidir (qué está bloqueado, qué vence, a quién exigirle). Si un dato no cambia ninguna decisión, no va. Nada de franjas de cifras, minigráficas, anillos repetidos ni tarjetas pequeñas.
- **Cada pantalla lleva filtros y mueven todo:** cifras, gráficos y tabla. Si algo no se mueve con un filtro, la tarjeta lo dice.
- **Títulos técnicos y nominales:** indicador + dimensión («HC1 pendientes por frente», «Antigüedad de pendientes»). Nunca preguntas ni frases coloquiales («¿Dónde faltan HC1?», «Cómo van los días»). Vale también para indicadores, columnas y filtros.

- **Estructura de una pantalla**, en este orden: pestañas internas (si hacen falta) → barra de filtros → `<div class="bento">` con: una pieza negra protagonista (`section.hero.c5`, como mucho una) y un mosaico de cifras (`div.c7.mosaico`, o `div.c12.mosaico.cuatro` si no hay pieza negra) → gráficos en dos columnas (`c8`+`c4`, `c7`+`c5`, `c6`+`c6`) → la tabla al final (`tarjetaTabla`, 25 filas por página).
- **El color significa lo mismo en toda la app:** negro = listo o lo principal · naranja = falta algo o pide atención · rayado naranja = por decidir, proyectado o pendiente · gris = otra parte del total. No hay más colores: ni rojo, ni verde, ni azul, ni un color por categoría. Siempre con su muestra y su nombre (`mu`). Para distinguir categorías sin significado de estado use negro, gris y gris claro, o tamaño y posición.
- **Solo variables de color** (`var(--ink)`, `--ink2`, `--ink3`, `--card`, `--sub`, `--track`, `--line`, `--line2`, `--acc`, `--acc-t`, `--acc-s`, `--g2`, `--g3`): así el modo oscuro funciona solo. Nunca un color escrito a mano.
- **Sin frases explicativas.** La interfaz se arma con datos, nombres de campos, estados y botones. Nada de «Haz clic para…», subtítulos que describen la gráfica ni textos de ayuda. Lo que haga falta decir va en `data-tip`.
- **Ningún número suelto:** toda cifra lleva al lado qué cuenta («7 de 69 compras»). En un empate se nombran todos los empatados.
- **Texto en español, en frase normal** (no en mayúsculas), corto. Números con `num()`. Fechas con `fechaCorta` («23 dic 2026») y meses con `mesCorto` («dic 26»).
- **Cada cifra y cada gráfico filtran** cuando tiene sentido: un clic pone el filtro y otro lo quita; lo elegido se marca con `sel`.
- **Las ventanas se ven dentro de la página** (`ficha`), nunca en otra pestaña.
- **Cinco tamaños de letra y dos pesos**, los de `estilo.css` (`--f1` a `--f5`, 500 y 600). No defina tamaños ni familias nuevas.

## Cómo probar

Hay dos caminos; los dos pintan cada tablero con los datos reales y deben terminar con **0 avisos**.

**Con Node** (si está instalado):

```
node --check app/s/<clave>.js
node app/prueba.mjs <clave>
```

**Sin Node, con Edge sin ventana** (Windows). Primero el servidor local, desde la raíz del repositorio: `python -m http.server 8791`. Luego:

```
powershell -ExecutionPolicy Bypass -File app\prueba.ps1                 # los 16 tableros
powershell -ExecutionPolicy Bypass -File app\prueba.ps1 ruta,panorama   # solo esos
powershell -ExecutionPolicy Bypass -File app\prueba.ps1 -Foto C:\ruta\foto.png -Url "nuevo.html?e=tab:al&tema=dark#ruta" -Ancho 1280 -Alto 2200
```

`prueba.mjs` y `prueba.html` (la que abre `prueba.ps1`) hacen lo mismo: cargan los datos, llaman solo a `cargar`, `vista`, `cabecera` y `ficha` (nunca a `acciones` ni a `despues`), recorren pestañas (`pon`), filtros por clic y fichas, y avisan si aparece `undefined`, `NaN`, `[object Object]` o una fecha inválida.

**Ver una pantalla concreta.** La dirección admite dos parámetros solo para probar: `?tema=dark` (o `light`) abre en ese tema sin cambiar la preferencia guardada, y `?e=clave:valor,clave:valor` fija el estado propio del tablero al abrir (por ejemplo `nuevo.html?e=tab:cierre#garantias`).

**Botones y descargas.** `python app/prueba_acciones.py [ruta,…]` (necesita `pip install websockets`) pulsa los botones propios de cada tablero y guarda los CSV y Excel. Una acción nueva de Schedule que escriba, pida clave o borre se añade a la lista `NO` de ese archivo **antes** de correrlo.

**Pantalla angosta** (`app/apilar.js`, sección 31 de `estilo.css`). El armazón mide después de pintar; un módulo no tiene que hacer nada. Una tabla que no cabe recibe `prieta` y, si sigue sin caber, `apila` (cada fila, una ficha; el nombre de cada dato sale del encabezado). Las `.gmx` se desplazan. `sola`: tarjeta única en su fila. `monta`: rótulo de eje oculto por falta de sitio. `corto` en `secciones.js`: nombre para el menú inferior. La columna de rótulos de `gantt()` mide 220 px, y 132 px en teléfono. Revisar siempre a 1.280, 813 y 390 px.

**Anchos.** La app se diseña para caber sin desplazamiento lateral a **1.280 px** (portátil) y a 1.440 px. Con la app abierta, desde la consola del navegador:

```
const { revisar } = await import('./app/prueba_ancho.js');
await revisar(['ruta', 'planeacion/panorama', 'garantias']);
```

Devuelve lo que se sale de su tarjeta, las tablas con desplazamiento lateral, las tarjetas vacías y los textos cortados o rotos. No sustituye mirar la pantalla: un texto montado sobre otro dentro de su tarjeta no lo detecta.

## Ingreso, carga de datos y asistente

**Entrada y perfiles.** En Cloudflare, `functions/_middleware.js` pide usuario y clave antes de entregar cualquier archivo y los revisa la base (función `entrar`). La app toma esa clave una sola vez para no pedirla de nuevo. La dirección de la base la saca `build_cloudflare.py` de la página publicada de Schedule: no va en el código. Los permisos de cada perfil salen de `permite` (`app/sesion.js`) y los impone el SQL: un botón oculto no es un permiso.

**Ingreso y roles** (`sesion.js`, `usuarios.js`). Una sola sesión para toda la app. Ver los tableros no pide clave; ingresar habilita lo que diga el rol: `administrador` (todo), `editor` (Schedule y sus fuentes), `encargado` (solo sus fuentes), `consulta` (historial). `puede(accion, fuente)` solo decide qué botones se ven: **el permiso lo impone la base** (`app/servidor/usuarios_y_cargas.sql`). Ninguna clave, dirección ni correo va en el código. Un tablero que dependa de la sesión se suscribe con `alCambiar`.

**Subir datos** (`cargas.js`, `cargas_fuentes.js`). El armazón pone el botón en la cabecera de cada pestaña; el módulo no hace nada. La página revisa el archivo y lo deja en un depósito privado: **no publica**. `app/servidor/recibir_cargas.py` lo recoge en el computador y la actualización automática lo valida y publica. Los nombres, hojas y fechas aceptados están en `cargas_fuentes.js` y deben ser los mismos de la actualización automática: si cambia una regla allá, se cambia aquí. Puesta en marcha: `app/servidor/LEEME.md`.

**Asistente** (`asis/`). No usa inteligencia artificial: interpreta la pregunta y calcula con los datos del navegador. `motor.js` decide y conversa, `lenguaje.js` normaliza, y `areas/<clave>.js` declara lo que sabe cada tablero (`tablas`, `cifras`, `destinos`, `especiales`, `ejemplos`, `pruebas`). Tres reglas: la cifra es la misma que muestra la pantalla; una palabra que no entendió se dice, nunca se ignora en silencio; lo que no existe se dice. **Un tablero que gane una función, un filtro o una pestaña la declara en su área, con su prueba.**

| Prueba | Qué comprueba |
|---|---|
| `python app/prueba_sesion.py` | ingreso, roles, usuarios y sesión de Schedule, contra una base falsa |
| `python app/prueba_cargas.py` | botón y validaciones de cada pestaña, envío, fallos y reintentos (`?sim=1`) |
| `python app/servidor/prueba_servidor.py` | la recogida de archivos contra una base falsa, y revisión estática del SQL |
| `python app/prueba_asistente.py` | las preguntas de cada área y la navegación real desde el panel |

Ninguna toca la base real ni el buzón. Con `?sim=1` hay usuarios ficticios y todo queda en memoria.

**Schedule** es el único tablero que escribe en una base en línea con gente usándola. Para probarlo, abrir siempre con `?sinbase=1` (no hace ninguna petición a la base) o con `?sim=1` (sesión y escrituras simuladas, solo en memoria). Nunca probar una escritura contra la base real.
