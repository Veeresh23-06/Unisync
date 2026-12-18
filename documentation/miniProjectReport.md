# Mini Project Report

## **UniSync — Connect Minds. Create Futures.**
### *A Campus Collaboration, Hackathon & Peer-Discovery Network for VTU Engineering Students*

---

| Field | Details |
| :--- | :--- |
| **Project Title** | UniSync — Connect Minds. Create Futures. |
| **Course / Program** | B.E. Mini Project (Visvesvaraya Technological University — VTU) |
| **Department** | *[Enter Department, e.g., Computer Science & Engineering]* |
| **Team Members & USN** | *[Member 1 — USN]*, *[Member 2 — USN]*, *[Member 3 — USN]*, *[Member 4 — USN]* |
| **Project Guide** | *[Guide Name & Designation]* |
| **Academic Year** | 2025–2026 |
| **Repository** | https://github.com/Veeresh23-06/Unisync |

---

## Abstract

Engineering students across Visvesvaraya Technological University (VTU) campuses frequently participate in hackathons, ideathons, and technical mini-projects, yet finding skilled teammates across different departments remains fragmented across informal chat groups and word of mouth. **UniSync** is a full-stack, LinkedIn-inspired campus networking and team-formation web application built specifically for VTU engineering students. It enables students to create verified profiles (including optional **Sign in with LinkedIn** via OpenID Connect), upload profile pictures, showcase technical skills and interests, publish achievement and project posts, discover peers across 7 engineering departments, send collaboration requests, post hackathon opportunities with required roles, and form structured project teams of up to 6 members.

The system follows a three-tier architecture: a responsive **HTML5, CSS3, and Vanilla JavaScript** frontend, a **Node.js + Express 5** RESTful API backend, and a **MySQL 8** relational database with 17 normalized tables. Security is enforced using `httpOnly` JWT cookies, `bcrypt` password hashing, `helmet` Content Security Policy headers, CSRF origin/header verification, rate limiting, `express-validator` input validation, and parameterized SQL queries.

---

## 1. Introduction

### 1.1 Overview
Cross-disciplinary collaboration is essential for modern engineering projects and hackathons. A winning team often combines Computer Science, Electronics, AI & Data Science, and Robotics talent. **UniSync** provides a dedicated, distraction-free campus platform where students present their technical identity, share achievements, and assemble balanced squads.

### 1.2 Problem Statement
1. **Fragmented Teammate Discovery:** Students rely on unorganized messaging groups to find teammates, making it difficult to filter peers by department, study year, or specific technical skills.
2. **Lack of Structured Skill Showcase:** General social platforms do not highlight academic year, availability, GitHub/portfolio/LinkedIn links, or hackathon role readiness in one place.
3. **Unstructured Team Formation:** Tracking open roles, invitations, and shared project links for hackathons is manual and error-prone.

### 1.3 Objectives
- Build a clean, LinkedIn-inspired web portal tailored to VTU engineering departments (`CSE`, `CSBS`, `AI&DS`, `VLSI`, `Robotics`, `ECE`, `Civil Engineering`).
- Support secure student registration, email/password sign-in, and optional **LinkedIn OpenID Connect** authentication with verified LinkedIn badges and social links.
- Allow students to upload profile photos, publish achievement/project/hackathon posts, and discover peers with multi-criteria filtering and pagination.
- Provide end-to-end hackathon opportunity publishing, team creation, role-coverage tracking, and invitation workflows.
- Enforce campus safety with user blocking, content reporting, and an admin moderation queue.

### 1.4 Scope & Intentionally Deferred Features
- **Built in MVP:** Authentication (`httpOnly` JWT + LinkedIn OAuth), Student Profiles & Photo Upload, Achievement/Project Posts Feed, Cross-Department Discovery, Collaboration Requests, Hackathon Opportunities, Team Formation & Role Coverage, Notifications, Blocking, and Admin Report Moderation.
- **Deferred (Out of Scope):** Real-time direct messaging / team chat (marked *"Coming soon"* in the UI), public resume/PDF file hosting, ML-based recommendation engines, institution-wide SSO, and native mobile apps.

---

## 2. Existing System vs. Proposed System

