# Changelog

Alle noemenswaardige wijzigingen aan dit project. Nieuwste bovenaan.
Format gebaseerd op [Keep a Changelog](https://keepachangelog.com/nl/1.1.0/).

## [Unreleased]

### Toegevoegd
- Verlanglijstje van lijstje.nl in te vullen bij "Pas aan". De knop "Cadeautips" verschijnt alleen als er een lijstje in de link staat, van 30 nachtjes voor de verjaardag tot en met de dag zelf
- Op de dag zelf: 8-bit "Happy Birthday" via de knop "Speel muziek" in het tv-beeld
- Op de dag zelf: "Gefeliciteerd!!" met naam en leeftijd, en confetti in het tv-beeld. Klikken geeft een explosie. Vooraf te bekijken met `?feest`

### Opgelost
- Jips verjaardag is 30 januari, niet 28 januari

### Gewijzigd
- Naam, nachtjes en leeftijd staan nu als één blok verticaal in het midden van het tv-beeld
- README: status op Live en link naar de Repo-inventaris
- De rand om "Pas aan" zit nu in het tv-beeld, met storing, korrel en bolling

### Onderhoud
- `NODE_VERSION = "22"` in `netlify.toml`

## [2026-12-23]

### Toegevoegd
- VHS-tv als pagina, met naam en aantal nachtjes slapen tot de volgende verjaardag, en de nieuwe leeftijd als het geboortejaar is ingevuld
- Instellingen achter de tekst "Pas aan" in het tv-beeld: naam, verjaardag, deelbare link en beeld
- Deelafbeelding, favicon, tests en `netlify.toml`

### Verwijderd
- De Astro-site uit 2024 (staat nog in de git-geschiedenis)
