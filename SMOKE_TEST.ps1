$ErrorActionPreference = "Stop"

$base = "http://localhost:3000"
$clientHeaders = @{
    "x-meditrail-client" = "1"
    "Origin" = $base
}

function ConvertTo-JsonBody {
    param([object]$Value)
    return $Value | ConvertTo-Json -Depth 10
}

function Test-Rejected {
    param(
        [string]$Name,
        [int]$Expected,
        [hashtable]$Request
    )

    try {
        Invoke-RestMethod @Request -ErrorAction Stop | Out-Null
        throw "$Name : expected HTTP $Expected but the request succeeded."
    } catch {
        $response = $_.Exception.Response
        $status = 0
        if ($null -ne $response -and $null -ne $response.StatusCode) {
            $status = [int]$response.StatusCode
        }
        if ($status -ne $Expected) {
            throw "$Name : expected HTTP $Expected, got $status. $($_.Exception.Message)"
        }
        Write-Host "PASS  $Name (HTTP $status)"
    }
}

$stamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$suffix = [guid]::NewGuid().ToString("N").Substring(0, 6)
$attackerEmail = "attacker$stamp$suffix@example.ng"
$targetEmail = "target$stamp$suffix@example.ng"
$spoofEmail = "spoof$stamp$suffix@example.ng"

# Public health check.
$health = Invoke-RestMethod -Uri "$base/api/health" -Method Get

# Real seeded sign-in. The session cookie is stored in $demoSession.
$login = Invoke-RestMethod `
    -Uri "$base/api/state" `
    -Method Post `
    -Headers $clientHeaders `
    -ContentType "application/json" `
    -Body (ConvertTo-JsonBody @{
        action = "loginUser"
        payload = @{ email = "david.demo@example.ng"; password = "demo1234" }
    }) `
    -SessionVariable demoSession

if (-not $login.state -or -not $login.state.currentUserId) {
    throw "Seeded sign-in did not return a state."
}

# Authorized reads using the session cookie.
$state = Invoke-RestMethod -Uri "$base/api/state" -Method Get -Headers $clientHeaders -WebSession $demoSession
$records = Invoke-RestMethod -Uri "$base/api/records" -Method Get -Headers $clientHeaders -WebSession $demoSession
$permissions = Invoke-RestMethod -Uri "$base/api/shares" -Method Get -Headers $clientHeaders -WebSession $demoSession
$audit = Invoke-RestMethod -Uri "$base/api/audit" -Method Get -Headers $clientHeaders -WebSession $demoSession

$first = $records.records | Select-Object -First 1
$verify = $null
$proof = $null
if ($null -ne $first) {
    $verify = Invoke-RestMethod `
        -Uri "$base/api/verify" `
        -Method Post `
        -Headers $clientHeaders `
        -ContentType "application/json" `
        -WebSession $demoSession `
        -Body (ConvertTo-JsonBody @{ recordId = $first.id; computedHash = $first.contentHash })
    $proof = Invoke-RestMethod `
        -Uri "$base/api/proof" `
        -Method Post `
        -Headers $clientHeaders `
        -ContentType "application/json" `
        -WebSession $demoSession `
        -Body (ConvertTo-JsonBody @{ recordId = $first.id })
}

# Self-registered accounts must not gain demo role-switch or admin powers.
$attacker = Invoke-RestMethod `
    -Uri "$base/api/state" `
    -Method Post `
    -Headers $clientHeaders `
    -ContentType "application/json" `
    -Body (ConvertTo-JsonBody @{
        action = "registerUser"
        payload = @{ name = "Security Attacker"; email = $attackerEmail; role = "patient"; password = "demo1234" }
    }) `
    -SessionVariable attackerSession

$target = Invoke-RestMethod `
    -Uri "$base/api/state" `
    -Method Post `
    -Headers $clientHeaders `
    -ContentType "application/json" `
    -Body (ConvertTo-JsonBody @{
        action = "registerUser"
        payload = @{ name = "Security Target"; email = $targetEmail; role = "patient"; password = "demo1234" }
    }) `
    -SessionVariable targetSession

# A provider account with a copied name must not inherit the real provider identity.
$spoof = Invoke-RestMethod `
    -Uri "$base/api/state" `
    -Method Post `
    -Headers $clientHeaders `
    -ContentType "application/json" `
    -Body (ConvertTo-JsonBody @{
        action = "registerUser"
        payload = @{ name = "HealthFirst Diagnostics"; email = $spoofEmail; role = "provider"; password = "demo1234" }
    }) `
    -SessionVariable spoofSession

Test-Rejected -Name "unauthenticated state read" -Expected 401 -Request @{
    Uri = "$base/api/state"; Method = "Get"; Headers = $clientHeaders
}

Test-Rejected -Name "missing client CSRF header" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = @{ Origin = $base }
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{ action = "logoutUser"; payload = @{} })
}

Test-Rejected -Name "cross-origin mutation" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = @{ "x-meditrail-client" = "1"; Origin = "http://evil.example" }
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{ action = "logoutUser"; payload = @{} })
}

Test-Rejected -Name "missing Origin header" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = @{ "x-meditrail-client" = "1" }
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{ action = "logoutUser"; payload = @{} })
}

