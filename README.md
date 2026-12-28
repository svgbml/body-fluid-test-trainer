# Vloeistoftest Trainer

Oefen met indicatieve testen op lichaamsvloeistoffen: lees de uitslag, bedenk welke materialen er nog passen en trek een conclusie die je kunt onderbouwen. Bedoeld voor forensisch labonderwijs.

*English: practise reading presumptive tests for blood, semen, saliva and urine, and spotting false positives. Use the English button at the top right.*

<!-- screenshots:start -->
<img src="docs/screenshots/case.png" alt="Een zaak met drie uitslagen op de werktafel en de uitleg per kandidaat" width="1200">

<img src="docs/screenshots/table.png" alt="De tabel met kruisreacties, met zure fosfatase bij thee gekozen" width="1200">
<!-- screenshots:end -->

**De vlekken en zaken zijn verzonnen. De uitslagen per materiaal komen uit gepubliceerde bronnen, of staan aangegeven als redenering.**

## Gebruiken

1. Download `Body-Fluid-Test-Trainer.html` bij [Releases](../../releases/latest).
2. Dubbelklik op het bestand. Het opent in je browser.
3. Kies bovenaan *Zaken*, *Afleesronde* of *Kruisreacties*.

Installeren is niet nodig.

## Wat het kan

- **Zaken:** een vlek kan zes dingen zijn. Kies hoogstens vier testen, vink na elke uitslag uit wat niet meer kan en kies de conclusie die je kunt onderbouwen. Een code zoals `R-4821` geeft altijd dezelfde zaak, zodat je die kunt delen.
- **Afleesronde:** tien korte vragen over getekende uitslagen met controles, kruisreacties en misleidende uitslagen. Vragen die je fout had, komen vaker terug.
- **Kruisreacties:** een tabel van 22 materialen en 14 testen, met uitleg en bron per vak.

De testen: Kastle-Meyer, leukomalachietgroen, TMB-strip, luminol, hemoglobine-, glycoforine- en D-dimeerkaartje, zure fosfatase, PSA- en semenogelinekaartje, microscopie op zaadcellen, amylasepapier, amylasekaartje en urinekaartje (THP).

## Bronnen

Het programma gebruikt 42 bronnen. Ze staan met link bij elke uitslag en onder *Uitleg*. De belangrijkste:

- [NYC OCME (2014)](https://www.nyc.gov/assets/ocme/downloads/pdf/technical-manuals/forensic-biology-technical-manuals/serology_procedures_052114.pdf): aflezen van Kastle-Meyer en zure fosfatase, met controles
- [Macfarlane e.a. (2026)](https://doi.org/10.3390/genes17020146): overzicht van testen op lichaamsvloeistoffen
- [Tobe e.a. (2007)](https://doi.org/10.1111/j.1556-4029.2006.00324.x): zes indicatieve bloedtesten vergeleken
- [Vennemann e.a. (2014)](https://doi.org/10.1007/s12024-013-9515-6): thee geeft een positieve zurefosfatasetest
- [Feia & Novroski (2013)](https://doi.org/10.1111/j.1556-4029.2012.02267.x): fout-positieven bij amylasepapier
- [Konrad e.a. (2024)](https://doi.org/10.1007/s00414-023-03138-3): D-dimeer bij menstruatiebloed en ander bloed

## Waar je op moet letten

- Dit is oefenmateriaal. Gebruik het niet om een echt spoor te beoordelen.
- Van een deel van de artikelen is alleen de samenvatting gelezen. De handleiding van Ada County is voor zure fosfatase niet woord voor woord gecontroleerd.
- Van de 167 ingevulde vakken in de tabel zijn er 63 een redenering uit wat de test aantoont. Die staan cursief.
- In een zaak mag een negatieve uitslag iets uitsluiten, omdat er genoeg materiaal is en de controles kloppen. In het echt kan een negatieve uitslag ook door verdunning, wassen of ouderdom komen.
- Zes kandidaten, vier testen en de kans op een wisselende uitslag zijn eigen keuzes voor het spel.
- De tekeningen zijn schematisch en de kleuren zijn een benadering.
- Er is geen test op ontlasting, omdat er geen bron met uitslagen per materiaal is gevonden.
- Getest in Chromium, op computerformaat en telefoonformaat. Niet getest in Firefox en Safari, en niet beoordeeld door een forensisch expert.

## Internet en updates

Alles gebeurt op je eigen apparaat; ook je resultaten blijven daar. Het programma kijkt hoogstens één keer per dag bij GitHub of er een nieuwe versie is; uitzetten kan bij *Uitleg*. Met *Bijwerken* vervangt het zichzelf in Chrome en Edge. In andere browsers download je zo het nieuwe bestand.

## Voor ontwikkelaars

JavaScript in één HTML-bestand, omdat je er dan zonder installatie mee kunt oefenen, ook op een telefoon. Er zijn geen dependencies. `data.js` bevat de tabel met bronnen, `game.js` maakt en scoort de vragen, `draw.js` tekent de uitslagen, `app.js` toont alles en `text.js` bevat de teksten. De bestanden die met `kit` beginnen komen uit [tool-starter](https://github.com/svgbml/tool-starter).

```
node --test       # tests
node build.js     # maakt dist/Body-Fluid-Test-Trainer.html
node look.js      # speelt alles na in een browser en maakt schermafbeeldingen (heeft Playwright nodig)
```

Een wijziging in `game.js` of `data.js` kan bestaande codes een andere zaak geven.

Nieuwe versie uitbrengen: verhoog `version` in `tool.js` en start bij *Actions* de workflow *Release*. Die maakt de release en zet het programma op de branch `program`, waar de updater kijkt. De updater werkt alleen als de repository openbaar is.

Lettertype: [Barlow Semi Condensed](https://github.com/jpt/barlow), SIL Open Font License (`barlow-LICENSE.txt`).
