# Proofile × NCCN revamp

Responsive, buildless website prototype for the Proofile and National Campus Career Network revamp.

## Included pages

- NCCN home with an interactive Students–Campuses–Industry network
- Student Proofile experience with animated profile sections, video walkthrough and AI question demo
- Campus membership pathways
- Interactive comparison of the ten NCCN outcomes
- “Host your event” experience with floating event formats and a four-stage hosting flow

## Run locally

Open the folder in VS Code, then use either the Live Server extension or a local server:

```powershell
python -m http.server 4173
```

Visit `http://localhost:4173`.

## Structure

```text
proofile_revampsite/
├── assets/
│   └── profile-animation.mp4
├── index.html
├── main.js
├── styles.css
└── README.md
```

The project intentionally uses plain HTML, CSS and JavaScript for a fast first implementation. It can later be migrated to React, Next.js or another CMS without changing the information architecture.
