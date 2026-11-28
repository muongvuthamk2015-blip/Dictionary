@echo off
chcp 65001 > nul
title Push to GitHub
cd /d "%~dp0"
echo ================================================================
echo   កំពុងរុញកូដ (Push) ទៅកាន់ GitHub: muongvuthamk2015-blip/Dictionary
echo ================================================================
echo.
echo ប្រសិនបើមានផ្ទាំង Browser លោតឡើង សូមចុច "Authorize" ដើម្បី Sign-in តាមគណនី muongvuthamk2015-blip...
echo.

git push -u origin main

if %errorlevel% equ 0 (
    echo.
    echo ================================================================
    echo   [ជោគជ័យ] បានរុញកូដទៅកាន់ GitHub រួចរាល់ ១០០%%!
    echo ================================================================
) else (
    echo.
    echo [!] ប្រសិនបើមានបញ្ហា សូមពិនិត្យមើលផ្ទាំង Sign-in GitHub ក្នុង Browser។
)

echo.
pause
