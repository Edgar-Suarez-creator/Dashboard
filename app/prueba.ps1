# Prueba de tableros sin Node: abre app/prueba.html en Edge sin ventana y muestra el resultado.
# Necesita el servidor en la raíz del repositorio:  python -m http.server 8791 --bind 127.0.0.1
#
#   powershell -ExecutionPolicy Bypass -File app\prueba.ps1                 todos los tableros
#   powershell -ExecutionPolicy Bypass -File app\prueba.ps1 ruta,panorama   solo esos
#   powershell -ExecutionPolicy Bypass -File app\prueba.ps1 -Foto C:\ruta\foto.png -Url "nuevo.html?e=tab:al&tema=dark#ruta" [-Alto 2400]
#       guarda una imagen de esa pantalla (1440 px de ancho). `e=` fija pestañas internas; `tema=dark`, el modo oscuro.
param([string]$Claves = '', [string]$Foto = '', [string]$Url = 'nuevo.html', [int]$Alto = 2000, [int]$Ancho = 1440, [int]$Puerto = 8791)
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { Write-Output 'No se encontro Microsoft Edge'; exit 2 }
$perfil = Join-Path $env:TEMP ("edge_prueba_cse_" + [guid]::NewGuid().ToString('N').Substring(0, 8))
$base = "http://127.0.0.1:$Puerto"
try {
  if ($Foto) {
    if (Test-Path $Foto) { Remove-Item $Foto -Force }
    # Edge a veces escribe la imagen y no termina: se le espera y, con la imagen ya en disco, se cierra ese proceso.
    $p = Start-Process -FilePath $edge -PassThru -WindowStyle Hidden -ArgumentList @('--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', "--user-data-dir=`"$perfil`"", "--window-size=$Ancho,$Alto", '--virtual-time-budget=15000', "--screenshot=`"$Foto`"", "`"$base/$Url`"")
    for ($i = 0; $i -lt 180; $i++) { Start-Sleep -Milliseconds 500; if (Test-Path $Foto) { Start-Sleep -Seconds 2; break }; if ($p.HasExited -and $i -gt 20) { break } }
    if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
    if (Test-Path $Foto) { Write-Output "Imagen: $Foto" } else { Write-Output 'No se genero la imagen'; exit 1 }
  } else {
    # Edge a veces entrega la pagina antes de que termine la prueba (texto "Probando"): se repite hasta tres veces.
    for ($vez = 0; $vez -lt 3; $vez++) {
      $dom = & $edge --headless=new --disable-gpu --no-first-run --disable-extensions "--user-data-dir=$perfil" --virtual-time-budget=40000 --dump-dom "$base/app/prueba.html?clave=$Claves" 2>$null | Out-String
      if ($dom -match 'FIN . \d+ tableros') { break }
    }
    $m = [regex]::Match($dom, '(?s)<pre id="out">(.*?)</pre>')
    if (-not $m.Success) { Write-Output 'La prueba no devolvio resultado (esta el servidor encendido?)'; exit 2 }
    $t = [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value)
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    Write-Output $t
    if ($t -notmatch 'FIN . \d+ tableros . 0 avisos') { exit 1 }
  }
} finally { Start-Sleep -Milliseconds 300; Remove-Item $perfil -Recurse -Force -ErrorAction SilentlyContinue }
