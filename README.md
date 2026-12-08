# AI-GameBuilder

Schoolproject: een webapp waarmee een groep samen een 2D-platformspel maakt over hun gedeelde interesses. Het spel draait op één groot scherm, spelers doen mee met hun telefoon als controller, en een AI-gids leidt de groep met vragen en keuzes.

## Doelgroep

**Vriendengroepen en klassen (2 tot 12 spelers) die samen één spel willen maken**, bijvoorbeeld op een feestje, een spelletjesavond of in de les. Het doel is samenwerken: bij elke keuze wint de meerderheid, dus de groep overlegt. De keuzes bouwen op elkaar voort (het thema uit jullie interesses bepaalt de plaatjes, namen en vijanden die je bij de volgende vragen ziet), zodat het spel één geheel wordt en geen losse mix van tegenstrijdige wensen.

## Hoe het werkt

1. **Lobby**: het grote scherm toont een kamercode en een echte QR-code. Spelers scannen die met hun telefoon (max. 12, net als bij Mario Kart 8). Elke speler krijgt een eigen kleur.
2. **Interesses (vrij typen)**: iedereen typt op z'n telefoon wat hij of zij leuk vindt, bijvoorbeeld "Lord of the Rings".
3. **Eigen poppetje**: iedereen beschrijft op z'n telefoon hoe zijn of haar poppetje eruitziet, bijvoorbeeld "een groene draak met een kroon". Je ziet meteen een schets. Claude maakt er het echte poppetje van (vorm, kleuren, hoofddeksel, ogen en een extra zoals cape, vleugels of zwaard) en geeft het een naam. Daar speel je mee. Je spelerskleur wordt de kleur van je poppetje, overal: in de lobby, bij het stemmen, in het spel en bij de uitslag.
4. **Spelkeuzes (kaarten met plaatjes)**: samen (PvE) of tegen elkaar (PvP), soort spel, hoe de wereld eruitziet, wat voor vijanden en moeilijkheid. Elke keuze is een kaart met een plaatje en een korte titel; de uitleg staat eronder als ondertitel. De plaatjes en titels gebruiken jullie thema (bijv. "Orks verslaan", "Ringen verzamelen") en de sfeer die jullie al kozen.
   - **Timer**: elke vraag heeft een timer (keuzes 30 seconden, typen 45 seconden). Heeft de meerderheid gekozen, dan is er nog maximaal 10 seconden. Wie dan nog niet koos, krijgt een willekeurige keuze. Is iedereen klaar, dan gaat het meteen door. Met **+15 s** geef je de groep meer tijd.
5. **AI ontwerpt het spel**: de server vraagt Claude (Haiku) om een volledig spelontwerp in JSON: verhaal en missie, wereld en achtergrond, kleuren, natuurkunde (zwaartekracht, snelheid, sprong, dubbele sprong), vijanden (grootte, snelheid, achtervolgen), power-ups met eigen namen, en 3 tot 6 levelzones met grond, platforms (trap, bewegend), gevaren (stekels, lava), vijanden en verzamelobjecten. De browser controleert dat ontwerp en bouwt er het level mee.
6. **Spelen en aanpassen**: de telefoons worden controllers. De knoppen (moeilijker, nachtmodus, ...) werken direct. Een getypte wens, zoals "maak er een vulkaanwereld van", gaat naar Claude, die het ontwerp aanpast.

7. **Spel opslaan**: na het spelen druk je op **Spel opslaan**. Je krijgt een spelcode van 6 tekens en een deellink (`/?spel=CODE`). In het startscherm staat een galerij met opgeslagen spellen en een veld voor een spelcode. Een geladen spel slaat de vragen over: hetzelfde level, dezelfde wereld en regels. Spelers met dezelfde naam krijgen hun eigen poppetje terug; nieuwe spelers krijgen een poppetje uit het spel. Met het prullenbakje op een kaart in de galerij verwijder je een spel (na een bevestiging). Dat kan alleen in de browser waarin het spel is opgeslagen: de server geeft bij het opslaan een geheime sleutel mee, zodat niet iedereen andermans spellen kan weggooien.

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

Let op: het gratis plan van Render valt na een tijdje stil in slaap; de eerste keer laden duurt dan zo'n halve minuut. Opgeslagen spellen staan in `data/games.json`. Op het gratis plan wordt die map gewist bij een herstart of nieuwe deploy. Wil je spellen blijvend bewaren, koppel dan een schijf (Render "Disk", betaald) en zet `DATA_DIR` naar die schijf, of gebruik later een database.

## Toetsen (voor testen zonder telefoons)

| Speler | Links | Rechts | Springen |
|---|---|---|---|
| 1 | ← | → | ↑ |
| 2 | A | D | W |
| 3 | J | L | I |
| 4 | F | H | T |

Speler 5 tot en met 12 spelen met hun telefoon.

## Bestanden

- `server.js`: webserver, kamers, QR-code, de Claude-aanroep en opgeslagen spellen (`/api/games`)
- `data/games.json`: opgeslagen spellen (wordt vanzelf gemaakt, staat niet op GitHub)
- `public/index.html`: groot scherm, telefooncontroller (`/c/KAMERCODE`) en het spel
- `CHANGELOG.md`: wat er per versie veranderd is (versie 1 staat vast op de branch `versie-1`)
- `render.yaml`: instellingen voor Render
- `.env.example`: voorbeeld voor je eigen `.env`

`public/index.html` werkt ook los (zonder server) als preview, met gesimuleerde telefoons en zonder echte AI. Opgeslagen spellen bewaart de preview alleen in je eigen browser.
