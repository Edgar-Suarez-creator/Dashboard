# Pendientes del rediseño · ATIP CSE

Estado al 27 de diciembre de 2026, rama `rediseno-estetica`. Nada de esto está en `main` ni en la página de GitHub Pages; la rama se publica en Cloudflare.

**Qué es:** una app nueva (`nuevo.html` + carpeta `app/`) que rehace los tableros con el diseño de Orinoco SRM. Lee los datos de las páginas que la actualización automática ya publica; no toca `index.html` ni los tableros actuales.

**Cómo verla:** desde la raíz del repositorio, `python -m http.server 8791` y abrir `http://localhost:8791/nuevo.html`.

## 0. En qué quedó el 27 dic (noche)

**Publicado en Cloudflare desde esta rama** (`atip-cse.pages.dev`, con clave): los 16 tableros con pantallas limpias, filtros que mueven todo, gráficos para decidir y títulos técnicos; y el asistente que se mueve por la plataforma, pone filtros y responde sobre lo que está filtrado.

**Construido después: perfiles y claves**
- Cada persona entra con su usuario y su clave desde la primera pantalla: `functions/_middleware.js`. Prueba: `python app/prueba_entrada.py`.
- «Administración», solo para el administrador: usuarios, claves (con generador), perfiles y registro de actividad: `app/usuarios.js`. «Cambiar mi clave» es de todos. Prueba: `python app/prueba_sesion.py`.
- Los permisos están en `permite` y `MATRIZ` (`app/sesion.js`) y los impone la base (`app/servidor/usuarios_y_cargas.sql`). Si se cambia uno, se cambia el otro.
- **No funciona hasta que Edgar corra el SQL en Supabase** (`app/servidor/LEEME.md`, paso 1). Mientras tanto solo entra la cuenta de la página. El SQL se revisó con un programa, pero no se ha corrido en una base de verdad.

**Falta**
- [ ] De Edgar: correr el SQL, entrar con su usuario y crear a las personas (pasos en `app/servidor/LEEME.md`).
- [ ] De Edgar: activar la rutina que recoge los archivos y hacer una primera carga real.
- [ ] Datos al día: la actualización automática escribe en `main`; esta rama se quedó con los datos del 27 dic. Hay que unir `main` o automatizarlo.
- [ ] Decidir si se protege `run.py` contra nombres con fecha imposible: hoy uno solo, puesto en el buzón, detiene la actualización de todos los tableros.
- [ ] Asistente: 353 de 360 en el primer examen y 218 de 240 en el segundo. No entiende cualquier forma de preguntar; las que fallan son sobre todo cruces entre dos tableros.
- [ ] Datos que no cuadran entre fuentes: CASE-0566 en Panorama (1 pendiente contra 5 de 8 sin entregar), actividades de MTZ 08 (51 contra 189) y Schedule (45 en campo, 44 alojados, 3 habitaciones con cruce).

## 1. Estado de cada tablero

Los 16 tableros están construidos. La prueba (`app\prueba.ps1`, o `node app/prueba.mjs` donde haya Node) pinta cada pantalla con los datos reales y recorre pestañas, filtros y fichas: **16 tableros · 0 avisos**. Además se abrieron en pantalla todas las pestañas en claro y la primera de cada tablero en oscuro, a 1.280 px (portátil), y se corrigió lo que se veía mal. El 27 de diciembre se revisaron también a 813 px (ventana angosta) y a 390 px (teléfono): todas las pestañas y sus ventanas de detalle.

