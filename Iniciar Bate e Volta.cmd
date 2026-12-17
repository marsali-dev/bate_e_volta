@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Instale o Node.js para iniciar o Bate e Volta.
  pause
  exit /b 1
)
node -e "fetch('http://127.0.0.1:4173/').then(r=>r.text()).then(t=>process.exit(t.includes('Bate e Volta')?0:1)).catch(()=>process.exit(1))" >nul 2>&1
if not errorlevel 1 (
  start "" "http://127.0.0.1:4173/"
  exit /b 0
)
set "BATE_VOLTA_OPEN_BROWSER=1"
node server\server.cjs
pause
