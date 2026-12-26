@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 24 first. & pause & exit /b 1)
if not exist node_modules\@tesseract.js-data\eng (
  call npm.cmd ci --omit=dev
  if errorlevel 1 (pause & exit /b 1)
)
node server.js --open
pause
