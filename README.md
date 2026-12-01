# SamenSpel: AI-gamebuilder (prototype)

Schoolproject: een webapp waarmee een groep (bijvoorbeeld vrienden op een feestje) samen een 2D-platformspel maakt over hun gedeelde interesses. Het spel draait op één gedeeld scherm, spelers doen mee met hun telefoon als controller, en een AI-gids leidt de groep met vragen en keuzes.

## Wat zit er in dit eerste prototype

1. **Lobby**: kamercode en QR-code (gesimuleerd), spelers toevoegen (max. 4).
2. **Vragen van de AI-gids**: interesses kiezen, held kiezen, missie kiezen, moeilijkheid kiezen. De telefoons stemmen, het grote scherm toont de uitslag live.
3. **AI bouwt het spel**: een thema-mix (bijv. Ruimte × Pizza) bepaalt wereld, kleuren, held, verzamelobjecten en vijanden. Het level wordt procedureel gegenereerd.
4. **Spelen en aanpassen**: samen spelen met toetsenbord of telefoon-knoppen, en wensen aan de AI vragen zoals "moeilijker", "meer sterren", "nachtmodus" of een ander thema.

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
