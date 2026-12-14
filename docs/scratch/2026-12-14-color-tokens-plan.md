# Plan: apply the Figma color decisions site-wide

Source: Figma "HPO_Shareable" → page **System Colors** (`719:2660`): 00 Overview `722:367`,
01 Palette `723:367`, 02 Tokens `724:367`, 03 Annotated sections `725:367`, 04 Decisions `733:367`.

Branch: `feat/icons-and-color`.

## Key finding

Every hex value in the spec is already a primitive in `@jax-data-science/themes` (EchoPreset):
`navy`, `indigo`, `teal`, `slate`, `cyan`, `pear` and `grey` ramps. The spec's token names
(`text/color`, `content/background`, `paginator/...`, `toast/info/...`) are the Echo/PrimeNG
semantic tokens, which PrimeNG already emits as `--p-*` CSS variables. So the preset is the
single source. No parallel hex variables.

## Decisions (2026-12-14)
- Light mode only: no dark values for now (nothing turns `.dark-mode` on).
- Placeholders use `{grey.700}` #636363 (AA), not Echo's #808080.
- `p-tag` is not used in the app: no tag tokens.
- Menubar and datatable header overrides move to slice 3, with the navbar CSS they must match.
- The global `a:hover { color: inherit !important }` rule stays: removing it would change hover on
  every link at once. Spec link hovers are added per link with `hover:text-primary-hover`. The dead
  Bootstrap `a:hover` block was removed and `a` now uses `--p-primary-color`.
- Tailwind names: `fg`, `fg-detail`, `fg-muted`, `primary(-hover|-contrast)`, `content(-hover|-border)`,
  `highlight`, `surface-50`, `info-(bg|border|fg)`, `session(-border|-current)`, `result-(phenotype|gene|disease)`,
  `jnavy-*`, `jcyan-*`, `jindigo-*`, `jslate-*`.
- Language button recolored to Echo tag/secondary (`{indigo.50}` fill, `{indigo.600}` text) after all: it exists on term pages.
- Form field borders use `{grey.700}` (spec: input borders are `--text-muted-color`).
- Search buttons get the `Jcyan/900` border; result titles and popular searches get the primary hover color.
- Search page hero uses `--session-history-background`, not info teal.
- Tool tile art panels: navy→Jcyan/800 gradient. Resource art panels: Jindigo/900.
- Left as is: Our Impact banner keeps `growth-banner.png` (spec shows a navy→indigo gradient); `hero-banner` default
  gradient (unused, home passes `white`); Tailwind `text-gray-900`, `text-red-600`, `bg-black`, `bg-white`; tool card
  hover border; search empty-state panel; video poster gradient (the video is an iframe).
- Paginator hover keeps the grey fill: PrimeNG has no nav-button hover-border token for the spec's slate outline.

## Slices (one commit each)

### 1. Tokens: `src/main.ts`, `src/styles.scss`, `tailwind.config.js`
- **`src/main.ts` (`HpoTheme`)**, `colorScheme.light` / `.dark`, referencing primitives:
  - `text`: color `{grey.900}` / `#E8E8E8` (`{grey.200}`), mutedColor `{grey.700}` / `{grey.500}`,
    plus `detail`: `{grey.800}` / `{grey.400}`
  - `content`: background `#fff` / `{slate.900}`, borderColor `{grey.300}` / `{slate.700}`,
    hoverBackground `{grey.200}` / `{slate.800}`
  - `primary`: color `{cyan.700}` / `{cyan.400}`, hoverColor `{cyan.800}` / `{cyan.300}`,
    contrastColor `#fff` / `{navy.900}`
  - `highlight`: background `{cyan.50}` / `{navy.900}`, focusBackground `{cyan.100}` / `{cyan.800}`
  - `focusRing` color = primary
  - Dark `surface` ramp: fix `0: '#ffffff'` so the dark page is `{slate.900}`
