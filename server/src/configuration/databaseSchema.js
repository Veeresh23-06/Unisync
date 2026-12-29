const bcrypt = require("bcrypt");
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
    external_url VARCHAR(255) NULL,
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

  const [oppCols] = await pool.query("SHOW COLUMNS FROM opportunities");
  const oppColNames = new Set(oppCols.map(function getOppField(col) {
    return col.Field;
  }));
  if (!oppColNames.has("external_url")) {
    await pool.query("ALTER TABLE opportunities ADD COLUMN external_url VARCHAR(255) NULL AFTER event_name");
  }

  await seedDemoDataIfEmpty(pool);
}

// Seed 6 VTU student profiles, 6 achievement posts, and 6 Unstop-linked hackathon events if empty.
async function seedDemoDataIfEmpty(pool) {
  const [userCountRows] = await pool.query("SELECT COUNT(*) AS cnt FROM users");
  const [oppCountRows] = await pool.query("SELECT COUNT(*) AS cnt FROM opportunities");
  const [postCountRows] = await pool.query("SELECT COUNT(*) AS cnt FROM student_posts");

  const needUsers = Number(userCountRows[0].cnt) < 4;
  const needOpps = Number(oppCountRows[0].cnt) === 0;
  const needPosts = Number(postCountRows[0].cnt) === 0;

  if (!needUsers && !needOpps && !needPosts) {
    return;
  }

  const [deptRows] = await pool.query("SELECT id, name FROM departments");
  const deptMap = {};
  for (const d of deptRows) {
    deptMap[d.name] = d.id;
  }
  const fallbackDeptId = deptRows[0] ? deptRows[0].id : 1;

  const passwordHash = await bcrypt.hash("UniSyncDemo@2026", 10);

  const sampleStudents = [
    {
      email: "aarav.sharma@example.com",
      fullName: "Aarav Sharma",
      dept: "CSE",
      year: 3,
      bio: "Full-stack Node.js & React builder. Looking for AI/ML and UI/UX teammates for VTU & national hackathons.",
      availability: "Weekends & evenings",
      github: "https://github.com/aarav-sharma-vtu",
      linkedin: "https://www.linkedin.com/in/aarav-sharma-vtu",
      verified: true,
      skills: ["Node.js", "React", "MySQL", "Express"],
      interests: ["Hackathons", "Full-Stack Web", "Cloud Computing"]
    },
    {
      email: "diya.nair@example.com",
      fullName: "Diya Nair",
      dept: "AI&DS",
      year: 3,
      bio: "Machine Learning & Data Analytics enthusiast. Built computer-vision prototypes for smart campus safety.",
      availability: "Flexible after 5 PM",
      github: "https://github.com/diya-nair-ai",
      linkedin: "https://www.linkedin.com/in/diya-nair-ai",
      verified: true,
      skills: ["Python", "TensorFlow", "SQL", "Data Analytics"],
      interests: ["Artificial Intelligence", "Computer Vision", "Smart Campus"]
    },
    {
      email: "rohan.mehta@example.com",
      fullName: "Rohan Mehta",
      dept: "CSBS",
      year: 2,
      bio: "Product-minded UI/UX designer & frontend developer crafting clean user journeys for student startups.",
      availability: "Weekends",
      github: "https://github.com/rohan-mehta-ux",
      linkedin: "https://www.linkedin.com/in/rohan-mehta-ux",
      verified: false,
      skills: ["Figma", "HTML/CSS", "JavaScript", "UI/UX Design"],
      interests: ["Product Design", "EdTech", "Hackathons"]
    },
    {
      email: "tanvi.bhat@example.com",
      fullName: "Tanvi Bhat",
      dept: "ECE",
      year: 3,
      bio: "Embedded Systems & IoT developer working with ESP32, MQTT, and solar energy telemetry.",
      availability: "Evenings & Saturdays",
      github: "https://github.com/tanvi-bhat-ece",
      linkedin: "https://www.linkedin.com/in/tanvi-bhat-ece",
      verified: true,
      skills: ["Embedded C", "ESP32", "IoT", "PCB Design"],
      interests: ["Green Tech", "IoT", "Hardware Prototyping"]
    },
    {
      email: "pooja.hegde@example.com",
      fullName: "Pooja Hegde",
      dept: "Robotics",
      year: 4,
      bio: "ROS2 & autonomous navigation builder. Finalist at Smart India Hackathon hardware edition.",
      availability: "Project sprints",
      github: "https://github.com/pooja-hegde-ros",
      linkedin: "https://www.linkedin.com/in/pooja-hegde-ros",
      verified: false,
      skills: ["ROS2", "Python", "C++", "Computer Vision"],
      interests: ["Robotics", "Autonomous Systems", "Hackathons"]
    },
    {
      email: "karthik.rao@example.com",
      fullName: "Karthik Rao",
      dept: "VLSI",
      year: 3,
      bio: "Verilog RTL designer & FPGA verification learner interested in edge AI accelerators.",
      availability: "Weekends",
      github: "https://github.com/karthik-rao-vlsi",
      linkedin: "https://www.linkedin.com/in/karthik-rao-vlsi",
      verified: false,
      skills: ["Verilog", "FPGA", "SystemVerilog", "C++"],
      interests: ["Semiconductors", "Edge AI", "Hardware"]
    }
  ];

  const userIds = [];

  for (const s of sampleStudents) {
    const [existing] = await pool.query("SELECT id FROM users WHERE email = ? LIMIT 1", [s.email]);
    let uid;
    if (existing.length > 0) {
      uid = existing[0].id;
    } else {
      const [ins] = await pool.query(
        "INSERT INTO users (email, password_hash, role, is_active) VALUES (?, ?, 'student', TRUE)",
        [s.email, passwordHash]
      );
      uid = ins.insertId;
      await pool.query(
        `INSERT IGNORE INTO student_profiles
         (user_id, full_name, department_id, study_year, bio, availability, github_url, linkedin_url, linkedin_verified, is_visible)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
        [uid, s.fullName, deptMap[s.dept] || fallbackDeptId, s.year, s.bio, s.availability, s.github, s.linkedin, s.verified]
      );

      for (const skillName of s.skills) {
        await pool.query("INSERT IGNORE INTO skills (name) VALUES (?)", [skillName]);
        const [sk] = await pool.query("SELECT id FROM skills WHERE name = ? LIMIT 1", [skillName]);
        if (sk.length > 0) {
          await pool.query(
            "INSERT IGNORE INTO profile_skills (user_id, skill_id, level) VALUES (?, ?, 'intermediate')",
            [uid, sk[0].id]
          );
        }
      }

      for (const intName of s.interests) {
        await pool.query("INSERT IGNORE INTO interests (name) VALUES (?)", [intName]);
        const [it] = await pool.query("SELECT id FROM interests WHERE name = ? LIMIT 1", [intName]);
        if (it.length > 0) {
          await pool.query(
            "INSERT IGNORE INTO profile_interests (user_id, interest_id) VALUES (?, ?)",
            [uid, it[0].id]
          );
        }
      }
    }
    userIds.push(uid);
  }

  if (needPosts && userIds.length >= 6) {
    const samplePosts = [
      {
        uid: userIds[0],
        title: "Won 2nd Place at VTU State-Level Web & Cloud Hackathon",
        category: "hackathon",
        content: "Built a real-time campus bus & lab occupancy tracker with Node.js, MySQL, and WebSockets in 24 hours with my CSE + ECE squad!",
        url: "https://unstop.com/hackathons"
      },
      {
        uid: userIds[1],
        title: "Published Smart Attendance Vision Prototype",
        category: "project",
        content: "Trained a lightweight edge-vision pipeline in Python & TensorFlow that runs at 28 FPS on Raspberry Pi 5 for lab check-ins.",
        url: "https://github.com/diya-nair-ai"
      },
      {
        uid: userIds[2],
        title: "Completed Google UX Design Professional Certificate",
        category: "certification",
        content: "Wrapped up all 7 courses covering wireframing, Figma prototyping, and accessible design systems. Happy to help hackathon teams with UI!",
        url: "https://unstop.com/competitions"
      },
      {
        uid: userIds[3],
        title: "Solar Microgrid Telemetry Node — Best Hardware Demo",
        category: "achievement",
        content: "Our ECE team demonstrated an ESP32 + LoRaWAN energy monitor that cut simulated hostel peak load waste by 18%.",
        url: "https://github.com/tanvi-bhat-ece"
      },
      {
        uid: userIds[4],
        title: "Shortlisted for Smart India Hackathon Grand Finale",
        category: "hackathon",
        content: "Selected under the Autonomous Campus Rover problem statement using ROS2 Nav2 and LiDAR SLAM.",
        url: "https://unstop.com/hackathons"
      },
      {
        uid: userIds[5],
        title: "Designed 8-bit RISC-V Core on Basys-3 FPGA",
        category: "project",
        content: "Implemented pipelined ALU, hazard detection, and UART bootloader in Verilog with full testbench coverage.",
        url: "https://github.com/karthik-rao-vlsi"
      }
    ];

    for (const p of samplePosts) {
      await pool.query(
        `INSERT INTO student_posts (user_id, title, category, content, external_url)
         VALUES (?, ?, ?, ?, ?)`,
        [p.uid, p.title, p.category, p.content, p.url]
      );
    }
  }

  if (needOpps && userIds.length >= 6) {
    const sampleOpps = [
      {
        uid: userIds[0],
        title: "Smart India Hackathon — VTU Campus Qualifier Squad",
        event: "Smart India Hackathon (Unstop)",
        url: "https://unstop.com/hackathons?search=Smart+India+Hackathon",
        deadline: "2027-02-15",
        desc: "Forming a 6-member cross-department team for SIH software & AI tracks. Need ML, React, and UI/UX teammates.",
        roles: ["Backend Developer", "AI/ML Engineer", "UI/UX Designer"]
      },
      {
        uid: userIds[1],
        title: "AI & Data Science Innovation Challenge 2027",
        event: "Unstop AI & Datathon",
        url: "https://unstop.com/hackathons?search=AI+Data+Science",
        deadline: "2027-03-05",
        desc: "Looking for data engineers and full-stack builders to build an academic career & skill-gap copilot.",
        roles: ["Data Analyst", "Frontend Developer"]
      },
      {
        uid: userIds[3],
        title: "Green Campus IoT & Smart Energy Prototype",
        event: "VTU TechFest & Unstop Hardware Track",
        url: "https://unstop.com/hackathons?search=IoT+Hardware",
        deadline: "2027-03-20",
        desc: "Combining ESP32 sensor nodes with a live cloud dashboard to monitor hostel and lab power usage.",
        roles: ["IoT Firmware Engineer", "Cloud Dashboard Dev"]
      },
      {
        uid: userIds[4],
        title: "Autonomous Delivery Rover — Robotics Ideathon",
        event: "National Robotics Challenge (Unstop)",
        url: "https://unstop.com/hackathons?search=Robotics",
        deadline: "2027-04-10",
        desc: "Seeking ROS2, computer vision, and CAD/mechanical teammates for an indoor campus delivery bot.",
        roles: ["ROS2 Developer", "Computer Vision Engineer"]
      },
      {
        uid: userIds[2],
        title: "FinTech & Campus Payments Design Sprint",
        event: "Unstop Product & FinTech Case Challenge",
        url: "https://unstop.com/competitions?search=FinTech",
        deadline: "2027-04-25",
        desc: "Building a zero-fee campus canteen & club treasury splitter app. Need React Native / web devs and pitch deck help.",
        roles: ["Product Designer", "Full-Stack Developer"]
      },
      {
        uid: userIds[5],
        title: "Edge AI Accelerator on FPGA — VLSI Contest",
        event: "National VLSI & Semiconductor Challenge",
        url: "https://unstop.com/hackathons?search=VLSI",
        deadline: "2027-05-12",
        desc: "Looking for RTL verification and Python quantization teammates to accelerate CNN inference on FPGA.",
        roles: ["Verilog RTL Engineer", "ML Quantization Dev"]
      }
    ];

    for (const o of sampleOpps) {
      const [ins] = await pool.query(
        `INSERT INTO opportunities (owner_id, title, description, event_name, external_url, deadline, status)
         VALUES (?, ?, ?, ?, ?, ?, 'open')`,
        [o.uid, o.title, o.desc, o.event, o.url, o.deadline]
      );
      for (const roleName of o.roles) {
        await pool.query(
          "INSERT INTO opportunity_roles (opportunity_id, role_name) VALUES (?, ?)",
          [ins.insertId, roleName]
        );
      }
    }
  }
}

module.exports = {
  ensureDatabaseSchema
};
