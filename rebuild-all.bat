@echo off
chcp 65001 > nul
echo ====================================================
echo  កំពុងដំណើរការចងក្រងទិន្នន័យវចនានុក្រម...
echo ====================================================

node tools\build-wiktionary.js
if %errorlevel% neq 0 goto fail
node tools\build_thesaurus.js
if %errorlevel% neq 0 goto fail
node tools\build_verb_forms.js
if %errorlevel% neq 0 goto fail

echo.
echo [ជោគជ័យ] បានចងក្រងទិន្នន័យ (រួមទាំង 1,000 English Verb Forms, Synonyms & Antonyms, EALD, Phrasebook, TOEFL IFL, 500 Words) រួចរាល់!
echo អ្នកអាចបើក index.html ដើម្បីប្រើប្រាស់បានភ្លាមៗ។
goto end

:fail
echo.
echo [កំហុស] មានបញ្ហាក្នុងការចងក្រង។

:end

pause
