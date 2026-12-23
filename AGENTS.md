# AGENTS.md: jipmieras.nl

Lees eerst `README.md` voor context en `CHANGELOG.md` voor recente wijzigingen.

## Project
- Privéproject · Bedrijf: MIERAS
- De repo is public: geen persoonsgegevens in code of docs, behalve de voornaam en geboortedatum in `DEFAULT` (`site/birthday.js`).
- Statische site zonder build in `site/`. Houd het zo: geen framework of dependencies zonder reden.

## Werkwijze
- Werk nooit direct op `main`: branch → PR → deploy preview → merge. Er is geen `staging`-branch, dus PR's gaan naar `main`.
- Elke wijziging: regel onder `## [Unreleased]` in `CHANGELOG.md`.
- Draai `npm test` na een wijziging in `site/birthday.js`.

## Projectspecifiek
- Bewust alleen donker, geen light mode.
- Naam en datum blijven achter de `#` in de URL, zodat ze niet in serverlogs komen. Deelpreviews (Open Graph) zijn daardoor voor elke link gelijk.
- Het verlanglijstje kan alleen naar lijstje.nl wijzen: in de link staat alleen het pad. Zet geen echt lijstje in `DEFAULT` of de docs.
- Oude links (`#JIP`, `#OH-SHIT-JIP`, `?naam=`) moeten blijven werken.
- Nachtjes tellen gaat met kalenderdagen, niet met milliseconden tussen twee lokale tijden (zomertijd).
- Alles wat in volledig scherm zichtbaar moet zijn, staat binnen `#tv`.
- Het canvas heeft één pixel per css-pixel. De shader rekent daarop.
