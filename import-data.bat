@echo off
chcp 65001 > nul
echo ====================================================
echo  កំពុងដំណើរការនាំចូលទិន្នន័យវចនានុក្រម...
echo ====================================================

if not exist "data-source\dictionary.csv" (
    echo [កំហុស / Error] រកមិនឃើញឯកសារ data-source\dictionary.csv ទេ!
    echo សូមទាញយកឯកសារពី៖
    echo https://huggingface.co/datasets/mrrtmob/english-khmer-dictionary/resolve/main/dictionary.csv
    echo រួចយកមកដាក់ក្នុង folder data-source\ ជាមុនសិន។
    pause
    exit /b 1
)

node tools\import-csv.js
if %errorlevel% equ 0 (
    echo.
    echo [ជោគជ័យ] នាំចូលទិន្នន័យបានជោគជ័យ!
    echo អ្នកអាចបើក index.html ដើម្បីប្រើប្រាស់បានភ្លាមៗ។
) else (
    echo.
    echo [កំហុស] មានបញ្ហាក្នុងការនាំចូល។
)

pause
