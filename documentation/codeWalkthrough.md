# UniSync Code Walkthrough (Viva Preparation)

This guide maps each feature to its files and traces one complete request from the browser to MySQL and back.

---

## 1. Feature-to-File Map

- **App Shell & Shared Frontend Helpers:**
  - `client/scripts/apiClient.js` (`requestApi` fetch wrapper with `credentials: "include"` and `X-Requested-With: UniSync`)
  - `client/scripts/authentication.js` (`requireAuthenticatedUser`, `logoutCurrentUser`, `getSafeHttpUrl`, `showToast`)
  - `client/scripts/appShell.js` (navy sidebar, topbar, mobile nav, unread notification badge)
- **Authentication:**
  - Frontend: `client/pages/login.html`, `client/pages/register.html`, `client/scripts/login.js`, `client/scripts/register.js`
  - Backend: `server/src/routes/authRoutes.js`, `server/src/validators/authValidator.js`, `server/src/controllers/authController.js`, `server/src/middleware/requireLogin.js`, `server/src/middleware/rateLimiter.js`
- **Profiles & Student Discovery:**
  - Frontend: `discover-students.html` / `discoverStudents.js`, `student-profile.html` / `studentProfile.js`, `edit-my-profile.html` / `editMyProfile.js`
  - Backend: `profileRoutes.js`, `meRoutes.js`, `referenceRoutes.js`, `profileValidator.js`, `profileController.js`, `utilities/profileCompletion.js`
- **Connections & Notifications:**
  - Frontend: `notifications.html` / `notifications.js`, `student-profile.html` / `studentProfile.js`
  - Backend: `connectionRoutes.js`, `connectionValidator.js`, `connectionController.js`, `notificationRoutes.js`, `notificationController.js`, `utilities/notificationHelper.js`
- **Opportunities & Teams:**
  - Frontend: `opportunities.html` / `opportunities.js`, `create-opportunity.html` / `createOpportunity.js`, `opportunity-details.html` / `opportunityDetails.js`, `my-teams.html` / `myTeams.js`, `team-details.html` / `teamDetails.js`
  - Backend: `opportunityRoutes.js`, `opportunityValidator.js`, `opportunityController.js`, `teamRoutes.js`, `invitationRoutes.js`, `teamValidator.js`, `teamController.js`
- **Safety, Blocks & Settings:**
  - Frontend: `settings.html` / `settings.js`, `report-content.html` / `reportContent.js`
  - Backend: `blockRoutes.js`, `blockValidator.js`, `blockController.js`, `reportRoutes.js`, `reportValidator.js`, `reportController.js`, `middleware/requireAdmin.js`

---

## 2. Request Trace Example: Inviting a Teammate (`POST /api/teams/:id/invitations`)

1. **Browser UI (`client/scripts/teamDetails.js`):**
   - Team leader clicks **+ Invite Member**, searches for a student, enters a role, and clicks **Invite**.
   - `sendTeamInvitation(userId)` calls `requestApi("/teams/" + teamId + "/invitations", { method: "POST", body: { userId, roleName } })`.
2. **Fetch Wrapper (`client/scripts/apiClient.js`):**
   - Sends `POST http://localhost:5000/api/teams/1/invitations` with `credentials: "include"` (attaching the `httpOnly` `unisyncToken` cookie) and `X-Requested-With: UniSync`.
3. **Express Global Middleware (`server/src/app.js`):**
   - `helmet()` sets security headers; `cors()` validates `CLIENT_ORIGIN`; `express.json({ limit: "100kb" })` parses the JSON body; `csrfProtection` checks `Origin` and `X-Requested-With`; `generalApiRateLimiter` checks request rate.
4. **Route & Auth (`server/src/routes/teamRoutes.js` & `requireLogin.js`):**
   - `requireLogin` extracts `unisyncToken` from `request.headers.cookie`, verifies the JWT with `JWT_SECRET`, confirms the user is active in MySQL, and sets `request.user`.
5. **Validation (`teamValidator.js` & `validateRequest.js`):**
   - `inviteTeammateRules` checks `:id` and `userId` are positive integers and `roleName` is 2–80 characters. `validateRequest` returns `400` if any rule fails.
6. **Controller & Database (`teamController.js` & `databaseConnection.js`):**
   - `inviteTeammate` verifies `team.created_by === request.user.id` (`403` otherwise), checks no block exists, checks no duplicate invitation exists (`409`), and checks active + pending team size `< 6` (`400` if full).
   - Inside `runInTransaction`, it executes parameterized `INSERT INTO team_members ...` and `INSERT INTO notifications ...` so both succeed together.
7. **Response & UI Update:**
   - Returns `201` `{ success: true, data: { invitation: ... } }`. `teamDetails.js` shows a success toast and reloads the team roster.

