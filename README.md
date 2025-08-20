# Gaga09XMD Ultimate

- 500 commands (many lightweight placeholders)
- Downloaders: `.download`, `.ytmp3`, `.ytmp4`, `.tiktok`, `.instagram`, `.streammp4`
- AI: `.gaga09xmd <prompt>` (OpenAI Chat)
- Pair site saves QR to `sessions/qr.png` (served by pair web if you deploy it)
- Separate blue theme **Control Panel** at `/web/control` (not the pair web)

## Render
- Create **Background Worker**: `node index.js`
- Create **Web Service** (control panel): `node web/control/server.js`
- Persist `/sessions` for the worker service
- Env: `OPENAI_API_KEY` (for AI), `PANEL_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASS`

