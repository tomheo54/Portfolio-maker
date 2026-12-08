@echo off

chcp 65001 >nul

setlocal DisableDelayedExpansion

cd /d "%~dp0"

set "NPM_CMD=npx.cmd"



title Portfolio Factory - Full Visual Motion Extractor v3



echo ========================================================

echo   PORTFOLIO FACTORY - FULL VISUAL MOTION EXTRACTOR v3

echo   (Screenshots + CSS/WAAPI + Hover/Focus/Active + Scroll Timeline)

echo ========================================================

echo.



:: 1. Chon che do hoat dong

echo Chon thao tac:

echo    [1] Trich xuat web mau FULL (anh + CSS + keyframes + WAAPI + hover/focus/active + scroll timeline)

echo    [2] Chi COPY nhanh Prompt Luot 2 (hoac Luot 1 / Full) tu thu muc refs\ co san

echo.

set "RUN_MODE="

set /p "RUN_MODE=Chon so (1-2, Enter = 1): "

if "%RUN_MODE%"=="" set "RUN_MODE=1"



if "%RUN_MODE%"=="2" goto :quick_copy_menu



if not exist "node_modules\.bin\tsx.cmd" (

    echo [LOI] Chua co tsx trong node_modules. Hay chay npm.cmd install truoc.

    pause

    exit /b 1

)

if not exist "node_modules\.bin\playwright.cmd" (

    echo [LOI] Chua co Playwright trong node_modules. Hay chay npm.cmd install truoc.

    pause

    exit /b 1

)



set "IS_DEEP=0"

if exist "src\scripts\extract-deep-ref.ts" (

    set "SCRIPT_PATH=src\scripts\extract-deep-ref.ts"

    set "IS_DEEP=1"

    goto :found_script

)

for %%F in (

    "src\scripts\extract-motion.ts"

    "src\scripts\extract-reference.ts"

    "src\scripts\extract-ref.ts"

    "scripts\extract-motion.ts"

) do (

    if exist "%%~F" (

        set "SCRIPT_PATH=%%~F"

        goto :found_script

    )

)



:found_script

if "%SCRIPT_PATH%"=="" (

    echo [LOI] Khong tim thay script extract trong src\scripts\.

    echo Hay copy file extract-deep-ref.ts vao thu muc src\scripts\ roi chay lai.

    pause

    exit /b 1

)



if "%IS_DEEP%"=="0" (

    echo [CANH BAO] Chua thay src\scripts\extract-deep-ref.ts!

    echo Dang dung tam script cu: %SCRIPT_PATH%

    echo (Copy extract-deep-ref.ts vao src\scripts\ de boc day du hieu ung Scroll/Hover/Keyframes)

    echo.

)



:: 3. Nhap URL web mau

:input_url

set "TARGET_URL="

set /p "TARGET_URL=1. Dan link web mau (URL): "

if "%TARGET_URL%"=="" goto :input_url



:: 4. Chon nhanh Template dich

echo.

echo 2. Chon file Template can nang cap:

echo    [1] StudioAtelierTemplate.tsx    (goi y: ref-02)

echo    [2] ContourTelemetryTemplate.tsx (goi y: ref-03)

echo    [3] CyberLanyardTemplate.tsx     (goi y: ref-04)

echo    [4] KineticGalleryTemplate.tsx   (goi y: ref-05)

echo    [5] FolioFlowTemplate.tsx        (goi y: ref-01)

echo    [6] Nhap ten file template khac...

echo.

set "TPL_CHOICE="

set /p "TPL_CHOICE=Chon so (1-6, Enter = 1): "

if "%TPL_CHOICE%"=="" set "TPL_CHOICE=1"



set "TEMPLATE_FILE=StudioAtelierTemplate.tsx"

set "DEFAULT_REF=ref-02"



if "%TPL_CHOICE%"=="1" (

    set "TEMPLATE_FILE=StudioAtelierTemplate.tsx"

    set "DEFAULT_REF=ref-02"

)

if "%TPL_CHOICE%"=="2" (

    set "TEMPLATE_FILE=ContourTelemetryTemplate.tsx"

    set "DEFAULT_REF=ref-03"

)

if "%TPL_CHOICE%"=="3" (

    set "TEMPLATE_FILE=CyberLanyardTemplate.tsx"

    set "DEFAULT_REF=ref-04"

)

if "%TPL_CHOICE%"=="4" (

    set "TEMPLATE_FILE=KineticGalleryTemplate.tsx"

    set "DEFAULT_REF=ref-05"

)

if "%TPL_CHOICE%"=="5" (

    set "TEMPLATE_FILE=FolioFlowTemplate.tsx"

    set "DEFAULT_REF=ref-01"

)

if "%TPL_CHOICE%"=="6" (

    set /p "TEMPLATE_FILE=Nhap ten file (vd: BentoGridTemplate.tsx): "

    set "DEFAULT_REF=ref-custom"

)



set "REF_NAME="

set /p "REF_NAME=3. Ten thu muc trong refs\ (Enter = %DEFAULT_REF%): "

if "%REF_NAME%"=="" set "REF_NAME=%DEFAULT_REF%"



