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
import fs from 'node:fs';
import crypto from 'node:crypto';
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
app.use(express.json({ limit: '60kb' }));
app.use(express.static(PUBLIC));
// QR-link voor telefoons: /c/ABCD opent de controller voor kamer ABCD
app.get('/c/:room', (req, res) => res.sendFile(path.join(PUBLIC, 'index.html')));
app.get('/api/status', (req, res) => res.json({ ai: !!claude, model: claude ? MODEL : null, lastError }));

// ---------- Spellen opslaan: spelcode, galerij en deellink ----------
// Opgeslagen in data/games.json (map instelbaar met DATA_DIR). Let op: op het gratis Render-plan
// wordt deze map gewist bij een herstart; koppel daar een schijf of database voor blijvende opslag.
const DATA_DIR = process.env.DATA_DIR || path.join(DIR, 'data');
const GAMES_FILE = path.join(DATA_DIR, 'games.json');
let games = [];
try { games = JSON.parse(fs.readFileSync(GAMES_FILE, 'utf8')); if (!Array.isArray(games)) games = []; } catch { games = []; }
function saveGames() {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(GAMES_FILE + '.tmp', JSON.stringify(games)); fs.renameSync(GAMES_FILE + '.tmp', GAMES_FILE); }
  catch (e) { console.error('[games] opslaan mislukt:', e.message); }
}
const CODE_CHARS = 'BCDFGHJKLMNPQRSTVWXZ23456789';
const newGameCode = () => { let c; do { c = Array.from({ length: 6 }, () => CODE_CHARS[Math.random() * CODE_CHARS.length | 0]).join(''); } while (games.some(g => g.code === c)); return c; };
const hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#22375e';
const summary = g => ({ code: g.code, title: str(g.spec?.title, 70), world: str(g.spec?.world_name, 60), created: g.created,
  players: (g.players || []).map(p => str(p?.name, 14)).slice(0, 12), sky: [hex(g.spec?.colors?.sky_top), hex(g.spec?.colors?.sky_bottom)], ground: hex(g.spec?.colors?.ground),
  mode: g.cfg?.mode === 'pvp' ? 'pvp' : 'pve', type: ['race', 'collect', 'defeat'].includes(g.cfg?.type) ? g.cfg.type : 'race', source: str(g.source, 40) });
app.post('/api/games', (req, res) => {
  if (rateLimited(req.ip)) return res.status(429).json({ reason: 'Te veel verzoeken, probeer het zo opnieuw' });
  const b = req.body || {};
  if (!b.spec || typeof b.spec !== 'object' || typeof b.spec.title !== 'string' || !b.cfg || typeof b.cfg !== 'object')
    return res.status(400).json({ reason: 'Geen geldig spel' });
  const g = { code: newGameCode(), key: crypto.randomBytes(16).toString('hex'), created: new Date().toISOString(), spec: b.spec, cfg: b.cfg, source: str(b.source, 40),
    interests: Array.isArray(b.interests) ? b.interests.slice(0, 36).map(w => str(w, 40)) : [],
    players: Array.isArray(b.players) ? b.players.slice(0, 12).map(p => ({ name: str(p?.name, 14), description: str(p?.description, 80) })) : [] };
  games.unshift(g); games = games.slice(0, 500); saveGames();
  console.log(`[games] opgeslagen: ${g.code} "${str(g.spec.title, 70)}"`);
  res.json({ code: g.code, key: g.key }); // met de sleutel kan alleen de browser die opsloeg het spel verwijderen
});
app.get('/api/games', (req, res) => res.json(games.slice(0, 30).map(summary)));
app.get('/api/games/:code', (req, res) => {
  const g = games.find(g => g.code === String(req.params.code).toUpperCase());
  g ? res.json({ ...g, key: undefined }) : res.status(404).json({ reason: 'Geen spel gevonden met deze code' });
});
app.delete('/api/games/:code', (req, res) => {
  if (rateLimited(req.ip)) return res.status(429).json({ reason: 'Te veel verzoeken, probeer het zo opnieuw' });
  const code = String(req.params.code).toUpperCase(), g = games.find(g => g.code === code);
  if (!g) return res.status(404).json({ reason: 'Geen spel gevonden met deze code' });
  const key = String(req.get('x-game-key') || '');
  if (!g.key || key.length !== g.key.length || !crypto.timingSafeEqual(Buffer.from(key), Buffer.from(g.key)))
    return res.status(403).json({ reason: 'Alleen wie dit spel heeft opgeslagen kan het verwijderen' });
  games = games.filter(x => x !== g); saveGames();
  console.log(`[games] verwijderd: ${code}`);
  res.json({ ok: true });
});

// ---------- Claude: speldescriptie maken ----------
// De AI bepaalt het hele spel: wereld, kleuren, achtergrond, natuurkunde, power-ups, vijandgedrag,
// levelzones met gevaren, doel en verhaal. De browser controleert alles en vult ontbrekende delen aan.
const Zone = z.object({
  name: z.string().describe('Naam van dit deel van het level, bijv. "De Wankele Brug"'),
  length: z.enum(['short', 'medium', 'long']),
  ground: z.enum(['solid', 'gaps', 'islands']).describe('solid = doorlopende grond, gaps = gaten om over te springen, islands = kleine eilandjes'),
  platforms: z.enum(['few', 'many', 'stairs', 'moving']).describe('stairs = trap omhoog, moving = bewegende platforms'),
  hazard: z.enum(['none', 'spikes', 'lava']).describe('spikes = stekels op de grond, lava = de gaten zijn lava'),
  enemies: z.number().int().describe('0 tot 4'),
  items: z.number().int().describe('0 tot 8 verzamelobjecten'),
  powerup: z.boolean().describe('of er in deze zone een power-upblok staat'),
});
const Spec = z.object({
  title: z.string().describe('Korte, pakkende speltitel in het Nederlands'),
  intro: z.string().describe('Eén of twee enthousiaste zinnen van de AI-gids die het verhaal neerzetten'),
  goal_text: z.string().describe('De missie in de wereld van het verhaal, één zin'),
  theme_label: z.string().describe('Thema in één of twee woorden'),
  world_name: z.string().describe('Naam van de wereld, met lidwoord'),
  night: z.boolean(),
  backdrop: z.enum(['hills', 'mountains', 'city', 'trees', 'clouds', 'crystals', 'waves']),
  colors: z.object({
    sky_top: z.string(), sky_bottom: z.string(), ground: z.string(), platform: z.string(),
    hills: z.string(), enemy: z.string(), accent: z.string(),
  }).describe('Hex-kleuren zoals "#1b2c4d"'),
  collectible: z.object({
    singular: z.string(), plural: z.string(),
    shape: z.enum(['star', 'ball', 'coin', 'diamond', 'heart', 'tri', 'note', 'ring']),
    color: z.string(),
  }),
  enemy: z.object({
    name: z.string().describe('Naam van de vijanden in meervoud'),
    size: z.enum(['small', 'normal', 'big']),
    speed: z.enum(['slow', 'normal', 'fast']),
    chases: z.boolean().describe('true = vijanden komen achter spelers aan als die dichtbij zijn'),
  }),
  physics: z.object({
    gravity: z.enum(['low', 'normal', 'high']).describe('low = zweverig zoals op de maan'),
    speed: z.enum(['slow', 'normal', 'fast']),
    jump: z.enum(['low', 'normal', 'high']),
    double_jump: z.boolean(),
  }),
  powerups: z.array(z.object({
    kind: z.enum(['speed', 'super_jump', 'shield', 'magnet', 'double_jump', 'slow_enemies']),
    name: z.string().describe('Eigen naam die bij de wereld past'),
    description: z.string().describe('Korte uitleg voor spelers'),
  })).describe('0 tot 3 power-ups'),
  goal: z.object({ time_limit_seconds: z.number().int().describe('30 tot 120, alleen gebruikt bij verzamelen') }),
  zones: z.array(Zone).describe('3 tot 6 zones die samen het level vormen, van makkelijk naar spannend'),
  characters: z.array(z.object({
    player_name: z.string().describe('Precies de naam van de speler'),
    character_name: z.string().describe('Leuke naam voor het poppetje'),
    body_color: z.string(), accent_color: z.string(),
    shape: z.enum(['blob', 'round', 'tall', 'square']),
    hat: z.enum(['none', 'cap', 'crown', 'wizard', 'helmet', 'ears', 'horns', 'bow', 'antenna']),
    eyes: z.enum(['normal', 'big', 'sleepy', 'angry', 'visor']),
    extra: z.enum(['none', 'cape', 'scarf', 'wings', 'tail', 'sword', 'backpack', 'glasses']),
  })).describe('Precies één poppetje per speler, gemaakt van hun eigen omschrijving'),
});

const SYSTEM = `Je bent de AI-gids en game-ontwerper van AI-GameBuilder, een partyspel waarin een groep vrienden samen een 2D-platformspel maakt.
Je krijgt de interesses die de spelers zelf hebben getypt en de spelkeuzes die ze samen hebben gemaakt. Jij ontwerpt het complete spel.
Regels:
- Schrijf alles in het Nederlands, vrolijk en geschikt voor alle leeftijden.
- Verbind de interesses van de spelers tot één verhaal. Laat je inspireren, maar bedenk eigen namen voor de wereld, zones, objecten, vijanden en power-ups.
- Maak het ontwerp echt passend en verrassend: kies natuurkunde, achtergrond, zones, gevaren, vijandgedrag en power-ups die bij het verhaal horen. Een ruimtespel kan lage zwaartekracht hebben, een vulkaanwereld lava, een stad een trap omhoog.
- Respecteer de spelkeuzes: bij "Geen vijanden" zet je enemies overal op 0; bij "Rustig" weinig gevaren; bij "Chaos" veel gevaren en vijanden.
- Kies kleuren met genoeg contrast tussen lucht, grond, platforms, vijanden en verzamelobjecten.
- Zet night op true als de sfeer donker is of de wereld duidelijk 's nachts speelt.
- Elke speler heeft zelf een poppetje omschreven. Maak daarvan een poppetje dat er zo goed mogelijk op lijkt met de beschikbare onderdelen (vorm, kleuren, hoofddeksel, ogen, extra) en geef het een leuke naam. Een draak krijgt bijvoorbeeld hoorns, vleugels of een staart. Gebruik de spelersnaam precies zoals gegeven. Heeft een speler niets omschreven, verzin dan zelf iets passends bij de wereld.`;

const WISH_SYSTEM = `${SYSTEM}
Nu speelt de groep al. Je krijgt het huidige spelontwerp (JSON) en een wens van de spelers.
Pas het ontwerp aan zodat de wens uitkomt, en laat de rest zoveel mogelijk hetzelfde. Geef het volledige nieuwe ontwerp terug en schrijf in "reply" in één of twee zinnen wat je hebt veranderd. Als de wens niet kan, leg dat vriendelijk uit in "reply" en laat het ontwerp gelijk.`;
const WishOut = z.object({ reply: z.string(), spec: Spec });

// Kleine verrassing per aanvraag, zodat hetzelfde verzoek niet steeds hetzelfde spel geeft
const TWISTS = ['Verras met een ongewone combinatie van natuurkunde en gevaren.', 'Geef het level een duidelijke opbouw met een spannende finale.', 'Laat de zones samen een kleine reis vertellen.', 'Kies een gedurfd kleurenpalet.', 'Bedenk grappige namen voor de power-ups.', 'Maak de wereld een beetje vreemd en magisch.'];
const twist = () => TWISTS[Math.random() * TWISTS.length | 0];

