# Proofile × NCCN revamp

Responsive, buildless website prototype for the Proofile and National Campus Career Network revamp.

## Included pages

- NCCN home with Lekha’s video walkthrough in a single phone display
- Student Proofile experience with animated profile sections, video walkthrough and AI question demo
- Viksit Campus framework, interactive roadmap and campus membership pathways
- ProofiHIRE company page with a featured student carousel and company dashboard preview
- “Host your event” experience with floating event formats and a four-stage hosting flow
- About Us, Advisors and workspace login links

## Run locally

Open the folder in VS Code, then use either the Live Server extension or a local server:

```powershell
python -m http.server 4173
```

Visit `http://localhost:4173`. The site reads its page content from JSON, so open it through the local server.

## Project files

- `index.html`, `styles.css` and `main.js` contain the layout, navigation and page interactions.
- `public-content.js` renders the published Proofile content from `assets/proofile-public-content.json`.
- `assets/` contains the logos, photos, screenshots and video clips, including the carousel portraits in `assets/profiles/`.
- `scripts/import-proofile-content.mjs` regenerates the JSON from a Proofile plaintext content export passed as its first argument.

## Tests

With the local server running on port 4173, run:

```powershell
npm ci
npx playwright install chromium
npm test
```