Test-Rejected -Name "self-registered role escalation" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = $clientHeaders
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{ action = "switchRole"; payload = @{ role = "admin" } })
    WebSession = $attackerSession
}

Test-Rejected -Name "non-admin admin action" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = $clientHeaders
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{
        action = "updateUser"
        payload = @{ userId = $target.user.id; status = "Suspended" }
    })
    WebSession = $attackerSession
}

Test-Rejected -Name "provider name spoofing" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = $clientHeaders
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{
        action = "respondRequest"
        payload = @{ requestId = "req-2"; status = "Approved" }
    })
    WebSession = $spoofSession
}

$spoofRecords = Invoke-RestMethod -Uri "$base/api/records" -Method Get -Headers $clientHeaders -WebSession $spoofSession
if ($spoofRecords.records.Count -ne 0) {
    throw "Provider name spoofing exposed $($spoofRecords.records.Count) record(s)."
}
Write-Host "PASS  spoofed provider sees no patient records"

# Consent scopes are enforced per record, not per patient.
$providerLogin = Invoke-RestMethod `
    -Uri "$base/api/state" `
    -Method Post `
    -Headers $clientHeaders `
    -ContentType "application/json" `
    -Body (ConvertTo-JsonBody @{
        action = "loginUser"
        payload = @{ email = "amara.demo@example.ng"; password = "demo1234" }
    }) `
    -SessionVariable providerSession
$providerRecords = @((Invoke-RestMethod -Uri "$base/api/records" -Method Get -Headers $clientHeaders -WebSession $providerSession).records)
if ($providerRecords.Count -ne 1 -or $providerRecords[0].category -ne "Consultation") {
    throw "Provider consent scope leaked $($providerRecords.Count) record(s)."
}
Write-Host "PASS  provider sees only consultation-consented records"

$institutionLogin = Invoke-RestMethod `
    -Uri "$base/api/state" `
    -Method Post `
    -Headers $clientHeaders `
    -ContentType "application/json" `
    -Body (ConvertTo-JsonBody @{
        action = "loginUser"
        payload = @{ email = "ops.demo@healthfirst.ng"; password = "demo1234" }
    }) `
    -SessionVariable institutionSession
$institutionRecords = @((Invoke-RestMethod -Uri "$base/api/records" -Method Get -Headers $clientHeaders -WebSession $institutionSession).records)
if ($institutionRecords.Count -ne 2 -or @($institutionRecords | Where-Object { $_.category -ne "Laboratory" }).Count -ne 0) {
    throw "Institution consent scope leaked $($institutionRecords.Count) record(s)."
}
Write-Host "PASS  institution sees only laboratory-consented records"

# Demo role switching is allowed, but it must not inherit privileges.
$switch = Invoke-RestMethod `
    -Uri "$base/api/state" `
    -Method Post `
    -Headers $clientHeaders `
    -ContentType "application/json" `
    -WebSession $demoSession `
    -Body (ConvertTo-JsonBody @{ action = "switchRole"; payload = @{ role = "institution" } })

Test-Rejected -Name "switched demo role cannot use admin action" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = $clientHeaders
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{
        action = "updateUser"
        payload = @{ userId = $target.user.id; status = "Suspended" }
    })
    WebSession = $demoSession
}

Test-Rejected -Name "switched demo role cannot inherit provider identity" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = $clientHeaders
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{
        action = "respondRequest"
        payload = @{ requestId = "req-2"; status = "Approved" }
    })
    WebSession = $demoSession
}

Test-Rejected -Name "submission without consent" -Expected 403 -Request @{
    Uri = "$base/api/state"
    Method = "Post"
    Headers = $clientHeaders
    ContentType = "application/json"
    Body = (ConvertTo-JsonBody @{
        action = "createSubmission"
        payload = @{
            title = "Unauthorized demo submission"
            category = "Laboratory"
            recordDate = "2026-11-28"
            patientId = $target.user.id
            sourceLabel = "HealthFirst Diagnostics"
            contentHash = ("0" * 64)
        }
    })
    WebSession = $institutionSession
}

$logout = Invoke-RestMethod `
    -Uri "$base/api/state" `
    -Method Post `
    -Headers $clientHeaders `
    -ContentType "application/json" `
    -WebSession $demoSession `
    -Body (ConvertTo-JsonBody @{ action = "logoutUser"; payload = @{} })

Write-Host "App: $($health.app)"
Write-Host "Mode: $($health.label) (backend: $($health.backend))"
Write-Host "Signed in: $($login.user.email) as $($state.state.role)"
Write-Host "Records: $($records.records.Count)"
Write-Host "Permissions: $($permissions.permissions.Count)"
Write-Host "Audit events: $($audit.events.Count)"
if ($null -ne $verify) {
    Write-Host ("Verification: " + $verify.status + " -- " + $verify.message)
}
if ($null -ne $proof) {
    Write-Host ("Proof: " + $proof.reference)
}
Write-Host "Demo role switch: $($switch.message)"
Write-Host ("Registered: " + $attacker.user.email + ", " + $target.user.email + ", " + $spoof.user.email)
Write-Host ("Signed out: " + $logout.message)
Write-Host "Security smoke tests completed."
