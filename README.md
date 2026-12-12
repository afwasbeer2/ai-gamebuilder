# AI-GameBuilder

Schoolproject: een webapp waarmee een groep samen een compleet nieuw 2D-spel maakt over hun gedeelde interesses: een platformspel, race, puzzel, kaartspel, doolhof, balspel of iets wat nog niet bestaat. In versie 2 programmeert de AI het spel zelf. Het spel draait op één groot scherm, spelers doen mee met hun telefoon als controller, en een AI-gids leidt de groep met vragen en keuzes.

## Doelgroep

**Vriendengroepen en klassen (2 tot 12 spelers) die samen één spel willen maken**, bijvoorbeeld op een feestje, een spelletjesavond of in de les. Het doel is samenwerken: bij elke keuze wint de meerderheid, dus de groep overlegt. De keuzes bouwen op elkaar voort (het thema uit jullie interesses bepaalt de plaatjes, namen en vijanden die je bij de volgende vragen ziet), zodat het spel één geheel wordt en geen losse mix van tegenstrijdige wensen.

## Hoe het werkt

1. **Lobby**: het grote scherm toont een kamercode en een echte QR-code. Spelers scannen die met hun telefoon (max. 12, net als bij Mario Kart 8). Elke speler krijgt een eigen kleur.
2. **Interesses (vrij typen)**: iedereen typt op z'n telefoon wat hij of zij leuk vindt, bijvoorbeeld "Lord of the Rings".
3. **Eigen poppetje**: iedereen beschrijft op z'n telefoon hoe zijn of haar poppetje eruitziet, bijvoorbeeld "een groene draak met een kroon". Je ziet meteen een schets. Claude maakt er het echte poppetje van (vorm, kleuren, hoofddeksel, ogen en een extra zoals cape, vleugels of zwaard) en geeft het een naam. Daar speel je mee. Je spelerskleur wordt de kleur van je poppetje, overal: in de lobby, bij het stemmen, in het spel en bij de uitslag.
4. **Spelkeuzes (kaarten met plaatjes)**: eerst het soort spel (platform, race, puzzel, kaartspel, doolhof, balspel of "Verras ons!"). Daarna komen alleen de vragen die voor dat soort spel nodig zijn, zoals "Waarmee racen jullie?" bij een race of "Hoe win je het kaartspel?" bij een kaartspel, plus samen (PvE) of tegen elkaar (PvP) en de moeilijkheid. Alle vragen per soort spel en waarom staan in [docs/vragen-per-soort-spel.md](docs/vragen-per-soort-spel.md). Elke keuze is een kaart met een plaatje en een korte titel; de uitleg staat eronder als ondertitel. De plaatjes gebruiken jullie thema en de sfeer die jullie al kozen.
   - **Eigen ideeën**: één vraag is vrij: "Wat moet er zeker in jullie spel?" Iedereen mag één idee typen, zoals "de vloer is lava". De AI verwerkt die ideeën in de spelregels.
   - **Lock in**: je tikt eerst een keuze aan (wisselen mag) en drukt dan op **Lock in** om hem vast te zetten. Bij typvragen druk je op **Klaar**. Alleen vastgezette keuzes tellen mee en zijn zichtbaar op het grote scherm.
   - **Timer**: elke vraag heeft een timer (keuzes 30 seconden, typen 45 seconden). Heeft de meerderheid vastgezet, dan is er nog maximaal 10 seconden. Wie dan nog niet vastzette, houdt de keuze die hij of zij had aangetikt; wie niets koos, krijgt een willekeurige keuze. Heeft iedereen vastgezet, dan gaat het meteen door. Met **+15 s** geef je de groep meer tijd.
5. **De AI programmeert het spel (versie 2)**: de server stuurt alles naar Claude, die een compleet spel in JavaScript schrijft. Daarna:
   - controleert de server de code met een JavaScript-parser (`acorn`) op syntaxfouten; bij een fout krijgt Claude die meteen terug om te repareren;
   - zet de server in elke lus een "lusbewaker", zodat een lus die nooit stopt het spel netjes laat stoppen in plaats van de pagina te laten bevriezen;
   - speelt een **testspeler** het spel 5 seconden onzichtbaar met willekeurige knoppen. Loopt het vast, blijft het scherm leeg of is het meteen afgelopen, dan krijgt Claude de foutmelding terug (maximaal 2 reparaties);
   - lukt het niet, of is er geen AI (zoals in de losse preview), dan krijg je een reservespel van hetzelfde soort: een platformspel (versie 1), race, doolhof, balspel, puzzel of kaartspel. Die reservespellen gebruiken jullie antwoorden, bijvoorbeeld rondjes of van start naar finish, een zaklamp in het doolhof of twee teams.
6. **Spelen en aanpassen**: de telefoons worden controllers, met de knoppen die het spel nodig heeft (pijlen, en knop A en B met een eigen naam, zoals "Turbo"). Een wens, zoals "voeg een bonusronde toe", gaat naar Claude, die de code aanpast; de testspeler controleert de nieuwe versie voordat die start.

