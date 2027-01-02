@echo off
setlocal DisableDelayedExpansion
rem Arsevan Studio komutları. Nasıl kullanılacağı AGENTS.md dosyasında yazıyor. Programı açmak için Arsevan-Studio dosyasına çift tıkla.
"%SystemRoot%\System32\chcp.com" 65001 >nul 2>nul
set "PROGRAM=%~dp0"
if exist "%~dp0program\studio.mjs" set "PROGRAM=%~dp0program\"
set "NODE=%PROGRAM%parcalar\node-24.24.0\node.exe"
if exist "%NODE%" goto ac
rem Kaynak koddan çalışan geliştirici için: bilgisayardaki Node.js 22.18 veya yenisi de olur.
set "NODE=node"
node -e "const [a,b]=process.versions.node.split('.');process.exit(a>22||(a==22&&b>17)?0:1)" >nul 2>nul
if errorlevel 1 goto yok
:ac
if exist "%PROGRAM%parcalar\guncelleme\kur.mjs" echo OLMADI: Program güncelleniyor. Bir dakika sonra komutu yeniden çalıştır. Yine olmazsa kişiden Arsevan-Studio dosyasına çift tıklamasını iste. 1>&2 & exit /b 1
"%NODE%" "%PROGRAM%studio.mjs" %*
exit /b %errorlevel%
:yok
echo OLMADI: Programın bazı dosyaları eksik. Kişiye söyle: "Programın bazı dosyaları eksik. ZIP dosyasını yeniden indir, sağ tıkla ve Tümünü ayıkla de. Sonra yeni klasörü burada aç." 1>&2
exit /b 1
