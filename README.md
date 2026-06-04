# AskHR · Admin Insights

A self-contained HR analytics dashboard (KPIs, a searchable/filterable query
log, top categories, answer-satisfaction donut, an error-log modal, and
dependency-free "Export to Excel" buttons).

This project is the **unbundled** version of the original single-file export
(`AI Dashboard.html`). That file packed the markup, styles, fonts and scripts
into one blob behind a base64/blob-URL loader. Here the exact same page is
split into the normal files a programmer expects — **with the rendered output
left completely unchanged** (verified pixel-for-pixel; see [Fidelity](#fidelity)).

## Structure

```
.
├── index.html              # Page markup (header, KPIs, log, modal) — links the files below
├── css/
│   ├── fonts.css           # @font-face for Public Sans 400–900 (latin / latin-ext / vietnamese)
│   └── styles.css          # All dashboard styles
├── js/
│   ├── data.js             # The mock "database": categories + query log (+ avatar helpers)
│   ├── xlsx.js             # Dependency-free .xlsx (Excel) writer
│   └── dashboard.js        # Rendering + interactions (sparkline, log, filters, modal, export)
├── assets/fonts/           # The Public Sans .woff2 files, un-encoded
└── serve.py                # Optional tiny static dev server
```

Scripts load in dependency order at the end of `index.html`:
`data.js` → `xlsx.js` → `dashboard.js`.

## Running it

It is fully static and offline — **just open `index.html` in a browser.**

Or serve it (handy if you switch the fonts to external files):

```bash
python3 serve.py          # then open http://localhost:8000
```

## Notes

- **No build step, no frameworks, no CDN, no network calls.** Plain HTML, CSS
  and vanilla JavaScript.
- **Fonts are embedded** as base64 `data:` URIs inside `css/fonts.css`. This
  matches the original's self-contained behaviour and keeps the typography
  pixel-identical even when the page is opened directly over `file://` (where
  browsers otherwise block cross-origin `@font-face` files). The same fonts are
  also provided un-encoded in `assets/fonts/` — to use those instead, point each
  `src:` in `css/fonts.css` at e.g. `../assets/fonts/PublicSans-latin.woff2` and
  serve the folder over HTTP.
- **Excel export** is implemented from scratch in `js/xlsx.js`: it builds the
  `.xlsx` (a zip of XML parts) in the browser with a correct CRC-32 per entry —
  no libraries required.

## Fidelity

The split was checked against the original bundle in a headless browser:

- Full-page **and** error-modal screenshots are **byte-identical**.
- The rendered DOM is identical, and so is every interaction (search, the two
  column dropdown filters, the modal search, the empty state).
- Both "Export Excel" downloads are **byte-identical** files.
- Fonts load identically (Public Sans, 18 faces).

The JavaScript is the original code, unchanged — only split across the three
files above (the Excel writer was lifted into its own `xlsx.js`, which is loaded
before `dashboard.js`).
