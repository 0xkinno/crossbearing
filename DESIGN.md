# Design

A printed nautical almanac crossed with a modern instrument. Warm chart paper, ink, two bearing colours, one signal orange. Day theme first; a red-shifted night watch theme second.

## Mark and wordmark
A compass ring with two bearing lines crossing at a small open circle (the fix). Wordmark "Crossbearing" in the display serif, slightly tracked. `web/public/mark.svg`, `web/src/art/art.tsx`.

## Colour tokens (`web/src/styles.css`)

| Token | Hex | Role |
|---|---|---|
| `--chart` | `#F3F1EA` | paper, never pure white |
| `--ink` | `#0E1B2B` | text, rules, fixes |
| `--ember` | `#E9A21B` | the device bearing only |
| `--tide` | `#147A82` | the cloud bearing only |
| `--signal` | `#FF5A1F` | expired, lapsing, disputed |

Darker text variants (`--ember-ink`, `--tide-ink`, `--signal-ink`) keep contrast at WCAG AA.

## Type
Instrument Serif for headlines and large numerals, Geist for interface and body, Geist Mono for verbatim label text, codes and the ledger. All self-hosted so they work offline.

## Ornament
Hairlines, tracked uppercase micro labels (.14em), bearings in degrees, tick marks along card edges, a coordinate stamp on the report.

## Signature motion
Once per reading: the ember line draws from one side, the tide line from another, and a fix circle appears; if they miss, a hatched triangle. 600 ms. With reduced motion only the final state shows.

## Rules
Refusal, abstention, waiting and dispute states are designed as carefully as success. Every number on screen comes from data or `docs/FACTS.json`. All art is original and drawn in code.