### Handmatige modus: gratis testen met claude.ai (versie 3)
Zonder API-sleutel (bijvoorbeeld in de losse preview) opent na de vragen een venster:
1. Klik **Kopieer prompt** en plak die in een nieuw gesprek op [claude.ai](https://claude.ai/new).
2. Kopieer het hele antwoord van Claude (een json-blok en een js-blok) en plak het in het tekstvak.
3. Klik **Test en start het spel**. De testspeler controleert het spel. Vindt die een fout, dan krijg je een reparatieprompt om in hetzelfde gesprek te plakken.

Heb je al een antwoord van Claude, bijvoorbeeld uit een eerder gesprek? Klik dan in de lobby op **Ik heb al code van Claude**. Je slaat alle vragen over: plak het antwoord, kies samen of tegen elkaar en start. De testspeler controleert het spel nog wel.

Ook wensen tijdens het spelen werken zo. Met **Sla over** speel je het reservespel. Dit gebruikt je eigen claude.ai-abonnement, dus er komen geen API-kosten bij.

### Hoe de gegenereerde spellen veilig blijven

De code die Claude schrijft draait in een **afgesloten zandbak**: een `<iframe sandbox="allow-scripts">` zonder `allow-same-origin`. Daardoor kan het spel niet bij de pagina eromheen, de cookies, de opgeslagen spellen of de sleutels. Een Content Security Policy blokkeert alle internetverkeer vanuit het spel. Het spel praat alleen via `postMessage` met de pagina: de pagina stuurt de knoppen van de telefoons, het spel meldt fouten en de uitslag. Het spel krijgt een vaste "speelomgeving" (spel-API) met functies voor knoppen, poppetjes tekenen, tekst en het einde van het spel.

7. **Spel opslaan**: na het spelen druk je op **Spel opslaan**. Je krijgt een spelcode van 6 tekens en een deellink (`/?spel=CODE`). In het startscherm staat een galerij met opgeslagen spellen en een veld voor een spelcode. Een geladen spel slaat de vragen over: hetzelfde level, dezelfde wereld en regels. Spelers met dezelfde naam krijgen hun eigen poppetje terug; nieuwe spelers krijgen een poppetje uit het spel. Met het prullenbakje op een kaart in de galerij verwijder je een spel (na een bevestiging). Dat kan alleen in de browser waarin het spel is opgeslagen: de server geeft bij het opslaan een geheime sleutel mee, zodat niet iedereen andermans spellen kan weggooien.

Zonder API-sleutel werkt alles ook: dan krijg je een reservespel (platformspel of voorbeeldspel). Tijdens het spelen zie je altijd een label: groen **"Geprogrammeerd door Claude"** (met het aantal reparaties) of oranje **"Reserve"** met de reden.

### Controleren of Claude echt meedoet

- Open `/api/status` op je server (bijv. `https://jouw-app.onrender.com/api/status`). Daar moet `"ai": true` staan. Staat er `false`, dan leest de server geen `ANTHROPIC_API_KEY`. Bij `lastError` staat de laatste fout van Claude.
- In de logs van de server (op Render: het tabblad **Logs**) zie je per spel `[code] Claude (claude-opus-5-5) ok in 74.2s, ...`, gevonden fouten (`[fix] probleem: ...`) en `[code] resultaat: werkt` of `mislukt`.
- Bij `code_stats` in `/api/status` staat hoeveel spellen meteen werkten, pas na een reparatie werkten of mislukten. Handig voor je verslag. (Deze tellers beginnen opnieuw als de server herstart.)

### Model en kosten

| Taak | Model (instelbaar) | Ongeveer per keer |
|---|---|---|
| Spelcode schrijven of aanpassen | `CODE_MODEL`, standaard `claude-opus-5-5` | $0,15 tot $0,40, en 1 tot 3 minuten wachten |
| Reparatie na een fout | zelfde model | ongeveer evenveel extra |
| Poppetjes en wensen in het platformspel (versie 1) | `CLAUDE_MODEL`, standaard `claude-haiku-5-5` | minder dan $0,01 |

Wil je het goedkoper of sneller, zet dan `CODE_MODEL=claude-sonnet-5-5` (ongeveer de helft) of `claude-haiku-5-5` (veel goedkoper, maar de code werkt vaker niet).

## Techniek

| Onderdeel | Gebruikt |
|---|---|
| Server | Node.js + Express |
| Telefoons koppelen | Socket.IO (kamers met een code van 4 letters) |
| QR-code | `qrcode` |
| AI | Claude API via `@anthropic-ai/sdk` met structured outputs (`zod`); spelcode met streaming |
| Codecontrole | `acorn` (syntax en lusbewaker op de server), testspeler in de browser |
| Game | Zandbak (sandbox-iframe) met vaste spel-API voor de spellen van Claude; eigen canvas-engine voor het platformspel |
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

Spellen van de AI (klik eerst op het spel):

| Speler | Pijlen | Knop A | Knop B |
|---|---|---|---|
| 1 | ← → ↑ ↓ | M | N |
| 2 | W A S D | Q | E |
| 3 | I J K L | U | O |
| 4 | T F G H | R | Y |

Platformspel (versie 1): speler 1 pijltjes, speler 2 A D W, speler 3 J L I, speler 4 F H T (links, rechts, springen).

Speler 5 tot en met 12 spelen met hun telefoon.

## Bestanden

- `server.js`: webserver, kamers, QR-code, de Claude-aanroep en opgeslagen spellen (`/api/games`)
- `data/games.json`: opgeslagen spellen (wordt vanzelf gemaakt, staat niet op GitHub)
- `public/index.html`: groot scherm, telefooncontroller (`/c/KAMERCODE`) en het spel
- `CHANGELOG.md`: wat er per versie veranderd is, en wat wel en niet lukt (versie 1 staat vast op de branch `versie-1`)
- `render.yaml`: instellingen voor Render
- `.env.example`: voorbeeld voor je eigen `.env`

`public/index.html` werkt ook los (zonder server) als preview, met gesimuleerde telefoons en zonder echte AI. Opgeslagen spellen bewaart de preview alleen in je eigen browser.
