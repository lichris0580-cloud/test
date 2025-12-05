# 创建离线部署包
Write-Host "========================================"
Write-Host "  创建离线部署包"
Write-Host "========================================"
Write-Host ""

# 检查 dist 目录是否存在
if (-not (Test-Path "dist")) {
    Write-Host "[错误] 未找到 dist 目录，正在构建项目..."
    npm run build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[错误] 构建失败"
        exit 1
    }
}

Write-Host "[信息] 正在创建离线部署包..."
Write-Host ""

# 创建临时打包目录（使用标准日期格式）
$date = Get-Date -Format "yyyyMMdd"
$packageName = "document-editor-offline-$date"
$packageDir = $packageName

if (Test-Path $packageDir) {
    Write-Host "[信息] 删除旧的打包目录..."
    Remove-Item -Recurse -Force $packageDir
}

New-Item -ItemType Directory -Path $packageDir | Out-Null
New-Item -ItemType Directory -Path (Join-Path $packageDir "dist") | Out-Null

Write-Host "[信息] 复制文件..."
Copy-Item -Recurse -Force "dist\*" (Join-Path $packageDir "dist\")
Copy-Item "server.js" $packageDir -ErrorAction SilentlyContinue
Copy-Item "start-server.bat" $packageDir -ErrorAction SilentlyContinue
Copy-Item "start-server.sh" $packageDir -ErrorAction SilentlyContinue
Copy-Item "start-server-python.py" $packageDir -ErrorAction SilentlyContinue
Copy-Item "start-server-python.bat" $packageDir -ErrorAction SilentlyContinue
Copy-Item "离线部署说明.md" $packageDir -ErrorAction SilentlyContinue
Copy-Item "package-offline.json" (Join-Path $packageDir "package.json") -ErrorAction SilentlyContinue

Write-Host "[信息] 创建压缩包..."
$zipFile = "$packageName.zip"
if (Test-Path $zipFile) {
    Remove-Item -Force $zipFile
}

try {
    Compress-Archive -Path $packageDir -DestinationPath $zipFile -Force
    Write-Host "[成功] 离线部署包已创建: $zipFile"
    Write-Host ""
    Write-Host "[信息] 清理临时文件..."
    Remove-Item -Recurse -Force $packageDir
    Write-Host "[完成] 打包完成！"
}
catch {
    Write-Host "[警告] 压缩包创建失败，但文件已复制到目录: $packageDir"
}

Write-Host ""
