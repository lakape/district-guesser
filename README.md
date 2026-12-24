# KennzeichenGuessr

A browser game about Austrian licence plates. You see a plate with its district code and state
coat of arms, and you type the name of the district it belongs to.

**Play it:** https://lakape.github.io/district-guesser/

![A licence plate from Imst in Tyrol, answered correctly](docs/screenshot.jpg)

This was one of the first games I ever programmed, back in June 2024. In December 2026 it was
reworked with the help of Claude Code, so that it also works on phones. The game itself is in German.

## How to play

| Action | Button | Key |
| --- | --- | --- |
| Check your answer | Prüfen | Enter |
| Show the solution | Lösung | Q |
| Next plate | Weiter | → |

- Case, hyphens and small typos do not matter. `Sankt Poelten` counts as `St. Pölten`.
- Some codes belong to a city, others to the rural district around it: `L` is Linz, `LL` is
  Linz-Land. If you mix them up, the game tells you that you are close.
- Your streak ("Serie") grows with every solved plate. Revealing or skipping one resets it.
- All 98 districts come up once before any of them repeats.

## Run it locally

Plain HTML, CSS and JavaScript, with no build step and no dependencies. Start any static web
server in this folder, for example:

```sh
python3 -m http.server
```

Then open http://localhost:8000.

## Project structure

| Path | Contents |
| --- | --- |
| `index.html` | The page |
| `css/style.css` | Layout for all screen sizes |
| `js/districts.js` | States, districts, codes and accepted answers |
| `js/main.js` | Game logic |
| `graphics/` | Plate, letters, digits, coats of arms and icons as SVG |

The district codes follow the
[list on German Wikipedia](https://de.wikipedia.org/wiki/Kfz-Kennzeichen_(%C3%96sterreich)),
as of December 2026.

## Privacy

The game stores nothing in your browser and loads nothing from other sites.