| Sección | Tablero | Módulo (`app/s/`) | Estado |
|---|---|---|---|
| Inicio | Inicio | `inicio.js` | Terminado y visto en pantalla |
| Ruta al arranque | Ruta al arranque | `ruta.js` | Terminado, repasado contra su inventario y visto en pantalla |
| Planeación | Taladros | `taladro.js` | Terminado y visto en pantalla |
| Planeación | Panorama 3 meses | `panorama.js` | Terminado, repasado contra su inventario y visto en pantalla |
| Planeación | Estaciones | `estaciones.js` | Terminado, repasado contra su inventario y visto en pantalla |
| Suministro | Tracking | `tracking.js` | Terminado y visto en pantalla |
| Suministro | Inventarios | `inventarios.js` | Terminado y visto en pantalla |
| Suministro | Preservación | `preservacion.js` | Terminado y visto en pantalla |
| Asistencias | Asistencias técnicas | `asistencias.js` | Terminado y visto en pantalla |
| Certificación | Dossieres · Exteriores | `dossieres.js` | Terminado y visto en pantalla |
| Certificación | Dossieres · Facilidades | `facilidades.js` | Terminado y visto en pantalla |
| Certificación | IDA | `ida.js` | Terminado y visto en pantalla |
| Certificación | QA | `qa.js` | Terminado y visto en pantalla |
| Garantías | Garantías | `garantias.js` | Terminado y visto en pantalla |
| Equipo | Organigrama | `organigrama.js` | Terminado y visto en pantalla |
| Equipo | Schedule | `schedule.js` (+ `schedule_modelo.js`, `schedule_base.js`, `schedule_excel.js`) | Construido y visto en pantalla **sin base y en simulación**. La lectura y la escritura contra la base real **no se han probado** (ver sección 2) |

«Visto en pantalla» quiere decir que se abrió y se revisó a la vista; no que alguien del equipo lo haya usado con su trabajo real.

## 2. Lo que falta

- [ ] **Schedule contra la base real.** Se probó solo con los datos incluidos en la página (`?sinbase=1`) y con escrituras simuladas en memoria (`?sim=1`). No se hizo ninguna petición a la base: ni lectura, ni validación de clave, ni escritura. El código de escritura se comparó línea por línea con el de la página actual (los 12 puntos que escriben mandan el mismo tipo, texto y datos; el borrado, igual), pero eso no reemplaza una prueba real. Antes de usarlo: abrirlo sin parámetros con alguien del equipo, comprobar que lee los movimientos, entrar con una clave personal y hacer **un** cambio de prueba acordado (y borrarlo como administrador).
- [x] **Descarga real de los CSV y de los dos Excel** (27 dic). Se guardaron y se abrieron los 21 CSV y los dos Excel de Schedule: columnas parejas, tildes bien, sin celdas rotas. El de vuelos se generó con cédulas y correos ficticios en memoria (105 viajes, igual que la pantalla). Se leyeron con un programa; no se abrieron en Excel.
- [x] **Pantalla angosta y teléfono** (27 dic). Ver «Pantalla angosta» en la sección 4. Se revisó con Edge a ese ancho; no en un teléfono de verdad.
- [ ] **Fuente Montserrat.** `nuevo.html` la pide a Google Fonts; si la red la bloquea, la app usa la fuente del sistema y sigue funcionando, pero se ve distinta. Para que no dependa de internet habría que guardar la fuente en el repositorio.
- [x] **Acciones propias en la prueba automática** (27 dic). `app/prueba_acciones.py` pulsa los botones de cada tablero y guarda las descargas: 16 tableros, 0 fallos. En Schedule no pulsa nada que edite, pida clave o borre.
- [ ] **Avisar del dato inconsistente en la BD de dossieres.** 11 HC1 (CERT-011513 y siguientes, CUMA0013) tienen módulo M4 con subproyecto ECU17049_05, y 1 AC1 (CERT-009697, CASE0610) módulo M3 con subproyecto ECU21212_05. La app usa el módulo del registro; las gráficas «por subproyecto» los cuentan como la página actual. Se corrige en la fuente.

Hecho el 27 dic: versión angosta y de teléfono; cifras comparadas con los tableros actuales (abajo); el rótulo de módulo de Dossieres toma el módulo del registro; los CSV de Facilidades llevan `_facilidades` en el nombre (salían con el mismo de Exteriores); una fecha que en el origen es un texto («Equipo no instalado», en una garantía) se muestra tal cual y no como «NaN undefined» y el de Tracking, la fecha de corte; `prueba.ps1` repite la prueba si Edge cierra antes de tiempo.

### Cifras frente a los tableros actuales (27 dic, mismos datos)

Coinciden en todo: Ruta, Taladros, Panorama, Tracking, Garantías, Facilidades, Inventarios y Schedule (con los datos incluidos en la página). Las diferencias son errores ya corregidos (el número es el del PDF de errores):

