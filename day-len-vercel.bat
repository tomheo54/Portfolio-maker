@echo off
title Day Portfolio Len GitHub va Vercel
cls

setlocal
set "CURRENT_BRANCH="
for /f "delims=" %%B in ('git branch --show-current') do set "CURRENT_BRANCH=%%B"

if not "%CURRENT_BRANCH%"=="main" (
    echo [LOI] Script nay chi day khi dang o nhanh main. Hien tai: %CURRENT_BRANCH%
    goto FAILED
)

echo ================================================================
echo           DONG BO VA DAY PORTFOLIO LEN GITHUB / VERCEL
echo ================================================================
echo.

echo [*] Dang kiem tra cac tep portfolio moi va thay doi...
git status --short
if errorlevel 1 goto FAILED

echo.
echo [*] Dang stage cac thay doi duoc Git cho phep...
git add -A -- .
if errorlevel 1 goto FAILED

git diff --cached --quiet
if not errorlevel 1 goto NO_CHANGES

echo.
echo [*] Dang tao commit...
set "COMMIT_MSG=update: portfolio sync [%date% %time%]"
git commit -m "%COMMIT_MSG%"
if errorlevel 1 goto FAILED

echo.
echo [*] Dang day commit main len GitHub...
git push origin HEAD:main
if errorlevel 1 goto FAILED

echo.
echo ================================================================
echo  [THANH CONG] Commit da duoc day len GitHub.
echo  Vercel se tu dong build neu project dang ket noi voi nhanh main.
echo ================================================================
goto FINISH

:NO_CHANGES
echo.
echo [INFO] Khong co thay doi staged. Khong tao commit va khong push.
goto FINISH

:FAILED
echo.
echo ================================================================
echo  [LOI] Khong hoan tat dong bo. Hay xem thong bao loi phia tren.
echo ================================================================

:FINISH
echo.
echo Nhan phim bat ky de dong cua so nay...
pause >nul
endlocal
