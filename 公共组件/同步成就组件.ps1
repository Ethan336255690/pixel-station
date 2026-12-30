# 仅在修改共用成就组件后运行，每款游戏可以单独复制和打包。
$ErrorActionPreference = 'Stop'
foreach ($folder in Get-ChildItem -LiteralPath (Split-Path -Parent $PSScriptRoot) -Directory) {
    $meta = Join-Path $folder.FullName 'game.json'
    if (!(Test-Path -LiteralPath $meta)) { continue }
    $files = (Get-Content -LiteralPath $meta -Encoding UTF8 -Raw | ConvertFrom-Json).webFiles
    foreach ($name in 'awards.js','awards.css') {
        if ($name -in $files) {
            Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $folder.FullName -Force
        }
    }
}
