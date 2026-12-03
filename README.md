# UniSync

> **Connect Minds. Create Futures.**

UniSync is a semester mini-project web platform built for VTU engineering students to discover peers across departments, showcase skills and projects, form balanced teams, and prepare for hackathons and competitions.

## Tech Stack

- **Frontend:** Plain HTML, CSS, and JavaScript
- **Backend:** Node.js + Express
- **Database:** MySQL 8 (`mysql2` with parameterized queries)
- **Authentication & Security:** `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `express-validator`, `dotenv`

## Project Structure

- `client/` — Browser pages (`pages/`), stylesheets (`styles/`), JavaScript (`scripts/`), and assets (`images/`)
- `server/` — Express backend (`src/`), package manifest (`package.json`), and environment template (`.env.example`)
- `database/` — MySQL schema and synthetic sample data SQL scripts
- `documentation/` — Architecture notes, diagrams, and API documentation
- `tests/` — Test scripts and test cases

## Getting Started (Backend Server)

1. Open a terminal in the `server` folder:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a local `.env` file by copying `server/.env.example` and filling in your local values (never commit `.env` to Git). Example local values:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=unisync
   JWT_SECRET=replace_with_a_long_random_secret
   JWT_EXPIRES_IN=1d
   CLIENT_ORIGIN=http://localhost:5500
   ```
4. Start the server in development mode (auto-restarts on file changes):
   ```bash
   npm run dev
   ```
   Or start normally:
   ```bash
   npm start
   ```
5. Verify the health endpoint in your browser or API client:
   - `GET http://localhost:5000/api/health` → `{ "status": "ok" }`

## Database Setup (MySQL 8)

See [databaseDesign.md](documentation/databaseDesign.md) for the plain-English table guide and ER relationships.

Run these steps in order from the project root (`F:\Mini Project\Unisync\Unisync`):

1. **Create the `unisync` database, tables, constraints, and 7 departments** (if `mysql` is not in your `PATH`, use `"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"` in PowerShell):
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "SOURCE database/schema.sql;"
   ```
   *(Or in PowerShell: `Get-Content database/schema.sql -Raw | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p`)*
2. **Insert the 15 synthetic sample users with `bcrypt`-hashed passwords** (requires `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME=unisync` in `server/.env`):
   ```powershell
   cd server
   node src/utilities/createSampleUsers.js
   cd ..
   ```
3. **Load the synthetic profiles, skills, interests, opportunities, teams, and requests:**
   ```powershell
   Get-Content database/sampleData.sql -Raw | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p unisync
   ```

> **Demo-only shared password:** All 15 synthetic sample accounts (`name@example.com`) created by `createSampleUsers.js` use the shared demo password `UniSyncDemo@2026`. This password is for local academic demonstration only and must never be used in a real deployment.
