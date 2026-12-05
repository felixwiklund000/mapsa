# Mapsa – designspec

En design för hela sajten: startsidan, kartan, profilerna, `/foretag`, företagens sida (`/konto`)
och adminpanelen (`/admin`). Stilen är ljus och lugn: vit bakgrund, grå paneler, svart text och
svarta knappar, en orange accent. Alla värden finns som variabler i **`src/app/design-system.css`**
– Tailwinds egna färger, textstorlekar, radier och skuggor är nollställda, så inget annat kan smyga in.

## Färger

| Token | Värde | Används till |
| --- | --- | --- |
| `canvas` | `#FFFFFF` | bakgrund, kort |
| `fill` | `#F4F4F5` | grå paneler, menyn ("pill"), ytor |
| `line` | `#E6E6E9` | linjer och kanter |
| `muted` | `#6B6B70` | dämpad text |
| `ink` | `#111111` | **huvudfärg**: text, primärknapp, vald prislapp |
| `accent` | `#FF5A1F` | **accent**: prislappar på kartan, små markeringar |

Statusfärger (`success`, `danger`, `accent-soft` …) används bara i meddelanden och statusmärken.

## Typsnitt och text

- Ett typsnitt: **Inter**. Vikter 400 (text) och 500 (rubriker, knappar).
- Fyra storlekar:
  - `text-hero` – 40–72 px, sidans huvudrubrik
  - `text-2xl` – 24–36 px, sektions- och sidrubriker
  - `text-base` – 16 px, brödtext och knappar
  - `text-sm` – 14 px, undertext och etiketter

## Former

- Radie `rounded-ui` (14 px) på knappar, fält och kort. `rounded-panel` (28 px) på stora grå ytor.
- `rounded-full` bara för runda saker: prislappar, siffror i steg, menyn och filterknappar.
- En skugga, `shadow-float`, för det som svävar (sökfält och kort på kartan).

## Komponenter (utilities i design-system.css)

| Klass | Vad |
| --- | --- |
| `btn-primary` | svart knapp, 52 px (`btn-sm`: 40 px) |
| `btn-secondary` | vit knapp med kant, 52 px (`btn-sm`: 40 px) |
| `card` | vitt kort med tunn kant |
| `eyebrow` | liten etikett i versaler ovanför en rubrik ("NU I KARLSKRONA") |
| `field` | textfält, 52 px |
| `page-container` | sidbredd 1200 px, marginal 20 px (mobil) / 40 px |

Betyg: `RatingBadge` (★ 4,6 · 12 betyg, visas från 3 betyg), `RatingForm` (fem stjärnor + mejl) och
`TopListRow` (placering, bild, namn, betyg, pris) på `/topplista` och startsidan.

Profilens bildgalleri: 0 bilder → kategori-ikonen på `fill`; 1 bild → full bredd; 2+ → en stor och två små
(dator) eller en rad att svepa (mobil).

Sidhuvuden: `SiteHeader` / `SiteFooter` (publika sidor) och `AppHeader` / `AppMain`
(`/admin`, `/konto`) – logga, menyn i en grå "pill" i mitten och en knapp till höger.

## Regler

- Mobil först. På 375 px ska rubrik och knappar på startsidan synas utan att man scrollar.
- Mycket luft, ingen dekoration utan syfte, ingen upprepad text.
- Rörelse: 150 ms, tryck = `scale(0.98)`. Respektera `prefers-reduced-motion`.
- Tomma bilder: aldrig grå rutor utan innehåll – kategori-ikonen på `fill`.
