@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Please install Node.js 24 first. & pause & exit /b 1)
if not exist node_modules\@tesseract.js-data\eng call npm.cmd ci --omit=dev
if exist .env goto ready
if defined SARVAM_API_KEY goto ready
  powershell.exe -NoProfile -Command "$secure=Read-Host 'Sarvam API key - hidden, for this session only' -AsSecureString; $env:SARVAM_API_KEY=[Net.NetworkCredential]::new('', $secure).Password; node server.js --open"
goto done
:ready
node --env-file-if-exists=.env server.js --open
:done
pause
