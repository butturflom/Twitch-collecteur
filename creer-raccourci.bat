@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem Crée l'icône « Overlap » sur le Bureau et dans le menu Démarrer. À relancer si tu déplaces ce dossier.
rem Retire ensuite l'ancienne icône « Twitch Overlap », seulement si la nouvelle a bien été créée.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference = 'Stop'; $sh = New-Object -ComObject WScript.Shell; $dossiers = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')); foreach ($d in $dossiers) { $s = $sh.CreateShortcut((Join-Path $d 'Overlap.lnk')); $s.TargetPath = (Join-Path $env:WINDIR 'System32\wscript.exe'); $s.Arguments = '\"%~dp0ouvrir-twitch-overlap.vbs\"'; $s.WorkingDirectory = '%~dp0'; $s.IconLocation = '%~dp0twitch-overlap.ico,0'; $s.Description = 'Ouvre le tableau de bord Overlap'; $s.Save() }; foreach ($d in $dossiers) { $ancien = Join-Path $d 'Twitch Overlap.lnk'; if (Test-Path -LiteralPath $ancien) { try { Remove-Item -LiteralPath $ancien -Force } catch { Write-Host ('Ancien raccourci a supprimer a la main : ' + $ancien) } } }"
if errorlevel 1 (echo Le raccourci n'a pas pu etre cree.) else (echo Icone "Overlap" creee sur le Bureau et dans le menu Demarrer.)
pause
