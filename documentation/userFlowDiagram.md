# UniSync User Flow Diagram

```mermaid
flowchart TD
  Landing["Landing Page"] --> Register["Register / Login"]
  Register --> Dashboard["Dashboard\n(Counts, Completion Ring, Suggestions)"]
  Dashboard --> EditProfile["Edit My Profile\n(Skills, Interests, Links)"]
  Dashboard --> Discover["Discover Students\n(Filter by Department, Skill, Interest)"]
  Discover --> StudentProfile["Student Profile"]
  StudentProfile -->|"Send Request"| Notifications["Notifications & Requests\n(Accept / Decline)"]
  Dashboard --> Opportunities["Opportunities Directory"]
  Opportunities --> CreateOpp["Create Opportunity\n(Deadline & Needed Roles)"]
  Opportunities --> OppDetails["Opportunity Details"]
  OppDetails -->|"Create Team"| TeamDetails["Team Details\n(Roster, Role Coverage, Invite, Project Links)"]
  Dashboard --> MyTeams["My Teams & Invitations"]
  MyTeams --> TeamDetails
  Dashboard --> Settings["Settings & Privacy\n(Visibility, Blocks, Delete Account)"]
  Settings --> Report["Report Content / Moderation"]
```