| Tablero | Actual | App nueva | Motivo |
|---|---|---|---|
| Inicio · actualizados hoy | 4 | 5 | Error 1. Los textos fijos de Organigrama (79 personas) y Schedule (84 personas, 6 hoteles) vienen de la portada actual; los tableros cuentan 83, y 87 y 8 |
| Estaciones · vigentes | 390 | 396 | Error 16 |
| Preservación · en bodega | 81 | 84 | Error 30: suma la bodega del aliado |
| Asistencias · vigencia de ODS | 24 | 27 | Error 32: faltaban 3 suspendidas |
| IDA · pozos | 54 | 66 | Error 42 |
| IDA · dos porcentajes por estación | 30,6 y 13,8 | 30,7 y 13,9 | Redondeo |
| QA · antigüedad de abiertas | 11/11/6/43/7 | 13/10/8/40/7 | Error 47: se cuenta a la fecha de corte |
| QA · ciclo de CR y DDR | 13,2 y 20,4 días | 13,3 y 20,5 días | El actual suma etapas ya redondeadas |
| Organigrama · por área | Estaciones 25, Exteriores 19, Transversal 13, Instrumentación 12 | 26, 22, 12 y 11 | Errores 52, 53 y 55. El total es 83 en los dos |

Hecho el 26 dic (noche): Schedule construido; Ruta, Panorama y Estaciones repasados contra su inventario; los 16 tableros vistos en pantalla; asistente probado con seis preguntas y su ventana de detalle; exportaciones CSV comprobadas; línea de tiempo común sin el margen de 8 px y con los rótulos de mes que no caben recortados a la inicial; eje de las curvas más fino (1.064 → tope 1.200); `num` con formateador en caché; contador de la barra de filtros con separador de miles; clases sin prefijo de Garantías (`.bit`) y de Estaciones corregidas; tablas que desbordaban (Facilidades HC1 y otras) ajustadas; nivel compacto para portátil.

## 3. Decisiones que le tocan a usted

Las tomé, o las tomó quien construyó cada tablero, para poder avanzar; cualquiera se cambia.

- [ ] **Bloques ocultos** (Tracking: 6 gráficas, tarjetas resumen, alertas; Asistencias: 8 cifras, embudo, matriz, Gantt; Schedule: cargar un Excel propio; portada: filtro por categoría). **No se reconstruyeron.**
- [ ] **Errores de los tableros actuales** (los 58 del PDF). Se **corrigen** al reconstruir: se hace lo que la función pretendía.
- [ ] **Filtros de un solo valor.** Los tableros actuales dejan marcar varios valores en una lista; aquí cada lista elige uno, como en Orinoco. Pasa en QA, Asistencias y Tracking (donde tampoco se pueden elegir varias ODB). Si hace falta la selección múltiple, se añade una vez en `app/tabla.js`.
- [ ] **Columnas unidas en las tablas** para que quepan sin desplazamiento lateral. Se buscan y se filtran, pero no se ordena por ellas: Garantías (ODB, tipo de material, grupo), QA (proyecto, ubicación), Asistencias (vendor, próximo día, semáforo), Tracking (especialidad, proveedor, módulo, subproyecto), Preservación (fabricante, área, especialidad, próxima rutina), Dossieres (subproyecto, fecha), Estaciones (avance con ejecutado y programado; pronóstico bajo el fin del plan). La alternativa es la tabla ancha con desplazamiento.
- [ ] **Verde en las insignias.** «Cerrada», «Ejecutada», «Terminado» y «Hoy» salen en verde: es el verde que trae Orinoco para lo que cumple, y lo usan nueve módulos. Si debe quedar solo negro, naranja y gris, se cambia en un lugar (`.ins.e-ELEGIBLE` en `app/estilo.css`).
- [ ] **Añadidos que no estaban en el inventario** (ver sección 4): en IDA, QA, Tracking, Taladros, Asistencias, Ruta, Panorama y Estaciones. ¿Se quedan o se quitan?
- [ ] **Schedule sin conexión no deja editar.** La página actual, sin conexión, aplica el cambio solo en ese computador; aquí se pide conexión para editar, para que no haya cambios que el resto no ve. ¿Se deja así?
- [ ] **El asistente a ancho de portátil se abre encima del tablero**, a la derecha, en vez de estrecharlo (a pantalla grande sigue al lado).
- [ ] **Cómo se publica.** La app es `nuevo.html`; `index.html` sigue siendo la portada actual, que la actualización automática reescribe. Falta decidir si la app la reemplaza y cómo. En el menú, Schedule todavía enlaza también la página actual como origen de datos.
- [ ] **El repositorio es público** y sus páginas llevan teléfonos, correos y turnos con hotel de personas. Sigue pendiente decidir si se restringe.

