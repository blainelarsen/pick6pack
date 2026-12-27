@echo off
title Pick 6 Pack Editor
cd /d "%~dp0"
node tools\editor.mjs
if errorlevel 1 pause
