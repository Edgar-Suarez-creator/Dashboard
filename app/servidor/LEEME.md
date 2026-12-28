# Usuarios con rol y carga de datos: puesta en marcha

Los pasos van en orden. Ninguno se ha hecho todavía. Los hace el administrador, porque piden su clave.

## 1. Preparar la base
1. En Supabase, abra **SQL Editor**, pegue completo `usuarios_y_cargas.sql` y pulse **Run**. Supabase avisa que el código tiene operaciones «destructivas»: son los `drop` de las funciones que se vuelven a crear en el mismo paso. No borra usuarios, claves ni movimientos.
2. Al final sale una tabla. Todo debe decir **bien**, y cada usuario debe aparecer con su rol.
   - Si «Límite de 50 MB» dice REVISAR: **Storage › cargas › Edit bucket**, y ponga 50 MB.
   - Si sale un error en rojo, no quedó nada a medias. Copie el texto del error y no siga.
3. Abra el Schedule publicado, entre con su clave y registre un cambio de prueba. Debe funcionar igual que antes.
4. Abra la app nueva (Cloudflare) y entre con **su usuario y su clave del Schedule**. Debe ver su nombre arriba y «Administración» en el menú. Su usuario es el que aparece en la tabla del paso 2.

La cuenta de la página (`admin` con la clave guardada en Cloudflare) sigue sirviendo como acceso de emergencia. No es de nadie en particular: no la reparta. Cuando todos tengan su usuario, cambie esa clave en Cloudflare.

## 2. Dejar listo el computador que recoge los archivos
1. Copie `recibir_cargas.py` a `dashboard_pipeline`.
2. En una consola, dentro de esa carpeta:

   ```
   python recibir_cargas.py --crear-cuenta
   ```

   Pide su clave de administrador (no se ve al escribir y no se guarda). Crea la cuenta `rutina` con una clave al azar y la guarda cifrada: solo la puede leer su usuario de Windows en ese computador.
3. Compruebe, sin mover nada:

   ```
   python recibir_cargas.py --prueba
   ```

   Debe decir «nada pendiente».

## 3. Conectarlo con la actualización automática
En `dashboard_pipeline\tarea.cmd`, agregue esta línea **antes** de la que llama a `run.py`:

```
"%LOCALAPPDATA%\Microsoft\WindowsApps\python.exe" "%~dp0recibir_cargas.py" >> "%~dp0logs\tarea.txt" 2>&1
```

No hay que tocar el Programador de tareas ni `run.py`. Si la recogida falla, `run.py` corre igual y los archivos esperan a la siguiente corrida.

## 4. Crear a las personas
En la app, **Administración › Usuarios › Nuevo usuario**: nombre, usuario, perfil, fuentes que carga y clave. «Generar clave» propone una al azar; cópiela antes de guardar y entréguela en persona o por un medio privado. Después no se puede consultar, solo cambiar.

| Perfil | Qué puede hacer |
|---|---|
| Administrador | Todo: usuarios, claves y perfiles, registro de actividad, cargar todas las fuentes, modificar el Schedule y eliminar movimientos |
| Editor | Consultar todo, modificar el Schedule y cargar las fuentes que tenga asignadas. No elimina |
| Encargado | Consultar todo y cargar las fuentes que tenga asignadas |
| Consulta | Solo consultar y descargar |

- Si le cambia a alguien la clave o el perfil, o lo desactiva, sus sesiones abiertas se cierran en unos dos minutos.
- Cada persona puede cambiar su propia clave en el menú de su nombre.
- **Administración › Actividad** muestra los ingresos, los cambios de usuarios, las cargas y los movimientos del Schedule.
- Las personas no se borran, se desactivan: así el registro conserva quién hizo cada cosa.

## 5. Primera carga
Suba un archivo pequeño y siga su estado: `recibida` → `en_buzon` → `publicada` (o `rechazada`, con el motivo). Después pruebe con el más pesado (cerca de 45 MB): ese tamaño no se ha podido probar contra Supabase.

## Para tener en cuenta
- Si el computador está apagado, los archivos esperan en el depósito.
- Nunca se sobrescribe un archivo del buzón. Si ya hay otro distinto con el mismo nombre, el nuevo se guarda como «Nombre (2)».
- Después de 10 claves malas seguidas desde un mismo sitio, la base pide esperar. Recupera un intento cada 30 segundos. Quien entra por Cloudflare tiene antes otro freno: 8 fallos en 5 minutos. Para la base, todos los que entran por Cloudflare pueden contar como un mismo sitio; si se frena, la cuenta de la página sigue entrando.
- Registro: `%LOCALAPPDATA%\CargasDashboards\recibir_cargas.log`. No trae claves.
- Computador nuevo, u otro usuario de Windows: repita el paso 2. La clave anterior deja de servir.
- Volver atrás: quite la línea del paso 3. Lo de la base se deshace con el bloque que está al final de `usuarios_y_cargas.sql`; léalo antes.
- Pruebas: `python prueba_servidor.py` (no toca nada real).
