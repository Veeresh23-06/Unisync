# UniSync Entity-Relationship Diagram

```mermaid
erDiagram
  users ||--|| student_profiles : "has profile"
  departments ||--o{ student_profiles : "belongs to"
  student_profiles ||--o{ profile_skills : "lists"
  skills ||--o{ profile_skills : "referenced by"
  student_profiles ||--o{ profile_interests : "lists"
  interests ||--o{ profile_interests : "referenced by"
  users ||--o{ connection_requests : "sends or receives"
  users ||--o{ opportunities : "owns"
  opportunities ||--o{ opportunity_roles : "needs"
  skills ||--o{ opportunity_roles : "required skill"
  opportunities ||--o{ teams : "forms"
  users ||--o{ teams : "creates"
  teams ||--o{ team_members : "includes"
  users ||--o{ team_members : "joins"
  teams ||--o{ team_project_links : "shares"
  users ||--o{ notifications : "receives"
  users ||--o{ reports : "submits or targets"
  opportunities ||--o{ reports : "reported in"
  users ||--o{ blocked_users : "blocks"

  users {
    bigint id PK
    varchar email UK
    varchar password_hash
    enum role
    boolean is_active
    timestamp created_at
  }

  departments {
    int id PK
    varchar name UK
  }

  student_profiles {
    bigint user_id PK,FK
    varchar full_name
    int department_id FK
    tinyint study_year
    varchar bio
    varchar availability
    varchar github_url
    varchar portfolio_url
    boolean is_visible
  }

  skills {
    bigint id PK
    varchar name UK
  }

  profile_skills {
    bigint user_id PK,FK
    bigint skill_id PK,FK
    varchar level
  }

  interests {
    bigint id PK
    varchar name UK
  }

  profile_interests {
    bigint user_id PK,FK
    bigint interest_id PK,FK
  }

  connection_requests {
    bigint id PK
    bigint sender_id FK
    bigint receiver_id FK
    varchar message
    enum status
  }

  opportunities {
    bigint id PK
    bigint owner_id FK
    varchar title
    text description
    varchar event_name
    date deadline
    enum status
  }

  opportunity_roles {
    bigint id PK
    bigint opportunity_id FK
    varchar role_name
    bigint required_skill_id FK
  }

  teams {
    bigint id PK
    bigint opportunity_id FK
    varchar name
    varchar tagline
    bigint created_by FK
  }

  team_members {
    bigint team_id PK,FK
    bigint user_id PK,FK
    varchar role_name
    enum status
  }

  team_project_links {
    bigint id PK
    bigint team_id FK
    bigint added_by FK
    varchar title
    varchar url
  }

  notifications {
    bigint id PK
    bigint user_id FK
    varchar type
    varchar message
    boolean is_read
  }

  reports {
    bigint id PK
    bigint reporter_id FK
    bigint reported_user_id FK
    bigint reported_opportunity_id FK
    varchar reason
    enum status
  }

  blocked_users {
    bigint blocker_id PK,FK
    bigint blocked_id PK,FK
  }
```