## 4. Qué cambió en cada tablero frente al actual

Según el informe de quien lo construyó, y comprobado a la vista en pantalla.

**Ruta al arranque** · Matriz por locación, Alertas cruzadas, Programación, Reglas y fuentes.
- La matriz cabe sin desplazamiento a 1.280 px; los textos de alerta se limpiaron; la línea de tiempo usa meses completos.
- Las reglas de bloqueo y las fuentes con su fecha quedaron en su propia pestaña.

**Panorama 3 meses** · Clústeres, Asistencias cercanas, Equipos que faltan.
- «Ver un detalle en todos» abre la comparación entre clústeres; la fila «Hitos» de la línea de tiempo quedó fija; la ventana de un clúster ya no se ensancha con su tabla.

**Estaciones** · Resumen, Línea de tiempo.
- Los filtros afectan a la vez cifras, listas, tabla y línea de tiempo. Con filtro, la línea de tiempo muestra lo que cumple y sus actividades madre en gris.
- «Ver cerradas antes de jul 2026» ya no deja huérfanas las actividades vigentes cuya madre estaba cerrada (vigentes: 390 → 396).
- «Mostrar hasta» (Aliados / Madres / Nivel 2 / Todo) marca el nivel activo; el zoom, el nivel y lo plegado se recuerdan en ese navegador.
- El radar muestra 6 filas por lista (el actual, hasta 40); el resto con «Ver las N», que lleva a la tabla ya filtrada.
- Añadidos: tabla de actividades con orden y páginas, ficha de aliado, pronóstico dibujado, interruptores «Vencen en 30 días» y «Solo último nivel».
- Sin comprobar: la insignia «Inicia el …» (hoy no hay casos en los datos).

**Schedule** · Hoy, Próximos días, Calendario, Habitaciones, Vuelos, Avisos y movimientos.
- La dirección y la clave publicable de la base no están en el código: se leen de la página publicada y quedan en memoria.
- Una sola función escribe (`enviar`, en `schedule_base.js`) y una sola borra (`borrarMovimientos`); las dos piden conexión, clave personal y, el borrado, ser administrador.
- Sin tiempo real: relee la base cada 60 segundos y después de cada cambio propio.
- Guarda sus preferencias con el prefijo `cse-sch.`; no toca las de la página actual (`schedATIP.*`). La clave personal queda guardada en el navegador, igual que en la página actual.
- `?sinbase=1` no hace ninguna petición a la base; `?sim=1` simula sesión y cambios en memoria (se pierden al recargar).
- Las claves se piden en una ventana de la página, no en un cuadro del navegador; las confirmaciones, igual. La ventana de clave se probó en pantalla sin base (abre, deja escribir, entrega el texto, no guarda nada).
- El calendario abre en 6 semanas alrededor de la fecha (hay «3 meses» y «Todo»); «Datos» arranca apagado.
- Los 16 códigos de turno no tienen 16 colores: se leen por grupo (negro en campo, naranja ingresa, rayado sale, gris remoto, claro descanso, borde naranja novedad). Los colores originales solo van en el Excel.
- Los filtros son de un solo valor, salvo «Personas», que fija varias.
- Las cédulas escritas a mano en Vuelos quedan solo en memoria y se pierden al cerrar la pestaña; los correos escritos a mano sí se guardan en el navegador.
- Los nombres se muestran como nombre propio; a la base se envían en mayúsculas, como en el actual.
- No se reconstruyó: cargar un Excel propio y «Volver a la versión incluida», «Cargar cambios (.json)» y la copia local sin conexión.
- Probado en simulación: cambio de turno de un día y de tres días. Los demás formularios (traslado, habitación nueva, renombrar hotel, asignar, quitar, persona nueva, movimiento de viaje, borrar movimientos) se revisaron leyendo el código contra el original, no enviándolos.
- Sin ejecutar: notificaciones y avisos programados a su hora; leer una solicitud anterior; Ctrl+clic y Mayús+clic en la selección de casillas.
- Detalles conocidos: el texto de DS, RS y S sobre el rayado se lee con esfuerzo; en Vuelos los nombres largos salen recortados con puntos suspensivos (en teléfono van completos, en dos líneas); queda en el código un estado inicial de prueba (`e=abre:…`) que solo actúa con `?sim=1` y se puede quitar.