set "OUT_DIR=refs/%REF_NAME%"

set "WIN_OUT_DIR=refs\%REF_NAME%"



echo.

echo --------------------------------------------------------

echo  URL      : %TARGET_URL%

echo  Template : src\templates\archetypes\%TEMPLATE_FILE%

echo  Thu muc  : %WIN_OUT_DIR%\

echo  Script   : %SCRIPT_PATH%

echo --------------------------------------------------------

echo [1/2] Dang chay Playwright FULL: CSS, WAAPI, keyframes, media queries, hover/focus/active, scroll container, timeline va anh...

echo      Quy uoc: viewport 1440x900, cuon 800px, cho 600ms moi moc; mobile 390x844.

echo.



if "%IS_DEEP%"=="1" (

    call %NPM_CMD% tsx "%SCRIPT_PATH%" "%TARGET_URL%" "%OUT_DIR%" "%TEMPLATE_FILE%"

    if not errorlevel 1 (

        echo [1.5/2] Dang chay Interaction Crawler: menu, tab, accordion, modal, keyboard, resize va DOM mutation...

        call %NPM_CMD% tsx "src\scripts\extract-interactions.ts" "%TARGET_URL%" "%OUT_DIR%"

    )

) else (

    call %NPM_CMD% tsx "%SCRIPT_PATH%" "%TARGET_URL%" "%OUT_DIR%"

    if not errorlevel 1 (

        if not exist "%WIN_OUT_DIR%\spec.md" (

            if exist "src\scripts\write-spec.ts" (

                echo [1.5/2] Dang chay write-spec.ts bo sung spec.md...

                call %NPM_CMD% tsx "src\scripts\write-spec.ts" "%TARGET_URL%" "%OUT_DIR%"

            )

        )

        echo [1.8/2] Dang chay Interaction Crawler bo sung...

        call %NPM_CMD% tsx "src\scripts\extract-interactions.ts" "%TARGET_URL%" "%OUT_DIR%"

    )

)



if errorlevel 1 (

    echo.

    echo [LOI] Trich xuat that bai. Kiem tra lai URL hoac Playwright.

    pause

    exit /b 1

)



goto :choose_prompt_to_copy



:quick_copy_menu

echo.

echo Cac thu muc dang co trong refs\:

dir /b /ad "refs" 2>nul

echo.

set "REF_NAME="

set /p "REF_NAME=Nhap ten thu muc trong refs\ (vd: ref-02, ref-03): "

if "%REF_NAME%"=="" exit /b 0

set "WIN_OUT_DIR=refs\%REF_NAME%"



:choose_prompt_to_copy

echo.

echo [2/2] Chon loai Prompt muon COPY vao Clipboard:

echo    [1] Prompt LUOT 1 (Chrome + Hero + About + Skills - KHUYEN DUNG)

echo    [2] Prompt LUOT 2 (Projects + Education + Contact + Motion Polish)

echo    [3] Prompt GOP 1 LUOT (chi dung cho web mau don gian)

echo.

set "PROMPT_PICK="

set /p "PROMPT_PICK=Chon so (1-3, Enter = 1): "

if "%PROMPT_PICK%"=="" set "PROMPT_PICK=1"



set "PROMPT_FILE=%WIN_OUT_DIR%\prompt-turn1.txt"

set "PROMPT_LABEL=LUOT 1 (Hero + About + Skills)"



if "%PROMPT_PICK%"=="2" (

    set "PROMPT_FILE=%WIN_OUT_DIR%\prompt-turn2.txt"

    set "PROMPT_LABEL=LUOT 2 (Projects + Education + Contact)"

)

if "%PROMPT_PICK%"=="3" (

    set "PROMPT_FILE=%WIN_OUT_DIR%\prompt-full.txt"

    set "PROMPT_LABEL=GOP 1 LUOT"

)



if not exist "%PROMPT_FILE%" (

    if exist "%WIN_OUT_DIR%\prompt.txt" (

        set "PROMPT_FILE=%WIN_OUT_DIR%\prompt.txt"

    ) else (

        echo [LOI] Khong tim thay file prompt trong %WIN_OUT_DIR%\

        pause

        exit /b 1

    )

)



powershell -NoProfile -Command "Get-Content -LiteralPath '%PROMPT_FILE%' -Raw -Encoding UTF8 | Set-Clipboard"



echo.

echo ========================================================

echo  [XONG] Da COPY %PROMPT_LABEL% vao Clipboard!

echo  - File prompt : %PROMPT_FILE%

echo  - Spec chi tiet: %WIN_OUT_DIR%\spec.md

echo  - Du lieu motion: %WIN_OUT_DIR%\motion-data.json

echo  - Du lieu interaction: %WIN_OUT_DIR%\interaction-data.json

echo  - Anh desktop:   %WIN_OUT_DIR%\view_00.png ... view_10.png

echo  - Anh mobile:    %WIN_OUT_DIR%\mobile_01.png, mobile_02.png

echo  - Buoc tiep   : Mo New Chat (+) trong Antigravity -> Ctrl + V

echo                  (Xong Luot 1 thi chay lai file nay, chon [2] de copy Luot 2)

echo ========================================================

pause

