@echo off
echo Stopping existing Python processes...
taskkill /F /IM python.exe /FI "WINDOWTITLE eq ml-service*" 2>nul

echo.
echo Starting ML Service...
cd /d "d:\sem-6\ML\Project\ml-service"
python app.py

pause
