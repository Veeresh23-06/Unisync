# UniSync 5-Minute Live Demo Script

**Goal:** Show a complete cross-department student collaboration journey from discovery to team formation using synthetic sample data.

**Demo Accounts (shared demo password: `UniSyncDemo@2026`):**
- Student A (CSE): `aarav.sharma@example.com`
- Student B (ECE): `tanvi.bhat@example.com`

---

### Minute 1 — Landing Page & Sign In
1. Open `landing-page.html` in the browser and highlight the UniSync tagline (*"Connect Minds. Create Futures."*).
2. Click **Login**, sign in as `aarav.sharma@example.com` (CSE, 3rd Year).
3. Show the **Dashboard**: real stats (Connections, Teams, Opportunities, Profile Completion ring), upcoming opportunities, and suggested teammates. Point out that **Messages** in the sidebar is intentionally a disabled *"Coming soon"* item per MVP scope.

### Minute 2 — Cross-Department Discovery & Connection Request
1. Click **Discover** (`discover-students.html`).
2. Filter **Department = ECE** (and optionally search `"Embedded"`).
3. Open **Tanvi Bhat**'s profile (`student-profile.html`) — point out that skills, availability, and links are visible, while private fields like email are never exposed.
4. Click **Connect**, enter a short collaboration note, and send the request.

### Minute 3 — Publish a Hackathon Opportunity
1. Click **Opportunities** → **+ Post Opportunity** (`create-opportunity.html`).
2. Enter a title (e.g., *"Smart Lab Attendance & Energy Tracker"*), event name (*"VTU Innovation Challenge"*), a future deadline, description, and add 2 needed roles (`Backend Developer` + `Embedded Firmware Lead`).
3. Click **Publish Opportunity** → show `opportunity-details.html` with roles and owner info.

### Minute 4 — Form a Team & Invite the ECE Teammate
1. On `opportunity-details.html`, click **Create Team**, enter a team name, and submit.
2. On `team-details.html`, show the **Overview** tab: Aarav appears as **Team Lead**, and the **Role Coverage** progress bar shows 1 of 2 needed roles filled.
3. Click **+ Invite Member**, search for **Tanvi Bhat**, choose role `Embedded Firmware Lead`, and send the invitation.

### Minute 5 — Receiver Accepts & Security Highlights
1. Log out and sign in as `tanvi.bhat@example.com`.
2. Show the unread notification badge on **Notifications** and **My Teams** (`my-teams.html`).
3. Accept Aarav's team invitation and open `team-details.html` to show the updated roster, **Role Coverage** progress bar, and **Projects** / **Discussion (Coming soon)** tabs.
4. Briefly show `settings.html` (visibility toggle, blocked users, privacy notice) and mention the `httpOnly` JWT cookie, parameterized SQL, and automated tests (`npm test`).

