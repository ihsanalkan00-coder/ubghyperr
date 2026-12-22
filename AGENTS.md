# Project notes

freecode reads this file before every change. Add anything it should always remember about this project.

## What this project is
- "Unblocked Arcade" — a static browser-games portal. Files live in `public/`: `index.html`, `game.css`, `game.js`, `games.json` (726-game catalog), `thumbs-0.bin` … `thumbs-4.bin` (thumbnail bytes packed end to end; each game has offset `o` and length `l` in `games.json`).
- Catalog source: UBGHyper/UBGHyper.github.io `assets/games.json` + `assets/ratings.json` + `assets/thumbs/*.webp`. Games are embedded from `https://ubghyper.github.io/g/<slug>/` (jsDelivr shells) or the `GameList.github.io` folder on that host.
- Live ad units: Adsterra (leaderboard 728x90 + 320x50, sidebar 300x250, sticky 160x600, in-feed/in-player 468x60, interstitial reuses the 300x250 key, one popunder/social script). Every ad keeps a visible "Advertisement" label. Hosted on Cloudflare Pages; verified in Google Search Console via meta tag.
- No build step, no backend, no dependencies. Preview asset limit: keep the `public/` file count low (thumbs are packed in the `.bin` chunks on purpose).

## Unslop UI Protocol (always follow when building, editing or reviewing UI)
Work like a designer doing a redline pass — one layer at a time across the whole screen.

1. **Audit first:** scan the target files for the "Signs of Slop" below and list every sign found, one line each, with where it lives. If the screen is already clean, suggest small targeted tweaks instead of a redesign.
2. **Direction (5 lines) before editing layout or styling:**
   - Product: what the tool does and who uses it.
   - Character: the specific tone (e.g. dense/utilitarian, calm/editorial, crisp/technical).
   - World: the visual environment and neutral tint it belongs to.
   - Moments: the 1–2 elements per screen allowed to carry accent emphasis.
   - Signature: one memorable, product-specific detail or interaction.
3. **Execute in 9 passes, in this order:** 1. Spacing → 2. Color → 3. Icons → 4. Copy → 5. Type → 6. Layout → 7. Details → 8. Visuals → 9. Motion.
4. **Report at the end:** audit findings, the 5-line direction, and a short summary of what changed across the 9 passes.

### Signs of slop & redline rules
- **Spacing:** strict 4px/8px scale, no one-off values. Internal group spacing smaller than spacing between groups. Same components share identical dimensions. Navigation is the densest area.
- **Color:** one neutral surface ramp, subtly tinted to the product's world. Hairlines (6–10% opacity) and surface steps for depth instead of heavy borders or glassmorphism. Strictly three text roles: primary, secondary, muted — no five near-identical tints. No purple-to-blue gradients, gradient text, colored glows, drop-shadows on icons, or blurred background blobs. One restrained accent color, used once or twice per screen (4.5:1 contrast minimum for text). Tone down semantic colors so they fit the palette.
- **Icons:** no emojis as icons, bullets or label decoration — use one consistent line-icon set (inline SVG sprite, Lucide-style, uniform size and stroke within a context).
- **Copy:** no exclamation marks, greeting headlines or AI buzzwords (Seamless, Elevate, Unlock, Supercharge, Next-gen). Short labels; concrete and verifiable; flag or remove unverifiable claims.
- **Type:** headings capped at weight 400–500 (600 max) — no 800/900. Hierarchy through size and color, not heavy boldness. Sentence case; no wide-tracked uppercase labels. `tabular-nums` and consistent decimals for metrics. No italics for emphasis.
- **Layout:** one primary action per screen or card; keep existing functional sections and order. Authentic proportions; avoid repetitive 3-column icon cards.
- **Details:** nested radii must match (outer = inner + padding). Crisp keycaps for shortcuts; single-accent charts; stat cards focus on numbers, not sparklines.
- **Visuals:** no decorative orbs, mesh washes or generic 3D art — let real product data and real content (game art, ratings, counts) carry the visual weight.
- **Motion:** no ambient loops, pulsing badges or `transition-all`. Only fast, functional transitions with one consistent easing curve, and respect `prefers-reduced-motion`.

## Current design tokens (keep future edits consistent)
- Neutral ramp: `--bg #0f1116`, `--surface-1 #161920`, `--surface-2 #1d212a`, `--surface-3 #262b36`, `--line`/`--line-strong` white hairlines.
- Text roles: `--text`, `--text-2`, `--text-3` only.
- Accent: coin gold `--accent #f2b94c` (dark ink `--accent-ink` on top) — used only for the primary Play buttons, the rating star, and the active category text.
- Radii: `--r-lg 20px`, `--r 16px`, `--r-sm 8px`; nested = outer − padding. Icons: inline sprite `<svg class="icon"><use href="#i-…"/></svg>` defined at the top of `<body>` (Lucide-style, stroke 1.75, no emoji).
- One easing curve `--ease`, 120–160ms transitions.
