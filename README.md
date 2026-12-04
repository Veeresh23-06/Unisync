# UniSync

> **Connect Minds. Create Futures.**

UniSync is a semester mini-project campus network where VTU engineering students discover peers across departments, showcase skills and projects, form balanced teams, and prepare for hackathons and competitions.

---

## Feature Scope

### Built in This MVP
- Student registration, sign-in (`httpOnly` JWT cookie), sign-out, and account deletion
- Student profiles (department, study year, bio, availability, GitHub/portfolio links, up to 15 skills and interests, profile completion ring, visibility toggle)
- Cross-department peer discovery (filter by department, skill, interest, keyword, pagination up to 20 per page, block/visibility exclusions)
- Peer collaboration requests (send, view incoming/outgoing, accept/decline, automatic notifications)
- Hackathon/project opportunities (publish with future deadline and needed roles, search/filter, owner-only edit/close)
- Team formation & management (create team, invite teammates up to 6 members, accept/decline invitations, leave team, role-coverage progress bar, shared project links)
- Safety controls (block/unblock users, report users or opportunities, admin-only report moderation queue)

### Intentionally Deferred (Out of Scope)
- Direct messaging / team chat (shown as a disabled *"Coming soon"* item in the sidebar and team Discussion tab)
- Public file/resume uploads
- Machine-learning recommendation algorithms
- Institution-wide single sign-on (SSO)
- Mobile native app
- Endorsements or ranking systems

---

## Architecture

UniSync follows a three-tier web architecture:
1. **Browser (`client/`):** Plain HTML, CSS, and JavaScript. Communicates with the backend via `fetch` (`credentials: "include"` and `X-Requested-With: UniSync`). Never connects directly to MySQL and never inserts user-provided text via `innerHTML`.
2. **Backend API (`server/`):** Node.js + Express with `helmet`, narrow `cors`, CSRF protection, rate limiting, `express-validator`, `bcrypt` password hashing, and `jsonwebtoken` `httpOnly` cookie sessions.
3. **Database (`database/`):** MySQL 8 with 16 relational tables, foreign keys, `ON DELETE CASCADE`, check/unique constraints, and `mysql2` parameterized queries only.

See [architectureDiagram.md](documentation/architectureDiagram.md), [entityRelationshipDiagram.md](documentation/entityRelationshipDiagram.md), [userFlowDiagram.md](documentation/userFlowDiagram.md), [codeWalkthrough.md](documentation/codeWalkthrough.md), and [securityReview.md](documentation/securityReview.md).

---

## Prerequisites

- **Node.js LTS** (v20+ recommended)
- **MySQL 8.0** Server
- **Git**
- **VS Code** (with Live Server extension for serving `client/` on `http://localhost:5500`)
- **Postman or Bruno** (optional, for importing `documentation/apiCollection.json`)

---

## Setup & Installation (From a Fresh Clone)

### 1. Clone the Repository
```bash
git clone https://github.com/Veeresh23-06/Unisync.git
cd Unisync
```

### 2. Install Backend Dependencies
```bash
cd server
npm install
```

### 3. Configure Environment Variables
Copy `server/.env.example` to `server/.env` (never commit `.env` to Git):
```powershell
Copy-Item .env.example .env
```
Fill in all 8 variables in `server/.env`:
- `PORT` — Backend port (e.g. `5000`)
- `DB_HOST` — MySQL host (e.g. `localhost`)
- `DB_USER` — MySQL username (e.g. `root`)
- `DB_PASSWORD` — Your local MySQL password
- `DB_NAME` — `unisync`
- `JWT_SECRET` — A long, random secret string
- `JWT_EXPIRES_IN` — Token lifetime (e.g. `1d`)
- `CLIENT_ORIGIN` — Frontend origin URL (e.g. `http://localhost:5500`)

### 4. Create & Seed the MySQL 8 Database
Ensure the `MySQL80` service is running, then run these 3 commands from the project root:

