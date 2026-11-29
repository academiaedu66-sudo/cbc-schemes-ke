/**
 * Local Laptop Bulk WhatsApp Sender & Webhook for 0728595160 (254728595160)
 *
 * Uses @whiskeysockets/baileys (sharing .whatsapp-status-auth-0728595160 with
 * scripts/whatsapp-0728595160-status-daemon.mjs) and reads your active contacts
 * from Supabase Storage (_system/admin-bulk-contacts.json), respecting ON/OFF switches.
 *
 * Usage:
 *   npm install --no-save @whiskeysockets/baileys pino
 *   node --env-file=.env.local scripts/whatsapp-bulk-sender.mjs --test 0728595160
 *   node --env-file=.env.local scripts/whatsapp-bulk-sender.mjs --send --limit=50 --delay=8000
 *   node --env-file=.env.local scripts/whatsapp-bulk-sender.mjs --server
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const TARGET_PHONE = '254728595160';
const AUTH_DIR = path.resolve(process.cwd(), '.whatsapp-status-auth-0728595160');
const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const BUCKET = 'cbc-materials';
const CONTACTS_KEY = '_system/admin-bulk-contacts.json';

const DEFAULT_MESSAGE = [
  'Hello {name}! 🇰🇪 *CBCKENYA.SHOP* invites learners to join our *NATIONAL CONTEST CHALLENGES* (Grades 6, 7, 8 & 9)!',
  '',
  '🎁 *EXCITING GIFTS TO WIN:* Brand New Laptop, KSh 20,000 School Fees, School Uniforms & Merit Certificates.',
  '',
  '📚 We also offer CBC Schemes of Work, Exams & Revision Notes, Lesson Plans, Holiday Tuition & Live Classes.',
  '',
  '👉 Register & explore here: https://www.cbcmaterials.shop/contest',
].join('\n');

function normalizeKenyaPhone(raw) {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('254') && digits.length >= 12) return digits.slice(0, 12);
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) return `254${digits}`;
  return digits;
}

function getArgValue(flag, fallback = '') {
  const prefix = `${flag}=`;
  const eqArg = process.argv.find((a) => a.startsWith(prefix));
  if (eqArg) return eqArg.slice(prefix.length);
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) {
    return process.argv[idx + 1];
  }
  return fallback;
}

function hashMessage(text) {
  return crypto.createHash('sha256').update(String(text || '').trim()).digest('hex').slice(0, 16);
}

async function fetchAllContacts() {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  }
  const url = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${CONTACTS_KEY}`;
  const res = await fetch(url, {
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch contacts (${res.status}): ${await res.text()}`);
  }
  const list = await res.json();
  return Array.isArray(list) ? list : Array.isArray(list?.contacts) ? list.contacts : [];
}

async function saveAllContacts(allContacts) {
  const url = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${CONTACTS_KEY}`;
  await fetch(url, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
    },
    body: JSON.stringify(allContacts, null, 2),
  });
}

async function connectWhatsApp() {
  let baileys;
  try {
    baileys = await import('@whiskeysockets/baileys');
  } catch {
    console.error('Missing @whiskeysockets/baileys. Run: npm install --no-save @whiskeysockets/baileys pino');
    process.exit(1);
  }

  const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
  } = baileys;

  fs.mkdirSync(AUTH_DIR, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  return new Promise((resolve, reject) => {
    const startSocket = () => {
      const sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
      });

      sock.ev.on('creds.update', saveCreds);

      if (!sock.authState.creds.registered) {
        setTimeout(async () => {
          try {
            const code = await sock.requestPairingCode(TARGET_PHONE);
            console.log('\n=======================================================');
            console.log(`WHATSAPP 0728595160 8-DIGIT PAIRING CODE:  ${code}`);
            console.log('WhatsApp on 0728595160 -> Linked Devices -> Link with phone number instead -> Enter code!');
            console.log('=======================================================\n');
          } catch (err) {
            console.error('Pairing code error:', err.message);
          }
        }, 3000);
      }

      sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'open') {
          console.log('✅ Connected to WhatsApp +254728595160!');
          resolve(sock);
        } else if (connection === 'close') {
          const statusCode = lastDisconnect?.error?.output?.statusCode;
          if (statusCode === DisconnectReason.loggedOut) {
            reject(new Error('WhatsApp session logged out. Delete .whatsapp-status-auth-0728595160 and re-pair.'));
          } else {
            console.log('Reconnecting to WhatsApp +254728595160...');
            setTimeout(startSocket, 2000);
          }
        }
      });
    };

    startSocket();
  });
}

async function sendText(sock, phoneRaw, text) {
  const phoneIntl = normalizeKenyaPhone(phoneRaw);
  if (!phoneIntl) throw new Error(`Invalid phone: ${phoneRaw}`);
  const jid = `${phoneIntl}@s.whatsapp.net`;
  await sock.sendMessage(jid, { text });
  return phoneIntl;
}

async function sendTextWithRetry(stateRef, phoneRaw, text) {
  try {
    return await sendText(stateRef.sock, phoneRaw, text);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Connection Closed') || msg.includes('Stream Errored')) {
      console.log('🔄 WhatsApp socket dropped mid-batch — reconnecting...');
      stateRef.sock = await connectWhatsApp();
      return await sendText(stateRef.sock, phoneRaw, text);
    }
    throw err;
  }
}

async function main() {
  const isServer = process.argv.includes('--server');
  const isSend = process.argv.includes('--send');
  const testPhone = getArgValue('--test');

  if (!isServer && !isSend && !testPhone) {
    console.log('Specify one mode: --test <phone> | --send [--limit=50] [--delay=8000] | --server');
    process.exit(0);
  }

  const stateRef = { sock: await connectWhatsApp() };

  if (testPhone) {
    const text = DEFAULT_MESSAGE.replace(/\{name\}/g, 'Friend');
    const sentTo = await sendTextWithRetry(stateRef, testPhone, text);
    console.log(`✅ Test message sent to +${sentTo}`);
    process.exit(0);
  }

  if (isSend) {
    const limit = Math.max(1, Number(getArgValue('--limit', '50')) || 50);
    const skip = Math.max(0, Number(getArgValue('--skip', '0')) || 0);
    const delayMs = Math.max(3000, Number(getArgValue('--delay', '8000')) || 8000);
    const allContacts = await fetchAllContacts();
    const unsentContacts = allContacts.filter((c) => {
      if (!c || c.enabled === false || c.active === false) return false;
      const phone = c.phoneIntl || c.phoneLocal || c.phone;
      if (!phone) return false;
      const name = String(c.name || 'Friend').trim() || 'Friend';
      const msg = DEFAULT_MESSAGE.replace(/\{name\}/g, name);
      const msgHash = hashMessage(msg);
      if (Array.isArray(c.sentMessageHashes) && c.sentMessageHashes.includes(msgHash)) {
        return false; // Decline exact duplicate message to same inbox
      }
      return !c.lastMessagedAt;
    });
    const batch = unsentContacts.slice(skip, skip + limit);
    console.log(`Found ${unsentContacts.length} unsent active contacts. Sending ${batch.length} (from #${skip + 1} to #${skip + batch.length}, delay ${delayMs}ms)...`);

    let sent = 0;
    let failed = 0;
    for (const c of batch) {
      const name = String(c.name || 'Friend').trim() || 'Friend';
      const phone = c.phoneIntl || c.phoneLocal || c.phone;
      const msg = DEFAULT_MESSAGE.replace(/\{name\}/g, name);
      const msgHash = hashMessage(msg);
      try {
        const sentTo = await sendTextWithRetry(stateRef, phone, msg);
        sent++;
        c.lastMessagedAt = new Date().toISOString();
        c.sentMessageHashes = Array.from(new Set([...(c.sentMessageHashes || []), msgHash])).slice(-20);
        console.log(`[${sent + failed}/${batch.length}] ✅ Sent to ${name} (+${sentTo})`);
        if (sent % 5 === 0) {
          await saveAllContacts(allContacts);
        }
      } catch (err) {
        failed++;
        console.error(`[${sent + failed}/${batch.length}] ❌ Failed ${name} (${phone}): ${err.message}`);
      }
      if (sent + failed < batch.length) {
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
    await saveAllContacts(allContacts);
    console.log(`Done! Sent: ${sent}, Failed: ${failed}`);
    process.exit(0);
  }

  if (isServer) {
    const port = Number(getArgValue('--port', '3847')) || 3847;
    const server = http.createServer(async (req, res) => {
      if (req.method !== 'POST' || req.url !== '/send') {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'POST /send only' }));
        return;
      }
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', async () => {
        try {
          const data = JSON.parse(body || '{}');
          const phone = data.to || data.phone;
          const text = data.message || data.text;
          if (!phone || !text) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Missing phone or message' }));
            return;
          }
          const sentTo = await sendTextWithRetry(stateRef, phone, text);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, to: sentTo }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    });
    server.listen(port, '127.0.0.1', () => {
      console.log(`🚀 Local WhatsApp Webhook listening on http://127.0.0.1:${port}/send`);
    });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
