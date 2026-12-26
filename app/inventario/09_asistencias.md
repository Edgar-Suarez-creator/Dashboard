# Asistencias Técnicas · Vendors CSE

Inventario hecho leyendo solo el código de `Asistencias_Tecnicas/Ejecutable/Dashboard_Asistencias_Tecnicas.html` (copia recortada `09_asistencias.html`). Entre paréntesis va la función JS de donde sale cada cosa.

> **Importante — código que existe pero no se ve.** El archivo trae funciones completas para cuatro bloques que **no tienen contenedor en la página** y por tanto hoy no aparecen: 8 tarjetas KPI (`kpis`), un embudo de 7 etapas (`pipe`), una matriz de checklist por frente (`matriz`, `mxF`) y un Gantt por vendor (`gantt` y auxiliares). `render()` no llama a `kpis`, `pipe` ni `gantt`, y `matriz` sale sin hacer nada porque no existe el elemento `#mx2`. Se documentan aparte, marcados como **INACTIVO**, al final de «Cifras» y «Gráficas».

---

## Datos

### Constante `DATA`
- `DATA.meta`
  - `hoy` (p. ej. `2026-12-15`): es el «hoy» de todo el tablero (`HOY`). **Viene de los datos, no del reloj del navegador.**
  - `fuente` (`Control_Asistencias_Tecnicas_CSE.xlsx`) y `generado` (`2026-12-15 20:55`): se muestran en el encabezado.
  - `chk`: nombres de los 9 ítems del checklist, en orden (`CK`): Solicitud, ODS creada, Suscrita, Pólizas, KOM, RSPA, Acta inicio, Equipo sitio, HSE.
  - `dias`: lista de 457 fechas (2026-06-01 a 2027-08-31). Solo la usa el Gantt inactivo.
- `DATA.ats` (55 asistencias, `A`). Campos, todos usados:
  `id` (AT-001…), `fr` (frente: `Exteriores` / `Centauros`), `mod` (M3/M4/M5), `ubic`, `eq` (equipo / alcance), `ven` (vendor), `ods`, `marco` (contrato marco), `vig` (vigencia ODS), `chk` (9 valores: `Sí` / `No` / `N.A.` / vacío), `dias` (días contratados), `freq` (fecha requerida por la ruta del taladro), `cons` (avance de construcción, fracción 0–1 o nulo), `odb`, `lleg` (llegada a sitio), `esteq` (estado del equipo), `dpend` (días programados pendientes), `dejec` (días ejecutados), `prox` (próximo día), `ult` (último día), `infp` (informes diarios pendientes), `pas` (días pasados sin registrar), `inff` (informe final), `acta` (acta de cierre), `etapa` (una de las 7 etapas), `falta` (texto «¿qué falta?»), `sem` (semáforo: 1, 2, 3, 4), `mot` (motivo del semáforo), `resp` (responsable), `obs` (observaciones, texto largo con saltos de línea). El código añade `i` (posición en la lista).
- `DATA.cal`: por cada asistencia con calendario (32 de 55), lista de `[fecha, código]`. Códigos: `P` programado, `E` ejecutado con informe, `X` ejecutado sin informe, `S` stand-by, `R` reprogramado, `C` cancelado.
- `DATA.contratos` (27 ODS / contratos). Campos usados: `ven`, `marco`, `ods`, `fr`, `adm` (administrador ECP), `obj` (objeto), `v0` (valor inicial), `v1` (valor actual), `ini`, `fin` (vigencia), `dc` (días contratados), `dant` (días ejecutados antes del control), `dej` (días ejecutados en el control), `dpro` (días programados), `saldo`, `est` (estado de vigencia), `nat` (número de asistencias), `notas`. No usado: `dvenc`.
  - Valores de `est` vistos: `Vigente`, `Vence en ≤30 días`, `Vencida`, `Sin vigencia registrada`, `Suspendida`.
- `DATA.hitos` (206 notas de bitácora): `at`, `ven`, `ubic`, `f` (fecha), `t` (texto). Vienen ordenadas de la más reciente a la más antigua.

`etapa`, `sem`, `mot`, `falta`, `prox`, `ult`, `dpend`, `dejec`, `pas`, `infp` y el `est` de los contratos **vienen ya calculados en los datos**; el tablero no los calcula.

### Datos y recursos externos
- **ApexCharts 3.45.2** desde `cdnjs.cloudflare.com`.
- **Google Fonts**: Rajdhani, Inter.
- **`../../Tema/tema.js?v=2`**: script compartido del modo día / noche.
- No hay `fetch` ni APIs. Almacenamiento del navegador: solo el tema (`localStorage["cse.tema"]`). La URL admite un `#` para abrir en una pestaña (ver «Pestañas y vistas»).

---

## Encabezado

- Título «ASISTENCIAS TÉCNICAS · VENDORS CSE» y, a su lado, el enlace-botón «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo fijo: «Control de asistencias técnicas de vendors · **Exteriores** y **Estación Centauros** · checklist antes de ingresar → calendario de días → cierre · ATIP Applus+ / Ecopetrol».
- A la derecha:
  - Cifra grande con el valor total de las ODS (ver «Cifras»; cambia con los filtros) y su rótulo.
  - Etiqueta «Actualizado {HOY}» en formato `d-mes-aa` (p. ej. «15-dic-26»).
  - «Fuente **{fuente}** · generado {generado}».
