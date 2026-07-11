@echo off
title Qwen Code Split
cd /d "%USERPROFILE%\Documents\LifeOS"
chcp 65001 >nul
set NODE_PATH=%~dp0node_modules;%~dp0packages\cli\node_modules;%NODE_PATH%
node "%~dp0packages\cli\dist\index.js" %*
