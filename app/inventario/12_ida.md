# Informe Ejecutivo · Incorporación de Activos (IDA)

Archivo original: `IDA/Ejecutable/Informe_Ejecutivo_IDA_CSE.html` (título de la pestaña del navegador: «Informe Ejecutivo IDA · Caño Sur Este (CSE)»). La copia recortada y el original son idénticos (este tablero no tiene constantes grandes).
Es un informe estático: se pinta una sola vez al cargar, sin filtros ni interacción propia. El código no tiene funciones salvo `timeChart` y `stepChart`; el resto es código suelto del script principal, que se cita por su comentario de bloque (`/* KPIs */`, `/* 1. Radial */`, etc.).

## Datos

### Constante embebida `DATA` (escrita a mano dentro del script, líneas 164–1635 del archivo)

| Clave | Líneas | Contenido | Campos usados |
|---|---|---|---|
| `meta` | 165–178 | Datos generales | `subtitulo`, `fuente`, `filtro`, `corte`, `filas`, `pesos` (`CAR`, `CAT`, `RBI`, `RCM`). `titulo` existe pero no se usa (el título está fijo en el HTML). |
| `global` | 179–203 | Avance global por disciplina | `CAR`, `CAT`, `RBI`, `RCM`: cada uno `total`, `avance`, `pct`; `IDA.pct`. |
| `porEstacion` | 204–225 | 2 estaciones | `estacion`, `equipos`, `CAR`, `CAT`, `RBI`, `RCM`, `IDA` (porcentajes). `filas` no se usa. |
| `porProyecto` | 226–260 | 3 proyectos | `codigo`, `sistema`, `pozos`, `equipos`, `CAR`, `CAT`, `RBI`, `RCM`, `IDA`. |
| `porPozo` | 261–1054 | 66 pozos/subproyectos | `pozo`, `estacion`, `codigo`, `equipos`, `fecha`, `CAR`, `CAT`, `RBI`, `RCM`, `IDA`. |
| `subactividades` | 1055–1184 | Pasos por disciplina: `CAR` (9 pasos, desde línea 1056), `CAT` (6, línea 1094), `RBI` (8, línea 1120), `RCM` (7, línea 1154) | `paso`, `pct`. |
| `timelines` | 1185–1634 | Series semanales por disciplina, 22 semanas (`S00`–`S21`) cada una: `CAR` (línea 1186), `RBI` (1298), `RCM` (1410), `CAT` (1522) | `semana`, `ejecutado`, `programado` (en `CAT` el programado es `null` en todas las semanas). |

Valores que trae hoy:

- `meta`: subtítulo «Caño Sur Este — CSE-POZOS + CSE-FAC»; fuente «Cuadro Control Avances IDA Andina Oriente 260507.xlsb (hoja DATABASE)»; filtro «Columna E (ESTACION / FACILIDADES) = CSE-POZOS, CSE-FAC»; corte «2026-06-05 13:43»; filas 66; pesos CAR 0,28 · CAT 0,16 · RBI 0,28 · RCM 0,28.
- `global`: CAR total 2657 / avance 732,6 / 27,57 %; CAT 8850,5 / 1268,5 / 14,33 %; RBI 398,5 / 15,1 / 3,8 %; RCM 2258,5 / 437,2 / 19,36 %; IDA 16,49 %.
- `porEstacion`: CSE-POZOS (1253 equipos; CAR 30,65; CAT 21,0; RBI 5,75; RCM 19,66; IDA 19,06) y CSE-FAC (1404 equipos; CAR 24,82; CAT 6,16; RBI 2,07; RCM 19,08; IDA 13,85).
- `porProyecto`: ECU21212 «ECU21212 CAÑO SUR ESTE M4» (61 pozos, 2463 equipos; CAR 26,89; CAT 14,04; RBI 3,9; RCM 18,26; IDA 15,98); ECU17049 «ECU17049 CAÑO SUR ESTE M3» (3 pozos, 184 equipos; CAR 33,51; CAT 0; RBI 0; RCM 29,67; IDA 17,7); ECU24091 «ECU24091 CAÑO SUR ESTE M5» (2 pozos, 10 equipos; CAR 87,5; CAT 100; RBI 50; RCM 100; IDA 83,57).
- `porPozo`: 66 filas (20 de CSE-POZOS y 46 de CSE-FAC; 61 de ECU21212, 3 de ECU17049, 2 de ECU24091), ya ordenadas en los datos de mayor a menor IDA. `fecha` vale «1970-01-01» en las 66.
- `subactividades` (paso → % avance):
  - CAR: Revisión de ingeniería / Matriz de certificación 41,3 · Presentación de propuesta de jerarquización 41,3 · Validación de jerarquía 35,4 · Plantilla de creación M1 (UT + EQUIPO + CLASES) 36,7 · Asignación de EID 30,8 · Levantamiento información 13,2 · Plantilla de creación M2 (Caracterización tecnica) 13,0 · Actualización atributos en SAP 10,8 · Cargue de información del entregable 7,5.
  - CAT: Busqueda, idfentificacion  y validación de listado de repuestos 14,5 · Búsqueda Referencias en la maestra de ECP ( SAP) 14,5 · Diligenciamiento plantilla FACI y cargue a CRM. 14,5 · Respuesta de Catalogación ECOPETROL 13,2 · Diligenciamiento plantilla asociación de repuesto BOM 13,1 · Seguimiento al cargue  de repuestos en  SAP y entregable 13,1.
  - RBI (los 8 pasos en 3,8): Revisión y análisis de información de ingeniería y construcción · Definición de lazos de corrosión o segmentación de equipos y tuberías · Analisis RBI Equipos y tuberías · Elaboración Plantilla RBI PRDs y listado de repuestos · Elaboración de Presentación de Resultados y Taller RBI · Consolidados de Plantillas de de riesgo, planes, informe y presentació · Plantilla de formato de planes, HR, TE · Aprobación y cargue de Entregables en Repositorios + Civil.
  - RCM: Análisis de Ingenieria y Contexto Operativo 24,0 · Análisis de criticidad y riesgos 24,0 · Elaboración de Listado Repuestos, Planes de Mtto, RAM 19,4 · Taller RCM Validación Planes de Mtto 17,3 · Taller RCM Validación plantillas  Repuestos 17,3 · Consolidación Plantillas Planes de Mantenimiento y RAM 17,3 · Validación de formatos de cargue en SAP (C&R, IPMP) 14,6.
- `timelines` (S00 → S21):
  - CAR ejecutado: 0, 114, 239, 339, 464, 611, 745, 879, 1013, 1193, 1193, 1193, 1193, 1193, 1193, 1193, 1338, 1493, 1613, 1763, 1924, 2174. Programado: 0, 138.5, 218, 250, 301, 365, 439, 522, 647, 794, 913, 1012, 1120, 1234, 1349, 1460, 1567, 1688, 1800, 1946, 2094, 2289.
  - RBI ejecutado: de 0 a 159,75. Programado: de 0 a 343,35. (Valores con decimales largos; tomarlos del archivo.)
  - RCM ejecutado: de 0 a 1584,9. Programado: de 0 a 1945,65. (Tomarlos del archivo.)
  - CAT ejecutado: 0, 170, 390, 711, 1284, 1989, 2290, 2672, 2767, 3054, 3392, 3811, 4358, 4904, 5248, 5606, 5606, 5606, 5606, 5606, 5606, 5606. Programado: sin dato.

### Fuente y corte que muestra
Fuente: «Cuadro Control Avances IDA Andina Oriente 260507.xlsb (hoja DATABASE)». Corte: «2026-06-05 13:43».

### Datos de fuera
- Biblioteca de gráficas **ApexCharts**, cargada desde `https://cdn.jsdelivr.net/npm/apexcharts` (sin versión fija). Sin conexión, las gráficas no se dibujan.
- Script compartido `../../Tema/tema.js?v=2` (modo día/noche; guarda `cse.tema` en `localStorage`; ver «Exportar y otros»).
- No hay `fetch`, APIs ni `localStorage` propio. No usa tipografías externas.

## Encabezado

- Título fijo: «Informe Ejecutivo · Incorporación de Activos (IDA)».
- Botón-enlace «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo: «{meta.subtitulo} · {meta.fuente}».
- Recuadro de filtro (informativo, no es un control): «🔎 {meta.filtro} · {meta.filas} registros».
- «Corte: {meta.corte}».
- A la derecha, cifra grande «{global.IDA.pct con un decimal}%» y rótulo «Avance Final IDA».