- **`src/main.ts`, component overrides that contradict the spec:**
  - `datatable.headerCell`: `{teal.300}` + `{grey.900}` → `{navy.800}` + white (light and dark)
  - `menubar.root`/`item`: `{teal.400}` + `#000` → `{navy.800}` + white
  - `message.info` → toast/info (`{teal.50}` / `{teal.900}`, border `{teal.600}`, color `{teal.700}` / `{teal.300}`)
  - `paginator.navButton` selected/hover `{slate.700}` / `{slate.300}`
  - `tag.contrast`, `tag.secondary`, `tag.info` per 02 Tokens
  - `tabs`: replace `#D9D9D9` / `#636363` literals with tokens; add dark values
  - `button.outlined`: primary → `{primary.color}`; warn keeps `#BC4702` (Echo `Warning/warningmain`, dark `#FD9F68`)
- **`src/styles.scss`, local tokens (Echo has none)**, `:root` plus `.dark-mode`:
  `--session-history-background|border|current-color`, `--result-icon-{phenotype,gene,disease}-background`.
  Also delete the Bootstrap leftovers (`#007bff`, `#0056b3`, `#6c757d`, `#eee`) and the
  `a:hover { color: inherit !important }` rule that would defeat `--primary-hover-color`.
- **`tailwind.config.js`**: `theme.extend.colors` mapped to the vars, e.g.
  `text: 'var(--p-text-color)'`, `detail`, `muted`, `primary`, `primary-hover`, `border`, `surface`,
  `navy`, `session`, `result-*`. Templates then use `text-primary` instead of `text-[#0177b2]`.

### 2. Entity badges and Session History
- `entity-icon.component.ts`: `BADGE_COLOR` → `var(--result-icon-*-background)` (replaces the estimates).
- `session-history.component.html`: `#f0faff` / `#636363` / `#0177b2` → session and muted/primary
  tokens; current step `--p-text-color` → `--session-history-current-color`; hover → primary-hover.

### 3. Chrome: navbar, footer, tables
- `navbar.component.css`: the bar becomes navy with white text; active and hover states per spec
  (`rgba(255,255,255,.14)` hover overlay, Jcyan/50 active); focus ring.
- `footer.component.css`: `{navy.800}` with white text.
- `associations-table-block`: navy header comes from the preset; subheader `{slate.700}`; ORPHA/MONDO
  tags use tag/info.

### 4. Pages (swap literals for tokens, no layout changes)
Entity pages (term, gene and disease content, entity-page, id-badge, on-this-page panel),
search results and card, no-page-found, search-form, home (hero-banner, announcement, tool, resources,
video, trusted-by and publication sections), static pages (content-page, data-home, citation, contact,
funding, license, feedback), `app.component.html`.
- `#0177b2` → primary, `#222` → text, `#454545` → detail, `#636363` → muted,
  `#e5e7eb`/`#e2e8f0`/`#d1d5db` → border, `#effbfa` → toast-info, `#1e293b`/`#1a1a2e` → text.
- `bg-white` → `bg-[var(--p-content-background)]` (a Tailwind `surface` alias).
- Home gradients (`hero-banner.component.ts` `#0E3272`/`#245F9E`/`#3684C3`) → navy→Jcyan/800
  (tools), navy→Jindigo/500 (Our Impact), per spec.
- On-this-page active item: `{teal.300}` → primary fill with contrast text.

### Tests
- `cypress/e2e/browse-term.cy.ts` asserts `rgb(148, 225, 220)` (teal.300) as the active
  "On this page" background → update to the primary color.
- Jest: no hex assertions found; run the full suite.

## Verification (per slice)
- `grep` shows no raw hex left in the touched files (outside `main.ts` and `styles.scss`).
- `npx jest`, `npx ng build`.
- Visual: run the app, compare light (and dark via `.dark-mode` on `<html>`) against
  screenshots of the matching `03 Annotated sections` frames.

## Not doing
- Features the spec shows but the app lacks: Clinician Clipboard, language button, theme toggle
  (unless chosen), inheritance chart palette, term browser, paginator usage beyond PrimeNG defaults.
- Layout, spacing or typography changes.
- Proposing the local tokens to Echo.
