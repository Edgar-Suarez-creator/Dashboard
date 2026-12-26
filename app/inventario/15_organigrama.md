# Organigrama ATIP (Organigrama/Ejecutable/Dashboard_Organigrama.html)

Título de la página: «Organigrama ATIP · Caño Sur Este · 2026». Es una página estática: las personas están escritas como tarjetas en el HTML y el script solo filtra, cambia de vista y abre la ficha.

## Datos

- **No tiene constantes de datos en JavaScript.** Cada persona es un elemento HTML con atributos `data-*`; el script lee esos atributos.
- **Atributos de una tarjeta de persona** (los mismos en las tarjetas grandes `.card` y en las mini `.mcard`):

| Atributo | Contenido | ¿Lo usa el script? |
|---|---|---|
| `data-nombre` | Nombre completo en mayúsculas | Sí: búsqueda y ficha (nombre y texto alternativo de la foto) |
| `data-espec` | Especialidad (24 valores, p. ej. PLANEACION, CERTIFICACION, ELECTRICISTA, CONTROL, INSTRUMENTACION Y CONTROL, MECANICO ESTATICO, MECANICA ROTATIVA, MATERIALES, TRACKIN, PERFORACION, GARANTIAS, INCORPORACION DE ACTIVOS, LOGISTICO, HSE, CIVIL, KPI, COORDINADOR, los técnicos «… - T1A», y en Ecopetrol INTEGRADOR ATIP, LIDER ATIP, INTEGRADOR MATERIALES) | Sí: búsqueda y ficha |
| `data-cargo` | Cargo (INGENIERO, TECNICO, CERTIFICADOR, HSE, LOG, TEC EXP, y los cargos de Ecopetrol) | Sí: búsqueda y ficha |
| `data-area` | Área: ECOPETROL, ESTACIONES, EXTERIORES, MATERIALES, TRANSVERSAL o IDA | Sí: filtro por área, búsqueda, ficha y color |
| `data-extra-areas` | Lista separada por comas de otras áreas en las que también debe aparecer al filtrar (solo la tienen las 6 tarjetas de Ecopetrol) | Sí: filtro por área |
| `data-foto` | Imagen en línea (`data:`): foto JPEG en base64 o, si no hay foto, un SVG con las iniciales sobre un degradado del color del área | Sí: foto grande de la ficha |
| `data-cc` | Cédula (en Ecopetrol, el texto «ECP»; a veces «-») | **No** (solo se muestra en la tarjeta grande) |
| `data-ruta` | Ruta de viaje (p. ej. «Bog - Mor - Bog», «PG - Mor - Vll», «Remoto», «Ecopetrol», «-») | **No** (solo se muestra en la tarjeta grande) |
| `data-turno` | Turno: 1, 2, 3, 4, 1C, 2C, 1M, 2M, 3M o «-» | **No** (solo se muestra en la tarjeta grande) |

- Cada tarjeta lleva además `tabindex="0"`, `onclick="abrirModal(this)"` y `onkeydown` (Enter o barra espaciadora abren la ficha).
- **Volumen:** 160 tarjetas en total = 83 en la vista «Organigrama» (6 Ecopetrol + 4 coordinadores + 73 mini tarjetas) y 77 en la vista «Por área» (4 coordinadores + 73). Cada persona de APPLUS+ está escrita dos veces (una por vista).
- **Fuente y corte:** texto fijo. Encabezado: «corte 16 de octubre de 2026». Pie: «Generado 19-06-2026».
- **De fuera:** carga `../../Tema/tema.js?v=2` (modo día / noche, guarda `localStorage["cse.tema"]`) y la fuente Inter de Google Fonts. No hace `fetch` ni lee APIs.

## Encabezado

- Título «Organigrama ATIP · Caño Sur Este» y, a su lado, el enlace «⌂ Volver al tablero principal» (`../../index.html`).
- Subtítulo: «Equipo de comisionamiento ECP-CSE M4 · 77 APPLUS+ · 6 Ecopetrol · corte 16 de octubre de 2026».
- A la derecha: «83» con la etiqueta «Total integrantes» (texto fijo).
- Interruptor ☀ / ☾ de modo día / noche (lo inserta `Tema/tema.js`).
- Pie: «APPLUS+ · Apoyo Técnico Integral a Proyectos (ATIP) · Caño Sur Este · Generado 19-06-2026».

