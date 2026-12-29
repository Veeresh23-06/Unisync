const { getDatabasePool } = require("./databaseConnection");

const TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_role_active (role, is_active)
  )`,
  `CREATE TABLE IF NOT EXISTS departments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL UNIQUE
  )`,
  `INSERT IGNORE INTO departments (name) VALUES
    ('CSE'), ('CSBS'), ('AI&DS'), ('VLSI'), ('Robotics'), ('ECE'), ('Civil Engineering')`,
  `CREATE TABLE IF NOT EXISTS student_profiles (
    user_id BIGINT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    department_id INT NOT NULL,
    study_year TINYINT NOT NULL,
    bio VARCHAR(600) NULL,
    availability VARCHAR(60) NULL,
    github_url VARCHAR(255) NULL,
    portfolio_url VARCHAR(255) NULL,
    linkedin_url VARCHAR(255) NULL,
    linkedin_id VARCHAR(120) NULL,
    linkedin_verified BOOLEAN NOT NULL DEFAULT FALSE,
    other_social_url VARCHAR(255) NULL,
    avatar_data_url MEDIUMTEXT NULL,
    is_visible BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT chk_study_year CHECK (study_year BETWEEN 1 AND 4),
    CONSTRAINT fk_student_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_student_profiles_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
    INDEX idx_profiles_department_visible (department_id, is_visible),
    INDEX idx_profiles_study_year (study_year),
    INDEX idx_profiles_full_name (full_name)
  )`,
  `CREATE TABLE IF NOT EXISTS skills (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS profile_skills (
    user_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    level VARCHAR(30) NOT NULL DEFAULT 'intermediate',
    PRIMARY KEY (user_id, skill_id),
    CONSTRAINT fk_profile_skills_user FOREIGN KEY (user_id) REFERENCES student_profiles(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_profile_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE,
    INDEX idx_profile_skills_skill (skill_id)
  )`,
  `CREATE TABLE IF NOT EXISTS interests (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS profile_interests (
    user_id BIGINT NOT NULL,
    interest_id BIGINT NOT NULL,
    PRIMARY KEY (user_id, interest_id),
    CONSTRAINT fk_profile_interests_user FOREIGN KEY (user_id) REFERENCES student_profiles(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_profile_interests_interest FOREIGN KEY (interest_id) REFERENCES interests(id) ON DELETE CASCADE,
    INDEX idx_profile_interests_interest (interest_id)
  )`,
  `CREATE TABLE IF NOT EXISTS connection_requests (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    sender_id BIGINT NOT NULL,
    receiver_id BIGINT NOT NULL,
    message VARCHAR(300) NULL,
    status ENUM('pending', 'accepted', 'declined') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_no_self_connection_request CHECK (sender_id <> receiver_id),
    CONSTRAINT uq_connection_pair UNIQUE (sender_id, receiver_id),
    CONSTRAINT fk_connection_requests_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_connection_requests_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_connection_requests_receiver_status (receiver_id, status),
    INDEX idx_connection_requests_sender_status (sender_id, status)
  )`,
  `CREATE TABLE IF NOT EXISTS opportunities (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    owner_id BIGINT NOT NULL,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    event_name VARCHAR(160) NULL,
    deadline DATE NULL,
    status ENUM('open', 'closed') NOT NULL DEFAULT 'open',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_opportunities_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_opportunities_status_deadline (status, deadline),
    INDEX idx_opportunities_owner (owner_id),
    INDEX idx_opportunities_event_name (event_name)
  )`,
  `CREATE TABLE IF NOT EXISTS opportunity_roles (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    opportunity_id BIGINT NOT NULL,
    role_name VARCHAR(80) NOT NULL,
    required_skill_id BIGINT NULL,
    CONSTRAINT fk_opportunity_roles_opportunity FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE,
    CONSTRAINT fk_opportunity_roles_skill FOREIGN KEY (required_skill_id) REFERENCES skills(id) ON DELETE SET NULL,
    INDEX idx_opportunity_roles_opportunity (opportunity_id),
    INDEX idx_opportunity_roles_skill (required_skill_id)
  )`,
  `CREATE TABLE IF NOT EXISTS teams (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    opportunity_id BIGINT NULL,
    name VARCHAR(120) NOT NULL,
    tagline VARCHAR(200) NULL,
    created_by BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_teams_opportunity FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE SET NULL,
    CONSTRAINT fk_teams_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_teams_opportunity (opportunity_id),
    INDEX idx_teams_created_by (created_by)
  )`,
  `CREATE TABLE IF NOT EXISTS team_members (
    team_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    role_name VARCHAR(80) NOT NULL,
    status ENUM('invited', 'accepted', 'declined') NOT NULL DEFAULT 'invited',
    PRIMARY KEY (team_id, user_id),
    CONSTRAINT fk_team_members_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    CONSTRAINT fk_team_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_team_members_user_status (user_id, status)
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    type VARCHAR(50) NOT NULL,
    message VARCHAR(300) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notifications_user_read_created (user_id, is_read, created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS reports (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    reporter_id BIGINT NOT NULL,
    reported_user_id BIGINT NULL,
    reported_opportunity_id BIGINT NULL,
    reason VARCHAR(400) NOT NULL,
    status ENUM('open', 'reviewed', 'dismissed') NOT NULL DEFAULT 'open',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_report_target CHECK (reported_user_id IS NOT NULL OR reported_opportunity_id IS NOT NULL),
    CONSTRAINT fk_reports_reporter FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_reports_reported_user FOREIGN KEY (reported_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_reports_reported_opportunity FOREIGN KEY (reported_opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE,
    INDEX idx_reports_status_created (status, created_at),
    INDEX idx_reports_reporter (reporter_id)
  )`,
  `CREATE TABLE IF NOT EXISTS blocked_users (
    blocker_id BIGINT NOT NULL,
    blocked_id BIGINT NOT NULL,
    PRIMARY KEY (blocker_id, blocked_id),
    CONSTRAINT chk_no_self_block CHECK (blocker_id <> blocked_id),
    CONSTRAINT fk_blocked_users_blocker FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_blocked_users_blocked FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_blocked_users_blocked (blocked_id)
  )`,
  `CREATE TABLE IF NOT EXISTS team_project_links (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    team_id BIGINT NOT NULL,
    added_by BIGINT NOT NULL,
    title VARCHAR(120) NOT NULL,
    url VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_team_project_links_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    CONSTRAINT fk_team_project_links_user FOREIGN KEY (added_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_team_project_links_team (team_id)
  )`,
  `CREATE TABLE IF NOT EXISTS student_posts (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    title VARCHAR(160) NOT NULL,
    category ENUM('achievement', 'project', 'hackathon', 'certification') NOT NULL DEFAULT 'achievement',
    content TEXT NOT NULL,
    image_data_url MEDIUMTEXT NULL,
    external_url VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_student_posts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_student_posts_user_created (user_id, created_at),
    INDEX idx_student_posts_created (created_at)
  )`
];

const PROFILE_OPTIONAL_COLUMNS = [
  { name: "linkedin_url", ddl: "ADD COLUMN linkedin_url VARCHAR(255) NULL AFTER portfolio_url" },
  { name: "linkedin_id", ddl: "ADD COLUMN linkedin_id VARCHAR(120) NULL AFTER linkedin_url" },
  { name: "linkedin_verified", ddl: "ADD COLUMN linkedin_verified BOOLEAN NOT NULL DEFAULT FALSE AFTER linkedin_id" },
  { name: "other_social_url", ddl: "ADD COLUMN other_social_url VARCHAR(255) NULL AFTER linkedin_verified" },
  { name: "avatar_data_url", ddl: "ADD COLUMN avatar_data_url MEDIUMTEXT NULL AFTER other_social_url" }
];

// Ensure all 17 UniSync tables and optional profile columns exist on startup.
async function ensureDatabaseSchema() {
  const pool = getDatabasePool();

  for (const statement of TABLE_STATEMENTS) {
    try {
      await pool.query(statement);
    } catch (err) {
      console.error("Schema statement warning:", err.message);
    }
  }

  const [columns] = await pool.query("SHOW COLUMNS FROM student_profiles");
  const existingNames = new Set(columns.map(function getField(col) {
    return col.Field;
  }));

  for (const col of PROFILE_OPTIONAL_COLUMNS) {
    if (!existingNames.has(col.name)) {
      await pool.query("ALTER TABLE student_profiles " + col.ddl);
    }
  }
}

module.exports = {
  ensureDatabaseSchema
};
