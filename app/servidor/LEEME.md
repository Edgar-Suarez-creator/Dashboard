# Usuarios con rol y carga de datos: puesta en marcha

Los pasos van en orden. Ninguno se ha hecho todavía. Los hace el administrador, porque piden su clave.

## 1. Preparar la base
1. En Supabase, abra **SQL Editor**, pegue completo `usuarios_y_cargas.sql` y pulse **Run**. Supabase avisa que el código tiene operaciones «destructivas»: son los `drop` de las funciones que se vuelven a crear en el mismo paso. No borra usuarios, claves ni movimientos.
2. Al final sale una tabla. Todo debe decir **bien**, y cada usuario debe aparecer con su rol.
   - Si «Límite de 50 MB» dice REVISAR: **Storage › cargas › Edit bucket**, y ponga 50 MB.
   - Si sale un error en rojo, no quedó nada a medias. Copie el texto del error y no siga.
3. Abra el Schedule publicado, entre con su clave y registre un cambio de prueba. Debe funcionar igual que antes.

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

## 4. Crear a los encargados
En la página, **Usuarios › Nuevo**: rol «encargado», sus tableros y una clave de mínimo 10 caracteres. Entréguela en persona o por un medio privado.

## 5. Primera carga
Suba un archivo pequeño y siga su estado: `recibida` → `en_buzon` → `publicada` (o `rechazada`, con el motivo). Después pruebe con el más pesado (cerca de 45 MB): ese tamaño no se ha podido probar contra Supabase.

## Para tener en cuenta
- Si el computador está apagado, los archivos esperan en el depósito.
- Nunca se sobrescribe un archivo del buzón. Si ya hay otro distinto con el mismo nombre, el nuevo se guarda como «Nombre (2)».
- Después de 10 claves malas seguidas desde un mismo sitio, la base pide esperar. Recupera un intento cada 30 segundos.
- Registro: `%LOCALAPPDATA%\CargasDashboards\recibir_cargas.log`. No trae claves.
- Computador nuevo, u otro usuario de Windows: repita el paso 2. La clave anterior deja de servir.
- Volver atrás: quite la línea del paso 3. Lo de la base se deshace con el bloque que está al final de `usuarios_y_cargas.sql`; léalo antes.
- Pruebas: `python prueba_servidor.py` (no toca nada real).