## Filtros

Los dos filtros se combinan (deben cumplirse ambos) y actúan sobre **las dos vistas a la vez** (función `aplicar`).

1. **Buscador** (`#search`)
   - Tipo: campo de texto. Texto de ayuda: «🔍 Buscar por nombre, cargo o especialidad...».
   - Valor inicial: vacío.
   - Cómo filtra: pasa a minúsculas lo escrito y busca la subcadena en `nombre + especialidad + cargo + área` de cada tarjeta. **No quita tildes** (hay que escribir igual que en el dato; los datos están casi todos sin tilde).
   - Se aplica en cada pulsación.
   - Cómo se limpia: borrando el texto (no hay botón ni tecla para limpiar).

2. **Área** (fichas en la barra)
   - Tipo: selección única entre 7 fichas: «Todos · 83», «Ecopetrol», «Estaciones», «Exteriores», «Materiales», «Transversal», «IDA» (función `filtrarArea`).
   - Opciones: fijas en el HTML (`data-a` = ALL, ECOPETROL, ESTACIONES, EXTERIORES, MATERIALES, TRANSVERSAL, IDA).
   - Valor inicial: «Todos · 83».
   - Cómo filtra: una tarjeta pasa si el área elegida es ALL, o es su `data-area`, o está en su `data-extra-areas`.
   - Cómo se limpia: pulsando «Todos · 83».

**A qué afectan:**
- Ocultan o muestran cada tarjeta (grandes y mini) de ambas vistas.
- En «Por área», una sección de área se oculta si no le queda ninguna tarjeta visible.
- En «Organigrama», un cuadro de equipo se oculta si no le queda ninguna mini tarjeta visible.
- **No cambian** las cifras, ni los contadores de cada cuadro o sección, ni el texto «Todos · 83». No hay mensaje de «sin resultados» (existe un estilo `.empty` que no se usa).
- Los títulos fijos («Cliente · Ecopetrol S.A.», «Equipo de liderazgo Ecopetrol», «Equipo Coordinación ATIP», «Equipos por especialidad», «Coordinación APPLUS+») y la caja del integrador APPLUS+ no se ocultan nunca.

## Pestañas y vistas

Selector de dos botones (función `setView`); al cambiar vuelve a aplicar los filtros:

### «Organigrama» (vista jerárquica, la inicial)

De arriba abajo:

1. **«Cliente · Ecopetrol S.A.»**
   - Una tarjeta grande centrada con la marca «INTEGRADOR ATIP» (jefe).
   - Rótulo «Equipo de liderazgo Ecopetrol» y una fila de tarjetas grandes con la marca «ECOPETROL» (3 líderes ATIP en una fila y, debajo, 1 líder ATIP y 1 integrador de materiales): 6 personas en total.
   - Estas tarjetas muestran: foto, nombre, especialidad · área, «CC ECP», abreviatura del cargo (JEFE, LÍDE, INT), «T -» y la ruta «Ecopetrol».
2. **Caja del integrador APPLUS+** (solo texto, sin persona): «APPLUS+ · ATIP CAÑO SUR ESTE» / «INTEGRADOR ATIP · EQUIPO DE PROFESIONALES INTEGRALES».
3. **«Equipo Coordinación ATIP»:** 4 tarjetas de coordinador que solo muestran foto, nombre y «COORDINADOR · ‹área›» (sin cédula, cargo, turno ni ruta, y sin marca adicional).
4. **«Equipos por especialidad»:** 16 cuadros de equipo en 5 filas. Cada cuadro tiene nombre, un contador (texto fijo) y una lista de mini tarjetas (foto pequeña, nombre con mayúscula inicial, especialidad).

| Fila | Cuadro (nombre visible) | Contador | Especialidades que agrupa |
|---|---|---|---|
| 1 | EQUIPO PLANEACIÓN | 3 | PLANEACION |
| 1 | EQUIPO CERTIFICACIÓN | 5 | CERTIFICACION |
| 2 | EQUIPO MATERIALES | 10 | MATERIALES, PERFORACION, TRACKIN, GARANTIAS |
| 2 | EQUIPO INCORPORACIÓN DE ACTIVOS | 7 | INCORPORACION DE ACTIVOS |
| 3 | EQUIPO LOGÍSTICA | 2 | LOGISTICO |
| 3 | EQUIPO HSE | 2 | HSE |
| 4 | EQUIPO CIVIL | 2 | CIVIL |
| 4 | EQUIPO ELÉCTRICO | 9 | ELECTRICISTA |
| 4 | EQUIPO INSTRUMENTACIÓN Y CONTROL | 12 | CONTROL, INSTRUMENTACION Y CONTROL |
| 4 | EQUIPO MEC. ESTÁTICA | 5 | MECANICO ESTATICO |
| 4 | EQUIPO MEC. ROTATIVA | 3 | MECANICA ROTATIVA |
| 5 | EQUIPO SEGUIMIENTO KPI | 1 | KPI |
| 5 | TÉCNICOS ELÉCTRICOS | 4 | TECNICO ELECTRICISTA - T1A |
| 5 | TÉCNICOS INSTRUMENTACIÓN & CONTROL | 4 | INSTRUMENTACION Y CONTROL - T1A |
| 5 | TÉCNICOS ESTÁTICOS | 2 | TECNICO MECANICA ESTATICA - T1A |
| 5 | TÉCNICOS ROTATIVOS | 3 | TECNICO MECANICA ROTATIVA - T1A |

Las filas 1 a 3 tienen 2 cuadros; las filas 4 y 5 tienen 5. Un cuadro mezcla personas de varias áreas (cada mini tarjeta conserva su `data-area`, que es lo que usa el filtro por área).

### «Por área» (vista plana)

1. **«Coordinación APPLUS+»:** las 4 tarjetas grandes de coordinador, con la marca «COORDINADOR».
2. **Cinco secciones**, cada una con su nombre y un contador (texto fijo): «ESTACIONES · 25 personas», «EXTERIORES · 19 personas», «MATERIALES · 10 personas», «TRANSVERSAL · 13 personas», «IDA · 7 personas». Dentro, una rejilla de tarjetas grandes.
3. **Ecopetrol no aparece en esta vista** (no hay sección ni tarjetas de Ecopetrol; con la ficha «Ecopetrol» elegida la vista queda sin tarjetas).

**Tarjeta grande** (vista «Por área» y bloque Ecopetrol): foto circular; nombre; especialidad · área; tres etiquetas: «CC ‹cédula›», abreviatura del cargo (ING, TÉC, CERT, HSE, LOG, INT, JEFE, LÍDE) y «T ‹turno›» (con color según el turno); y la ruta en cursiva.

### Modo día / noche

Interruptor común del sitio (`Tema/tema.js`), ver `01_portada.md`.

## Cifras

Todas son **texto fijo** del HTML (no se calculan ni cambian con los filtros) y ninguna responde al clic.

| Nombre visible | Valor | Texto secundario |
|---|---|---|
| «Total integrantes» | 83 | – |
| «Ecopetrol» | 6 | «cliente / interventoría» |
| «Estaciones» | 25 | «facilidades / planta» |
| «Exteriores» | 19 | «redes / locaciones» |
| «Materiales» | 10 | «control de materiales» |
| «Transversal» | 13 | «planeación / HSE / KPI» |
| «IDA» | 7 | «integridad de activos» |

También son texto fijo: «Todos · 83» (ficha de área), el contador de cada cuadro de equipo, «N personas» de cada sección y «77 APPLUS+ · 6 Ecopetrol» del subtítulo.

## Gráficas

No tiene (el organigrama es una composición de tarjetas con líneas decorativas, no una gráfica calculada).

## Tablas

