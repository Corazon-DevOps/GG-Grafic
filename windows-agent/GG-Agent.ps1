# GG-Grafic Windows Agent 2.8.0 - Windows PowerShell 5.1+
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
     '/health' { Send-Json $res 200 @{version='2.8.0';computer=$env:COMPUTERNAME} }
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