```powershell
# 1. Create database, all 16 tables, constraints, and the 7 departments
Get-Content database/schema.sql -Raw | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p

# 2. Insert 15 synthetic users with bcrypt-hashed passwords
cd server
node src/utilities/createSampleUsers.js
cd ..

# 3. Load synthetic profiles, 24 skills, 10 interests, 3 opportunities, 2 teams, and requests
Get-Content database/sampleData.sql -Raw | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p unisync
```

---

## Running the Application

1. **Start the Backend API** (from `server/`):
   ```bash
   npm run dev
   ```
   Confirm `GET http://localhost:5000/api/health` returns `{ "success": true, "data": { "status": "ok" } }`.
2. **Start the Frontend** (from `client/`):
   - Open `client/pages/landing-page.html` with **VS Code Live Server** (configured to port `5500`, matching `CLIENT_ORIGIN=http://localhost:5500` in `server/.env`), or run any static server on port `5500`.

### Demo Login Credentials (Synthetic Sample Data Only)
All 15 sample student accounts use obviously fake `name@example.com` emails and the shared **demo-only** password `UniSyncDemo@2026`:
- **CSE:** `aarav.sharma@example.com` / `UniSyncDemo@2026`
- **ECE:** `tanvi.bhat@example.com` / `UniSyncDemo@2026`
- **Robotics:** `pooja.hegde@example.com` / `UniSyncDemo@2026`
- **Civil Engineering:** `kavya.gowda@example.com` / `UniSyncDemo@2026`

---

## API Summary

Full endpoint details are documented in [apiEndpointReference.md](documentation/apiEndpointReference.md) and [apiCollection.json](documentation/apiCollection.json).

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Profiles & Discovery:** `GET /api/profiles`, `GET /api/profiles/:id`, `GET/PUT /api/me/profile`, `PATCH /api/me/visibility`, `GET /api/me/profile-completion`, `DELETE /api/me/account`, `GET /api/skills`, `GET /api/departments`, `GET /api/interests`
- **Safety:** `GET/POST /api/blocks`, `DELETE /api/blocks/:userId`, `POST /api/reports`, `GET/PATCH /api/reports` (admin)
- **Collaboration:** `POST/GET/PATCH /api/connections`, `POST/GET/PATCH /api/opportunities`, `POST/GET /api/teams`, `POST /api/teams/:id/invitations`, `PATCH /api/invitations/:id`, `DELETE /api/teams/:id/leave`, `GET/POST/DELETE /api/teams/:id/project-links`, `GET/PATCH /api/notifications`, `GET /api/dashboard/summary`

*(Note: All `POST`, `PUT`, `PATCH`, and `DELETE` requests require the `X-Requested-With: UniSync` CSRF protection header.)*

---

## Running Automated & Manual Tests

From `server/`:
```bash
npm test
```
- Runs `tests/unitSecurityAndValidation.test.js` (validators, RBAC, CSRF, error masking, profile completion) and `tests/apiIntegrationAndSecurity.test.js` (full DB-backed API & security suite when MySQL is reachable).
- Record manual QA checks in [manualTestChecklist.md](tests/manualTestChecklist.md).
- Follow [demoScript.md](documentation/demoScript.md) for the 5-minute project presentation.

---

## Known Limitations
- Local demonstration prototype using synthetic data; no institutional SSO or email verification.
- Direct messaging and team chat are disabled (*"Coming soon"*).
- No file/resume upload storage.
- `team_members` uses `(team_id, user_id)` composite key, so `PATCH /api/invitations/:id` uses the `teamId` as `:id`.

---

## Team Roles (Rotating Full-Stack Ownership)
- **Product / Coordination Lead:** Requirements, scope, demo script, and user-flow alignment
- **Frontend Lead:** HTML/CSS/JS screens, responsive layout, safe DOM rendering, API integration
- **Backend Lead:** Express routes, validators, JWT/bcrypt auth, authorization, security hardening
- **Database / QA Lead:** MySQL schema, synthetic seed data, automated/manual test checklists
