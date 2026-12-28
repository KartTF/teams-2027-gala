# Company New Year 2027 — Microsoft Teams Virtual Atrium

An interactive 3D corporate New Year 2027 experience with a modern **Microsoft Teams / Fluent indigo & slate** aesthetic, ready to run standalone **or** sideload directly inside Microsoft Teams.

## What's Included

- **Interactive 3D Glass Atrium (`src/scene/atriumScene.js`)**: Brushed-platinum `2027` centerpiece, Fluent acrylic radial floor grid, curved glass-and-indigo atrium wings with vertical light blades, floating conference sky-pods, 360° tech city skyline, volumetric sky spotlights, floating crystalline light orbs, and cyan/violet fireworks.
- **Customizable Employee Avatars & Strolling Colleagues**: `Classic / Female / Male` styles, local photo face medallion (`Upload Photo`), 6 Fluent attire colors, 5 skin tones, and **Teams Headset / Cyan Halo / None** — plus a **3-column Avatar Studio** (`Avatar Left | Leadership Message Center | Customize Options Right`).
- **Microsoft Teams JS SDK Integration (`src/teamsIntegration.js`)**: Auto-detects employee name and team name when opened inside Teams.
- **Teams Share & Adaptive Card Generator**: Generates personalized `?company=&leader=&role=&msg=` links, launches `https://teams.microsoft.com/share`, and exports ready-to-paste **Adaptive Card JSON** for Teams Workflows / Power Automate.
- **Sideloadable Teams App Package (`teams-app/`)**: Valid Microsoft Teams Manifest v1.17 (`manifest.json`, `color.png`, `outline.png`, and `teams-2027-gala-manifest.zip`).
- **Ambient Glass-Lounge Music (`src/audio.js`)**: Synthesized Web Audio background loop, chimes, and firework SFX with mute toggle.

## Run Locally

```bash
npm install
npm run dev
```

## Build & Host

```bash
npm run build
```

Deploy `dist/` to **GitHub Pages** (workflow included in `.github/workflows/deploy.yml`), **Azure Static Web Apps**, **Vercel**, or **Netlify** over HTTPS.

## Sideload into Microsoft Teams

1. Update `contentUrl`, `websiteUrl`, `configurationUrl`, `validDomains`, and `developer.name` inside `teams-app/manifest.json` to match your live HTTPS host (currently configured for `https://karttf.github.io/teams-2027-gala/`).
2. Rebuild the package:
   ```bash
   npm run pack:teams
   ```
3. In **Microsoft Teams**: go to **Apps → Manage your apps → Upload an app → Upload a custom app** and select `teams-app/teams-2027-gala-manifest.zip`.

> **Note:** On **Teams Channel / Workflows**, paste the copied **Adaptive Card JSON** from the in-app **Share in Teams** drawer into a "Post card in a chat or channel" action to announce 2027 with a clickable button and preview banner.

## Change the 2027 Premiere Launch Time (No Code Needed)

Edit `public/premiere-config.json` directly on GitHub.com (pencil icon → **Commit changes**):

```json
{
  "releaseAt": "2027-01-01T00:00:00+05:30",
  "badgeLabel": "1 Jan 2027",
  "subtitle": "Releasing automatically at midnight · 1 January 2027 (12:00 AM IST)",
  "unlockNow": false
}
```

- **Reschedule:** Change `releaseAt` (keep `+05:30` for IST). You can also update `badgeLabel` and `subtitle` (if left blank `""`, they auto-format from `releaseAt`).
- **Launch immediately:** Set `"unlockNow": true` and commit.
- Changes go live in ~1–2 minutes via GitHub Actions — no VS Code, rebuild, or IT re-approval required.
