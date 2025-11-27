@echo off
echo ========================================
echo Plat2Reality - Environment Check
echo ========================================
echo.

cd /d "%~dp0frontend"

echo Checking .env.local file...
if exist .env.local (
    echo [OK] .env.local exists
    echo.
    echo Contents:
    type .env.local
    echo.
) else (
    echo [ERROR] .env.local not found!
    echo Creating .env.local...
    echo NEXT_PUBLIC_API_URL=http://localhost:8000 > .env.local
    echo [OK] Created .env.local
)

echo.
echo ========================================
echo Next Steps:
echo ========================================
echo 1. Stop the current npm run dev (Ctrl+C)
echo 2. Run: npm run dev
echo 3. Refresh browser at http://localhost:3002
echo 4. Try uploading a floor plan
echo ========================================
pause
