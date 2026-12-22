# Website starter

One-page site. Edit **public/content.js** (named export `export const site = {`). These are exact matches on a fresh copy:
- `name: "Kestrel Cycle Works"`, `look: "bold"`, `accent: ""`, `mode: "auto"`
- `title: "Fixed by *Friday*, or it's free."`, `art: ["bike", "wrench", "gear"]`
- `sendTo: "hello@example.com"` opens an email draft. Set a real destination or remove the form.

Static ES modules. Freecode preview serves `public/index.html` with no install or build. On Linux serve public/ on $PORT. Stock freecode.jsonc selects Worker, wrangler.jsonc serves ./public. Use these exact matches first. Read individual files for missing context.

For a different site, supply name, tagline, look, order and the sections named in order. Keep button hrefs aligned with section IDs. The page builds navigation, title and icon automatically.
Custom look only: **public/theme.css** (`--accent`, `--font-display`, `--font-body`, `--tint`). Leave app.js, art.js, styles.css, HTML and manifests alone for content changes.

- **Page structure:** `public/index.html` loads `app.js`, which draws #header, #main and #footer. Change `order` in content.js to show or hide sections. For a custom section, add a renderer to `const renderers = {` in `public/app.js` and style it in `public/styles.css`. A separate page goes under public/, e.g. public/about.html.
- **Photos:** put public/images/hero.webp at `image: "images/hero.webp"` instead of art. For localization change `<html lang="en">` and the skip link in public/index.html. Use `form.labels` for field names. Built-in validation and menu strings live in public/app.js.

## Looks (`look` in content.js)

| look | feels like | good for |
| --- | --- | --- |
| `editorial` | bookish serif, fine rules, arched pictures | bakery, cafe, restaurant, shop, writer |
| `bold` | heavy capitals, black outlines, hard shadows | trades, repairs, gym, street food, event |
| `soft` | round, pastel, friendly cards | kids, pets, wellness, community, florist |
| `clean` | crisp sans, tidy cards, calm | dentist, clinic, lawyer, finance, software |
| `mono` | typewriter type, grid paper, crop marks | studio, developer, maker, zine |
| `elegant` | centred italic serif, framed pictures, airy | wedding, photographer, salon, hotel |

Also: `accent: "#2f6f4f"` (one colour re-colours everything), `mode: "auto" | "light" | "dark"`.
Try a look without editing: open `/?look=mono`.

## Sections (keys in content.js, shown in `order`)

Every section takes `eyebrow` (small label, also its menu link), `title` (`*stars*` highlight words),
`intro`, and optional `tone: "plain" | "tint" | "contrast"`, `nav: false` (no menu link).
Delete a section's name from `order` to hide it.

- `hero`: `layout: "split" | "poster"`, `eyebrow`, `title`, `text`, `primary`/`secondary` `{ label, href }`,
  `facts: [{ value, label, href? }]` (big numbers: hours, a price, a phone number),
  `art: ["bread", "cup"]` (1 to 3 drawings; up to 5 in poster) or `image: "photo.jpg"`.
- `services`: `items: [{ icon, title, text, price?, per? }]`, optional `note`.
- `about`: `paragraphs: [...]`, `stats: [{ value, label }]`, `art` or `image`.
- `gallery`: `items: [{ caption, art or image, note?, hue?, shape?: "wide" | "square" }]`. Without photos
  each item is a framed drawing, so a portfolio looks finished from the start.
- `team`: `items: [{ name, role, text?, image? }]`.
- `testimonials`: `items: [{ quote, name, role }]`.
- `pricing`: `tables: [{ heading, rows: [[label, value, note?]] }]` for price lists and menus, and/or
  `plans: [{ name, price, per, text, features: [...], cta: { label, href }, featured: true }]` for tiers.
- `hours`: `rows: [["Monday to Friday", "8am to 6pm"]]`, `note`. Today's row is marked by itself.
- `faq`: `items: [{ q, a }]`.
- `banner`: `title`, `text`, `primary`. One loud coloured line, good for a phone number.
- `contact`: `details: [{ label, value, href? }]`, `form: { title, fields, submit, sendTo }`.
  `fields` can be `name`, `email`, `phone`, `date`, `message` or any other word (a text box).
- Top level: `name`, `tagline`, `cta` (header button), `footer: { text, links }`,
  optional `title` and `description` (tab title and search text; default is name and tagline).

Need a section twice? Add a new key with `type`, for example
`classes: { type: "services", eyebrow: "Classes", items: [...] }`, and put `"classes"` in `order`.

## Drawings (`art`)

Food: `bread` `croissant` `cup` `cake` `wheat` `bowl` `glass`.
Health: `tooth` `heart` `cross` `drop` `paw` `dumbbell`.
Photo and occasions: `camera` `frame` `portrait` `rings` `flower`.
Trades: `wrench` `house` `bike` `gear` `scissors` `key` `truck`.
Studio and learning: `pencil` `screen` `book` `bulb` `note` `star`.
Outdoors: `leaf` `plant` `mountain` `wave`.
Patterns (fill the whole tile): `dawn` `ripples` `tiles` `waves` `bloom` `arch` `dots` `stripes`.

Any icon name below also works as a drawing. Each drawing takes its colour from `accent`; add `hue: 0-360` to an item for its own colour.
Real photos: put the file in `public/` and write `image: "file.jpg"` in place of `art`.

## Icons (`icon` in services)

`arrow` `bag` `bolt` `brush` `cake` `calendar` `camera` `chat` `check` `clock` `cup` `heart` `home`
`leaf` `mail` `phone` `pin` `scissors` `shield` `smile` `sparkle` `star` `tooth` `truck` `users`
`wheat` `wrench`. Leave `icon` out to show only the number.

## Examples

- Business: hero.facts for prices or hours, then services, hours and contact. Use form.action for JSON POST to an existing backend.
- Portfolio: poster hero, gallery, about and contact.
- Product: services, pricing.plans and faq.