**Garantías** · Resumen, Proveedores y equipos, Tiempo de cierre, Cambios del corte.
- «Tiempo medio de cierre» muestra las cerradas de la más lenta a la más rápida (en el actual dañaba la tabla).
- La escala de «Abiertas: días de espera» ya no monta sus rótulos.

**Inventarios** · Resumen, Sistemas y materiales, Evolución, Cambios del corte.
- El aviso de mes parcial solo sale si quedan 7 días o más del mes después del último corte; el actual lo muestra siempre. Regla nueva.
- El grupo «(sin dato)» ya filtra esos registros; este corte no trae campos vacíos, así que no se probó con datos reales.
- «Troncal / PAD» no se borra solo al cambiar Clasificación 1 desde la lista.

**IDA** · Resumen, Curvas semanales, Subactividades, Pozos.
- El número de pozos se cuenta (66); «Fecha RSPA» no se muestra mientras todas valgan 1970-01-01.
- El rango de fechas del título dice «S00 a S21 · 22 semanas»: los datos solo traen semanas.
- Sin color por disciplina: negro 70 % o más, gris 40 a 70 %, naranja menos de 40 %.
- Añadidos: ventana por disciplina, ventana por pozo, «% del programado» y CSV de pozos.

**QA** · Resumen, Aspectos relevantes, NCR / OBS / PNC, Dossier, Solicitudes técnicas.
- Donas y medidores pasaron a cifras con barra o a barras.
- «Antigüedad de abiertas» usa la fecha de corte; Solicitudes tiene filtro de estado; Dossier, un solo filtro de ejecutor.
- En NCR, la columna de días muestra días entre hallazgo y cierre o días abierto al corte: el campo original viene en 0 en las 171 filas.
- Añadidos: CSV, listas de los más antiguos y de los críticos con más atraso, gráficas por ubicación, saldo abierto por mes.

**Organigrama** · Organigrama, Por área, Lista.
- Los totales se cuentan de las tarjetas: Estaciones 26 (no 25), Exteriores 22 (no 19), Transversal 12 (no 13), porque cada coordinador cuenta en su área. Suman 83.
- La cédula no se muestra (quité el campo de la ficha).
- Las fotos se pintan como miniaturas hechas una vez, para no mover 5,7 MB en cada repintado.
- Corte 16 oct 2026 y generado 19 jun 2026 se contradicen en el origen; se muestra el corte.

**Asistencias técnicas** · Resumen, Asistencias, Calendario, Contratos, Bitácora.
- Los contratos «Suspendida» son categoría propia; la etapa 3 cae en el mismo grupo en la tabla y en la gráfica por vendor.
- «Centauros» aparece como «Estaciones» en todo el tablero.
- Los contadores de las pestañas van siempre filtrados.
- Añadidos: el mes de «Días por mes» abre su ventana; las barras y filas de ODS abren la ventana de la ODS.

**Tracking** · Resumen, Sin comprar, ODB, Cambios del corte.
- Las tablas B y D del actual son una sola tabla de ODB con selector Abiertas / Con líneas pendientes / Todas.
- «ODB por estado» ya no es ventana: lleva a la pestaña ODB con ese estado puesto.
- Cifras, barras y matriz filtran la pantalla en vez de abrir una lista.
- La dona pasó a barras por etapa.
- La ficha de línea muestra «Planeación precontractual».
- Añadido: interruptor «Llegada vencida».

**Preservación** · Resumen, Programación, Equipos, Rutinas, Riesgo, Cambios del corte.
- El botón de horizonte dice «Desde abr 26»; «Bodega aliado construcción» cuenta en «En bodega»; `OTR` aparece como «Otra rutina».
- Los dos CSV están en la cabecera.
- La tabla de cambios cuenta todo el anexo, con entregados (28 en riesgo alto); el Resumen los excluye por defecto (11). Igual que en el actual; puede confundir.

