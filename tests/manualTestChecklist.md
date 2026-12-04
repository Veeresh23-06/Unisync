# Manual Test Checklist — UniSync

Record results during final manual QA before the project demo/viva.

| ID | Setup | Action | Expected Result | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- | --- |
| MT-01 | Backend & Live Server running | Open `landing-page.html` and click **Get Started** | Navigates to `register.html` with clean layout | | |
| MT-02 | On `register.html` | Submit weak password (`abc`) | Inline/banner validation error shown; account not created | | |
| MT-03 | Signed out | Open `dashboard.html` directly in browser | Automatically redirects to `login.html` | | |
| MT-04 | Signed in as `aarav.sharma@example.com` (CSE) | Go to `discover-students.html`, filter Department = `ECE`, open Tanvi Bhat's profile, send connection request | Request succeeds (`201`), toast confirms sent, status updates | | |
| MT-05 | Signed in as `tanvi.bhat@example.com` (ECE) | Open `notifications.html` and click **Accept** on Aarav's request | Request moves to accepted; Aarav receives notification | | |
| MT-06 | Signed in as CSE student | Open `create-opportunity.html`, add title, future deadline, description, 2 roles, publish | Redirects to `opportunity-details.html?id=...` with roles shown | | |
| MT-07 | On `opportunity-details.html` | Click **Create Team**, enter team name, submit | Redirects to `team-details.html?id=...` with creator as Team Lead | | |
| MT-08 | On `team-details.html` as Team Lead | Click **+ Invite Member**, search ECE student, invite | Invitation sent; Members tab shows `invited` status | | |
| MT-09 | On `team-details.html` | Switch through **Overview**, **Members**, **Projects** (add & remove a link), **Discussion** | Overview shows role-coverage bar; Discussion shows "Coming soon" | | |
| MT-10 | On `settings.html` | Toggle profile visibility off, search for user from another account | Hidden profile does not appear in `discover-students.html` | | |
| MT-11 | Any private page | Press `Tab` repeatedly through sidebar, topbar, forms, and modals | Visible focus ring on every interactive control; logical order | | |
| MT-12 | Any page in Chrome DevTools | Set viewport to `375x812` (mobile) | No horizontal overflow; mobile bottom nav and menu drawer work | | |
| MT-13 | Signed in on `dashboard.html` | Refresh browser (`F5`) | Session stays active via `httpOnly` cookie; dashboard reloads | | |
| MT-14 | Signed in, then clear `unisyncToken` cookie in DevTools | Click a navigation action or API button | API returns `401` and redirects cleanly to `login.html` | | |

