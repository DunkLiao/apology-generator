# ==========================================================================
# 🌸 道歉文產生器 - 本地開發伺服器啟動腳本 (server.ps1)
# 說明：利用 Windows 內建 .NET HttpListener 啟動免安裝、無依賴的靜態伺服器。
# ==========================================================================

$port = 8085
# 自動獲取本腳本所在的資料夾路徑作為網頁根目錄
$workspace = Split-Path -Parent $MyInvocation.MyCommand.Path
if ([string]::IsNullOrEmpty($workspace)) {
    $workspace = Get-Location
}

# 建立 HTTP 監聽器
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$port/")

try {
    $listener.Start()
    Write-Host "==========================================================================" -ForegroundColor SpringGreen
    Write-Host "🌸 道歉文產生器本地伺服器已成功啟動！" -ForegroundColor SpringGreen
    Write-Host "👉 預覽網址：http://127.0.0.1:$port/" -ForegroundColor Cyan
    Write-Host "==========================================================================" -ForegroundColor SpringGreen
    Write-Host "提示：請保持此視窗開啟以維持連線。按下 Ctrl + C 即可停止伺服器。" -ForegroundColor Yellow
    
    # 開啟預設瀏覽器訪問網頁
    Start-Process "http://127.0.0.1:$port/"
    
    # 循環處理 Request
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        # 解析路徑
        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq "/") {
            $urlPath = "/index.html"
        }
        
        $filePath = Join-Path $workspace $urlPath.Substring(1)
        
        if (Test-Path $filePath -PathType Leaf) {
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            
            # 設定正確的 Content-Type 標頭
            if ($filePath.EndsWith(".html")) {
                $response.ContentType = "text/html; charset=utf-8"
            } elseif ($filePath.EndsWith(".css")) {
                $response.ContentType = "text/css"
            } elseif ($filePath.EndsWith(".js")) {
                $response.ContentType = "application/javascript"
            } elseif ($filePath.EndsWith(".png")) {
                $response.ContentType = "image/png"
            } elseif ($filePath.EndsWith(".svg")) {
                $response.ContentType = "image/svg+xml"
            }
            
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            # 檔案不存在，返回 404
            $response.StatusCode = 404
            $errBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $response.ContentLength64 = $errBytes.Length
            $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
        }
        $response.Close()
    }
} catch {
    Write-Error $_
} finally {
    $listener.Close()
}