| Aspect | Existing Approach (Chat Groups / General Social Media) | Proposed System (UniSync) |
| :--- | :--- | :--- |
| **Peer Search** | Scrolling through unindexed group messages | Structured search & filter by department, skill, interest, and keyword |
| **Student Identity** | Scattered bios and links | Dedicated profile with photo, bio, skills (with proficiency), interests, LinkedIn badge, GitHub, and portfolio |
| **Hackathon Teaming** | Ad-hoc announcements | Dedicated Opportunities board with deadlines, needed roles, and team role-coverage tracking |
| **Achievements** | Lost in chat history | Categorized posts (`Achievement`, `Project`, `Hackathon`, `Certification`) with images & links |
| **Safety & Privacy** | Minimal controls | Profile visibility toggle, block user, report user/opportunity, and admin moderation queue |

---

## 3. System Requirements

### 3.1 Software & Technology Stack
- **Frontend:** HTML5, CSS3 (custom design system in `client/styles/`), Vanilla JavaScript (ES6+, DOM APIs without `innerHTML` for user content)
- **Backend Runtime & Framework:** Node.js (v20+ LTS) with Express `^5.3.0`
- **Database:** MySQL 8.0 (`mysql2 ^3.26.1` with prepared/parameterized statements)
- **Security & Middleware:** `bcrypt ^6.0.0`, `jsonwebtoken ^9.0.3`, `helmet ^8.3.0`, `cors ^2.8.6`, `express-rate-limit ^8.7.5`, `express-validator ^7.3.2`, `dotenv ^18.0.10`
- **Testing:** Node.js built-in test runner (`node --test`)

### 3.2 Hardware Requirements (Minimum)
- **Processor:** Dual-core 2.0 GHz or higher
- **RAM:** 4 GB minimum (8 GB recommended for local MySQL + Node.js development)
- **Storage:** 500 MB free disk space
- **Browser:** Modern Chromium, Firefox, or Edge browser

---

## 4. System Architecture & Design

### 4.1 Three-Tier Architecture
UniSync uses a **single-origin three-tier architecture** where Express serves both the static `client/` pages and the `/api/*` REST endpoints:

```mermaid
flowchart LR
  Browser["Browser (HTML / CSS / JS)"] -->|"HTTPS / Fetch + httpOnly Cookie"| Server["Node.js + Express 5 API"]
  Server -->|"mysql2 Parameterized SQL"| DB[("MySQL 8 Database (17 Tables)")]
  Server <-->|"OpenID Connect OAuth"| LinkedIn["LinkedIn OAuth 2.0"]
```

### 4.2 Frontend Pages (`client/pages/`)
- `landing-page.html` (and `index.html` redirect) — Public landing page introducing UniSync
- `login.html` & `register.html` — Sign In and Create Account with rolling card transitions, LinkedIn OAuth button, and a 20%–100% live sign-up progress bar
- `dashboard.html` — **My Profile** home with activity summary cards, achievement/project post composer, campus posts feed, teammate search, and upcoming opportunities
- `edit-my-profile.html` — Profile editor with photo upload/resize, LinkedIn & social URLs, skills/interests typeahead, and visibility toggle
- `discover-students.html` & `student-profile.html` — Peer search/filtering (up to 20 per page), LinkedIn verification badges, connect/report/block actions, and user posts
- `opportunities.html`, `opportunity-details.html`, `create-opportunity.html` — Hackathon/project board with future-date validation and role requirements
- `my-teams.html` & `team-details.html` — Squad management (up to 6 members), invitations, role-coverage progress, and shared project links
- `notifications.html`, `report-content.html`, `settings.html` — Unread alert bell, safety reporting, admin moderation queue, and account deletion

### 4.3 Database Design (`database/schema.sql`)
The MySQL 8 `unisync` schema consists of **17 relational tables** with foreign keys, `ON DELETE CASCADE`, check constraints, and indexes:

1. `users` — Account credentials (`email`, `password_hash`, `role`, `is_active`)
2. `departments` — Institutional departments (`CSE`, `CSBS`, `AI&DS`, `VLSI`, `Robotics`, `ECE`, `Civil Engineering`)
3. `student_profiles` — Student details (`full_name`, `department_id`, `study_year`, `bio`, `availability`, `github_url`, `portfolio_url`, `linkedin_url`, `linkedin_id`, `linkedin_verified`, `other_social_url`, `avatar_data_url`, `is_visible`)
4. `skills` — Master skill catalog
5. `profile_skills` — Student-to-skill mapping with proficiency level (`beginner`, `intermediate`, `advanced`)
6. `interests` — Master interest catalog
7. `profile_interests` — Student-to-interest mapping
8. `connection_requests` — Peer requests with generated `pair_user_one`/`pair_user_two` columns preventing duplicate `(A,B)` / `(B,A)` requests
9. `opportunities` — Hackathon and project listings with `deadline` and `status`
10. `opportunity_roles` — Required roles and slots per opportunity
11. `teams` — Student squads linked optionally to an opportunity
12. `team_members` — Team membership, roles, and invitation status
13. `notifications` — In-app alerts for requests, acceptances, and team invites
14. `reports` — Safety reports targeting users or opportunities (`open`, `reviewed`, `dismissed`)
15. `blocked_users` — Mutual discovery/request exclusion records
16. `team_project_links` — Shared GitHub/Figma/demo links inside a team
17. `student_posts` — Student achievement, project, hackathon, and certification posts with optional image and link

