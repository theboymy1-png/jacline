```markdown
# JAKLIN - WhatsApp Bot (no Docker)

This repository contains a simple WhatsApp bot built with whatsapp-web.js. This build intentionally avoids Docker and excludes the .forward, .fetchlink, and .join group commands.

## Requirements
- Node.js 18+ recommended
- npm

## Quick start (local)
1. Clone or copy the project files.
2. Install dependencies:
   npm install
3. Start the bot (with web QR UI enabled):
   KEEP_ALIVE=true PORT=3000 SESSION_PATH=./session node index.js

- If KEEP_ALIVE=true you can open http://localhost:3000/qr to view the login QR (optional).
- If you don't install the `qrcode` package the QR will still print in ASCII to the terminal.

## Environment variables
- KEEP_ALIVE=true — enable QR web UI (optional)
- PORT — port for web QR UI (default 3000)
- SESSION_PATH — directory to store session data (default ./session)
- BOT_NAME — optional bot name shown in messages

## Commands available
- .help — list commands
- .ping — ping the bot
- .echo <text> — echo the provided text
- .info — basic bot info

## Creating a public GitHub repo named `JAKLIN`
From your project directory (local machine), run (using GitHub CLI recommended):

1. Initialize and push:
   git init
   git add .
   git commit -m "Initial JAKLIN bot"
2. If you have the GitHub CLI (`gh`):
   gh repo create theboymy1-png/JAKLIN --public --source=. --remote=origin --push
   (Replace `theboymy1-png` with your GitHub username if different)

3. If you don't have `gh`, create the repo on github.com manually, then:
   git remote add origin git@github.com:theboymy1-png/JAKLIN.git
   git branch -M main
   git push -u origin main

## Notes & troubleshooting
- If QR is not shown on /qr, confirm KEEP_ALIVE=true and check logs for `QR received`.
- On headless environments, ensure a compatible Chromium is available or set PUPPETEER_EXECUTABLE_PATH.
- Session data is stored in `SESSION_PATH` — keep it persistent between runs to avoid re-login.

## License
MIT
```