**Taladros** · RyC, Ruta de construcción, Comparación.
- Las cifras de RyC responden a los filtros (en el actual son fijas).
- El tipo de evento se lee en el alto de la barra y en la etiqueta, no en el color.
- «Taladro 4», sin datos, queda solo en la nota de la fuente.
- No se rehicieron las franjas semanales de fondo ni los botones de plegar por taladro (hay uno general). El arrastre con el ratón no se probó.
- Añadidos: interruptores «Perforan en 30 días» y «Terminaron después del plan»; ventana del clúster de construcción.

**Dossieres (Exteriores y Facilidades)** · HC1, AC1, Dossieres, Pendientes, Certificados, Comparativa, Cambios del corte. Un solo código (`dossieres.js`); `facilidades.js` trae sus diferencias.
- «Quitar filtros» quita todos; las matrices y «Avance por módulo» respetan todos los filtros; «Pendientes abiertos» lleva a Pendientes.
- Las dos gráficas de Comparativa quedaron como mini columnas dentro de las cinco cifras.
- Se perdieron el zoom por arrastre de las curvas S (hay selector «Todo / 24 meses») y la descarga de la curva como imagen.
- El fondo de las matrices usa una sola escala para toda la matriz, no una por columna.
- El estatus de dossier vacío o «EN PROCESO» cuenta como Pendiente en los dos tableros.

**Toda la app, a ancho de portátil (hasta 1.400 px).** Menú más estrecho, letra base un punto menor, tablas con celdas más apretadas y encabezados en dos renglones, y el asistente abierto encima. Así las tablas caben sin desplazamiento lateral a 1.280 px.

**Pantalla angosta (ventana de menos de unos 970 px, y teléfono).**
- Una tabla que no cabe se aprieta; si aun así no cabe, cada fila pasa a ser una ficha con el nombre de cada dato, y los encabezados quedan arriba como botones de orden.
- Las matrices (Dossieres, Facilidades, Tracking «Material por etapa», Asistencias «Estatus por frente y etapa», Garantías «Grupo y disciplina»), la ruta de taladros y la rejilla de una habitación conservan el desplazamiento lateral, con la primera columna fija donde aplica.
- En teléfono: menú en dos filas, filtros plegados al abrir, dos cifras por fila, y los rótulos de eje que se montarían se ocultan (el dato sigue al tocar).
- Una tarjeta que queda sola en su fila ocupa todo el ancho.

## 5. Lo que no se pudo sacar del código

- Las reglas de semáforos, riesgos y alertas de Ruta al Arranque, Panorama, Tracking, Preservación y Asistencias llegan ya calculadas en los datos. La app las muestra; no puede recalcularlas.
- Lo que validan las funciones del servidor del Schedule.

## 6. Dónde está cada cosa

- `app/GUIA.md`: contrato de un módulo, piezas disponibles, reglas de diseño y **cómo probar** (con y sin Node).
- `app/inventario/INVENTARIO.md`: lista completa de funciones de las 17 piezas; hay también un archivo por pieza.
- `app/inventario/Errores_tableros_ATIP_CSE.pdf`: los 58 errores de los tableros actuales.
- `app/secciones.js`: el menú y a qué página publicada corresponde cada tablero.
- `app/estilo.css`, `app/tabla.js`, `app/graficos.js`, `app/util.js`: copiados de Orinoco SRM; `app/comun.js`: lo que se añadió.
- `app/apilar.js`: lo que hace la app en pantalla angosta. `app/prueba_acciones.py`: la prueba de botones y descargas.
- `app/prueba.html` + `app/prueba.ps1`: la prueba de los 16 tableros con Edge sin ventana (para equipos sin Node) y las capturas de una pantalla. `app/prueba_ancho.js`: revisión de anchos desde la consola.

Defectos conocidos de las piezas comunes, sin corregir: `estilo.css` trae clases cortas sin prefijo (`.sig`, `.cab`, `.par`, `.cta`, `.der`) con las que un módulo puede chocar si usa el mismo nombre, y tres valores escritos a mano que vienen de Orinoco (`11px` en dos reglas y un color fijo en `.gg-t i.acento b`); `gantt()` no admite HTML propio en los textos; el armazón no guarda el estado propio de un tablero entre recargas (Estaciones y Schedule lo guardan por su cuenta).

Para seguir con un tablero:

```
powershell -ExecutionPolicy Bypass -File app\prueba.ps1 <clave>
```
