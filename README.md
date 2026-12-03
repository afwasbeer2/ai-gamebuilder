# AI-GameBuilder

Schoolproject: een webapp waarmee een groep (bijvoorbeeld vrienden op een feestje) samen een 2D-platformspel maakt over hun gedeelde interesses. Het spel draait op één groot scherm, spelers doen mee met hun telefoon als controller, en een AI-gids leidt de groep met vragen en keuzes.

## Hoe het werkt

1. **Lobby**: het grote scherm toont een kamercode en een echte QR-code. Spelers scannen die met hun telefoon (max. 4).
2. **Interesses (vrij typen)**: iedereen typt op z'n telefoon wat hij of zij leuk vindt, bijvoorbeeld "Lord of the Rings".
3. **Eigen poppetje**: iedereen beschrijft op z'n telefoon hoe zijn of haar poppetje eruitziet, bijvoorbeeld "een groene draak met een kroon". Je ziet meteen een schets. Claude maakt er het echte poppetje van (vorm, kleuren, hoofddeksel, ogen en een extra zoals cape, vleugels of zwaard) en geeft het een naam. Daar speel je mee.
4. **Spelkeuzes (vaste opties met uitleg)**: samen (PvE) of tegen elkaar (PvP), soort spel, hoe de wereld eruitziet, wat voor vijanden en moeilijkheid. Elke optie legt in gewone taal uit wat hij betekent.
5. **AI ontwerpt het spel**: de server vraagt Claude (Haiku) om een volledig spelontwerp in JSON: verhaal en missie, wereld en achtergrond, kleuren, natuurkunde (zwaartekracht, snelheid, sprong, dubbele sprong), vijanden (grootte, snelheid, achtervolgen), power-ups met eigen namen, en 3 tot 6 levelzones met grond, platforms (trap, bewegend), gevaren (stekels, lava), vijanden en verzamelobjecten. De browser controleert dat ontwerp en bouwt er het level mee.
6. **Spelen en aanpassen**: de telefoons worden controllers. De knoppen (moeilijker, nachtmodus, ...) werken direct. Een getypte wens, zoals "maak er een vulkaanwereld van", gaat naar Claude, die het ontwerp aanpast.

Zonder API-sleutel werkt alles ook: dan gebruikt de app de ingebouwde reservegenerator. Tijdens het spelen zie je altijd een label: groen **"Ontworpen door Claude"** of oranje **"Reservegenerator"** met de reden.

### Controleren of Claude echt meedoet

- Open `/api/status` op je server (bijv. `https://jouw-app.onrender.com/api/status`). Daar moet `"ai": true` staan. Staat er `false`, dan leest de server geen `ANTHROPIC_API_KEY`. Bij `lastError` staat de laatste fout van Claude.
- In de logs van de server (op Render: het tabblad **Logs**) zie je per spel `[generate] Claude ok in 3.1s` of `[generate] Claude mislukt: ...` met de reden.

## Techniek

| Onderdeel | Gebruikt |
|---|---|
| Server | Node.js + Express |
| Telefoons koppelen | Socket.IO (kamers met een code van 4 letters) |
| QR-code | `qrcode` |
| AI | Claude API (`claude-haiku-5-5`) via `@anthropic-ai/sdk`, met structured outputs (`zod`) |
| Game | Eigen canvas-engine in `public/index.html` |
| Hosting | Render (zie `render.yaml`) |

De API-sleutel staat alleen op de server, nooit in de browser.

## Lokaal starten

Je hebt [Node.js](https://nodejs.org) 20 of nieuwer nodig.

```bash
npm install
cp .env.example .env      # zet hierin je ANTHROPIC_API_KEY (optioneel)
npm start
```

Open daarna `http://localhost:3000` op je laptop (het grote scherm). In de terminal staat ook het wifi-adres, bijvoorbeeld `http://192.168.1.20:3000`. Telefoons op **hetzelfde wifi-netwerk** kunnen de QR-code scannen en meedoen. Je kunt ook gesimuleerde spelers toevoegen op het grote scherm.

Een API-sleutel maak je op [console.anthropic.com](https://console.anthropic.com) onder "API Keys". Zet de sleutel **nooit** in de code of op GitHub; `.env` staat in `.gitignore`.

## Online zetten op Render

1. Maak een account op [render.com](https://render.com) en koppel je GitHub.
2. Kies **New → Blueprint** en selecteer deze repository. Render leest `render.yaml`.
3. Vul bij de omgevingsvariabele `ANTHROPIC_API_KEY` je sleutel in.
4. Na het deployen krijg je een adres zoals `https://ai-gamebuilder.onrender.com`. De QR-code gebruikt dat adres automatisch, zodat telefoons via mobiel internet mee kunnen doen.

Let op: het gratis plan van Render valt na een tijdje stil in slaap; de eerste keer laden duurt dan zo'n halve minuut.

## Toetsen (voor testen zonder telefoons)

| Speler | Links | Rechts | Springen |
|---|---|---|---|
| 1 | ← | → | ↑ |
| 2 | A | D | W |
| 3 | J | L | I |
| 4 | F | H | T |

## Bestanden

- `server.js`: webserver, kamers, QR-code en de Claude-aanroep
- `public/index.html`: groot scherm, telefooncontroller (`/c/KAMERCODE`) en het spel
- `render.yaml`: instellingen voor Render
- `.env.example`: voorbeeld voor je eigen `.env`

`public/index.html` werkt ook los (zonder server) als preview, met gesimuleerde telefoons en zonder echte AI.
