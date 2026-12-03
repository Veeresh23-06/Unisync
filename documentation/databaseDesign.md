# UniSync Database Design

This document explains every table in the `unisync` MySQL 8 database in plain English and lists all relationships so the team can draw the Entity-Relationship (ER) diagram and explain every table in a viva.

---

## 1. Plain-English Table Guide

1. **`users`** — Stores login credentials (`email`, `password_hash`), account role (`student` or `admin`), whether the account is active (`is_active`), and when it was created. Keeping credentials separate from profile details ensures password hashes are never accidentally exposed when listing student profiles.
2. **`departments`** — Stores the list of engineering departments (`CSE`, `CSBS`, `AI&DS`, `VLSI`, `Robotics`, `ECE`, `Civil Engineering`). Storing departments in their own table allows the institution to add, rename, or manage departments without editing application code.
3. **`student_profiles`** — Stores each student's discoverable campus profile (`full_name`, `department_id`, `study_year`, `bio`, `availability`, `github_url`, `portfolio_url`, and `is_visible`). Uses `user_id` as both primary key and foreign key to `users(id)` so each user has at most one profile.
4. **`skills`** — Master catalog of unique technical and domain skills (e.g., `Node.js`, `Verilog`, `ROS2`, `AutoCAD`) so searches and filters use consistent names.
5. **`profile_skills`** — Junction table connecting `student_profiles` to `skills` with a composite primary key `(user_id, skill_id)` and a proficiency `level` (`beginner`, `intermediate`, `advanced`).
6. **`interests`** — Master catalog of unique collaboration themes and competition interests (e.g., `Hackathons`, `Smart Cities`, `Edge AI`).
7. **`profile_interests`** — Junction table connecting `student_profiles` to `interests` with a composite primary key `(user_id, interest_id)`.
8. **`connection_requests`** — Stores peer collaboration requests sent from one student (`sender_id`) to another (`receiver_id`), an optional short intro `message`, and status (`pending`, `accepted`, `declined`). A `CHECK` constraint prevents sending a request to yourself, and generated pair columns (`LEAST`/`GREATEST`) with a `UNIQUE` index prevent duplicate requests in either direction.
9. **`opportunities`** — Stores hackathons, competitions, and project postings created by students (`owner_id`), including `title`, `description`, `event_name`, `deadline`, and `status` (`open` or `closed`).
10. **`opportunity_roles`** — Lists the teammate roles needed for an opportunity (e.g., `"Backend API Developer"`) and optionally links each role to a `required_skill_id` from `skills`.
11. **`teams`** — Stores student teams formed around an `opportunity_id` (or standalone if `opportunity_id` is `NULL`), with `name`, `tagline`, and `created_by`.
12. **`team_members`** — Junction table connecting `teams` and `users` with a composite primary key `(team_id, user_id)`, storing each member's `role_name` and invitation `status` (`invited`, `accepted`, `declined`).
13. **`notifications`** — Stores in-app alerts for a user (`user_id`), such as new connection requests or team invitations, along with a read flag (`is_read`).
14. **`reports`** — Stores safety reports submitted by a user (`reporter_id`) targeting either a student (`reported_user_id`) or an opportunity (`reported_opportunity_id`), with `reason` and review `status` (`open`, `reviewed`, `dismissed`).
15. **`blocked_users`** — Junction table with composite primary key `(blocker_id, blocked_id)` recording when one student blocks another so blocked peers do not appear in discovery or send requests.

---

## 2. Entity Relationships (for ER Diagram)

| Parent Table | Child Table | Cardinality | Foreign Key Column(s) | On Delete Rule | Notes |
| --- | --- | --- | --- | --- | --- |
| `users` | `student_profiles` | 1 : 1 | `student_profiles.user_id -> users.id` | `CASCADE` | Shared primary key (`user_id`) |
| `departments` | `student_profiles` | 1 : N | `student_profiles.department_id -> departments.id` | `RESTRICT` | Prevents deleting an active department |
| `student_profiles` | `profile_skills` | 1 : N | `profile_skills.user_id -> student_profiles.user_id` | `CASCADE` | Part of M:N between profiles and skills |
| `skills` | `profile_skills` | 1 : N | `profile_skills.skill_id -> skills.id` | `CASCADE` | Part of M:N between profiles and skills |
| `student_profiles` | `profile_interests` | 1 : N | `profile_interests.user_id -> student_profiles.user_id` | `CASCADE` | Part of M:N between profiles and interests |
| `interests` | `profile_interests` | 1 : N | `profile_interests.interest_id -> interests.id` | `CASCADE` | Part of M:N between profiles and interests |
| `users` | `connection_requests` | 1 : N (x2) | `sender_id -> users.id`, `receiver_id -> users.id` | `CASCADE` | Self-requests and reverse duplicates blocked |
| `users` | `opportunities` | 1 : N | `opportunities.owner_id -> users.id` | `CASCADE` | Creator/owner of the opportunity |
| `opportunities` | `opportunity_roles` | 1 : N | `opportunity_roles.opportunity_id -> opportunities.id` | `CASCADE` | Roles sought for that opportunity |
| `skills` | `opportunity_roles` | 1 : N | `opportunity_roles.required_skill_id -> skills.id` | `SET NULL` | Optional required skill per role |
| `opportunities` | `teams` | 1 : N | `teams.opportunity_id -> opportunities.id` | `SET NULL` | Team remains even if opportunity is removed |
| `users` | `teams` | 1 : N | `teams.created_by -> users.id` | `CASCADE` | User who created the team |
| `teams` | `team_members` | 1 : N | `team_members.team_id -> teams.id` | `CASCADE` | Part of M:N between teams and users |
| `users` | `team_members` | 1 : N | `team_members.user_id -> users.id` | `CASCADE` | Part of M:N between teams and users |
| `users` | `notifications` | 1 : N | `notifications.user_id -> users.id` | `CASCADE` | Notifications belonging to the user |
| `users` | `reports` | 1 : N (x2) | `reporter_id -> users.id`, `reported_user_id -> users.id` | `CASCADE` | `reported_user_id` is nullable |
| `opportunities` | `reports` | 1 : N | `reported_opportunity_id -> opportunities.id` | `CASCADE` | `reported_opportunity_id` is nullable |
| `users` | `blocked_users` | 1 : N (x2) | `blocker_id -> users.id`, `blocked_id -> users.id` | `CASCADE` | Self-blocking prevented by `CHECK` |

---

## 3. Many-to-Many (M:N) Relationships Summary

- **`student_profiles` <-> `skills`** via `profile_skills`
- **`student_profiles` <-> `interests`** via `profile_interests`
- **`teams` <-> `users`** via `team_members`
- **`users` <-> `users` (collaboration requests)** via `connection_requests`
- **`users` <-> `users` (blocks)** via `blocked_users`
