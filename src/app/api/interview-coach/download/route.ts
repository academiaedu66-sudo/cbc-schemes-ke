import { NextResponse } from 'next/server';

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(files: Array<{ name: string; content: string }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const dataBuf = Buffer.from(file.content, 'utf8');
    const crc = crc32(dataBuf);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0); // local file header signature
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0, 6); // general purpose bit flag
    local.writeUInt16LE(0, 8); // compression method: store
    local.writeUInt16LE(0, 10); // mod time
    local.writeUInt16LE(0, 12); // mod date
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    localParts.push(local, dataBuf);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0); // central file header signature
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    centralParts.push(central);
    offset += local.length + dataBuf.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

const MANIFEST_JSON = JSON.stringify(
  {
    manifest_version: 3,
    name: 'CBCMaterials AI Live Interview Coach',
    version: '1.0.0',
    description:
      'Listens to spoken interview questions via microphone, transcribes them live, and generates crisp STAR-method answers.',
    action: {
      default_popup: 'popup.html',
      default_title: 'AI Live Interview Coach',
    },
    side_panel: {
      default_path: 'popup.html',
    },
    permissions: ['sidePanel', 'storage'],
    host_permissions: ['https://www.cbcmaterials.shop/*'],
  },
  null,
  2
);

const POPUP_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>AI Live Interview Coach</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
    body { margin: 0; padding: 14px; width: 390px; min-height: 520px; background: #0f172a; color: #f8fafc; }
    h1 { font-size: 15px; margin: 0 0 4px; color: #38bdf8; }
    .sub { font-size: 11px; color: #94a3b8; margin-bottom: 10px; }
    .row { display: flex; gap: 6px; margin-bottom: 8px; }
    input, textarea { width: 100%; background: #1e293b; border: 1px solid #334155; color: #f8fafc; border-radius: 8px; padding: 8px; font-size: 12px; }
    button { border: none; border-radius: 8px; padding: 9px 12px; font-size: 12px; font-weight: 700; cursor: pointer; }
    .btn-mic { background: #dc2626; color: #fff; flex: 1; }
    .btn-mic.listening { background: #16a34a; }
    .btn-ask { background: #0284c7; color: #fff; flex: 1; }
    .card { margin-top: 10px; background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 10px; }
    .label { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: #38bdf8; margin-bottom: 4px; }
    .answer { font-size: 12.5px; line-height: 1.5; color: #f1f5f9; }
    ul { margin: 6px 0 0; padding-left: 16px; font-size: 11.5px; color: #cbd5e1; }
    .status { font-size: 11px; color: #fbbf24; margin-top: 6px; min-height: 15px; }
  </style>
</head>
<body>
  <h1>🎙️ AI Live Interview Q&amp;A Coach</h1>
  <div class="sub">Powered by CBCMATERIALS.SHOP • Pin to Chrome toolbar</div>
  <div class="row">
    <input id="role" placeholder="Target Role (e.g. Sales Executive)" />
    <input id="company" placeholder="Company (optional)" />
  </div>
  <textarea id="question" rows="3" placeholder="Click Start Listening to transcribe spoken questions live, or type a question here..."></textarea>
  <div class="row" style="margin-top:8px;">
    <button id="micBtn" class="btn-mic">🎙️ Start Listening</button>
    <button id="askBtn" class="btn-ask">✨ What should I say?</button>
  </div>
  <div class="row" style="margin-top:6px;">
    <button id="shortBtn" style="background:#334155;color:#fff;flex:1;font-size:11px;padding:6px;">⚡ Shorter</button>
    <button id="followBtn" style="background:#334155;color:#fff;flex:1;font-size:11px;padding:6px;">💡 Follow-Ups</button>
    <button id="recapBtn" style="background:#334155;color:#fff;flex:1;font-size:11px;padding:6px;">📝 Recap</button>
  </div>
  <div id="status" class="status"></div>
  <div id="result" class="card" style="display:none;">
    <div class="label">Spoken-Ready Answer</div>
    <div id="directAnswer" class="answer"></div>
    <div class="label" style="margin-top:10px;">Quick Cue Points</div>
    <ul id="keyPoints"></ul>
    <div class="label" style="margin-top:10px;">Follow-Up Tip</div>
    <div id="followUp" class="answer" style="font-size:11.5px;color:#93c5fd;"></div>
  </div>
  <script src="popup.js"></script>
</body>
</html>`;

const POPUP_JS = `const API_URL = 'https://www.cbcmaterials.shop/api/interview-coach';
const roleEl = document.getElementById('role');
const companyEl = document.getElementById('company');
const qEl = document.getElementById('question');
const micBtn = document.getElementById('micBtn');
const askBtn = document.getElementById('askBtn');
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');
const directEl = document.getElementById('directAnswer');
const pointsEl = document.getElementById('keyPoints');
const followEl = document.getElementById('followUp');

const shortBtn = document.getElementById('shortBtn');
const followBtn = document.getElementById('followBtn');
const recapBtn = document.getElementById('recapBtn');

let recognition = null;
let listening = false;
let pauseTimer = null;
let transcriptLog = [];

async function fetchAnswer(intent = 'answer') {
  const question = qEl.value.trim();
  if (intent !== 'recap' && intent !== 'follow_up' && !question) {
    statusEl.textContent = 'Speak or type a question first.';
    return;
  }
  statusEl.textContent = 'Crafting real-time copilot response...';
  askBtn.disabled = true;
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question,
        intent,
        transcriptHistory: transcriptLog.slice(-12).join('\\n'),
        roleTitle: roleEl.value.trim(),
        companyName: companyEl.value.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    directEl.textContent = data.directAnswer || '';
    pointsEl.innerHTML = (data.keyPoints || []).map((p) => '<li>' + p + '</li>').join('');
    followEl.textContent = data.followUpTip || '';
    resultEl.style.display = 'block';
    statusEl.textContent = 'Copilot answer ready!';
  } catch (err) {
    statusEl.textContent = err.message || 'Could not reach interview coach API.';
  } finally {
    askBtn.disabled = false;
  }
}

askBtn.addEventListener('click', () => fetchAnswer('answer'));
shortBtn.addEventListener('click', () => fetchAnswer('shorter'));
followBtn.addEventListener('click', () => fetchAnswer('follow_up'));
recapBtn.addEventListener('click', () => fetchAnswer('recap'));

micBtn.addEventListener('click', () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    statusEl.textContent = 'Speech recognition not supported in this browser. Type your question above.';
    return;
  }
  if (listening && recognition) {
    recognition.stop();
    listening = false;
    micBtn.textContent = '🎙️ Start Listening';
    micBtn.classList.remove('listening');
    statusEl.textContent = 'Stopped listening.';
    return;
  }
  recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    qEl.value = transcript.trim();
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => {
      if (qEl.value.trim().length > 10) fetchAnswer();
    }, 1800);
  };
  recognition.onerror = (e) => {
    statusEl.textContent = 'Mic error: ' + e.error;
  };
  recognition.onend = () => {
    listening = false;
    micBtn.textContent = '🎙️ Start Listening';
    micBtn.classList.remove('listening');
  };
  recognition.start();
  listening = true;
  micBtn.textContent = '⏹ Stop Listening';
  micBtn.classList.add('listening');
  statusEl.textContent = 'Listening live for spoken interview questions...';
});`;

const README_TXT = `CBCMATERIALS.SHOP — AI Live Interview Q&A Coach (Chrome Extension)
====================================================================

How to Install & Pin to Your Chrome Toolbar (30 seconds):
1. Unzip this folder on your computer.
2. Open Google Chrome and go to: chrome://extensions
3. Turn ON "Developer mode" (top right corner).
4. Click "Load unpacked" and select the unzipped folder.
5. Click the Puzzle icon in Chrome's toolbar and click the Pin icon next to "CBCMaterials AI Live Interview Coach".

How to Use:
- Click the pinned icon to open the Interview Coach popup.
- Enter your Target Role & Company (optional).
- Click "Start Listening" to transcribe spoken interview questions live via your microphone, or type a question and click "Answer Now".
- Receive an instant spoken-ready answer, quick cue bullets, and a follow-up question tip.
`;

export async function GET() {
  const zipBuffer = buildZip([
    { name: 'cbcmaterials-interview-coach/manifest.json', content: MANIFEST_JSON },
    { name: 'cbcmaterials-interview-coach/popup.html', content: POPUP_HTML },
    { name: 'cbcmaterials-interview-coach/popup.js', content: POPUP_JS },
    { name: 'cbcmaterials-interview-coach/README.txt', content: README_TXT },
  ]);

  return new NextResponse(new Uint8Array(zipBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="cbcmaterials-interview-coach-extension.zip"',
      'Cache-Control': 'no-store',
    },
  });
}
