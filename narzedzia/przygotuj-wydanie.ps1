$ErrorActionPreference = 'Stop'
$katalogProjektu = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$manifest = Get-Content -LiteralPath (Join-Path $katalogProjektu 'manifest.json') -Raw | ConvertFrom-Json
if ($manifest.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Wersja wydania musi mieć format X.Y.Z.' }
$pliki = @(
    'manifest.json', 'tlo.js', 'kontroler-panelu.js', 'panel.js', 'statusy.js', 'system-wizualny.css', 'panel.css',
    'slowniki-pesel-dane.js', 'slowniki-pesel.js', 'uczestnicy.js', 'zgloszenia.js', 'termin-formularz.js', 'szkolenia-dopasowania.js', 'szkolenia-zamkniete.js', 'dom.js', 'diagnostyka.js', 'dokumenty.js',
    'logo-crm.js', 'logo-crm.css',
    'motyw-crm.js', 'motyw-paleta.css', 'motyw-dark-emerald.css', 'motyw-panel.css',
    'opiekunowie-crm.js', 'opiekunowie-ustawienia.js', 'opiekunowie.css',
    'kalendarz.js', 'kalendarz-crm.js', 'kalendarz-ustawienia.js', 'kalendarz.css',
    'szablony-crm.js', 'wybor-klienta.js', 'wybor-klienta.css', 'wyroznienia.css',
    'sidepanel.html', 'sidepanel.js', 'sidepanel.css',
    'ustawienia.html', 'ustawienia.js', 'ustawienia.css',
    'program-generator.html', 'program-generator.js', 'program-generator.css', 'program-parser.js',
    'CHANGELOG.md', 'docs/v2/INSTRUKCJA_UZYTKOWNIKA.md', 'docs/v2/INSTALACJA.md', 'docs/v2/WYDANIE.md', 'docs/v2/DESIGN_SYSTEM.md', 'docs/v2/KALENDARZ_CRM.md', 'docs/v2/SZYBKI_WYBOR_OPIEKUNA.md'
)
$katalogWydan = Join-Path $katalogProjektu 'wydania'
$nazwa = 'Asystent-CRM-' + $manifest.version
$katalogWydania = Join-Path $katalogWydan $nazwa
$archiwum = Join-Path $katalogWydan ($nazwa + '.zip')
foreach ($cel in @($katalogWydania, $archiwum, ($archiwum + '.sha256'))) {
    if (Test-Path -LiteralPath $cel) { throw "Wydanie juz istnieje: $cel. Nie nadpisuj przekazanej paczki." }
}
Push-Location -LiteralPath $katalogProjektu
try {
    & node 'narzedzia/przygotuj-slowniki-pesel.cjs' sprawdz
    if ($LASTEXITCODE -ne 0) { throw 'Niepowodzenie walidacji słowników PESEL lub regresji. Wydanie przerwane.' }
} finally { Pop-Location }
$pliki += @('slowniki-pesel-dane.js', 'slowniki-pesel.js', 'slowniki-pesel-zrodla.json', 'docs/v2/SLOWNIKI_PESEL.md')
foreach ($plik in $pliki) {
    if (-not (Test-Path -LiteralPath (Join-Path $katalogProjektu $plik) -PathType Leaf)) { throw "Brak pliku: $plik" }
}
New-Item -ItemType Directory -Path $katalogWydania -Force | Out-Null
$sumy = foreach ($plik in $pliki) {
    $zrodlo = Join-Path $katalogProjektu $plik
    $cel = Join-Path $katalogWydania $plik
    New-Item -ItemType Directory -Path (Split-Path -Parent $cel) -Force | Out-Null
    Copy-Item -LiteralPath $zrodlo -Destination $cel
    $suma = (Get-FileHash -LiteralPath $zrodlo -Algorithm SHA256).Hash
    if ((Get-FileHash -LiteralPath $cel -Algorithm SHA256).Hash -ne $suma) { throw "Niezgodna kopia: $plik" }
    $suma.ToLowerInvariant() + '  ' + $plik
}
$sumy | Set-Content -LiteralPath (Join-Path $katalogWydania 'SUMY_SHA256.txt') -Encoding UTF8
Compress-Archive -LiteralPath $katalogWydania -DestinationPath $archiwum -CompressionLevel Optimal
$sumaArchiwum = (Get-FileHash -LiteralPath $archiwum -Algorithm SHA256).Hash.ToLowerInvariant()
($sumaArchiwum + '  ' + $nazwa + '.zip') | Set-Content -LiteralPath ($archiwum + '.sha256') -Encoding ASCII
Write-Output "Gotowa paczka: $archiwum"
Write-Output "SHA256: $sumaArchiwum"
