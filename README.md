# SamenSpel: AI-gamebuilder (prototype)

Schoolproject: een webapp waarmee een groep (bijvoorbeeld vrienden op een feestje) samen een 2D-platformspel maakt over hun gedeelde interesses. Het spel draait op één gedeeld scherm, spelers doen mee met hun telefoon als controller, en een AI-gids leidt de groep met vragen en keuzes.

## Wat zit er in dit eerste prototype

1. **Lobby**: kamercode en QR-code (gesimuleerd), spelers toevoegen (max. 4).
2. **Interesses (vrij typen)**: iedereen typt op z'n telefoon wat hij of zij leuk vindt, bijvoorbeeld "Lord of the Rings". De AI herkent daar een thema in (fantasy, ruimte, eten, sport, ...).
3. **Spelkeuzes (vaste opties met uitleg)**: samen (PvE) of tegen elkaar (PvP), soort spel (race, verzamelen, vijanden verslaan), hoe de wereld eruitziet, wat voor vijanden (lopers, vliegers, springers, geen) en moeilijkheid. Elke optie legt in gewone taal uit wat hij betekent.
4. **AI bouwt het spel**: interesses en keuzes worden een speldescriptie (JSON) en een procedureel gegenereerd level.
5. **Spelen en aanpassen**: met toetsenbord of telefoon-knoppen. Bij PvP heeft iedereen een eigen score. Je kunt de AI wensen sturen zoals "moeilijker", "meer ringen", "tegen elkaar" of "nachtmodus".

De AI is in deze versie **gesimuleerd met sjablonen en trefwoorden**; er wordt nog geen taalmodel aangeroepen.

## Starten

Open `index.html` in een browser. Er is geen installatie of server nodig.

- Telefoons staan rechts als gesimuleerde controllers.
- Echte tweede controller: open `index.html#controller` in een tweede tabblad van dezelfde browser (werkt via `BroadcastChannel`). Voor echte telefoons is later een kleine server met WebSockets nodig.

### Toetsen

| Speler | Links | Rechts | Springen |
|---|---|---|---|
| 1 | ← | → | ↑ |
| 2 | A | D | W |
| 3 | J | L | I |
| 4 | F | H | T |

## Mogelijke volgende stappen

- Echte AI (bijv. Claude API) voor vragen, thema's en level-ontwerp in JSON.
- Echte multiplayer met telefoons via een WebSocket-server en een echte QR-code.
- Eigen interesses intypen in plaats van uit een lijst kiezen.
- Tekeningen of foto's van de groep als sprites gebruiken.
