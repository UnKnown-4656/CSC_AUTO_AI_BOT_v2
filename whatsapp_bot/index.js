const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');
const path = require('path');
const config = require('../config/bot_config');
const messageHandler = require('./handlers/messageHandler');

// --- DEDUPLICATION CACHE (Goal 7) ---
const messageCache = new Set();
const CACHE_SIZE_LIMIT = 500;

const client = new Client({
    authStrategy: new LocalAuth({
        dataPath: path.join(__dirname, 'sessions')
    }),
    webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
    },
    puppeteer: {
        headless: true,
        executablePath: process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu'
        ],
    }
});

let latestQr = null;
let botStatus = 'disconnected';

client.on('qr', (qr) => {
    console.log('[BOT] QR RECEIVED. Please scan.');
    latestQr = qr;
    botStatus = 'qr_ready';
    qrcode.generate(qr, { small: true });
});

const BOT_START_TIME = Math.floor(Date.now() / 1000);

client.on('ready', () => {
    console.log('[BOT] WhatsApp Bot is ready and listening!');
    botStatus = 'connected';
    latestQr = null;
});

client.on('authenticated', () => {
    console.log('[BOT] AUTHENTICATED SUCCESSFULLY');
    botStatus = 'authenticated';
});

client.on('auth_failure', (msg) => {
    console.error('[BOT] AUTHENTICATION FAILURE:', msg);
    botStatus = 'auth_failure';
});

client.on('disconnected', (reason) => {
    console.warn('[BOT] Client was logged out or disconnected:', reason);
    botStatus = 'disconnected';
    // Safe reconnect logic (Goal 7)
    setTimeout(() => {
        console.log('[BOT] Attempting to re-initialize...');
        client.initialize().catch(err => console.error('[BOT] Re-init failed:', err));
    }, 5000);
});

// Handle incoming messages
client.on('message', async (msg) => {
    try {
        // --- WHATSAPP FILTERING (Goal 7) ---
        
        // 1. Deduplication
        if (messageCache.has(msg.id.id)) return;
        messageCache.add(msg.id.id);
        if (messageCache.size > CACHE_SIZE_LIMIT) {
            const firstItem = messageCache.values().next().value;
            messageCache.delete(firstItem);
        }

        // 2. Ignore old messages
        if (msg.timestamp < BOT_START_TIME) return;

        // 3. Ignore self/status/group/broadcast
        if (msg.fromMe || msg.isStatus || msg.broadcast) return;
        if (msg.from.includes('@g.us')) return;

        // 4. Ignore revoked/deleted
        if (msg.type === "revoked") return;

        console.log(`[WHATSAPP] Valid message captured from ${msg.from}: ${msg.body?.substring(0, 50)}`);
        await messageHandler.handleIncomingMessage(client, msg);
        
    } catch (error) {
        console.error('[WHATSAPP] Error in message loop:', error);
    }
});

client.initialize().catch(err => console.error('[BOT] Initial startup failed:', err));

// --- BOT API SERVER ---
const express = require('express');
const app = express();
app.use(express.json());

app.get('/status', (req, res) => {
    console.log(`[API] Status requested. Current status: ${botStatus}`);
    res.json({ status: botStatus, hasQr: !!latestQr });
});

app.post('/reinitialize', async (req, res) => {
    try {
        console.log('[API] Manual re-initialization requested...');
        // We don't await initialize here to avoid blocking the API
        client.initialize().catch(e => console.error('[BOT] Re-init error:', e));
        res.json({ success: true, message: 'Re-initialization started' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/qr', (req, res) => {
    console.log(`[API] QR requested. Available: ${!!latestQr}`);
    if (latestQr) {
        res.json({ qr: latestQr });
    } else {
        res.status(404).json({ message: 'No QR code available' });
    }
});

app.post('/send-message', async (req, res) => {
    const { to, message, mediaUrl } = req.body;
    try {
        if (!to || !message) {
            return res.status(400).json({ success: false, message: 'Missing "to" or "message"' });
        }

        if (mediaUrl) {
            // TODO: Implement media sending if needed
            // For now, just send text
            await client.sendMessage(to, message);
        } else {
            await client.sendMessage(to, message);
        }
        res.status(200).json({ success: true, message: 'Message sent' });
    } catch (error) {
        console.error('[BOT] API Error sending message:', error);
        res.status(500).json({ success: false, message: 'Failed to send message', error: error.message });
    }
});

const PORT = config.WHATSAPP_BOT_PORT || 3001;
app.listen(PORT, () => {
    console.log(`[BOT] Control API listening on port ${PORT}`);
});

