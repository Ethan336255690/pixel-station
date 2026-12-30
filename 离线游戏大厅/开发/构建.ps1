$ErrorActionPreference = 'Stop'
$base = Split-Path -Parent $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$previousTemp = $env:TEMP
$previousTmp = $env:TMP
$env:TMP = $env:TEMP = $PSScriptRoot
Push-Location $base
try {
    & $compiler /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /nowarn:0649 `
        /win32icon:开发\station.ico /win32manifest:开发\desktop.manifest /out:像素驿站.exe `
        /reference:System.Windows.Forms.dll,System.Drawing.dll,System.Web.Extensions.dll `
        /reference:程序\Microsoft.Web.WebView2.Core.dll,程序\Microsoft.Web.WebView2.WinForms.dll `
        开发\Station.cs 开发\Library.cs 开发\Workspace.cs
    if ($LASTEXITCODE) { throw "编译失败 $LASTEXITCODE" }
} finally {
    Pop-Location
    $env:TEMP = $previousTemp
    $env:TMP = $previousTmp
}
