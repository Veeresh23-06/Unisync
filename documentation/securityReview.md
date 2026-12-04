# UniSync Security Review

This document summarizes the security audit performed across the UniSync backend, database, and frontend in plain English.

---

## 1. Parameterized SQL Queries
- **Check:** Reviewed `databaseConnection.js`, `createSampleUsers.js`, and all controllers (`authController.js`, `profileController.js`, `blockController.js`, `connectionController.js`, `opportunityController.js`, `teamController.js`, `notificationController.js`, `reportController.js`, `dashboardController.js`).
- **Result:** All database queries use `mysql2` prepared statements (`pool.execute` / `connection.execute`) with `?` placeholders. Search filters escape `%`, `_`, and `\` before binding to `LIKE ?`. No user input is ever concatenated into SQL strings.

## 2. No Sensitive Data or Internal Error Leaks
- **Check:** Inspected all SQL `SELECT` lists, `authController.js`, `profileController.js`, `requireLogin.js`, and `errorHandler.js`.
- **Result:** `password_hash` is only selected inside `loginUser` for `bcrypt.compare` and is never returned in any JSON response. Public discovery endpoints (`GET /api/profiles`, `GET /api/profiles/:id`, `GET /api/teams/:id`, `GET /api/dashboard/summary`) never return `email`. Unexpected `500` or database errors are logged server-side and return only `"An unexpected server error occurred."` to the browser—never SQL messages or stack traces.

## 3. Authentication & Ownership / Role Authorization
- **Check:** Verified route middleware in `server/src/routes/` and ownership checks in controllers.
- **Result:** All non-public API routes require `requireLogin` (validating the JWT cookie and active user status in MySQL). Ownership is enforced server-side on `PUT /api/me/profile`, `PUT /api/profiles/:id` (`403` if `:id !== request.user.id`), `PATCH /api/connections/:id` (receiver only), `PATCH /api/opportunities/:id` (owner only), `POST /api/teams/:id/invitations` (team owner only), `PATCH /api/invitations/:id` (invited user only), `DELETE /api/teams/:id/project-links/:linkId` (link author or team leader), and `PATCH /api/notifications/:id/read` (owner only). `GET /api/reports` and `PATCH /api/reports/:id` additionally enforce `requireAdmin`.

## 4. Server-Side Input Validation & Length Limits
- **Check:** Reviewed all files in `server/src/validators/`.
- **Result:** Every endpoint that accepts query parameters, route params, or JSON bodies uses `express-validator` rules before reaching controllers, enforcing types, ranges (`studyYear` 1–4, `limit` max 20), length caps (`bio` max 600, `reason` max 400, `description` max 3000), `http`/`https` URL protocol checks, and array caps (max 15 skills/interests, max 10 opportunity roles).

## 5. Session Cookie Security
- **Check:** Reviewed `buildAuthCookieOptions` in `authController.js`.
- **Result:** Session JWTs are stored exclusively in an `httpOnly` cookie (`unisyncToken`) with `sameSite: "lax"`, `path: "/"`, and `secure: true` when `NODE_ENV === "production"`. Tokens are never placed in `localStorage`.

## 6. HTTP Security Headers, Narrow CORS, Body Size & Rate Limiting
- **Check:** Reviewed `app.js` and `rateLimiter.js`.
- **Result:** `helmet()` is enabled globally; `cors()` allows only `CLIENT_ORIGIN` with `credentials: true`; `express.json({ limit: "100kb" })` caps JSON payload sizes; `authRateLimiter` restricts `/api/auth/login` and `/api/auth/register` to 10 requests per 15 minutes per IP; `generalApiRateLimiter` limits all other `/api` routes to 100 requests per 15 minutes per IP.

## 7. Secrets Management
- **Check:** Reviewed `.gitignore` and `server/.env.example`.
- **Result:** `.env` and `.env.*` are excluded by `.gitignore` (keeping `!.env.example`), and `server/.env.example` contains variable names only.

## 8. XSS Prevention on Frontend (`innerHTML`)
- **Check:** Searched all files under `client/` for `innerHTML`.
- **Result:** Zero occurrences of `innerHTML` in executable code. All dynamic DOM rendering uses `document.createElement`, `textContent`, `replaceChildren`, and `getSafeHttpUrl` (for external links).

## 9. CSRF Protection for Cookie Authentication
- **Finding:** Because authentication uses an `httpOnly` cookie (`unisyncToken`), a malicious third-party website could attempt a Cross-Site Request Forgery (CSRF) POST/form submission if no extra check existed.
- **Fix Applied:** Added `server/src/middleware/csrfProtection.js` and wired it into `app.js` before API routes:
  1. For state-changing methods (`POST`, `PUT`, `PATCH`, `DELETE`), if an `Origin` header is present and does not match `CLIENT_ORIGIN`, the server rejects it with `403`.
  2. State-changing requests must include the custom header `X-Requested-With` (sent automatically by `client/scripts/apiClient.js` as `"X-Requested-With": "UniSync"`). Browsers block cross-site HTML forms from setting custom headers and block cross-origin `fetch` calls via CORS preflight.

## 10. Account Enumeration Protection
- **Check:** Reviewed `loginUser` and `registerStudent` in `authController.js`.
- **Result:** `POST /api/auth/login` always returns the identical `401` message `"Invalid email or password"` whether the email does not exist, the account is inactive, or the password is wrong. `POST /api/auth/register` returns `409` on duplicate email only as required for registration feedback.

