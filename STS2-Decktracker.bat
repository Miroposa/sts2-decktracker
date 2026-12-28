@echo off
setlocal
cd /d "%~dp0"
if exist "%~dp0release-cards-v42\win-unpacked\STS2 Decktracker.exe" (
  start "" "%~dp0release-cards-v42\win-unpacked\STS2 Decktracker.exe"
  exit /b 0
)
if exist "%~dp0release-cards-v42\STS2-Decktracker.exe" (
  start "" "%~dp0release-cards-v42\STS2-Decktracker.exe"
  exit /b 0
)
if exist "%~dp0release-cards-v41\win-unpacked\STS2 Decktracker.exe" (
  start "" "%~dp0release-cards-v41\win-unpacked\STS2 Decktracker.exe"
  exit /b 0
)
if exist "%~dp0release-cards-v41\STS2-Decktracker.exe" (
  start "" "%~dp0release-cards-v41\STS2-Decktracker.exe"
  exit /b 0
)
if exist "%~dp0release\win-unpacked\STS2 Decktracker.exe" (
  start "" "%~dp0release\win-unpacked\STS2 Decktracker.exe"
  exit /b 0
)
if exist "%~dp0release\STS2-Decktracker.exe" (
  start "" "%~dp0release\STS2-Decktracker.exe"
  exit /b 0
)
if exist "%~dp0release-cards-v40\win-unpacked\STS2 Decktracker.exe" (
  start "" "%~dp0release-cards-v40\win-unpacked\STS2 Decktracker.exe"
  exit /b 0
)
if exist "%~dp0node_modules\electron\dist\electron.exe" (
  start "" "%~dp0node_modules\electron\dist\electron.exe" .
  exit /b 0
)
echo STS2 Decktracker wurde noch nicht gebaut. Bitte npm install und npm start ausführen.
pause