## Filtros

No tiene. (El recuadro «🔎 …» del encabezado solo describe el filtro con que se generaron los datos.)

## Pestañas y vistas

No tiene. Es una sola página con seis secciones numeradas:
1. «📊 1 · Avance Global por Disciplina»
2. «🏭 2 · Avance por Estación (CSE-POZOS vs CSE-FAC)»
3. «🗂 3 · Avance por Proyecto (ECU)»
4. «📈 4 · Líneas de Tiempo · Ejecutado vs Programado (Caño Sur · ene–may 2026)» (texto fijo)
5. «🔍 5 · Detalle de Sub-actividades (identificación de cuellos de botella)»
6. «⛽ 6 · Avance por Pozo / Subproyecto»

## Cifras

Ninguna tiene clic.

- **Avance Final IDA** (encabezado): `global.IDA.pct` con un decimal y «%».
- Cuatro tarjetas (bloque `/* KPIs */`), valor = `global.{disciplina}.pct` con dos decimales y «%»:
  1. **Caracterización** — texto «{global.CAR.total} equipos · peso {pesos.CAR}».
  2. **Catalogación** — texto «{global.CAT.total} repuestos · peso {pesos.CAT}».
  3. **Mantenimiento RBI** — texto «{global.RBI.total} equipos · peso {pesos.RBI}».
  4. **Mantenimiento RCM** — texto «{global.RCM.total} equipos · peso {pesos.RCM}».
  Los totales van como entero con separador de miles (`fmtN`); el peso tal cual (0.28, 0.16).

## Gráficas

Todas con ApexCharts, con una configuración común (`APEX`): fondo transparente, barra de herramientas oculta, modo oscuro, tooltip oscuro. El código no desactiva ni personaliza las interacciones: tooltips, clic en la leyenda y demás comportamientos son los que la biblioteca trae por defecto (no se puede determinar más solo con el código del tablero). Ninguna gráfica filtra ni abre detalle.

1. **Nivel de Avance por Disciplina** (bloque `/* 1. Radial */`) — anillos radiales concéntricos, uno por disciplina: Caracterización, Catalogación, RBI, RCM, con `global.{disciplina}.pct`. Centro: rótulo «IDA» con `global.IDA.pct` (un decimal); valores con un decimal y «%». Leyenda abajo. Descripción: «Avance ponderado por cantidad de equipos / repuestos · filtro CSE-POZOS + CSE-FAC».
2. **Comparativo por Estación** (bloque `/* 2. Estación */`) — columnas agrupadas: eje X = estaciones (CSE-POZOS, CSE-FAC); cinco series por estación: Caracterización, Catalogación, RBI, RCM, IDA (valores redondeados a un decimal); eje Y de 0 a 100 con «%»; etiqueta de dato entera sobre cada columna; leyenda arriba a la derecha. Descripción: «% de avance de cada disciplina e IDA por estación».
3. **Caracterización (CAR)** — «Equipos acumulados» (`timeChart`, con programado).
4. **Catalogación (CAT)** — «Ítems/repuestos acumulados» (`timeChart`, sin programado).
5. **Mantenimiento · RBI** — «Equipos acumulados» (`timeChart`, con programado).
6. **Mantenimiento · RCM** — «Equipos acumulados» (`timeChart`, con programado).
   - Las cuatro son curvas de área suavizadas (curva S acumulada): eje X = semanas (`S00`…`S21`); serie «Ejecutado» (línea continua, con relleno degradado) y serie «Programado» (línea punteada) cuando aplica; sin etiquetas de dato ni marcadores; leyenda arriba a la derecha.
7. **Caracterización — Pasos**, 8. **Catalogación — Pasos**, 9. **RBI — Pasos**, 10. **RCM — Pasos** (`stepChart`) — barras horizontales: una barra por paso (en el orden de los datos) con su «% Avance» (un decimal); eje de 0 a 100 con «%»; etiqueta de dato entera con «%»; sin leyenda; alto de la gráfica = máximo entre 220 y 34 × número de pasos.

Colores por disciplina (`DISC_COLOR`, `C`): CAR #a78bfa, CAT #f7b955, RBI #ff6b6b, RCM #27d29c, IDA #46d3ff; en las curvas, Ejecutado #27d29c y Programado #6b779b.