const hits = new Map();
function rateLimited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60_000);
  list.push(now); hits.set(ip, list);
  return list.length > 20;
}
const str = (v, n) => String(v ?? '').slice(0, n);
let lastError = null;

async function askClaude(system, user, schema, label) {
  const t0 = Date.now();
  try {
    const msg = await claude.messages.parse({
      model: MODEL, max_tokens: 6000, system,
      output_config: { effort: 'low', format: zodOutputFormat(schema) },
      messages: [{ role: 'user', content: user }],
    });
    if (msg.stop_reason === 'refusal') throw new Error('Claude weigerde het verzoek');
    if (!msg.parsed_output) throw new Error(`Geen geldige JSON (stop_reason: ${msg.stop_reason})`);
    console.log(`[${label}] Claude ok in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    lastError = null;
    return msg.parsed_output;
  } catch (err) {
    const why = err instanceof Anthropic.APIError ? `API-fout ${err.status}: ${err.message}` : err.message;
    console.error(`[${label}] Claude mislukt na ${((Date.now() - t0) / 1000).toFixed(1)}s: ${why}`);
    lastError = why;
    throw new Error(why);
  }
}
function guard(req, res) {
  if (!claude) { res.status(503).json({ fallback: true, reason: 'Geen ANTHROPIC_API_KEY ingesteld op de server' }); return false; }
  if (rateLimited(req.ip)) { res.status(429).json({ fallback: true, reason: 'Te veel verzoeken, probeer het zo opnieuw' }); return false; }
  return true;
}
function readChoices(c = {}) {
  return Object.fromEntries(['modus', 'soort', 'sfeer', 'vijanden', 'moeilijkheid'].map(k => [k, str(c[k], 40)]));
}
const listText = o => Object.entries(o).map(([k, v]) => `- ${k}: ${v}`).join('\n');

app.post('/api/generate', async (req, res) => {
  if (!guard(req, res)) return;
  const interests = (Array.isArray(req.body?.interests) ? req.body.interests : []).slice(0, 16).map(w => str(w, 40)).filter(Boolean);
  if (!interests.length) return res.status(400).json({ fallback: true, reason: 'Geen interesses ontvangen' });
  const choices = readChoices(req.body?.choices);
  const chars = (Array.isArray(req.body?.characters) ? req.body.characters : []).slice(0, 4).map(c => ({ player: str(c?.player, 14), description: str(c?.description, 80) })).filter(c => c.player);
  console.log(`[generate] interesses: ${interests.join(', ')} | keuzes: ${Object.values(choices).join(', ')}`);
  try {
    const spec = await askClaude(SYSTEM, `Interesses van de spelers:\n${interests.map(w => `- ${w}`).join('\n')}\n\nSpelkeuzes:\n${listText(choices)}\n\nPoppetjes die de spelers zelf omschreven:\n${chars.map(c => `- ${c.player}: ${c.description || '(niets omschreven)'}`).join('\n') || '- (geen)'}\n\nExtra: ${twist()}`, Spec, 'generate');
    res.json({ spec, source: MODEL });
  } catch (e) { res.status(502).json({ fallback: true, reason: e.message }); }
});

app.post('/api/wish', async (req, res) => {
  if (!guard(req, res)) return;
  const wish = str(req.body?.wish, 200).trim();
  const current = JSON.stringify(req.body?.spec ?? {}).slice(0, 12000);
  if (!wish) return res.status(400).json({ fallback: true, reason: 'Lege wens' });
  console.log(`[wish] "${wish}"`);
  try {
    const out = await askClaude(WISH_SYSTEM, `Spelkeuzes:\n${listText(readChoices(req.body?.choices))}\n\nHuidig ontwerp:\n${current}\n\nWens van de spelers: ${wish}`, WishOut, 'wish');
    res.json({ ...out, source: MODEL });
  } catch (e) { res.status(502).json({ fallback: true, reason: e.message }); }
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