No tiene.

## Detalles y ventanas emergentes

**Ficha de persona** (`abrirModal`):

- La abre: clic en cualquier tarjeta de persona (grande o mini, en las dos vistas), o Enter / barra espaciadora con la tarjeta enfocada.
- Muestra:
  - Franja superior con el color del área y botón «×».
  - Foto grande circular (la misma imagen de `data-foto`).
  - Nombre.
  - Línea «‹especialidad› · ‹cargo›».
  - Etiqueta con el área.
  - Tres campos: «Cargo», «Especialidad» y «Área de trabajo» (muestran «—» si el dato está vacío).
  - Ayuda: «Pulsa ESC, haz clic fuera del recuadro o en × para cerrar.»
- **No muestra** cédula, turno ni ruta, aunque la tarjeta los tiene (hay estilos preparados para un campo de turno que no se usa).
- Se cierra (`cerrarModal`) con «×», con clic en el fondo o con `Esc`. Mientras está abierta se bloquea el desplazamiento de la página.

## Formularios y escritura

No tiene (solo el buscador, que no envía nada).

## Exportar y otros

- Exportar / imprimir: no tiene.
- Enlaces: «Volver al tablero principal» junto al título y un botón flotante «⌂ Volver al tablero principal» abajo a la derecha, que aparece cuando el enlace del título deja de verse al desplazarse (con `IntersectionObserver`; si el navegador no lo tiene, aparece al bajar más de 220 px). Ambos van a `../../index.html`.
- Teclado: `Esc` cierra la ficha; Enter y barra espaciadora abren la ficha de la tarjeta enfocada (todas las tarjetas son enfocables con Tab).
- Guardado en el navegador: solo `cse.tema` (modo día / noche).

## Reglas de cálculo

- **Filtro combinado** (`aplicar`): visible = (área elegida es ALL **o** igual a `data-area` **o** incluida en `data-extra-areas`) **y** (búsqueda vacía **o** contenida en «nombre especialidad cargo área» en minúsculas).
- **Áreas adicionales de las tarjetas de Ecopetrol** (hacen que aparezcan al filtrar por esas áreas en la vista «Organigrama»): el integrador ATIP en ESTACIONES, MATERIALES, TRANSVERSAL, IDA y EXTERIORES; dos líderes en ESTACIONES, TRANSVERSAL, IDA; otros dos líderes en EXTERIORES, TRANSVERSAL, IDA; el integrador de materiales en MATERIALES. (Son las 6 tarjetas de Ecopetrol.)
- **Visibilidad de contenedores:** sección de área visible si tiene alguna `.card` visible; cuadro de equipo visible si tiene alguna `.mcard` visible.
- **Color por área** (tarjeta, foto, ficha): ESTACIONES azul claro, EXTERIORES violeta, MATERIALES naranja, TRANSVERSAL verde, IDA ámbar, ECOPETROL dorado.
- **Color de la etiqueta de turno:** clases `t-1`, `t-2`, `t-3`, `t-4`, `t-1C`, `t-2C`, `t-1M`, `t-2M`, `t-3M`; «T -» (clase `t-x`) sin color propio.
- **Foto de reserva:** quien no tiene foto lleva un SVG con sus iniciales sobre el degradado de su área (15 de las 160 tarjetas del archivo original).

### Dudas (los números fijos no coinciden con las tarjetas que hay)

- Las cifras por área suman 80 (6 + 25 + 19 + 10 + 13 + 7), no 83; la diferencia parece ser que los 4 coordinadores no se cuentan igual en todas las áreas.
- La sección «TRANSVERSAL» dice «13 personas» y contiene 12 tarjetas.
- El cuadro «EQUIPO INSTRUMENTACIÓN Y CONTROL» dice 12 y contiene 11 mini tarjetas (los 16 contadores suman 74 y hay 73 mini tarjetas).
- El encabezado dice «corte 16 de octubre de 2026» y el pie «Generado 19-06-2026».
- No se puede saber por el código si la ausencia de Ecopetrol en la vista «Por área» es intencional.