## Tablas

Ninguna se puede ordenar, buscar ni paginar, y las filas no tienen clic.

1. **Detalle y Contribución al IDA** (bloque `/* 1. Tabla disciplina */`) — «Contribución = Peso × % Avance de cada disciplina». Una fila por disciplina (Caracterización, Catalogación, RBI, RCM). Columnas: Disciplina, Total (`total`), Avance (`avance`), % Av (`pct`, dos decimales, con color de semáforo), Peso, Contrib. (`peso × pct`, dos decimales, «%»). Pie: «IDA FINAL», «—», «—», `global.IDA.pct` (dos decimales), «1.00», `global.IDA.pct`.
2. **Resumen por Estación** (bloque `/* 2. Estación */`) — una fila por estación. Columnas: Estación, Equipos, CAR, CAT, RBI, RCM (un decimal, «%»), IDA (un decimal, con color de semáforo). Sin totales.
3. **Detalle por Proyecto / Sistema** (bloque `/* 3. Proyecto */`) — «Módulos de Caño Sur Este incluidos en el filtro». Una fila por proyecto. Columnas: Código ECU, Sistema, Pozos, Equipos, CAR, CAT, RBI, RCM (un decimal), IDA (un decimal, con semáforo), Avance IDA (barra de progreso). Sin totales.
4. **Ranking de Pozos por Avance IDA** (bloque `/* 6. Pozos */`) — descripción fija «54 pozos · ordenados de mayor a menor avance IDA». Pinta todas las filas de `porPozo` (66) en el orden en que vienen; el código no ordena. Dentro de un recuadro con desplazamiento vertical (alto máximo 520 px). Columnas: Pozo, Estación, ECU, Equipos, Fecha RSPA (`fecha` o «—»), CAR, CAT, RBI, RCM (enteros, «%»), IDA (un decimal, con semáforo), Avance (barra de progreso). Sin totales.

## Detalles y ventanas emergentes

No tiene.

## Comparación con el corte anterior

No tiene. (Lo único comparativo son las curvas «Ejecutado vs Programado» de la sección 4.)

## Exportar y otros

- No tiene exportación. Para imprimir hay una regla de estilo que conserva los colores de fondo (`@media print`); no hay botón de imprimir.
- Enlaces a otros tableros: «Volver al tablero principal» (`../../index.html`) en el encabezado y como botón flotante abajo a la derecha cuando el del encabezado sale de la pantalla.
- Atajos de teclado: no tiene.
- Guardado en el navegador: el tablero no guarda nada propio. El script compartido `tema.js` añade arriba un interruptor día/noche (☀/☾) y guarda la elección en `localStorage` con la clave `cse.tema` («dia»/«noche»); se sincroniza entre pestañas y se oculta al imprimir.
- Pie de página: «APPLUS+ Colombia · Aseguramiento Técnico Integral · Incorporación de Activos (IDA) · Fuente: {meta.fuente} · Corte {meta.corte}».

## Reglas de cálculo

- **Semáforo de avance** (`cls`): porcentaje ≥ 70 → bueno (verde); ≥ 40 → advertencia (ámbar); menor → malo (rojo). Se aplica al «% Av» de la tabla de disciplinas y al IDA de las tablas de estación, proyecto y pozo, y al color de las barras de progreso.
- **Barra de progreso**: ancho = `min(IDA, 100)` %.
- **Pesos del IDA** (`meta.pesos`): CAR 0,28 · CAT 0,16 · RBI 0,28 · RCM 0,28.
- **Contribución** = peso × % de avance de la disciplina (se calcula en la tabla). El **IDA final** no se calcula en el código: se toma de `global.IDA.pct`.
- Todos los porcentajes por estación, proyecto, pozo y paso vienen calculados en los datos.
- **Formatos**: `fmtN` = entero con separador de miles es-CO («—» si falta); decimales con punto (`toFixed`), no con coma.
- **Nombres de disciplina** (`DISC_NAME`): CAR → «Caracterización», CAT → «Catalogación», RBI → «RBI», RCM → «RCM».
- Observaciones del código: el texto «54 pozos» está fijo y no coincide con las 66 filas de los datos; «Fecha RSPA» muestra «1970-01-01» en todas las filas porque así viene el dato; el rango «ene–may 2026» del título de la sección 4 también está fijo.
