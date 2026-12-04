# UniSync API Endpoint Reference

Base URL: `http://localhost:5000/api`  
Response format:
- Success: `{ "success": true, "data": { ... } }`
- Error: `{ "success": false, "message": "...", "errors": [ ... ] }`

State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) require header `X-Requested-With: UniSync`.

## System & Authentication
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server health check |
| `POST` | `/auth/register` | Public (rate-limited) | Register student + create profile in transaction |
| `POST` | `/auth/login` | Public (rate-limited) | Verify password and set `httpOnly` JWT cookie |
| `POST` | `/auth/logout` | Public | Clear `unisyncToken` cookie |
| `GET` | `/auth/me` | Login | Return current user summary |

## Profiles, Reference Lists & Blocks
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/profiles` | Login | Search/filter visible profiles (`skill`, `department`, `interest`, `search`, `page`, `limit`) |
| `GET` | `/profiles/:id` | Login | View one public profile (respects visibility & blocks) |
| `PUT` | `/profiles/:id` | Login (Self only) | Rejects editing another user (`403`) |
| `GET` | `/me/profile` | Login | Get own editable profile |
| `PUT` | `/me/profile` | Login | Update own profile, skills, and interests in transaction |
| `PATCH` | `/me/visibility` | Login | Toggle profile visibility (`isVisible`) |
| `GET` | `/me/profile-completion` | Login | Return profile completion percentage and missing fields |
| `DELETE` | `/me/account` | Login | Delete own account and cascaded records |
| `GET` | `/skills` | Login | List all skills |
| `GET` | `/departments` | Login | List all departments |
| `GET` | `/interests` | Login | List all interests |
| `GET` | `/blocks` | Login | List blocked users |
| `POST` | `/blocks` | Login | Block a user |
| `DELETE` | `/blocks/:userId` | Login | Unblock a user |

## Collaboration, Teams, Safety & Dashboard
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/connections` | Login | Send connection request (no duplicates/self/blocked) |
| `GET` | `/connections/requests` | Login | List incoming and outgoing requests |
| `PATCH` | `/connections/:id` | Login (Receiver) | Accept or decline pending request |
| `GET` | `/connections` | Login | List accepted connections |
| `POST` | `/opportunities` | Login | Publish opportunity (future deadline, needed roles) |
| `GET` | `/opportunities` | Login | List/filter opportunities with pagination |
| `GET` | `/opportunities/:id` | Login | View opportunity details, roles, and linked teams |
| `PATCH` | `/opportunities/:id` | Login (Owner) | Edit or close opportunity |
| `POST` | `/teams` | Login | Create team (creator becomes accepted leader) |
| `GET` | `/teams/mine` | Login | List accepted teams and pending invitations |
| `GET` | `/teams/:id` | Login (Members) | View team roster and role coverage |
| `POST` | `/teams/:id/invitations` | Login (Leader) | Invite student (no duplicates, max 6 members) |
| `PATCH` | `/invitations/:id` | Login (Invitee) | Accept or decline pending invitation |
| `DELETE` | `/teams/:id/leave` | Login (Member) | Leave a team (non-owner) |
| `GET` | `/teams/:id/project-links` | Login (Members) | List shared team project links |
| `POST` | `/teams/:id/project-links` | Login (Members) | Add a team project link |
| `DELETE` | `/teams/:id/project-links/:linkId` | Login (Author/Leader) | Remove a team project link |
| `GET` | `/notifications` | Login | List user notifications and unread count |
| `PATCH` | `/notifications/:id/read` | Login (Owner) | Mark notification as read |
| `POST` | `/reports` | Login | Submit safety report on user or opportunity |
| `GET` | `/reports` | Login + Admin | List reports for moderation |
| `PATCH` | `/reports/:id` | Login + Admin | Mark report as `reviewed` or `dismissed` |
| `GET` | `/dashboard/summary` | Login | Return real counts, upcoming opportunities, and suggested teammates |

