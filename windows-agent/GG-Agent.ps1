# GG-Grafic Windows Agent 2.9.2 - Windows PowerShell 5.1+
# Run as the current Windows user, not as administrator.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Windows.Forms
$base = Join-Path $env:LOCALAPPDATA 'GG-Grafic'
New-Item -ItemType Directory -Path $base -Force | Out-Null
$tokenPath = Join-Path $base 'agent-token.txt'
if (!(Test-Path -LiteralPath $tokenPath)) {
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  [IO.File]::WriteAllText($tokenPath, [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant())
}
$token = [IO.File]::ReadAllText($tokenPath).Trim()
if ($token -notmatch '^[a-f0-9]{64}$') { throw 'Chave local invalida. Consulte o README.' }
$allowedOrigins = @('http://localhost:5173','http://127.0.0.1:5173','http://localhost:4173','http://127.0.0.1:4173')
$originPath = Join-Path $base 'allowed-origins.txt'
if (Test-Path -LiteralPath $originPath) {
  $allowedOrigins += @(Get-Content -LiteralPath $originPath | ForEach-Object { $_.Trim() } | Where-Object { $_ -match '^https?://[A-Za-z0-9.-]+(:[0-9]+)?$' })
}
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://127.0.0.1:17828/')
$listener.Start()
Write-Host 'GG-Grafic: agente local ativo em 127.0.0.1:17828'
Write-Host 'Chave de pareamento (nao compartilhe):'
Write-Host $token
Write-Host 'Mantenha esta janela aberta. Ctrl+C para encerrar.'
function Get-Machine {
  $os = Get-CimInstance Win32_OperatingSystem
  $cpu = @(Get-CimInstance Win32_Processor | Select-Object Name,LoadPercentage,NumberOfLogicalProcessors)
  $disks = @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | Select-Object DeviceID,Size,FreeSpace)
  return @{ computer=$env:COMPUTERNAME; windows=$os.Caption; ramTotalMB=[math]::Round($os.TotalVisibleMemorySize/1024); ramFreeMB=[math]::Round($os.FreePhysicalMemory/1024); cpu=$cpu; disks=$disks }
}
function Get-PrinterInfo {
  $printers = @(Get-CimInstance Win32_Printer | Select-Object Name,DriverName,PortName,Default,WorkOffline,PrinterStatus)
  $jobs = @(Get-CimInstance Win32_PrintJob | Select-Object Name,JobId,JobStatus,TotalPages,PagesPrinted)
  return @{ printers=$printers; jobs=$jobs }
}
function Get-NetworkInfo {
  $adapters = @(Get-NetAdapter | Select-Object Name,Status,LinkSpeed,InterfaceDescription)
  $dns = @(Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.ServerAddresses.Count -gt 0 } | Select-Object InterfaceAlias,ServerAddresses)
  return @{ adapters=$adapters; dns=$dns }
}
function Get-TempCandidates {
  $root = Get-Item -LiteralPath ([IO.Path]::GetFullPath($env:TEMP)) -Force
  $local = [IO.Path]::GetFullPath($env:LOCALAPPDATA).TrimEnd('\') + '\'
  if (!$root.PSIsContainer -or !$root.FullName.StartsWith($local,[StringComparison]::OrdinalIgnoreCase) -or ($root.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Pasta temporaria fora da area permitida.' }
  # Only direct, ordinary files older than seven days; never descend into subfolders.
  return @(Get-ChildItem -LiteralPath $root.FullName -File -Force -ErrorAction Stop | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-7) -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) -and -not ($_.Attributes -band [IO.FileAttributes]::System) })
}