- Botón del modo día / noche insertado por `tema.js`.
- Botón flotante «⌂ Volver al tablero principal» abajo a la derecha cuando el enlace del encabezado sale de la pantalla.
- Pie: «Asistencias técnicas · Vendors CSE · fuente: Control_Asistencias_Tecnicas_CSE.xlsx (Control · Calendario · Contratos) · ATIP Applus+ / Ecopetrol · Caño Sur Este».
- Si ocurre un error de JavaScript, aparece arriba una franja roja «JS ERROR: {mensaje} @{línea}» (`window.onerror`).

---

## Filtros

La barra de filtros es **única y global** (queda fija arriba al hacer scroll). Afecta a todo: cifra del encabezado, gráfica de valor por año, panel de días, tablas de estatus, las 5 pestañas y sus contadores (con las excepciones indicadas en cada bloque: «Lo que hemos hecho» no se filtra). Función central: `rows()` para asistencias y `conF()` para contratos.

### Filtros de lista (8), todos de multi-selección con casillas (`opts`)
Comportamiento común:
- Botón con «Todos»/«Todas» si no hay nada marcado, el valor si hay uno, o «N seleccionados» si hay varios (al pasar el cursor lista los marcados).
- Panel con: caja «Buscar…» (no la tienen Frente, Etapa ni Semáforo), enlaces «Marcar todos» (marca las opciones visibles) y «Limpiar» (desmarca todo ese filtro), y la lista de casillas.
- **Opciones en cascada con conteo**: las opciones de cada filtro se calculan sobre las asistencias que pasan **los demás filtros**, y cada opción muestra a la derecha cuántas asistencias tiene. Los valores ya marcados se conservan en la lista aunque queden en 0.
- Solo un panel abierto a la vez; se cierra al hacer clic fuera; si no cabe a la derecha se alinea al otro lado.
- Dentro de un filtro: la asistencia pasa si su valor está entre los marcados. Entre filtros: debe pasar todos.
- Valor inicial: nada marcado.

| Nombre visible | Campo | Opciones | Notas |
|---|---|---|---|
| Frente | `fr` | valores presentes, orden alfabético | `Centauros` se muestra como «Estaciones» |
| Módulo | `mod` | valores presentes | |
| Ubicación / clúster | `ubic` | valores presentes | |
| Vendor | `ven` | valores presentes | |
| ODS | `ods` | valores presentes | |
| Contrato marco | `marco` | valores presentes (no vacíos) | |
| Etapa | `etapa` | las etapas presentes, en el orden 0 → 6 | |
| Semáforo | `sem` | fijas, en este orden: «🔴 Rojo» (2), «🟡 Amarillo» (3), «🟢 Verde» (4), «⚪ Cerrada» (1) | |

### Buscar (texto libre global)
Campo «Buscar», guía «AT-008, CASE-0610, trafo, observaciones…». Se aplica 250 ms después de dejar de escribir. Busca el texto (sin distinguir mayúsculas) dentro de la unión de `id, ubic, eq, ven, ods, marco, falta, obs`.

### Cómo se limpian
- Botón «Limpiar» de la barra: quita todos los filtros y el texto (`resetF`).
- **Fichas de filtros activos** bajo la barra (`chips`): una por cada valor marcado, «{Filtro}: {valor} ✕» (Frente, Módulo, Ubicación, Vendor, ODS, Contrato marco, Etapa, Semáforo, Buscar). Clic en una ficha quita solo ese valor (`rmF`). Al final, ficha «Quitar todos».

### Cómo se filtran los contratos (`conF`)
A partir de las asistencias filtradas, un contrato se incluye si cumple a la vez:
1. Sin filtro de Frente, o su `fr` está entre los marcados.
2. Sin filtro de Contrato marco, o su `marco` está entre los marcados.
3. Sin filtro de ODS, o su `ods` está entre las marcadas.
4. Si no hay ningún filtro activo → todos. Si hay alguno: su `ods` es la de alguna asistencia filtrada, **o** (cuando no hay filtro de ODS) la primera palabra de su vendor (en mayúsculas, sin paréntesis) coincide con la primera palabra del vendor de alguna asistencia filtrada.

### Filtros que se activan con un clic
- **Gráfica «Asistencias por etapa»**: clic en una barra → filtra esa Etapa y pasa a la pestaña «Asistencias» (`setF`).
- **Gráfica «Semáforo»**: clic en un sector → filtra ese Semáforo y pasa a «Asistencias».
- **Gráfica «Asistencias por vendor»**: clic en una barra → filtra ese Vendor y pasa a «Asistencias».
  - En los tres, `setF` deja el filtro con **solo** ese valor; si ya era el único marcado, lo quita.
- **Tabla «Estatus de asistencias técnicas»** (`goF`): clic en un número → fija Frente = el de la fila (ninguno en la fila TOTALES), Etapa = la de la columna (o ninguna) y Semáforo = el de la columna (o ninguno), **sustituyendo** lo que hubiera en esos tres filtros (los demás filtros se conservan), y pasa a «Asistencias». Ver detalle por columna en «Tablas».
- **Tabla «Días, contratos y valor»**: la celda «Contratados» hace lo mismo con solo el Frente.

