# jipmieras.nl

> Telt op een oude VHS-tv af tot de verjaardag van Jip, in nachtjes slapen. Met een eigen naam en datum te delen via een link.

| | |
|---|---|
| **Klant** | Privéproject |
| **Bedrijf** | MIERAS |
| **Status** | Live |
| **Live** | https://jipmieras.nl |
| **Netlify** | team MIERAS, site `jipmieras` |
| **CMS** | geen |
| **Repo** | [github.com/mieras/jipmieras.nl](https://github.com/mieras/jipmieras.nl) |
| **Notion** | [Repo-inventaris](https://app.notion.com/p/3f037a3a207b81f6b79ce9c2c245ffca) (privé) |

## Stack

- Statische HTML, CSS en JavaScript-modules. Geen build, geen dependencies.
- Beeld: WebGL2-shader. Zonder WebGL2 staat er gewone tekst.
- Font: Geist Pixel (SIL OFL 1.1, licentie in `site/fonts/OFL.txt`), lokaal geladen

## Lokaal starten

```bash
npm run dev   # http://localhost:4321 (gebruikt python3)
npm test      # tests voor het aftellen en de links (Node 22)
```

## Structuur

```
site/            Wordt zo gepubliceerd
  index.html
  style.css
  main.js        Bediening, state en delen
  birthday.js    Nachtjes tellen, link lezen en maken
  screen.js      Shader en tekst op het scherm
  confetti.js    Confetti voor op de dag zelf
  music.js       8-bit "Happy Birthday", ter plekke uitgerekend
  cursors.js     Pixel-cursors
test.mjs
```

## Links

| Link | Resultaat |
|---|---|
| `jipmieras.nl` | Jip, 30 januari 2023 |
| `jipmieras.nl/#Anne-Marie_de_Wit/14-05-2019` | Eigen naam en datum (`_` = spatie), met leeftijd |
| `jipmieras.nl/#Anne-Marie_de_Wit/14-05` | Zonder geboortejaar, dus zonder leeftijd |
| `jipmieras.nl/#Anne-Marie/14-05-2019/voorbeeld` | Met de knop "Cadeautips" naar `lijstje.nl/voorbeeld`, zichtbaar vanaf 30 nachtjes voor de verjaardag tot en met de dag zelf |
| `jipmieras.nl/?feest#Anne-Marie/14-05-2019` | De verjaardag zelf vast bekijken |
| `jipmieras.nl/#OH-SHIT-JIP`, `jipmieras.nl/?naam=Jip` | Oude vorm, alleen een naam |

## Privacy en toegankelijkheid

- Naam, datum en verlanglijstje staan achter de `#` en gaan niet naar de server. Geen cookies, statistiek of externe verzoeken.
- Het geboortejaar is optioneel. Wie het invult, zet het ook in de link.
- Naam en aantal nachtjes staan ook als gewone tekst in de pagina. Bij `prefers-reduced-motion` start het beeld gepauzeerd.

## Deploy

- `main` → productie (Netlify) · pull requests → deploy preview

---

Eigenaar: MIERAS · Wat er gedaan is: zie [`CHANGELOG.md`](CHANGELOG.md) · Werkafspraken: [`AGENTS.md`](AGENTS.md)
