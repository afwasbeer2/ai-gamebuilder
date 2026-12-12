# Versies

## Versie 3 (in ontwikkeling)

### Doel
Gratis testen met de echte Claude. De app praat normaal via de API met Claude, en die kost geld per spel en hoort niet bij een claude.ai-abonnement. In de handmatige modus doe je zelf het "praten": de app geeft de prompt, jij plakt die in claude.ai en plakt het antwoord terug.

### Wat er veranderd is
- **Handmatige modus**: is er geen API-sleutel (de losse preview, of een server zonder sleutel), dan opent na de vragen een venster met de volledige prompt en een kopieerknop. Plak die in een nieuw gesprek op claude.ai, kopieer het hele antwoord van Claude en plak het in het tekstvak. Met "Sla over" krijg je het reservespel, zoals eerst.
- **Dezelfde controles als met de API**: de code gaat door dezelfde zandbak, syntaxcontrole, lusbewaker en testspeler. Met een server erbij controleert de server de syntax met `acorn` (nieuw: `/api/check-code`, werkt zonder sleutel). In de losse preview zet de browser zelf de lusbewaker in de lussen, en vangt de zandbak syntaxfouten op.
- **Reparatieprompt**: vindt de testspeler een fout, dan toont het venster de foutmelding en een korte reparatieprompt voor hetzelfde gesprek, of een volledige prompt voor een nieuw gesprek. Dat herhaalt zich tot het spel werkt of je overslaat.
- **Wensen en reparaties tijdens het spelen** werken ook handmatig: een wens ("maak het sneller") of "Laat repareren via claude.ai" opent hetzelfde venster.
- **Antwoordformaat**: in de handmatige prompt vraagt de app om een ```json blok (titel, uitleg, knoppen, kleuren, poppetjes) en een ```js blok (de code), zonder artifact. De app leest ook een antwoord met alleen code; dan vult hij de rest zelf in.
- **Ik heb al code van Claude**: in de lobby staat naast Start een knop om meteen een antwoord van claude.ai te plakken, zonder alle vragen opnieuw te doorlopen. Je kiest samen of tegen elkaar en typt eventueel de interesses. De testspeler controleert het spel nog wel. Handig voor de 10 spellen-test (experiment 27.1).
- **Plakken zonder codeblokken**: valt bij het kopiëren de ``` weg, dan herkent de app nu zelf het json-deel aan het begin en de code erachter. Eerder gaf dat een syntaxfout (gevonden bij spel 1 van experiment 27.1). Bij "Ik heb al code van Claude" kies je nu ook de moeilijkheid.
- **Eén prompt voor allebei**: de systeemprompt staat nu in `public/index.html` (`prompt-code` en `prompt-fix`). De server leest hem daar, zodat API en handmatige modus precies dezelfde tekst gebruiken.

### Wat wel lukt (getest)
Getest met geplakte antwoorden, in de losse preview en met een server zonder sleutel:
- Rommel zonder code, een fout tijdens het spelen, een syntaxfout en een oneindige lus geven elk een duidelijke melding en een reparatieprompt; daarna start een goed antwoord het spel met poppetjes, titel en knoppen uit het json-blok.
- Een wens via claude.ai past het spel aan; "Sla over" geeft het reservespel.
- De API-route werkt nog zoals in versie 2.

### Wat (nog) niet lukt of onzeker is
- **Nog niet getest met een echt antwoord van claude.ai**: of Claude daar netjes het formaat volgt (en geen artifact maakt), moet Mart uitproberen. Maakt Claude toch een artifact, kopieer dan de code uit het artifact en plak die.
- **Meer klikwerk**: kopiëren en plakken per spel en per reparatie. Voor een klas is de API-route handiger.
- **Lusbewaker in de losse preview** werkt alleen voor lussen met accolades `{ }`. Zonder server wordt een lus zonder accolades niet bewaakt.
- Het abonnement heeft een limiet op het aantal berichten; lange spellen tellen zwaar mee.

## Versie 2 (vastgelegd in branch `versie-2`)

### Doel
Niet alleen platformspellen, maar elk soort 2D-spel: van puzzels en races tot kaartspellen. De prompts en keuzes van de groep worden samengevoegd, en de AI programmeert daar een totaal origineel spel van.

### Wat er veranderd is
- **Lock in**: een keuze gaat niet meer meteen door. Je tikt eerst een antwoord aan (wisselen mag) en zet het dan vast met **Lock in** (bij typvragen **Klaar**). Alleen vastgezette keuzes tellen voor de timer en de meerderheid, en alleen die zie je op het grote scherm.
- **Reservespel per soort spel**: zonder AI (de losse preview, of de server zonder API-sleutel) werd het altijd "Hoger of lager" of "Muntenjacht", wat je ook koos. Nu is er voor elk soort spel een eigen voorbeeldspel dat de antwoorden gebruikt: **Race** (rondjes, van start naar finish of overleven; voertuig, te voet, vliegend of rijdier; obstakels of power-ups), **Doolhof** (uitgang, schatten of achtervolger; zaklamp; schuivende muren), **Balspel** (voetbal, basketbal, over het net of dubbelbal; twee teams, iedereen voor zich of samen tegen de computer; op tijd of tot 5 punten) en **Puzzel** (kleuren matchen, geheugen, codekraker of blokken duwen; rustig of tegen de klok). Platformspel gebruikt het spel uit versie 1, kaartspel "Hoger of lager". Bij "Verras ons!" kiest het reservespel op basis van het gevoel en het camerastandpunt.
- **Keuzes in de spelcode**: elk spel krijgt de ruwe antwoorden ook als `g.theme.choices` (bijv. `{track:'laps', vehicle:'car'}`).
- **Vragen per soort spel**: na "Wat voor soort spel wordt het?" stelt de gids alleen de vragen die voor dat soort spel nodig zijn, bijvoorbeeld bij een race "Waarmee racen jullie?" en bij een kaartspel "Spelen jullie om de beurt of tegelijk?". De sfeervraag staat alleen nog bij het platformspel. Alle antwoorden gaan als "vraag: antwoord" naar Claude. Zie [docs/vragen-per-soort-spel.md](docs/vragen-per-soort-spel.md) voor alle vragen en waarom ze er zijn.
- **Nieuwe vragenronde**: interesses, eigen poppetje, soort spel (platform, race, puzzel, kaartspel, doolhof, balspel of "Verras ons!"), samen of tegen elkaar, de vragen van dat soort spel, een eigen idee per speler ("Wat moet er zeker in jullie spel?") en moeilijkheid. Elk antwoord heeft een eigen plaatje.
- **Claude programmeert het spel zelf** (aanpak A uit het onderzoek). Claude krijgt een vaste speelomgeving met een kleine spel-API (`init`, `update`, `draw`, knoppen per speler, poppetjes tekenen, `g.end`) en een werkend voorbeeldspel. Het model is standaard Claude Opus 5.5 en is instelbaar met `CODE_MODEL`.
- **Veilige zandbak**: het spel draait in een `<iframe sandbox="allow-scripts">` zonder toegang tot de pagina, cookies of internet (Content Security Policy). Het praat alleen via `postMessage`.
- **Betrouwbaarheid, in vier lagen**:
  1. Structured outputs: Claude levert altijd geldige JSON met titel, uitleg, knoppen, kleuren, poppetjes en code.
  2. Syntaxcontrole op de server met `acorn`; bij een fout krijgt Claude die meteen terug.
  3. Lusbewaker: in elke lus zet de server een teller. Een lus die nooit stopt, geeft een duidelijke fout in plaats van een bevroren pagina.
  4. Testspeler: het spel draait eerst 5 seconden onzichtbaar met willekeurige knoppen. Bij een fout, een leeg scherm of een spel dat meteen afgelopen is, krijgt Claude de foutmelding met regelnummer terug. Maximaal 2 reparaties.
- **Reservespel** als het niet lukt of als er geen API-sleutel is: een voorbeeldspel van hetzelfde soort in jullie thema (zie hierboven).
- **Telefoonknoppen per spel**: het spel kiest zelf welke pijlen het nodig heeft en geeft knop A en B een naam (bijv. "Turbo").
- **Aanpassen met wensen**: een wens gaat met de huidige code naar Claude, die de code aanpast; de testspeler controleert de nieuwe versie. Loopt een spel tijdens het spelen vast, dan verschijnt een knop "Laat de AI het repareren".
- **Opslaan** werkt ook voor de nieuwe spellen (de code wordt mee opgeslagen).
- **Meten**: `/api/status` telt hoeveel spellen meteen werkten, pas na een reparatie werkten of mislukten (`code_stats`).

### Wat wel lukt (getest)
Getest met een nagebootste Claude (een testserver die vaste antwoorden geeft) en zonder API-sleutel:
- De hele ronde van vragen tot spelen, met gesimuleerde telefoons en met een echte telefooncontroller; de telefoonknoppen besturen het poppetje in het spel.
- Een spel met een **fout tijdens het spelen** (bijvoorbeeld een functie die niet bestaat): de testspeler vindt de fout met regelnummer en Claude repareert het.
- Een spel met een **syntaxfout**: de server vangt het af en laat Claude het repareren voordat de browser het ziet.
- Een spel met een **oneindige lus**: de lusbewaker stopt het, de testspeler meldt het en Claude repareert het. Zonder lusbewaker liep de hele browser vast.
- Een spel dat **niets tekent**: de testspeler ziet een leeg scherm en Claude repareert het.
- Een **wens** aanpassen, opslaan, laden via deellink en verwijderen.
- **Zonder AI**: de reservespellen werken voor elk soort spel, ook in de losse preview.
- **Vragen per soort spel**: voor alle zeven soorten spel komen de juiste vragen, ook op de telefoon, en de antwoorden komen bij Claude aan.
- **Lock in** op een echte telefoon: kiezen, wisselen, vastzetten; na vastzetten verandert een tik niets meer en de vraag gaat pas door als iedereen vastzette.
- **Reservespellen**: alle 4 nieuwe spellen zijn met elke combinatie van antwoorden (80 combinaties) en met 1, 2, 5 en 12 spelers 200 seconden lang automatisch gespeeld zonder fouten, en ze eindigen netjes.

### Wat (nog) niet lukt of onzeker is
- **Nog niet getest met de echte Claude**, omdat er hier geen API-sleutel is. Hoe vaak de spellen echt werken en hoe leuk ze zijn, moet nog blijken. Onderzoek (V-GameGym, 2025) laat zien dat AI-modellen ongeveer de helft van de spellen in één keer goed maken; de testspeler en de reparaties moeten dat omhoog halen. Meet dit met `code_stats` (bijvoorbeeld 20 spellen maken en tellen).
- **Wachten**: een spel laten programmeren duurt naar schatting 1 tot 3 minuten, en elke reparatie nog eens zo lang. Voor een klas is dat lang.
- **Kosten**: ongeveer $0,15 tot $0,40 per spel met Claude Opus 5.5 (schatting), meer als er reparaties nodig zijn. Goedkoper kan met `CODE_MODEL=claude-sonnet-5-5`.
- **De testspeler ziet alleen echte fouten**, niet of een spel leuk, eerlijk of te moeilijk is. Een spel kan dus "werken" maar saai of onspeelbaar zijn.
- **Kaartspel zonder AI** is altijd "Hoger of lager"; de antwoorden over sets, bluffen of om de beurt worden alleen door Claude gebruikt.
- **Om-de-beurt-spellen** (zoals echte kaartspellen) zijn lastiger op één groot scherm, omdat iedereen de kaarten van iedereen ziet. Er zijn geen geheime kaarten op de telefoon.
- **Poppetjes** zijn kleine getekende figuurtjes; de AI kan ze niet in elk spel even mooi gebruiken.
- **Platformspel**: bij "Platformspel" schrijft Claude ook de code zelf. Het oude, betrouwbare platformspel uit versie 1 is nu alleen nog het reservespel.
- **Opgeslagen spellen** worden op het gratis Render-plan gewist bij een herstart (zie README).

## Versie 1.0 (8 december 2026)

De eerste complete versie van het prototype. Deze staat vast op de branch [`versie-1`](https://github.com/afwasbeer2/ai-gamebuilder/tree/versie-1).

- Lobby met kamercode en QR-code, tot 12 spelers met hun telefoon als controller
- Interesses vrij typen, eigen poppetje omschrijven
- Spelkeuzes als kaarten met plaatjes, die voortbouwen op eerdere keuzes
- Timer per vraag: 30 s (typen 45 s), 10 s zodra de meerderheid koos, daarna willekeurig; direct door als iedereen klaar is
- Spelerskleur is de kleur van je poppetje
- Claude (Haiku) ontwerpt het hele spel; zonder API-sleutel een reservegenerator
- Tijdens het spelen aanpassen met knoppen of getypte wensen
- Spel opslaan met spelcode, deellink en galerij; verwijderen met bevestiging