### Buscar en la bitácora
Campo «Buscar en la bitácora» (guía «Rockwell, CASE-0610, acta, pólizas…»), solo en la pestaña «Bitácora». Al instante. Busca en `at + ven + ubic + t` de cada nota. Se suma a los filtros globales. No lo borra el botón «Limpiar».

---

## Pestañas y vistas

- **Bloques siempre visibles** (encima de las pestañas, en este orden): encabezado → barra de filtros y fichas → tarjeta «Valor de las ODS por año · inicial vs ejecutado» → panel de días (oculto al inicio) → «Estatus de asistencias técnicas» y «Días, contratos y valor».
- **Botón «📅 Ver días programados y ejecutados»** (`togDias`): muestra/oculta el panel «Días de asistencia programados y ejecutados» y desplaza la página hasta él. Con el panel abierto el botón dice «✕ Ocultar días programados y ejecutados». Inicial: oculto.
- **Selector «Por semana» / «Por mes»** dentro de ese panel: cambia la agrupación de la gráfica de días por periodo. Inicial «Por semana».
- **Pestañas** (`goTab`), con contador:
  1. «Resumen» (inicial; sin contador).
  2. «Asistencias» — contador = asistencias filtradas.
  3. «Calendario» — contador = asistencias filtradas con calendario cuando la pestaña está abierta; en las demás pestañas, el total de asistencias con calendario sin filtrar.
  4. «Contratos» — contador = contratos filtrados cuando está abierta; si no, el total de contratos.
  5. «Bitácora» — contador = notas filtradas cuando está abierta; si no, el total de notas.
- **Apertura por URL**: si la URL trae `#rs`, `#as`, `#ca`, `#co` o `#bi`, abre esa pestaña (también acepta `#gt`, del Gantt que ya no existe: deja todas las vistas ocultas). Si el `#` contiene «shot», las gráficas se dibujan sin animación (pensado para capturas). El tablero no escribe el `#` al cambiar de pestaña.

---

## Cifras

### Valor de las ODS (encabezado, `heroVal`)
- Número grande: suma del **valor actual** de los contratos filtrados. Valor actual de un contrato (`cval`) = `v1`; si no hay, `v0`; si no hay, 0. Formato abreviado `S2` («$1,23 mil M», «$12,3 M»); al pasar el cursor muestra el valor exacto en COP.
- Rótulo: «Valor de las ODS (COP) · {n} de {N} ODS con valor · ejecutado est. **{monto}**», donde n = contratos filtrados con valor > 0, N = contratos filtrados, y el ejecutado estimado = suma de `cejec`.
- **Ejecutado estimado de un contrato** (`cejec`) = valor actual × mín(1, (`dant` + `dej`) ÷ `dc`); 0 si no tiene valor o no tiene días contratados.
- Sin clic.

### Resumen de «Valor de las ODS por año» (`valAnio`)
Línea bajo el título: «{N} ODS con valor · inicial **{Σ v0}** · actual con adiciones **{Σ valor actual}** · ejecutado estimado **{Σ cejec}** ({ejecutado ÷ actual} % del actual)», sobre los contratos filtrados que tienen `v0` o `v1`.

### Resumen del panel de días (`diasPanel`)
Fichas «{categoría}: {n}» con el total de días de calendario de las asistencias filtradas por cada categoría que tenga días (Ejecutado con informe, Ejecutado sin informe, Programado ya pasado sin registrar, Programado, Stand-by, Reprogramado, Cancelado). Si no hay: «Sin días en el calendario para el filtro actual».

### «Lo que hemos hecho» (pestaña Resumen, `resumen`) — 9 cifras, **sobre todos los datos, sin filtros**
| Cifra | Texto |
|---|---|
| número de asistencias | «asistencias registradas con su checklist de ingreso» |
| número de contratos | «ODS / contratos con vigencia y saldo de días» |
| suma de `dejec` | «días de asistencia ejecutados y registrados» |
| asistencias con ítem 2 del checklist (`ODS creada`) = Sí | «asistencias con ODS creada» |
| asistencias con ítem 7 (`Acta inicio`) = Sí | «asistencias con acta de inicio firmada» |
| notas de bitácora con fecha a 30 días o menos de `HOY` | «movimientos registrados en los últimos 30 días» |
| asistencias en etapa 4, 5 o 6 | «asistencias en ejecución, ejecutadas o cerradas» |
| asistencias con ítem 8 (`Equipo sitio`) = Sí | «asistencias con el equipo ya en sitio» |
| vendors distintos | «vendors en seguimiento» |

Sin clic.

### Contadores de las pestañas
Ver «Pestañas y vistas».

