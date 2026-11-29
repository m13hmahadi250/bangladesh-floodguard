@echo off
rem Start the local server from this extracted directory, using Node.js or the Python fallback.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto python
node serve.mjs --open
goto done
:python
where py >nul 2>nul
if errorlevel 1 goto missing
echo Open http://127.0.0.1:3000 in Chrome or Edge.
py -3 -m http.server 3000 --bind 127.0.0.1 --directory dist
goto done
:missing
echo Install Node.js LTS or Python 3, then run this file again.
:done
pause