---

## 5. Security Implementation

1. **Authentication:** Passwords are hashed with `bcrypt` (12 rounds). Sessions use signed JWTs stored in `httpOnly`, `SameSite=Lax` cookies (`Secure` in production), preventing JavaScript token theft.
2. **CSRF Protection (`csrfProtection.js`):** All state-changing API requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify the `Origin` header (allowing `CLIENT_ORIGIN` or same-origin) and require the custom `X-Requested-With` header.
3. **XSS Prevention:** Client scripts construct all dynamic DOM nodes with `document.createElement` and `.textContent`, never inserting user-supplied strings via `innerHTML`, and validate external URLs to allow only `http://` and `https://`.
4. **SQL Injection Prevention:** All database operations use `mysql2` parameterized placeholders (`?`) and escape `LIKE` wildcards (`\`, `%`, `_`).
5. **Rate Limiting & Headers:** `helmet` sets strict CSP and security headers; `express-rate-limit` throttles auth and general API routes; `errorHandler.js` hides internal SQL/stack details from 500 responses.

---

## 6. Testing & Verification

The project includes an automated test suite in `tests/` executed via `npm test` (`node --test ../tests/*.test.js` from `server/`):

- **Unit & Security Tests (`unitSecurityAndValidation.test.js`):**
  - Password strength validator (rejects weak passwords, accepts strong ones)
  - Opportunity deadline validator (rejects past/today dates, accepts future dates)
  - `requireAdmin` middleware (blocks students with `403`, allows admins)
  - `csrfProtection` middleware (blocks state-changing requests missing `X-Requested-With`)
  - `errorHandler` middleware (sanitizes 500 errors, hides SQL/stack details)
  - `calculateProfileCompletion` utility (0% empty to 100% complete)
- **API & Database Integration Tests:**
  - `GET /api/health` returns `200 OK` and unauthenticated `/api/auth/me` returns `401`
  - End-to-end database-backed API and security integration suite

**Latest Test Run Result:** **8 passed, 0 failed, 0 skipped** (all 8 test cases passing against live MySQL 8).

---

## 7. Deployment Guide (Production)

UniSync is configured for **single-origin deployment** (one Node.js server serving both `client/` and `/api/*`) with a managed MySQL 8 database:

1. **Provision MySQL 8** (e.g., Railway, Aiven, or AWS RDS) and import `database/schema.sql`.
2. **Configure Environment Variables** on the hosting platform (Render / Railway / Fly.io):
   - `NODE_ENV=production`, `PORT=5000`
   - `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`
   - `JWT_SECRET` (64+ random characters), `JWT_EXPIRES_IN=1d`
   - `CLIENT_ORIGIN=https://your-domain.com`
   - *(Optional)* `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI`
3. **Start Command:** `npm start` inside `server/` (Express sets `trust proxy`, serves `client/` statically, and routes `/api/*`).

---

## 8. Conclusion & Future Enhancements

### Conclusion
**UniSync** successfully delivers a secure, responsive, LinkedIn-inspired campus network tailored for VTU engineering students. By unifying peer discovery, skill/achievement showcasing, hackathon opportunity listings, and structured team formation in a single platform, it directly addresses the challenges of cross-department student collaboration.

### Future Enhancements
1. Real-time direct messaging and team discussion rooms using WebSockets (`Socket.io`).
2. VTU USN verification and multi-college campus directory filtering.
3. Cloud object storage (S3 / Azure Blob) for student resumes and project media.
4. Automated email notifications for connection requests and hackathon deadlines.

---

## 9. References
1. Node.js & Express 5 Documentation — https://expressjs.com/
2. MySQL 8.0 Reference Manual — https://dev.mysql.com/doc/refman/8.0/en/
3. OWASP Cheat Sheet Series (Authentication, CSRF, XSS Prevention) — https://cheatsheetseries.owasp.org/
4. LinkedIn Sign In with OpenID Connect Documentation — https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2

