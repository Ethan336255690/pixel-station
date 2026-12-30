# 只收集程序和游戏文件。运行缓存、开发机的同步开关及玩家存档不随包分发。
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root '发布'
[IO.Directory]::CreateDirectory($out) | Out-Null
$marker = Join-Path $PSScriptRoot '工作区模式.txt'
$path = Join-Path $out '像素驿站-离线电脑版.zip'
$temp = Join-Path $out ([guid]::NewGuid().ToString('N') + '.tmp')
try {
    if (Test-Path -LiteralPath $marker) {
        $sync = Start-Process -FilePath "$root\像素驿站.exe" -ArgumentList '--sync' -WorkingDirectory $root -PassThru -Wait -WindowStyle Hidden -RedirectStandardError $temp
        if ($sync.ExitCode) { throw "请关闭大厅并检查各游戏的文件后重试。$(Get-Content -LiteralPath $temp -Raw)" }
        Remove-Item -LiteralPath $temp
    }
    $files = @(
        Get-Item -LiteralPath "$root\像素驿站.exe","$root\使用说明.txt"
        Get-ChildItem -LiteralPath "$root\内容","$root\开发" -Recurse -File
        Get-ChildItem -LiteralPath "$root\程序" -File
    )
    $zip = [IO.Compression.ZipFile]::Open($temp, 'Create', [Text.Encoding]::UTF8)
    try {
        $null = $zip.CreateEntry('像素驿站/存档/')
        foreach ($file in $files) {
            if ($file.FullName -eq $marker -or $file.Name -match '\.(tmp|bak|[a-f0-9]{32})$') { continue }
            $name = '像素驿站/' + $file.FullName.Substring($root.Length + 1).Replace('\','/')
            $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $name)
        }
    } finally {
        $zip.Dispose()
    }
    Move-Item -LiteralPath $temp -Destination $path -Force
    Write-Output $path
} finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp }
}