# Local catalog: unprivileged actions only. The caller sends identifiers, never scripts.
$repairCatalog = @{
  'printer-diagnosis' = @('powershell.exe -NoProfile -Command "$ErrorActionPreference=''Stop''; Get-CimInstance Win32_Printer | Format-Table Name,DriverName,PortName,WorkOffline -AutoSize; Get-Service Spooler"')
  'printer-settings' = @('start "" ms-settings:printers')
  'network-diagnosis' = @('ipconfig /all','powershell.exe -NoProfile -Command "Get-NetAdapter | Format-Table Name,Status,LinkSpeed; Get-DnsClientServerAddress -AddressFamily IPv4"')
  'windows-diagnosis' = @('powershell.exe -NoProfile -Command "$ErrorActionPreference=''Stop''; Get-CimInstance Win32_OperatingSystem | Select-Object Caption,FreePhysicalMemory,TotalVisibleMemorySize; Get-CimInstance Win32_Processor | Select-Object Name,LoadPercentage; Get-CimInstance Win32_LogicalDisk -Filter ''DriveType=3'' | Format-Table DeviceID,Size,FreeSpace"')
  'disk-cleanup' = @('start "" cleanmgr.exe')
  'print-queue' = @('powershell.exe -NoProfile -Command "$ErrorActionPreference=''Stop''; Get-CimInstance Win32_PrintJob | Format-Table Name,JobId,JobStatus,TotalPages,PagesPrinted; Get-Service Spooler"')
  'wifi-status' = @('netsh wlan show interfaces')
  'disk-health' = @('powershell.exe -NoProfile -Command "$ErrorActionPreference=''Stop''; Get-PhysicalDisk | Format-Table FriendlyName,HealthStatus,OperationalStatus,Size"')
  'windows-updates' = @('start "" ms-settings:windowsupdate')
  'network-settings' = @('start "" ms-settings:network-status')
  'startup-settings' = @('start "" ms-settings:startupapps')
}
function Open-Repair([string]$plan) {
  if ($plan -cnotmatch '^[a-z-]+(\+[a-z-]+){0,2}($response,$status,$payload) {
  $response.StatusCode = $status
  $response.ContentType = 'application/json; charset=utf-8'
  $response.Headers['Cache-Control'] = 'no-store'
  $response.Headers['X-Content-Type-Options'] = 'nosniff'
  $buf = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject $payload -Depth 8 -Compress))
  $response.ContentLength64 = $buf.Length
  $response.OutputStream.Write($buf,0,$buf.Length)
}
try {
 while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $req = $ctx.Request
  $res = $ctx.Response
  try {
   $origin = $req.Headers['Origin']
   if ($req.UserHostName -ne '127.0.0.1:17828' -or !$origin -or $allowedOrigins -cnotcontains $origin) {
    Send-Json $res 403 @{error='Origem nao autorizada.'}; continue
   }
   $res.Headers['Access-Control-Allow-Origin'] = $origin
   $res.Headers['Vary'] = 'Origin'
   $res.Headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type'
   $res.Headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
   $res.Headers['Access-Control-Allow-Private-Network'] = 'true'
   if ($req.HttpMethod -eq 'OPTIONS') { $res.StatusCode=204; continue }
   if ($req.Headers['Authorization'] -cne ('Bearer '+$token)) { Send-Json $res 401 @{error='Pareamento necessario.'}; continue }
   $path = $req.Url.AbsolutePath
   if ($req.HttpMethod -eq 'GET') {
    switch ($path) {
     '/health' { Send-Json $res 200 @{version='2.9.2';repairOpen=$true;computer=$env:COMPUTERNAME} }
     '/machine' { Send-Json $res 200 (Get-Machine) }
     '/printers' { Send-Json $res 200 (Get-PrinterInfo) }
     '/network' { Send-Json $res 200 (Get-NetworkInfo) }
     '/processes' { Send-Json $res 200 @{processes=@(Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 15 ProcessName,Id,CPU,WorkingSet64)} }
     '/temp-preview' { $files=@(Get-TempCandidates); Send-Json $res 200 @{count=$files.Count;bytes=[long](($files|Measure-Object Length -Sum).Sum)} }
     default { Send-Json $res 404 @{error='Operacao indisponivel.'} }
    }
   } elseif ($req.HttpMethod -eq 'POST' -and $path.StartsWith('/repair-open/') -and !$req.HasEntityBody) {
    $opened=Open-Repair ($path.Substring('/repair-open/'.Length))
    if (!$opened) { Send-Json $res 409 @{error='Abertura cancelada.'}; continue }
    Send-Json $res 200 @{opened=$true}
   } elseif ($req.HttpMethod -eq 'POST' -and $path -eq '/temp-clean' -and !$req.HasEntityBody) {
    $files=@(Get-TempCandidates)
    $confirm=[Windows.Forms.MessageBox]::Show("Excluir $($files.Count) arquivos temporarios do usuario, com mais de 7 dias? Pastas e arquivos em uso serao preservados quando bloqueados.",'GG-Grafic - Confirmar limpeza',[Windows.Forms.MessageBoxButtons]::YesNo,[Windows.Forms.MessageBoxIcon]::Warning)
    if ($confirm -ne [Windows.Forms.DialogResult]::Yes) { Send-Json $res 409 @{error='Limpeza cancelada.'}; continue }
    $removed=0;$skipped=0;$bytes=0
    foreach($file in $files) {
     try {
      $fresh=Get-Item -LiteralPath $file.FullName -Force
      if ($fresh.PSIsContainer -or ($fresh.Attributes -band [IO.FileAttributes]::ReparsePoint) -or ($fresh.Attributes -band [IO.FileAttributes]::System) -or $fresh.LastWriteTime -ge (Get-Date).AddDays(-7)) { $skipped++; continue }
      $length=$fresh.Length
      Remove-Item -LiteralPath $fresh.FullName -ErrorAction Stop
      $removed++;$bytes+=$length
     } catch { $skipped++ }
    }
    Send-Json $res 200 @{removed=$removed;skipped=$skipped;bytes=$bytes}
   } else { Send-Json $res 405 @{error='Operacao nao permitida.'} }
  } catch {
   try { Send-Json $res 500 @{error='Nao foi possivel concluir a operacao local.'} } catch {}
  } finally { $res.Close() }
 }
} finally { $listener.Stop(); $listener.Close() }
) { throw 'Plano invalido.' }
  $ids = @($plan -split '\+')
  if (@($ids | Select-Object -Unique).Count -ne $ids.Count) { throw 'Plano repetido.' }
  foreach ($id in $ids) { if (!$repairCatalog.ContainsKey($id)) { throw 'Rotina nao permitida.' } }
  $confirm=[Windows.Forms.MessageBox]::Show("Abrir no CMD as rotinas: $($ids -join ', ')? A janela mostrara os comandos e pedira confirmacao.",'GG-Grafic - Confirmar abertura',[Windows.Forms.MessageBoxButtons]::YesNo,[Windows.Forms.MessageBoxIcon]::Question)
  if ($confirm -ne [Windows.Forms.DialogResult]::Yes) { return $false }
  $dir = Join-Path $base 'repairs'
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
  $item=Get-Item -LiteralPath $dir -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Diretorio invalido.' }
  $file=Join-Path $dir ('GG-'+[Guid]::NewGuid().ToString('N')+'.bat')
  $commands=@()
  foreach ($id in $ids) { $commands+=@($repairCatalog[$id]) }
  $script=@('@echo off','setlocal EnableExtensions DisableDelayedExpansion','title GG-Grafic - Central de Manutencao','color 0B','echo ==========================================','echo   GG-GRAFIC - CENTRAL DE MANUTENCAO','echo ==========================================',('echo Rotina: '+($ids -join '+')),'choice /C SN /N /M "Continuar? [S/N] "','if errorlevel 3 goto failed','if errorlevel 2 goto cancelled','if not errorlevel 1 goto cancelled')
  for($i=0;$i -lt $commands.Count;$i++){ $script+=@('echo.',("echo [$($i+1)/$($commands.Count)] Executando etapa..."),$commands[$i],'if errorlevel 1 goto failed') }
  $script+=@('echo Rotina executada. Confira os resultados acima.','pause','exit /b 0',':failed','echo Falha detectada. Nenhum sucesso foi confirmado.','pause','exit /b 1',':cancelled','echo Operacao cancelada.','pause','exit /b 0')
  [IO.File]::WriteAllLines($file,[string[]]$script,[Text.Encoding]::ASCII)
  Start-Process -FilePath (Join-Path $env:SystemRoot 'System32\cmd.exe') -ArgumentList @('/d','/c',('""'+$file+'""')) -WorkingDirectory $dir -WindowStyle Normal
  return $true
}

