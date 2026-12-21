@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Wishlist - Claude Code

rem  start-wishlist.bat       first run: new session, later runs: continue it
rem  start-wishlist.bat new   force a fresh session

cd /d "%~dp0"
set "SID=2b43146c-3c60-4449-98d7-f099895bf080"
set "PROMPT_TEXT=Read CLAUDE.md, and PROGRESS.md if it exists. Then start building the Wishlist app described there: show me a short plan and ask your open questions first. Reply in Ukrainian."
set "PATH=%PATH%;%USERPROFILE%\.local\bin;%APPDATA%\npm"

where claude >nul 2>nul
if errorlevel 1 (
  echo Claude Code is not installed. Open PowerShell and run:
  echo.
  echo   irm https://claude.ai/install.ps1 ^| iex
  echo.
  echo Then start this file again.
  pause
  exit /b 1
)

if not exist "CLAUDE.md" (
  echo CLAUDE.md is missing. Put it in the same folder as this file:
  echo   "%~dp0"
  pause
  exit /b 1
)

set "CFG=%USERPROFILE%\.claude"
if defined CLAUDE_CONFIG_DIR set "CFG=%CLAUDE_CONFIG_DIR%"

set "MODE=first"
for /f "delims=" %%F in ('dir /s /b "%CFG%\projects\%SID%.jsonl" 2^>nul') do if exist "%%F" set "MODE=continue"
if /i "%~1"=="new" set "MODE=new"

if "%MODE%"=="continue" (
  echo Continuing the Wishlist session...
  call claude --continue
) else if "%MODE%"=="new" (
  echo Starting a fresh Wishlist session...
  call claude "%PROMPT_TEXT%"
) else (
  echo Starting a new Wishlist session...
  call claude --session-id %SID% "%PROMPT_TEXT%"
)

if errorlevel 1 (
  echo.
  echo Claude Code closed with an error. If the session cannot be continued,
  echo open cmd in this folder and run: start-wishlist.bat new
  pause
)
endlocal