### INACTIVO — tarjetas KPI (`kpis`, sin contenedor `#kpis`)
Ocho tarjetas calculadas sobre todos los datos (sin filtros):
1. «Asistencias en control» = total; «{n} Exteriores · {m} Centauros»; sin acción.
2. «ODS / contratos» = total de contratos; «{n} vigentes · {m} vencidas · {resto} sin vigencia»; clic → pestaña Contratos.
3. «Días ejecutados» = Σ `dejec`; «de {Σ dias} días contratados»; barra = ejecutados ÷ contratados; clic → Calendario.
4. «Días programados» = Σ `dpend`; «pendientes por ejecutar en el calendario»; clic → Calendario.
5. «Ejecutadas / cerradas» = asistencias en etapa 5 o 6; «{n} cerradas · {m} falta cierre»; clic → filtra Etapa «6. Cerrada».
6. «🔴 Atender hoy» = `sem` 2; «semáforo rojo»; clic → filtra Semáforo rojo.
7. «🟡 Esta semana» = `sem` 3; «semáforo amarillo»; clic → filtra amarillo.
8. «🟢 Al día» = `sem` 4; «semáforo verde»; clic → filtra verde.

### INACTIVO — embudo de etapas (`pipe`, sin contenedor `#pipe`)
Siete tarjetas «ETAPA 0…6» con el nombre de la etapa, el número de asistencias (sin filtros), «{n} Exteriores · {m} Centauros» y una barra con su % del total; clic → filtra esa Etapa.

---

## Gráficas

Todas con ApexCharts salvo el calendario (tabla HTML). Sin barra de herramientas ni zoom. Tooltip en todas. Las leyendas no tienen comportamiento programado (queda el de ApexCharts por defecto: clic oculta/muestra la serie). Colores: cian, magenta, lima, amarillo, rojo, naranja, violeta, azul, gris.

### Siempre visibles
1. **«Valor de las ODS por año · inicial vs ejecutado»** (`valAnio`) — columnas agrupadas, una pareja por año.
   - Año de un contrato (`yrOf`): los 4 primeros caracteres de `ini`; si no hay, el año que aparezca en el número de la ODS con forma `-20XX-`; si no, «Sin fecha» (va al final).
   - Series: «Valor inicial» (Σ `v0`, cian) y «Ejecutado (estimado)» (Σ `cejec`, lima). Valor abreviado encima de cada columna; eje Y en pesos abreviados.
   - Solo contratos filtrados con `v0` o `v1`.
   - Tooltip: «{año} · {n} ODS», «Valor inicial», «Valor actual (con adiciones)», «Ejecutado estimado · x% del actual», «clic para ver las ODS».
   - **Clic en una barra** → ventana con las ODS de ese año.
   - Texto de ayuda: «Año de inicio de la vigencia de la ODS (o el año del número de la ODS). Ejecutado estimado = valor actual × días ejecutados ÷ días contratados. Clic en una barra para ver las ODS de ese año.»
   - Vacío: «Sin ODS con valor para el filtro actual».

### Panel «Días de asistencia programados y ejecutados» (se abre con el botón; `diasPanel`)
Categoría de cada día de calendario (`dcat`): el código del calendario, salvo que un `P` con fecha anterior a `HOY` pasa a «Programado ya pasado sin registrar» (`PV`). Categorías y colores: Ejecutado con informe (lima), Ejecutado sin informe (amarillo), Programado ya pasado sin registrar (rojo), Programado (cian), Stand-by (violeta), Reprogramado (naranja), Cancelado (gris).

