@echo off
chcp 65001 >nul
title Ankara Kesinti Verisi Guncelleme
cd /d "%~dp0"

echo ==================================================
echo   Ankara Kesinti Verisi Guncelleme ve GitHub Push
echo ==================================================
echo.

call npm run sync:push
set EXIT_CODE=%ERRORLEVEL%

echo.
if %EXIT_CODE% EQU 0 (
  echo [TAMAM] Islem basariyla tamamlandi.
) else (
  echo [HATA] Islem sirasinda hata olustu ^(kod: %EXIT_CODE%^).
)

echo.
pause
exit /b %EXIT_CODE%
