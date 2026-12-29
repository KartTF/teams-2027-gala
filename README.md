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

## Show Your Team's Names Without IT

Open the site with `?edit=1` at the end of the address (guests do not see the share button), choose **Share in Teams**, paste names into **Team names in the atrium** (one per line, optional ` - Role`), then copy the link and post it. Everyone who opens that link sees those names. They live only in the link, after the `#`, and are not in this repository. Anyone with the link can read them. The Teams tab setup screen has the same box.

## Show Live Teams Member Names (needs admin approval)

Inside Teams, the sample colleagues are replaced by real people, online first, refreshed every minute. There are 11 places; in larger teams people take turns.

| Where the app is opened | Whose names appear |
| --- | --- |
| Channel tab | Members of that team |
| Group chat or meeting | Members of that chat |
| Personal app | Members of the team set in `defaultTeamId` |
| Ordinary browser | Sample colleagues only |

One-time setup by a Microsoft 365 admin:

1. In the [Azure portal](https://portal.azure.com), open **App registrations > New registration**. Choose **this organizational directory only**.
2. Set the redirect URI type to **Single-page application (SPA)** and enter `brk-multihub://karttf.github.io`.
3. Under **API permissions > Microsoft Graph > Delegated**, add `TeamMember.Read.All`, `Chat.ReadBasic` and `Presence.Read.All`, then select **Grant admin consent**.
4. Put the **Application (client) ID** and **Directory (tenant) ID** in `public/teams-config.json`. These are identifiers, not secrets. Never add a client secret.
5. For the personal app, set `defaultTeamId`: in Teams choose **... > Get link to team** and copy the `groupId` value.
6. Run `npm run pack:teams` and upload the new zip to Teams.

Set `"showPresence": false` to show names without Available/Busy status. If sign-in fails, the sample colleagues stay.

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