function Send-Json($response,$status,$payload) {
  $response.StatusCode = $status
  $response.ContentType = 'application/json; charset=utf-8'
  $response.Headers['Cache-Control'] = 'no-store'
  $response.Headers['X-Content-Type-Options'] = 'nosniff'
  $buf = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject $payload -Depth 8 -Compress))
  $response.ContentLength64 = $buf.Length
  $response.OutputStream.Write($buf,0,$buf.Length)
}
try {
 while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $req = $ctx.Request
  $res = $ctx.Response
  try {
   $origin = $req.Headers['Origin']
   if ($req.UserHostName -ne '127.0.0.1:17828' -or !$origin -or $allowedOrigins -cnotcontains $origin) {
    Send-Json $res 403 @{error='Origem nao autorizada.'}; continue
   }
   $res.Headers['Access-Control-Allow-Origin'] = $origin
   $res.Headers['Vary'] = 'Origin'
   $res.Headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type'
   $res.Headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
   $res.Headers['Access-Control-Allow-Private-Network'] = 'true'
   if ($req.HttpMethod -eq 'OPTIONS') { $res.StatusCode=204; continue }
   if ($req.Headers['Authorization'] -cne ('Bearer '+$token)) { Send-Json $res 401 @{error='Pareamento necessario.'}; continue }
   $path = $req.Url.AbsolutePath
   if ($req.HttpMethod -eq 'GET') {
    switch ($path) {
     '/health' { Send-Json $res 200 @{version='2.9.2';repairOpen=$true;computer=$env:COMPUTERNAME} }
     '/machine' { Send-Json $res 200 (Get-Machine) }
     '/printers' { Send-Json $res 200 (Get-PrinterInfo) }
     '/network' { Send-Json $res 200 (Get-NetworkInfo) }
     '/processes' { Send-Json $res 200 @{processes=@(Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 15 ProcessName,Id,CPU,WorkingSet64)} }
     '/temp-preview' { $files=@(Get-TempCandidates); Send-Json $res 200 @{count=$files.Count;bytes=[long](($files|Measure-Object Length -Sum).Sum)} }
     default { Send-Json $res 404 @{error='Operacao indisponivel.'} }
    }
   } elseif ($req.HttpMethod -eq 'POST' -and $path -eq '/temp-clean' -and !$req.HasEntityBody) {
    $files=@(Get-TempCandidates)
    $confirm=[Windows.Forms.MessageBox]::Show("Excluir $($files.Count) arquivos temporarios do usuario, com mais de 7 dias? Pastas e arquivos em uso serao preservados quando bloqueados.",'GG-Grafic - Confirmar limpeza',[Windows.Forms.MessageBoxButtons]::YesNo,[Windows.Forms.MessageBoxIcon]::Warning)
    if ($confirm -ne [Windows.Forms.DialogResult]::Yes) { Send-Json $res 409 @{error='Limpeza cancelada.'}; continue }
    $removed=0;$skipped=0;$bytes=0
    foreach($file in $files) {
     try {
      $fresh=Get-Item -LiteralPath $file.FullName -Force
      if ($fresh.PSIsContainer -or ($fresh.Attributes -band [IO.FileAttributes]::ReparsePoint) -or ($fresh.Attributes -band [IO.FileAttributes]::System) -or $fresh.LastWriteTime -ge (Get-Date).AddDays(-7)) { $skipped++; continue }
      $length=$fresh.Length
      Remove-Item -LiteralPath $fresh.FullName -ErrorAction Stop
      $removed++;$bytes+=$length
     } catch { $skipped++ }
    }
    Send-Json $res 200 @{removed=$removed;skipped=$skipped;bytes=$bytes}
   } else { Send-Json $res 405 @{error='Operacao nao permitida.'} }
  } catch {
   try { Send-Json $res 500 @{error='Nao foi possivel concluir a operacao local.'} } catch {}
  } finally { $res.Close() }
 }
} finally { $listener.Stop(); $listener.Close() }
