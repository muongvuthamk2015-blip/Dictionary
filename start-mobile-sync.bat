@echo off
chcp 65001 > nul
title Khmer Dictionary - Mobile Sync
cd /d "%~dp0"
node tools\mobile_server.js
pause
