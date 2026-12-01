// AI-GameBuilder server
// - serveert de webapp (public/)
// - koppelt telefoons aan het grote scherm via Socket.IO en een kamercode
// - maakt een echte QR-code per kamer
// - vraagt Claude om een speldescriptie (JSON); zonder API-sleutel valt de app terug op de trefwoorden-generator
import 'dotenv/config';
import express from 'express';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { Server } from 'socket.io';
import QRCode from 'qrcode';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const claude = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '20kb' }));
app.use(express.static(PUBLIC));
// QR-link voor telefoons: /c/ABCD opent de controller voor kamer ABCD
app.get('/c/:room', (req, res) => res.sendFile(path.join(PUBLIC, 'index.html')));
app.get('/api/status', (req, res) => res.json({ ai: !!claude, model: claude ? MODEL : null }));

// ---------- Claude: speldescriptie maken ----------
const Spec = z.object({
  title: z.string().describe('Korte, pakkende speltitel in het Nederlands'),
  intro: z.string().describe('Eén of twee enthousiaste zinnen van de AI-gids aan de groep, in het Nederlands'),
  theme_label: z.string().describe('Thema in één of twee woorden, bijv. "Fantasy"'),
  world_name: z.string().describe('Naam van de wereld, met lidwoord, bijv. "het Betoverde Rijk"'),
  night: z.boolean(),
  colors: z.object({
    sky_top: z.string(), sky_bottom: z.string(), ground: z.string(), platform: z.string(), hills: z.string(),
  }).describe('Kleuren als hex, bijv. "#1b2c4d"'),
  collectible: z.object({
    singular: z.string(), plural: z.string(),
    shape: z.enum(['star', 'ball', 'coin', 'diamond', 'heart', 'tri', 'note', 'ring']),
    color: z.string(),
  }),
  enemy_name: z.string().describe('Naam van de vijanden in meervoud, bijv. "orks"'),
});

const SYSTEM = `Je bent de AI-gids van AI-GameBuilder, een partyspel waarin een groep vrienden samen een simpel 2D-platformspel maakt.
Je krijgt de interesses die de spelers zelf hebben getypt en de spelkeuzes die ze samen hebben gemaakt.
Ontwerp daaruit één samenhangende spelwereld die verbindt wat de groep gemeen heeft.
Regels:
- Schrijf alles in het Nederlands, vrolijk en geschikt voor alle leeftijden.
- Laat je inspireren door de interesses, maar bedenk eigen namen voor de wereld, de verzamelobjecten en de vijanden.
- Kies kleuren die passen bij de wereld en de gekozen sfeer, met genoeg contrast tussen lucht, grond en platforms.
- Zet night op true als de sfeer donker is of de wereld duidelijk 's nachts speelt.`;

const hits = new Map();
function rateLimited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60_000);
  list.push(now); hits.set(ip, list);
  return list.length > 10;
}
const str = (v, n) => String(v ?? '').slice(0, n);

app.post('/api/generate', async (req, res) => {
  if (!claude) return res.status(503).json({ fallback: true, reason: 'Geen ANTHROPIC_API_KEY ingesteld' });
  if (rateLimited(req.ip)) return res.status(429).json({ fallback: true, reason: 'Te veel verzoeken' });
  const interests = (Array.isArray(req.body?.interests) ? req.body.interests : []).slice(0, 16).map(w => str(w, 40)).filter(Boolean);
  const c = req.body?.choices || {};
  const choices = Object.fromEntries(['modus', 'soort', 'sfeer', 'vijanden', 'moeilijkheid'].map(k => [k, str(c[k], 40)]));
  if (!interests.length) return res.status(400).json({ fallback: true, reason: 'Geen interesses' });
  try {
    const msg = await claude.messages.parse({
      model: MODEL,
      max_tokens: 2000,
      system: SYSTEM,
      output_config: { effort: 'low', format: zodOutputFormat(Spec) },
      messages: [{ role: 'user', content: `Interesses van de spelers:\n${interests.map(w => `- ${w}`).join('\n')}\n\nSpelkeuzes:\n${Object.entries(choices).map(([k, v]) => `- ${k}: ${v}`).join('\n')}` }],
    });
    if (msg.stop_reason === 'refusal' || !msg.parsed_output) {
      return res.status(502).json({ fallback: true, reason: msg.stop_reason === 'refusal' ? 'AI weigerde' : 'Geen geldige JSON' });
    }
    res.json({ ...msg.parsed_output, source: MODEL });
  } catch (err) {
    console.error('Claude-fout:', err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    res.status(502).json({ fallback: true, reason: 'AI niet bereikbaar' });
  }
});

// ---------- Socket.IO: kamers ----------
const server = createServer(app);
const io = new Server(server, { maxHttpBufferSize: 200_000 });
const rooms = new Map(); // code -> socket-id van het grote scherm

function lanIp() {
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) return a.address;
  return 'localhost';
}
function baseUrl(sock) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const h = sock.handshake.headers, host = h['x-forwarded-host'] || h.host || '';
  if (host && !/^(localhost|127\.)/.test(host)) return `${h['x-forwarded-proto'] || 'http'}://${host}`;
  return `http://${lanIp()}:${PORT}`; // lokaal: gebruik het wifi-adres zodat telefoons erbij kunnen
}
function newCode(want) {
  if (want && /^[A-Z]{4}$/.test(want) && !rooms.has(want)) return want;
  let c; do c = Array.from({ length: 4 }, () => 'BCDFGHJKLMNPRSTVWZ'[Math.random() * 18 | 0]).join(''); while (rooms.has(c));
  return c;
}

io.on('connection', sock => {
  sock.on('host:create', async (want, cb) => {
    if (typeof cb !== 'function') return;
    if (sock.data.room) rooms.delete(sock.data.room);
    const code = newCode(String(want || '').toUpperCase());
    rooms.set(code, sock.id); sock.data = { room: code, host: true };
    const url = `${baseUrl(sock)}/c/${code}`;
    cb({ code, url, qr: await QRCode.toDataURL(url, { margin: 1, width: 300 }), ai: !!claude, model: claude ? MODEL : null });
  });
  sock.on('ctl:join', (code, cb) => {
    code = String(code || '').toUpperCase();
    if (typeof cb !== 'function') return;
    if (!rooms.has(code)) return cb({ ok: false });
    sock.join('c:' + code); sock.data = { room: code, host: false };
    cb({ ok: true });
  });
  sock.on('msg', m => {
    const { room, host } = sock.data || {};
    if (!room || !m || typeof m !== 'object') return;
    if (host) { if (m.type === 'state') io.to('c:' + room).emit('msg', m); }
    else if (['join', 'act', 'hello'].includes(m.type) && rooms.has(room)) io.to(rooms.get(room)).emit('msg', m);
  });
  sock.on('disconnect', () => {
    const { room, host } = sock.data || {};
    if (host && rooms.get(room) === sock.id) { rooms.delete(room); io.to('c:' + room).emit('room:closed'); }
  });
});

server.listen(PORT, () => {
  console.log(`AI-GameBuilder draait op http://localhost:${PORT}`);
  console.log(`Telefoons op hetzelfde wifi: http://${lanIp()}:${PORT}`);
  console.log(claude ? `Claude staat aan (${MODEL})` : 'Geen ANTHROPIC_API_KEY: de trefwoorden-generator wordt gebruikt');
});
