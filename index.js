/*
  Gaga09 XMD - Main entry
  - Dynamic command loader
  - QR saved to sessions/qr.png for pairing sites
*/
const { default: makeWaSocket, useSingleFileAuthState, fetchLatestBaileysVersion, DisconnectReason } = require('@adiwajshing/baileys');
const qrcode = require('qrcode');
const fs = require('fs');
const path = require('path');
const config = require('./config');
const Pino = require('pino');

const sessionsDir = path.join(__dirname, 'sessions');
if (!fs.existsSync(sessionsDir)) fs.mkdirSync(sessionsDir, { recursive: true });

const { state, saveState } = useSingleFileAuthState(path.join(sessionsDir, 'auth_info.json'));

const commands = new Map();

function loadCommands() {
  commands.clear();
  const base = path.join(__dirname, 'commands');
  if (!fs.existsSync(base)) return;
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir)) {
      const fp = path.join(dir, f);
      if (fs.statSync(fp).isDirectory()) walk(fp);
      else if (f.endsWith('.js')) {
        try {
          delete require.cache[require.resolve(fp)];
          const mod = require(fp);
          if (mod && mod.name && typeof mod.run === 'function') {
            commands.set(mod.name.toLowerCase(), mod);
          }
        } catch (e) {
          console.error('Failed loading', fp, e.message);
        }
      }
    }
  };
  walk(base);
  console.log('Loaded commands:', commands.size);
}
loadCommands();

async function startBot() {
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWaSocket({
    version,
    printQRInTerminal: false,
    auth: state,
    logger: Pino({ level: 'silent' }),
    generateHighQualityLinkPreview: true
  });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      try {
        const dataUrl = await qrcode.toDataURL(qr);
        const base64 = dataUrl.split(',')[1];
        fs.writeFileSync(path.join(sessionsDir, 'qr.png'), Buffer.from(base64, 'base64'));
        console.log('QR saved to sessions/qr.png');
      } catch (e) { console.error('QR save failed', e.message); }
    }
    if (connection === 'close') {
      const reason = lastDisconnect?.error?.output?.statusCode;
      console.log('Connection closed:', reason);
      if (reason !== DisconnectReason.loggedOut) startBot();
      else console.log('Logged out: delete sessions/auth_info.json and re-run.');
    }
    if (connection === 'open') console.log('Gaga09 XMD connected.');
  });

  sock.ev.on('messages.upsert', async (m) => {
    const msg = m.messages?.[0];
    if (!msg || !msg.message) return;
    const from = msg.key.remoteJid;
    if (from === 'status@broadcast') return;
    const body = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || "";
    const text = (body || "").trim();
    if (!text) return;

    const hasPrefix = text.toLowerCase().startsWith(config.PREFIX.toLowerCase());
    const norm = hasPrefix ? text.slice(config.PREFIX.length) : text;
    const [cmd, ...args] = norm.split(/\s+/);
    const look = (cmd||"").toLowerCase();

    if (commands.has(look)) {
      try { await commands.get(look).run({ sock, from, msg, args, config, reload: loadCommands }); }
      catch (e) {
        console.error('Command error:', look, e);
        await sock.sendMessage(from, { text: 'Command failed: ' + e.message + '\\n' + config.CHANNEL + '\\n' + config.SIGNATURE }, { quoted: msg });
      }
      return;
    }

    if (['menu','help','listmenu'].includes(look)) {
      const out = `Gaga09 XMD is alive. Key commands:\\n- .ytmp3 <url>\\n- .ytmp4 <url>\\n- .download <url>\\n- .streammp4 <youtube_url>\\n- .tiktok <url>\\n- .instagram <url>\\n- .gaga09xmd <prompt>\\n- .owner\\n\\nChannel: ${config.CHANNEL}\\n${config.SIGNATURE}`;
      await sock.sendMessage(from, { text: out }, { quoted: msg });
      return;
    }
    if (look === 'owner') {
      const out = "Here is my Daddy Vincent Ganiza a.k.a Lil Gaga Traxx09 with the phone number 263780078177, 263716857999\\n\\nChannel: " + config.CHANNEL + "\\n" + config.SIGNATURE;
      await sock.sendMessage(from, { text: out }, { quoted: msg });
      return;
    }
  });

  setInterval(() => saveState(), 10_000);
}

startBot().catch(console.error);
