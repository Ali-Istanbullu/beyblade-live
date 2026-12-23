@echo off
rem Sunucular ayaga kalksin diye biraz bekler, sonra admin'i ve yayin penceresini acar.
timeout /t 25 /nobreak >nul
start "" http://127.0.0.1:5173
rem Yayin penceresi ayri bir Chrome profiliyle acilir; arka plana dusunce ya da ustu kapaninca
rem Chrome animasyonu durdurmasin diye kisma ozellikleri kapatilir (LIVE Studio donuk goruntu almasin).
start "" chrome --app=http://127.0.0.1:5174 --user-data-dir="%LOCALAPPDATA%\BeybladeOverlay" --window-size=540,960 --disable-features=CalculateNativeWinOcclusion --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling
