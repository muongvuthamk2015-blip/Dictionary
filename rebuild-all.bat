@echo off
chcp 65001 > nul
echo ====================================================
echo  កំពុងដំណើរការចងក្រងទិន្នន័យវចនានុក្រម...
echo ====================================================

node tools\build-wiktionary.js
if %errorlevel% equ 0 (
    echo.
    echo [ជោគជ័យ] បានចងក្រងទិន្នន័យ (រួមទាំង EALD Bilingual Dictionary, Khmer-Phrasebook, TOEFL IFL, 500 Words) រួចរាល់!
    echo អ្នកអាចបើក index.html ដើម្បីប្រើប្រាស់បានភ្លាមៗ។
) else (
    echo.
    echo [កំហុស] មានបញ្ហាក្នុងការចងក្រង។
)

pause
