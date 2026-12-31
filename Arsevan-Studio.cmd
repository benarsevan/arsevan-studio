@echo off
setlocal DisableDelayedExpansion
rem Arsevan Studio'yu açar. Node.js paketin içinde gelir, kalan işi baslat.mjs yapar.
rem Bu dosya internetten bir şey indirmez ve başka araç çalıştırmaz: öyle yapınca Windows Defender onu truva atı sanıyor.
set "SYS=%SystemRoot%\System32"
if defined PROCESSOR_ARCHITEW6432 set "SYS=%SystemRoot%\Sysnative"
"%SYS%\chcp.com" 65001 >nul 2>nul
title Arsevan Studio
pushd "%~dp0" 2>nul
if exist "program\baslat.mjs" cd program
if not exist "baslat.mjs" goto zip
if not exist "acilis\indir.mjs" goto zip
if /i "%PROCESSOR_ARCHITECTURE%"=="x86" if not defined PROCESSOR_ARCHITEW6432 goto eski

set "RAPOR=%~dp0SORUN-RAPORU.txt"
set "NODE=parcalar\node-24.24.0\node.exe"
if "%ARSEVAN_SISTEM%"=="1" set "NODE=node"
if not exist "parcalar\" md "parcalar" 2>nul
set "DENEME=parcalar\yazma-%RANDOM%.tmp"
2>nul (>"%DENEME%" echo x)
if not exist "%DENEME%" goto yazma
del "%DENEME%" >nul 2>nul

if "%NODE%"=="node" goto ac
if exist "%NODE%" goto ac
rem Kaynak kodda Node.js yoktur, bilgisayarda kurulu olan kullanılır.
if not exist "vite.config.ts" goto eksik
set "NODE=node"
node --version >nul 2>nul
if errorlevel 1 goto kaynak
:ac
"%NODE%" baslat.mjs
set "SONUC=%errorlevel%"
if "%SONUC%"=="0" goto son
rem 43: baslat.mjs açıklamayı kendisi yazdı, pencere açık kalsın.
if "%SONUC%"=="43" goto bekle

"%NODE%" acilis\rapor.mjs --yaz >nul 2>nul
call :baslik
echo   Arsevan Studio kendiliğinden kapandı. Yaptıkların silinmedi.
echo   Yeniden açmak için Arsevan-Studio dosyasına çift tıkla.
echo.
if exist "%RAPOR%" echo   Sorun sürerse https://github.com/benarsevan/arsevan-studio/issues adresine yaz, bu klasördeki SORUN-RAPORU.txt dosyasını da ekle. GitHub hesabı gerekir, yazdığını herkes görür.
goto bekle

:zip
call :baslik
echo   Program ZIP'in içinden açılmaz.
echo   İndirdiğin ZIP dosyasına sağ tıkla, sonra "Tümünü ayıkla"yı seç.
echo   Sonra açılan klasördeki Arsevan-Studio dosyasına çift tıkla.
goto bekle

:eksik
call :baslik
echo   Programın bazı dosyaları eksik.
echo   ZIP dosyasını yeniden indir, sağ tıkla ve "Tümünü ayıkla" de.
goto bekle

:kaynak
call :baslik
echo   Bu klasörde programın kaynak kodu var. Hazır program daha çabuk açılır, buradan indir:
echo   https://github.com/benarsevan/arsevan-studio/releases/latest/download/Arsevan-Studio.zip
echo   Bununla devam edeceksen önce Node.js'in 22.18 veya daha yeni bir sürümünü kur.
goto bekle

:yazma
call :baslik
echo   Program bu klasöre dosya kaydedemiyor.
echo   Klasörün içindekileri C:\ArsevanStudio klasörüne taşı, sonra oradaki Arsevan-Studio dosyasına çift tıkla.
goto bekle

:eski
call :baslik
echo   Arsevan Studio bu Windows sürümünde çalışmaz.
echo   64 bit Windows 10 veya 11 gerekir.
goto bekle

:baslik
cls
echo.
echo   ARSEVAN STUDIO
echo.
exit /b

:bekle
echo.
echo   Bu pencereyi kapatmak için bir tuşa bas.
pause >nul
popd
exit /b 1

:son
popd
exit /b 0
