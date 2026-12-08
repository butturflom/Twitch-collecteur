@echo off
rem Lance l'Overlap Control Center (tableau de bord de suivi) sur cette machine seulement (127.0.0.1).
rem Double-clic : un serveur local demarre et le navigateur s'ouvre. Ctrl+C ou fermer la fenetre pour arreter.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js est introuvable. Installe Node 22 ou plus recent depuis https://nodejs.org, puis relance ce fichier.
  echo Le collecteur Overlap utilise deja Node : si tu viens de l'installer, ouvre une nouvelle fenetre pour recharger le PATH.
  pause
  exit /b 1
)
node control-center\serveur.mjs
echo.
echo Le Control Center est arrete.
pause
