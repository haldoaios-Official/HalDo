[CmdletBinding()]
param(
    [switch]$ValidateOnly
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$bridgeEntry = Join-Path $repoRoot 'tools\haldo-music-ai-bridge\server.mjs'
$secureApiKey = $null
$apiKeyPointer = [IntPtr]::Zero
$apiKey = $null
$originalAceStepApiUrl = $env:ACE_STEP_API_URL
$originalAceStepApiKey = $env:ACE_STEP_API_KEY
$originalBridgePort = $env:HALDO_MUSIC_BRIDGE_PORT
$exitCode = 0

function Test-RemoteAceStepApiAuthentication {
    param(
        [Parameter(Mandatory = $true)][string]$Origin,
        [Parameter(Mandatory = $true)][string]$ApiKey
    )

    $handler = $null
    $client = $null
    $unauthorizedResponse = $null
    $authorizedResponse = $null
    $request = $null

    try {
        if ([string]::IsNullOrWhiteSpace($ApiKey) -or $ApiKey -match '[\r\n]') {
            throw 'Der API-Schluessel fehlt oder enthaelt unzulaessige Zeilenumbrueche; er wurde nicht ausgegeben.'
        }
        Add-Type -AssemblyName System.Net.Http -ErrorAction Stop
        $handler = [System.Net.Http.HttpClientHandler]::new()
        # Never forward a bearer token through an HTTP redirect to another origin.
        $handler.AllowAutoRedirect = $false
        $client = [System.Net.Http.HttpClient]::new($handler)
        $handler = $null
        $client.Timeout = [TimeSpan]::FromSeconds(10)

        $probeUri = $Origin.TrimEnd('/') + '/v1/models'
        try {
            # The first request deliberately carries no credentials.
            $unauthorizedResponse = $client.GetAsync(
                $probeUri,
                [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead
            ).GetAwaiter().GetResult()
        }
        catch {
            throw 'Die Remote-ACE-Step-API konnte über HTTPS nicht sicher erreicht werden.'
        }

        $unauthorizedStatus = [int]$unauthorizedResponse.StatusCode
        $unauthorizedResponse.Dispose()
        $unauthorizedResponse = $null
        if ($unauthorizedStatus -ne 401 -and $unauthorizedStatus -ne 403) {
            throw 'Remote-ACE-Step erzwingt auf /v1/models keinen nachweisbaren API-Schlüsselschutz. Der Bridge-Start wurde blockiert.'
        }

        $request = [System.Net.Http.HttpRequestMessage]::new(
            [System.Net.Http.HttpMethod]::Get,
            $probeUri
        )
        try {
            $request.Headers.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $ApiKey)
        }
        catch {
            throw 'Der konfigurierte API-Schluessel konnte nicht sicher als Bearer-Header verwendet werden; der Schluessel wurde nicht ausgegeben.'
        }
        try {
            # Send the secret only after the endpoint proved that anonymous access is rejected.
            $authorizedResponse = $client.SendAsync(
                $request,
                [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead
            ).GetAwaiter().GetResult()
        }
        catch {
            throw 'Die authentifizierte Remote-ACE-Step-Prüfung ist fehlgeschlagen; der API-Schlüssel wurde nicht ausgegeben.'
        }

        $authorizedStatus = [int]$authorizedResponse.StatusCode
        if ($authorizedStatus -ne 200) {
            throw ('Remote-ACE-Step hat den API-Schlüssel bei /v1/models nicht akzeptiert (HTTP {0}); der Bridge-Start wurde blockiert.' -f $authorizedStatus)
        }
    }
    finally {
        if ($null -ne $unauthorizedResponse) { $unauthorizedResponse.Dispose() }
        if ($null -ne $authorizedResponse) { $authorizedResponse.Dispose() }
        if ($null -ne $request) { $request.Dispose() }
        if ($null -ne $client) { $client.Dispose() }
        if ($null -ne $handler) { $handler.Dispose() }
    }
}

try {
    if (-not (Test-Path -LiteralPath $bridgeEntry -PathType Leaf)) {
        throw 'HalDo Music AI Bridge wurde im Repository nicht gefunden.'
    }

    $endpoint = $env:ACE_STEP_API_URL
    if ([string]::IsNullOrWhiteSpace($endpoint)) {
        $endpoint = Read-Host 'HTTPS-Origin des entfernten ACE-Step-Servers (z. B. https://music-ai.example.net)'
    }

    $apiUri = $null
    if (-not [System.Uri]::TryCreate($endpoint.Trim(), [System.UriKind]::Absolute, [ref]$apiUri)) {
        throw 'Die ACE_STEP_API_URL ist keine gueltige absolute URL.'
    }
    if ($apiUri.Scheme -ne 'https') {
        throw 'Remote ACE-Step benoetigt HTTPS. Unverschluesseltes HTTP wird nicht akzeptiert.'
    }
    if ($apiUri.UserInfo -or $apiUri.AbsolutePath -ne '/' -or $apiUri.Query -or $apiUri.Fragment) {
        throw 'Bitte nur die HTTPS-Origin ohne Benutzername, Passwort, Pfad, Query oder Fragment angeben.'
    }

    # Keep the displayed endpoint and the port used by Node.js identical.
    # Node's bridge accepts ports 1024..65535; reject invalid input instead
    # of silently clamping it to a different listening port.
    $bridgePort = 8787
    $bridgePortText = $env:HALDO_MUSIC_BRIDGE_PORT
    if (-not [string]::IsNullOrWhiteSpace($bridgePortText)) {
        $parsedBridgePort = 0
        if (-not [int]::TryParse($bridgePortText.Trim(), [ref]$parsedBridgePort) -or
            $parsedBridgePort -lt 1024 -or $parsedBridgePort -gt 65535) {
            throw 'HALDO_MUSIC_BRIDGE_PORT muss eine ganze Zahl zwischen 1024 und 65535 sein.'
        }
        $bridgePort = $parsedBridgePort
    }

    $apiKey = $env:ACE_STEP_API_KEY
    if ([string]::IsNullOrWhiteSpace($apiKey)) {
        $apiKey = $env:ACESTEP_API_KEY
    }
    if ($ValidateOnly -and [string]::IsNullOrWhiteSpace($apiKey)) {
        throw 'Fuer die nicht-interaktive Vorpruefung muss ACE_STEP_API_KEY als Prozess-Umgebungsvariable gesetzt sein.'
    }

    $nodePath = $env:HALDO_NODE_EXE
    if ([string]::IsNullOrWhiteSpace($nodePath)) {
        $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($null -ne $nodeCommand) {
            $nodePath = $nodeCommand.Source
        }
    }
    if ([string]::IsNullOrWhiteSpace($nodePath) -or -not (Test-Path -LiteralPath $nodePath -PathType Leaf)) {
        throw 'Node.js wurde nicht gefunden. Setze HALDO_NODE_EXE auf eine gueltige node.exe-Datei.'
    }

    $nodeVersion = & $nodePath -p 'process.versions.node' 2>$null
    $nodeExitCode = $LASTEXITCODE
    if ($nodeExitCode -ne 0 -or [string]::IsNullOrWhiteSpace([string]$nodeVersion)) {
        throw 'Die angegebene Node.js-Datei konnte nicht gestartet werden.'
    }
    $nodeMajorText = ([string]$nodeVersion).Trim().Split('.')[0]
    $nodeMajor = 0
    if (-not [int]::TryParse($nodeMajorText, [ref]$nodeMajor) -or $nodeMajor -lt 22) {
        throw 'HalDo benoetigt Node.js 22 oder neuer.'
    }

    if ([string]::IsNullOrWhiteSpace($apiKey)) {
        $secureApiKey = Read-Host 'ACE-Step API-Schluessel (Eingabe bleibt verdeckt)' -AsSecureString
        if ($secureApiKey.Length -lt 1) {
            throw 'Der API-Schluessel darf nicht leer sein.'
        }
        $apiKeyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureApiKey)
        $apiKey = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($apiKeyPointer)
    }

    $origin = $apiUri.GetLeftPart([System.UriPartial]::Authority)
    if ($ValidateOnly) {
        Write-Output ('PASS: Remote-HTTPS-Origin, Node.js {0} und Bridge-Port {1} sind gueltig. Der API-Schluessel wurde nicht ausgegeben.' -f ([string]$nodeVersion).Trim(), $bridgePort)
    }
    else {
        Write-Host '[HalDo] Pruefe den API-Schluesselschutz des Remote-Servers ...'
        Test-RemoteAceStepApiAuthentication -Origin $origin -ApiKey $apiKey
        Write-Host '[HalDo] Remote-API weist anonyme Zugriffe ab und akzeptiert den Bearer-Schluessel.'

        $env:ACE_STEP_API_URL = $origin
        $env:ACE_STEP_API_KEY = $apiKey
        $env:HALDO_MUSIC_BRIDGE_PORT = [string]$bridgePort

        Write-Host ''
        Write-Host 'HalDo Music AI Bridge - Remote GPU'
        Write-Host ('ACE-Step HTTPS-Origin: {0}' -f $origin)
        Write-Host ('Bridge: http://127.0.0.1:{0}' -f $env:HALDO_MUSIC_BRIDGE_PORT)
        Write-Host 'Der API-Schluessel bleibt in der Prozessumgebung und wird nicht in Dateien oder Startargumente geschrieben.'
        Write-Host 'Dieses Fenster offen lassen, solange die Bridge benoetigt wird.'
        Write-Host ''

        & $nodePath $bridgeEntry
        $exitCode = $LASTEXITCODE
        if ($null -eq $exitCode) {
            $exitCode = 0
        }
    }
}
catch {
    [Console]::Error.WriteLine('[HalDo] ' + $_.Exception.Message)
    $exitCode = 1
}
finally {
    if ($apiKeyPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($apiKeyPointer)
    }
    if ($null -ne $secureApiKey) {
        $secureApiKey.Dispose()
    }
    $apiKey = $null
    if ([string]::IsNullOrWhiteSpace($originalAceStepApiUrl)) {
        Remove-Item Env:ACE_STEP_API_URL -ErrorAction SilentlyContinue
    }
    else {
        $env:ACE_STEP_API_URL = $originalAceStepApiUrl
    }
    if ([string]::IsNullOrWhiteSpace($originalAceStepApiKey)) {
        Remove-Item Env:ACE_STEP_API_KEY -ErrorAction SilentlyContinue
    }
    else {
        $env:ACE_STEP_API_KEY = $originalAceStepApiKey
    }
    if ([string]::IsNullOrWhiteSpace($originalBridgePort)) {
        Remove-Item Env:HALDO_MUSIC_BRIDGE_PORT -ErrorAction SilentlyContinue
    }
    else {
        $env:HALDO_MUSIC_BRIDGE_PORT = $originalBridgePort
    }
}

exit $exitCode
