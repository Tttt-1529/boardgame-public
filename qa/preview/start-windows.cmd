@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.13 or later is required.
  pause
  exit /b 1
)
set "BOARDGAME_SOCIAL_FRONTEND=%~dp0social-preview"
set "BOARDGAME_FOOD_FRONTEND=%~dp0food-preview"
set "BOARDGAME_GRID_FRONTEND=%~dp0grid-preview"
set "BOARDGAME_ISLAND_FRONTEND=%~dp0island-preview"
set "BOARDGAME_EURO_FRONTEND=%~dp0euro-preview"
set "BOARDGAME_MAHJONG_FRONTEND=%~dp0mahjong-preview"
set "BOARDGAME_HOLDEM_FRONTEND=%~dp0holdem-preview"
set "BOARDGAME_RICHMAN_3D=1"
node scripts\preview-source.mjs %*
if errorlevel 1 pause
