@echo off
setlocal

echo [Kreenshot] Creating media directories...
if not exist "media" mkdir media
if not exist "media\styles" mkdir media\styles

echo [Kreenshot] Downloading Core Libraries...
curl -L -o media/html2canvas.min.js "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"
curl -L -o media/highlight.min.js "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"

echo [Kreenshot] Downloading Themes...
set BASE_URL=https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles

curl -L -o media/styles/atom-one-dark.min.css "%BASE_URL%/atom-one-dark.min.css"
curl -L -o media/styles/dracula.min.css "%BASE_URL%/dracula.min.css"
curl -L -o media/styles/github-dark.min.css "%BASE_URL%/github-dark.min.css"
curl -L -o media/styles/github.min.css "%BASE_URL%/github.min.css"
curl -L -o media/styles/monokai.min.css "%BASE_URL%/monokai.min.css"
curl -L -o media/styles/vs2015.min.css "%BASE_URL%/vs2015.min.css"
curl -L -o media/styles/vs.min.css "%BASE_URL%/vs.min.css"
curl -L -o media/styles/solarized-dark.min.css "%BASE_URL%/solarized-dark.min.css"
curl -L -o media/styles/solarized-light.min.css "%BASE_URL%/solarized-light.min.css"
curl -L -o media/styles/nord.min.css "%BASE_URL%/nord.min.css"

echo.
echo [Kreenshot] All media files downloaded successfully!
pause