2. **«Días de asistencia programados y ejecutados»** — «Desde la hoja Calendario · clic en una barra para ver qué asistencias y qué días». Columnas apiladas por periodo: semana (la semana empieza en lunes, etiqueta «d-mes» de ese lunes; `wk`) o mes (etiqueta «mes 'aa»), según el selector. Una serie por categoría. Eje Y «días». Línea vertical «HOY» en la semana o mes actual. Número dentro de cada tramo. **Clic en una barra** → ventana con los días de ese periodo.
3. **«Por asistencia»** — «Días del calendario de cada asistencia frente a los días contratados · clic para la ficha». Barras horizontales apiladas, una por asistencia filtrada con días o con saldo (etiqueta «{id} · {vendor} · {ubicación}» recortada). Series: las 7 categorías más «Contratados sin programar» = máx(0, `dias` − días usados), donde días usados = todos los días del calendario menos cancelados y reprogramados. Orden: más días ejecutados (E+X) primero; luego más programados (PV+P). Tooltip compartido «n día(s)». **Clic** → ficha de la asistencia. Vacío: «Sin días para el filtro actual».
4. **«Por ODS»** — «Días contratados: ejecutados antes del control, ejecutados en el control, programados y saldo · clic para ver sus asistencias». Barras horizontales apiladas por contrato filtrado que tenga `dc`, `dpro` o `dej` (etiqueta «{vendor} · {ods}»), de mayor a menor `dc`. Series: «Ejecutados antes del control» (`dant`), «Ejecutados en el control» (`dej`), «Programados pendientes» (`dpro`), «Saldo sin programar» = máx(0, `dc` − `dant` − `dej` − `dpro`). **Clic** → ventana con los días de esa ODS. Vacío: «Sin ODS con días para el filtro actual».

### Pestaña «Resumen» (`resumen`) — sobre las asistencias filtradas
5. **«Asistencias por etapa»** — «Exteriores vs Estaciones · clic para filtrar». Barras horizontales apiladas, una por etapa (las 7, siempre), series «Exteriores» (cian) y «Estaciones» (magenta; todo lo que no es Exteriores). Número dentro. **Clic** → filtra la Etapa y va a «Asistencias».
6. **«Semáforo»** — «Rojo: atender hoy · amarillo: esta semana · verde: al día». Dona con 4 sectores en orden Rojo, Amarillo, Verde, Cerrada; centro «Asistencias» con el total filtrado; leyenda abajo. **Clic** → filtra el Semáforo y va a «Asistencias».
7. **«Avance del checklist»** — «% de asistencias abiertas con el ítem en Sí o N.A.». Barras horizontales, una por ítem del checklist (9), eje hasta 100. Valor = asistencias no cerradas (etapa < 6) con ese ítem en `Sí` o `N.A.` ÷ asistencias no cerradas × 100, redondeado. Color: ≥ 80 lima, ≥ 40 amarillo, < 40 rojo. Sin clic.
8. **«Asistencias por vendor»** — «Agrupadas por estado de la gestión · clic para filtrar». Barras horizontales apiladas por vendor (de más a menos asistencias; la altura crece con el número de vendors). Series: «Por gestionar» (etapas 0–1), «En trámite» (etapa 2), «Lista / en ejecución» (etapas 3–4), «Ejecutada / cerrada» (etapas 5–6). **Clic** → filtra el Vendor y va a «Asistencias».
9. **«Días de asistencia por mes»** — «Desde el calendario: ejecutados, programados, stand-by y cancelados». Columnas apiladas por mes del calendario de las asistencias filtradas. Series: «Ejecutados» (E + X), «Programados» (P, sin separar los ya pasados), «Stand-by», «Reprogramados», «Cancelados». Etiqueta «mes 'aa». Sin clic.

### Pestaña «Calendario» (`heat`)
10. **«Calendario de días por asistencia»** — «Cada cuadro es un día marcado en la hoja Calendario · la columna rosada es hoy». Matriz: una fila por asistencia filtrada que tenga calendario, una columna por día, desde 3 días antes del primer día marcado (o de `HOY`) hasta 3 días después del último. Encabezado con mes y día; la columna de `HOY` va resaltada. Color de cada cuadro según el código (leyenda: Programado, Ejecutado con informe, Ejecutado sin informe, Stand-by, Reprogramado, Cancelado). Etiqueta fija de fila «{id} · {vendor} {ubicación}». Tooltip de cada cuadro «{id} · {fecha} · {código}». Al abrir, se desplaza solo hasta unos 20 días antes de hoy. **Clic en la etiqueta de la fila** → ficha. Vacío: «Sin días marcados» (en ese caso no se actualizan ni «Próximos ingresos» ni el contador de la pestaña).

### Pestaña «Contratos» (`contratos`) — sobre los contratos filtrados
11. **«Días por ODS»** — «Ejecutados (antes y en el control), programados pendientes y saldo». Barras horizontales apiladas por contrato con `dc`, de mayor a menor (etiqueta «{ods} · {vendor}»). Series: «Ejecutados antes del control» (`dant`), «Ejecutados en el control» (`dej`), «Programados» (`dpro`), «Saldo» (`saldo`, mínimo 0). Sin clic.
12. **«Vigencia de los contratos»** — «Estado de la vigencia de cada ODS». Dona con 4 estados: Vigente (lima), Vence en ≤30 días (amarillo), Vencida (rojo), Sin vigencia registrada (gris); centro «ODS» con el total de contratos filtrados. Los contratos con otro estado (p. ej. «Suspendida») no tienen sector pero sí cuentan en el total del centro. Sin clic.
13. **«Valor por ODS»** — «Valor actual en COP · ejecutado estimado por días y saldo · las ODS sin valor registrado no aparecen». Barras horizontales apiladas por contrato con valor, de mayor a menor. Series: «Ejecutado (est.)» (`cejec`) y «Saldo (est.)» (valor actual − ejecutado). Al final de cada barra, el valor actual abreviado. Eje y tooltip en pesos abreviados. Sin clic.

### INACTIVO — Matriz de checklist por frente (`matriz`, `mxF`; sin contenedores `#mx2` ni `#mx-tg`)
Cuadrícula frente (Exteriores / Estaciones) × 9 ítems del checklist, sobre asistencias aún por ingresar (etapa ≤ 3). Con un interruptor de modo: «pendiente» (ítem distinto de Sí/N.A.) o «listo» (Sí/N.A.). Cada celda: «{n} de {total}», con intensidad de color según n. Clic → filtra por ese frente y ese ítem del checklist (filtro `F.ck` / `F.ckm`, que solo se puede activar desde esta matriz) y va a «Asistencias»; aparecería una ficha «Checklist: {ítem} listo/pendiente ✕».

### INACTIVO — Gantt por vendor (`gantt`, `segs`, `nextP`, `gTog`, `gAll`, `gToday`, `ghv`, `drag`; sin contenedor `#gantt`)
Un panel por frente (EXTERIORES, ESTACIONES) con cabecera de cifras (Ejecutados, Programados, En rojo, % Ejecutado, Valor ODS), vendors plegables con barra-resumen («inicio → fin · ejecutados/contratados días · %») y, por asistencia, barras de días consecutivos con el mismo código (EJEC, S/INF, PROG, STBY, REPR, CANC), línea «HOY», rombo de la fecha requerida (`freq`) y columna «PRÓXIMO». Preveía zoom por botones, arrastre horizontal, «Expandir / Contraer», casilla «solo con calendario» y clic en barra o fila → ficha.

---

## Tablas

### «Estatus de asistencias técnicas» (`estatus`, tabla 1) — siempre visible
«Por frente y etapa · clic en un número para ver esas asistencias». Sobre las asistencias filtradas.
- Filas: «Exteriores» (con «{n} vendors» distintos), «Estaciones» (`fr` = Centauros, con «{n} vendors»), «TOTALES».
- Columnas, en tres grupos más total y semáforo:
  - **POR GESTIONAR**: «Sin solicitud» (etapa 0) · «Solicitud enviada» (1) · «Total».
  - **EN TRÁMITE**: «ODS creada · trámites» (2) · «Lista para ingresar» (3) · «Total».
  - **EJECUCIÓN Y CIERRE**: «En ejecución» (4) · «Ejecutada · falta cierre» (5) · «Cerrada» (6) · «Total».
  - **TOTAL**: asistencias de la fila.
  - **SEMÁFORO**: «Rojo» (`sem` 2) · «Amarillo» (3) · «Verde» (4).
- Los ceros se ven atenuados.
- Clic: celda de etapa → filtra Frente + Etapa y abre «Asistencias»; celda TOTAL → filtra solo Frente; celda de semáforo → filtra Frente + Semáforo. En la fila TOTALES no se fija Frente. Los subtotales de grupo no hacen nada.

### «Días, contratos y valor» (`estatus`, tablas 2 y 3) — siempre visible
«Días desde el calendario · vigencia y valor de las ODS (hoja Contratos) · ejecutado estimado en proporción a los días ejecutados». Mismas tres filas.
- **Tabla DÍAS / ODS**:
  - DÍAS: «Contratados» (Σ `dias`; clic → filtra Frente y abre «Asistencias») · «Ejecutados» (Σ `dejec`) · «Programados» (Σ `dpend`) · «Sin registrar» (Σ `pas`) — clic en estas tres → pestaña «Calendario» · «% ejecución» = ejecutados ÷ contratados, redondeado («—» si no hay contratados; sin clic).
  - ODS (contratos filtrados del frente; en TOTALES, todos): «Vigentes» · «Vencen ≤30d» · «Vencidas» · «Sin vigencia» = número de contratos con `est` igual a Vigente / Vence en ≤30 días / Vencida / Sin vigencia registrada. Clic → pestaña «Contratos».
- **Tabla VALOR DE LAS ODS (COP)**: «Valor inicial» (Σ `v0`) · «Adiciones» (Σ valor actual − Σ `v0`) · «Valor actual» (Σ `cval`) · «Ejecutado (est.)» (Σ `cejec`) · «Saldo (est.)» (valor actual − ejecutado) · «ODS con valor» («n de N»). Montos abreviados (`mm`). Clic en los montos → pestaña «Contratos».

### Tabla de la pestaña «Asistencias» (`tabla`)
- Leyenda encima: «Sí», «No», «N.A.», «Vacío» y «· checklist: Solicitud · ODS creada · Suscrita · Pólizas · KOM · RSPA · Acta inicio · Equipo en sitio · HSE · clic en una fila para la ficha completa».
- Columnas: **ID** · **Frente** (Centauros → «Estaciones») · **Ubicación** · **Equipo / alcance** · **Vendor** · **ODS** · **Checklist** (9 cuadritos de color: Sí verde, No rojo, N.A. gris, vacío apagado; cada uno con tooltip «{ítem}: {valor}») · **Fecha req.** (`freq`) · **Constr.** (`cons` en %; verde si ≥ 99,9 %, naranja si menos; «—» si no hay) · **Próximo día** (`prox`) · **Etapa** (etiqueta con el color de la etapa) · *(sin título)* punto del semáforo con su nombre al pasar el cursor · **¿Qué falta?** (`falta` recortado a 95 caracteres, texto completo en tooltip; «✔» si está vacío).
- Orden: el de los datos. **No se puede ordenar** (los encabezados no tienen acción). Sin buscador propio (usa el global), sin paginación ni límite, sin totales.
- Clic en una fila → ficha de la asistencia.
- Vacío: «Sin asistencias con los filtros actuales».

### Tabla de la pestaña «Contratos» (`contratos`)
- Columnas: **Vendor** · **ODS** · **Contrato marco** · **Frente** · **Administrador ECP** (`adm`) · **Vigencia fin** (`fin`) · **Estado** (etiqueta: Vigente verde, Vencida roja, «Vence…» amarilla, otro gris) · **Valor actual** (`cval`, «—» si 0) · **Ejecutado (est.)** (`cejec`, «—» si 0) · **Días** (`dc`) · **Uso de días** (barra: verde = (`dant` + `dej`) ÷ `dc`, cian = `dpro` ÷ `dc`; tooltip «{a} ejecutados · {p} programados · saldo {saldo}») · **Asist.** (`nat`) · **Notas** (110 caracteres, completo en tooltip).
- Orden de los datos; sin ordenar, sin límite, sin totales; las filas **no** son clicables.

### Listas
- **«Últimos movimientos»** (Resumen): las 25 notas más recientes de las asistencias filtradas. Cada una: fecha, «**{AT}** · {vendor} · {ubicación}» y el texto. Clic → ficha de la asistencia. Vacío: «Sin movimientos».
- **«Próximos ingresos · 21 días»** (Calendario; «Días programados desde hoy»): días con código `P` entre `HOY` y `HOY` + 21, de las asistencias filtradas, agrupados por fecha en orden; por cada día, las asistencias «**{AT}** · {vendor} · {ubicación}» con su punto de semáforo. Clic en una asistencia → ficha. Vacío: «Sin días programados en los próximos 21 días».
- **«Bitácora de gestión»** (Bitácora; «Notas con fecha registradas en Observaciones, de la más reciente a la más antigua»): todas las notas de las asistencias filtradas que cumplan el buscador de la bitácora, en el orden de los datos (más reciente primero). Mismo formato; clic → ficha. Vacío: «Sin notas con ese filtro».

---

## Detalles y ventanas emergentes

Hay **una sola ventana** que se reutiliza con cuatro contenidos. Se cierra con «✕», clic en el fondo o Esc (`closeM`).

### 1. Ficha de la asistencia (`openAT`)
- La abre: fila de la tabla «Asistencias»; nota de «Últimos movimientos» o de la «Bitácora»; asistencia de «Próximos ingresos»; etiqueta de fila del calendario; barra de la gráfica «Por asistencia»; fila de las ventanas 3 y 4.
- Título: «{id} · {equipo}». Subtítulo: «{vendor} · {ubicación} · {frente} {módulo}».
- Etiquetas de cabecera: etapa (con su color), nombre del semáforo (Rojo / Amarillo / Verde / Cerrada) y, si existe, el motivo del semáforo (`mot`).
- Secciones y campos (vacío = «—»):
  - **Contrato**: ODS · Contrato marco · Vigencia ODS · Responsable.
  - **Checklist antes de ingresar**: línea de 9 pasos con el nombre del ítem y su valor; el paso se marca hecho si es `Sí` o `N.A.`.
  - **Días, fecha límite y construcción**: Días contratados · Fecha requerida (ruta taladro) · Avance construcción (%).
  - **Equipo**: ODB (tracking) · Llegada a sitio · Estado del equipo.
  - **Calendario**: Días ejecutados · Programados pendientes · Próximo día · Último día · Informes diarios pendientes · Días pasados sin registrar · Marcas en el calendario (una etiqueta por código con su cantidad, p. ej. «E: 12», «P: 4»).
  - **Cierre**: Informe final · Acta de cierre · ¿Qué falta? (si está vacío: «✔ Nada pendiente»).
  - **Observaciones / próximo paso**: texto completo de `obs`, respetando saltos de línea.
  - **Bitácora (n)** (solo si tiene notas): fecha y texto de cada nota de esa asistencia.
- Campos resaltados: ODS, Días contratados, Fecha requerida, Días ejecutados, ¿Qué falta?

### 2. ODS de un año (`anioModal`)
- La abre: clic en una barra de «Valor de las ODS por año».
- Título: «ODS con vigencia que inicia en {año}». Subtítulo: «{n} ODS · inicial {…} · actual {…} · ejecutado estimado {…}».
- Tabla (de mayor a menor valor actual): Vendor · ODS (con el objeto del contrato debajo, 60 caracteres) · Vigencia («inicio → fin») · Estado · Valor inicial · Valor actual · Días ejec. / contr. ((`dant` + `dej`) / `dc`) · Ejecutado est. (monto y % del valor actual). Filas no clicables.

### 3. Días de un periodo (`perModal`, `calRows`)
- La abre: clic en una barra de la gráfica de días por semana/mes.
- Título: «Días de asistencia · semana del {d-mes}» o «Días de asistencia · {mes 'aa}». Subtítulo: «{n} día(s) en el calendario · clic en una fila para la ficha de la asistencia».
- Tabla, una fila por asistencia y categoría (orden: asistencia y luego categoría): Asistencia · Vendor · Ubicación · Estado del día (etiqueta de la categoría) · Días (cantidad) · Fechas (lista). Clic en la fila → ficha.

### 4. Días de una ODS (`odsModal`)
- La abre: clic en una barra de la gráfica «Por ODS» del panel de días.
- Título: «{vendor} · ODS {ods}». Subtítulo: «Contratados {dc} · ejecutados antes del control {dant} · en el control {dej} · programados {dpro} · {n} asistencia(s)».
- Misma tabla que la ventana 3, con los días de las asistencias filtradas de esa ODS. Si no hay días: «Esta ODS no tiene días marcados en el calendario.» y una lista de sus asistencias (ID · equipo · ubicación · etapa), clicables hacia la ficha.

---

## Comparación con el corte anterior

No tiene.

---

## Exportar y otros

- **Exportar**: No tiene (ni CSV, ni Excel, ni botón de imprimir).
- **Enlaces a otros tableros**: «Volver al tablero principal» (`../../index.html`), en el encabezado y como botón flotante.
- **Atajos de teclado**: Esc cierra la ventana.
- **Lo que se guarda en el navegador**: solo el modo día / noche (`tema.js`, `localStorage["cse.tema"]`, compartido con los demás tableros; botón sol/luna arriba). Filtros, pestaña y panel de días **no** se guardan.
- **Parámetros de URL**: `#rs | #as | #ca | #co | #bi` abre esa pestaña; `shot` en el `#` quita las animaciones.
- **Textos de ayuda relevantes**: los subtítulos de cada tarjeta citados arriba; la nota de la gráfica de valor por año sobre cómo se estima lo ejecutado; la leyenda del checklist y la del calendario.
- **Adaptación a pantalla**: rejillas a menos columnas en 1500, 1400, 1200 y 760 px.

---

## Reglas de cálculo

- **Etapas** (`ETAPAS`, orden y color): 0. Sin solicitud (gris) · 1. Solicitud enviada (azul) · 2. ODS creada · en trámites (violeta) · 3. Lista para ingresar (cian) · 4. En ejecución (amarillo) · 5. Ejecutada · falta cierre (naranja) · 6. Cerrada (lima). La etapa de cada asistencia viene en los datos; una etapa desconocida se trata como la 0 (`ei`).
- **Semáforo** (`SEM`): 2 = Rojo, 3 = Amarillo, 4 = Verde, 1 = Cerrada (gris). Significado según el texto del tablero: rojo «atender hoy», amarillo «esta semana», verde «al día». El valor y su motivo (`mot`) vienen en los datos.
- **Checklist**: un ítem cuenta como cumplido si vale `Sí` o `N.A.`. «Asistencia abierta» para el avance del checklist = etapa < 6.
- **Umbrales del avance del checklist**: ≥ 80 % lima, ≥ 40 % amarillo, < 40 % rojo.
- **Avance de construcción** (`cons`): se muestra en % redondeado; verde si ≥ 0,999, naranja si no.
- **Grupos de etapas**
  - Tabla de estatus: POR GESTIONAR = 0–1; EN TRÁMITE = 2–3; EJECUCIÓN Y CIERRE = 4–6.
  - Gráfica por vendor: Por gestionar = 0–1; En trámite = 2; Lista / en ejecución = 3–4; Ejecutada / cerrada = 5–6. (Los dos agrupamientos **no coinciden**: la etapa 3 está en grupos distintos.)
- **Frentes**: `Exteriores` y `Centauros`; este último se rotula «Estaciones» en filtros, tablas de estatus, gráfica por etapa y tabla de asistencias (en la tabla de contratos y en el subtítulo de la ficha aparece tal cual, «Centauros»).
- **Valor actual de un contrato** (`cval`): `v1`, o `v0` si no hay `v1`, o 0.
- **Ejecutado estimado** (`cejec`): valor actual × mín(1, (`dant` + `dej`) ÷ `dc`); 0 sin valor o sin `dc`.
- **Adiciones**: Σ valor actual − Σ `v0`. **Saldo estimado**: valor actual − ejecutado estimado.
- **Año de la ODS** (`yrOf`): año de `ini`; si falta, el `20XX` del número de ODS; si no, «Sin fecha».
- **Categoría de un día de calendario** (`dcat`): `P` con fecha < `HOY` → «Programado ya pasado sin registrar»; el resto, su código. En «Días de asistencia por mes» (Resumen) `X` se suma a Ejecutados y los `P` no se separan.
- **Semana** (`wk`): empieza el lunes.
- **Días usados de una asistencia** (gráfica «Por asistencia»): días del calendario sin contar cancelados ni reprogramados. **Contratados sin programar** = máx(0, `dias` − usados).
- **Saldo sin programar de una ODS** = máx(0, `dc` − `dant` − `dej` − `dpro`). (En la pestaña Contratos se usa en cambio el campo `saldo` de los datos.)
- **Próximos ingresos**: días `P` desde `HOY` hasta `HOY` + 21 días, ambos incluidos.
- **Movimientos recientes**: notas con fecha a ≤ 30 días de `HOY`.
- **Estados de vigencia reconocidos**: Vigente, Vence en ≤30 días, Vencida, Sin vigencia registrada (cualquier otro, como «Suspendida», no entra en las columnas ni en la dona).
- **Formatos**: fechas `d-mes-aa` (`fd`); números con 1 decimal como máximo y formato `es-CO` (`nf`); dinero abreviado `mm` («$1,2 mil M», «$350 M», «$123.456») y `S2` («$1,23 mil M», «$12,3 M»); vacío = «—».
- **Recortes de texto** (`cut`): ¿Qué falta? 95; notas de contrato 110; objeto del contrato 60; vendor/ubicación en etiquetas de gráficas 14–16.

### Lo que no se puede determinar del código
- Las reglas con que se asignan `etapa`, `sem`, `mot`, `falta` y el `est` de los contratos: llegan calculadas en `DATA`.
- Si los cuatro bloques inactivos (KPI, embudo, matriz de checklist, Gantt) se quitaron a propósito o deben volver: el código está, pero la página no tiene dónde mostrarlos.
