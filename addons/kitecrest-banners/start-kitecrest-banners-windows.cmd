@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.13 or newer first. & pause & exit /b 1)
echo Open http://127.0.0.1:4270/kitecrest-banners/
node server/kitecrest-banners-local.mjs 4270
pause
