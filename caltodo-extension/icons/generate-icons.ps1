Add-Type -AssemblyName System.Drawing

$sizes = @(16, 48, 128)
$outputDir = "c:\Users\v_yjianchen\CodeBuddy\20260402173741\caltodo-extension\icons"

foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.TextRenderingHint = 'AntiAlias'

    # 背景色 - 紫色
    $bgColor = [System.Drawing.Color]::FromArgb(79, 70, 229)
    $g.Clear($bgColor)

    # 画圆角效果（填充四角为透明 - 简化版直接用纯色背景）
    # 画文字 CT
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $fontSize = [Math]::Max(6, $size * 0.35)
    $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $rect = New-Object System.Drawing.RectangleF(0, 0, $size, $size)
    $g.DrawString("CT", $font, $brush, $rect, $sf)

    $g.Dispose()
    $font.Dispose()
    $brush.Dispose()

    $outPath = Join-Path $outputDir "icon$size.png"
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()

    Write-Host "Created: $outPath"
}

Write-Host "All icons generated successfully!"
