// index.js - JAKLIN WhatsApp bot (no Docker)
// Requirements: Node 18+, npm install
// Usage: KEEP_ALIVE=true SESSION_PATH=./session PORT=3000 node index.js

const fs = require('fs');
const path = require('path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcodeTerminal = require('qrcode-terminal');

const logger = require('./utils/logger');

// Configuration via env
const BOT_NAME = process.env.BOT_NAME || 'JAKLIN';
const sessionPath = process.env.SESSION_PATH || './session';
const puppeteerExecutable = process.env.PUPPETEER_EXECUTABLE_PATH || undefined;

const puppeteerOptions = {
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
  ],
};
if (puppeteerExecutable) puppeteerOptions.executablePath = puppeteerExecutable;

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: sessionPath }),
  puppeteer: puppeteerOptions,
});

// Integrate optional QR web helper (non-fatal)
try {
  require('./utils/qr-server')(client, { keepAlive: process.env.KEEP_ALIVE === 'true' });
} catch (e) {
  logger.warn('qr-server module not available; continuing with terminal QR only');
}

// Terminal QR (always prints small ascii)
client.on('qr', (qr) => {
  try {
    logger.info('QR received — scan with WhatsApp:');
    qrcodeTerminal.generate(qr, { small: true });
  } catch (err) {
    logger.error('Error printing QR to terminal:', err && err.message ? err.message : err);
  }
});

client.on('ready', () => {
  logger.success(`${BOT_NAME} is ready!`);
});

client.on('authenticated', () => {
  logger.success('Authenticated successfully.');
});

client.on('auth_failure', (msg) => {
  logger.error('Authentication failure:', msg);
});

client.on('disconnected', (reason) => {
  logger.warn('Client disconnected:', reason);
});

// Basic command handler
const PREFIX = '.';

client.on('message_create', async (msg) => {
  // ignore status messages
  if (!msg.body || !msg.body.startsWith(PREFIX)) return;

  const args = msg.body.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  try {
    if (command === 'help') {
      const help = [
        '*JAKLIN Bot* commands:',
        '.help - show this help message',
        '.ping - ping the bot',
        '.echo <text> - echo back the text',
        '.info - some basic info about the bot',
      ].join('\n');
      await msg.reply(help);
    } else if (command === 'ping') {
      const sent = await msg.reply('Pinging...');
      const rtt = Date.now() - sent.timestamp;
      await sent.reply(`Pong! RTT ~ ${rtt}ms`);
    } else if (command === 'echo') {
      const text = args.join(' ');
      if (!text) return msg.reply('Usage: .echo <text>');
      await msg.reply(text);
    } else if (command === 'info') {
      const info = [
        `Bot: ${BOT_NAME}`,
        `Node: ${process.version}`,
        `Session path: ${sessionPath}`,
        `KEEP_ALIVE: ${process.env.KEEP_ALIVE === 'true' ? 'true' : 'false'}`,
      ].join('\n');
      await msg.reply(info);
    } else {
      // unrecognized command
      await msg.reply(`Unknown command: ${command}\nType .help for available commands.`);
    }
  } catch (e) {
    logger.error('Command handler error:', e && e.stack ? e.stack : e);
    try { await msg.reply('An error occurred while processing your command.'); } catch {}
  }
});

// start
client.initialize().catch((err) => {
  logger.error('Failed to initialize client:', err && err.message ? err.message : err);
  process.exit(1);
});