-- Synthetic sample data for UniSync (NO real student data).
-- Run database/schema.sql first, then run server/src/utilities/createSampleUsers.js,
-- and then run this script to populate profiles, skills, interests, opportunities, teams, and requests.

USE unisync;

-- 1. Student profiles for the 15 synthetic students across all 7 departments.
INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Aarav Sharma', d.id, 3,
  'Full-stack builder interested in REST APIs, relational databases, and hackathon prototypes.',
  'Weekends & evenings', 'https://github.com/example-aarav', 'https://example.com/aarav-sharma', TRUE
FROM users u JOIN departments d ON d.name = 'CSE'
WHERE u.email = 'aarav.sharma@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Diya Nair', d.id, 3,
  'Frontend developer focused on clean web interfaces, accessibility, and interactive dashboards.',
  'Evenings after 6 PM', 'https://github.com/example-diya', 'https://example.com/diya-nair', TRUE
FROM users u JOIN departments d ON d.name = 'CSE'
WHERE u.email = 'diya.nair@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Rohan Mehta', d.id, 2,
  'Second-year CSE student learning Java backend services, SQL indexing, and collaborative Git workflows.',
  'Weekends only', 'https://github.com/example-rohan', NULL, TRUE
FROM users u JOIN departments d ON d.name = 'CSE'
WHERE u.email = 'rohan.mehta@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Sneha Patil', d.id, 3,
  'CSBS student bridging product thinking, Figma wireframing, and user research for campus tools.',
  'Flexible weekdays', 'https://github.com/example-sneha', 'https://example.com/sneha-patil', TRUE
FROM users u JOIN departments d ON d.name = 'CSBS'
WHERE u.email = 'sneha.patil@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Karthik Rao', d.id, 4,
  'Final-year CSBS student experienced in sprint planning, pitch decks, and data analytics.',
  'Weekends & evenings', 'https://github.com/example-karthik', 'https://example.com/karthik-rao', TRUE
FROM users u JOIN departments d ON d.name = 'CSBS'
WHERE u.email = 'karthik.rao@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Ananya Kulkarni', d.id, 3,
  'AI&DS student working with Python, OpenCV, and lightweight machine learning models for edge devices.',
  'Weekends & evenings', 'https://github.com/example-ananya', 'https://example.com/ananya-kulkarni', TRUE
FROM users u JOIN departments d ON d.name = 'AI&DS'
WHERE u.email = 'ananya.kulkarni@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Vikram Joshi', d.id, 2,
  'Passionate about data cleaning, SQL analytics, and building clean visual reports in Python.',
  'Weekends only', 'https://github.com/example-vikram', NULL, TRUE
FROM users u JOIN departments d ON d.name = 'AI&DS'
WHERE u.email = 'vikram.joshi@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Meera Iyer', d.id, 4,
  'VLSI student specializing in Verilog RTL design, FPGA prototyping, and hardware verification.',
  'Evenings after 5 PM', 'https://github.com/example-meera', 'https://example.com/meera-iyer', TRUE
FROM users u JOIN departments d ON d.name = 'VLSI'
WHERE u.email = 'meera.iyer@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Aditya Verma', d.id, 3,
  'Interested in low-power digital circuits, sensor interfacing, and mixed-signal lab prototypes.',
  'Weekends & evenings', 'https://github.com/example-aditya', NULL, TRUE
FROM users u JOIN departments d ON d.name = 'VLSI'
WHERE u.email = 'aditya.verma@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Pooja Hegde', d.id, 3,
  'Robotics builder working on ROS2 navigation, autonomous rovers, and multi-sensor fusion.',
  'Weekends & evenings', 'https://github.com/example-pooja', 'https://example.com/pooja-hegde', TRUE
FROM users u JOIN departments d ON d.name = 'Robotics'
WHERE u.email = 'pooja.hegde@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Nikhil Desai', d.id, 2,
  'Mechanical and robotics enthusiast designing 3D CAD assemblies and motor control circuits.',
  'Flexible weekdays', 'https://github.com/example-nikhil', NULL, TRUE
FROM users u JOIN departments d ON d.name = 'Robotics'
WHERE u.email = 'nikhil.desai@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Tanvi Bhat', d.id, 4,
  'ECE student focused on ESP32 telemetry, custom PCBs, and campus IoT monitoring networks.',
  'Weekends & evenings', 'https://github.com/example-tanvi', 'https://example.com/tanvi-bhat', TRUE
FROM users u JOIN departments d ON d.name = 'ECE'
WHERE u.email = 'tanvi.bhat@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Siddharth Menon', d.id, 2,
  'Learning C++, embedded firmware, and wireless sensor protocols for hardware hackathons.',
  'Weekends only', 'https://github.com/example-siddharth', NULL, TRUE
FROM users u JOIN departments d ON d.name = 'ECE'
WHERE u.email = 'siddharth.menon@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Kavya Gowda', d.id, 3,
  'Civil Engineering student combining GIS mapping, AutoCAD drafting, and flood resilience models.',
  'Evenings after 6 PM', NULL, 'https://example.com/kavya-gowda', TRUE
FROM users u JOIN departments d ON d.name = 'Civil Engineering'
WHERE u.email = 'kavya.gowda@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

INSERT INTO student_profiles (
  user_id, full_name, department_id, study_year, bio, availability, github_url, portfolio_url, is_visible
)
SELECT u.id, 'Rahul Shetty', d.id, 4,
  'Final-year Civil Engineering student exploring smart structural sensors and sustainable materials.',
  'Weekends only', NULL, 'https://example.com/rahul-shetty', TRUE
FROM users u JOIN departments d ON d.name = 'Civil Engineering'
WHERE u.email = 'rahul.shetty@example.com'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), bio = VALUES(bio);

-- 2. Master skills list (24 skills across software, AI, electronics, VLSI, robotics, design, and civil).
INSERT IGNORE INTO skills (name) VALUES
  ('JavaScript'),
  ('Node.js'),
  ('HTML & CSS'),
  ('MySQL'),
  ('Python'),
  ('Java'),
  ('C++'),
  ('Machine Learning'),
  ('Computer Vision'),
  ('Data Analysis'),
  ('UI/UX Design'),
  ('Figma'),
  ('Embedded Systems'),
  ('Arduino & ESP32'),
  ('Verilog'),
  ('VLSI Design'),
  ('FPGA Prototyping'),
  ('ROS2'),
  ('CAD Modeling'),
  ('PCB Design'),
  ('AutoCAD'),
  ('GIS Mapping'),
  ('Technical Writing'),
  ('Project Management');

-- 3. Master interests list (10 collaboration themes).
INSERT IGNORE INTO interests (name) VALUES
  ('Hackathons'),
  ('Smart Cities'),
  ('Edge AI'),
  ('Autonomous Drones'),
  ('Sustainable Infrastructure'),
  ('EdTech'),
  ('HealthTech'),
  ('Open Source'),
  ('Chip Design'),
  ('Robotics Automation');

-- 4. Link skills to each student profile.
INSERT INTO profile_skills (user_id, skill_id, level)
SELECT u.id, s.id, ps.level
FROM (
  SELECT 'aarav.sharma@example.com' AS email, 'Node.js' AS skill_name, 'advanced' AS level
  UNION ALL SELECT 'aarav.sharma@example.com', 'JavaScript', 'advanced'
  UNION ALL SELECT 'aarav.sharma@example.com', 'MySQL', 'intermediate'
  UNION ALL SELECT 'diya.nair@example.com', 'HTML & CSS', 'advanced'
  UNION ALL SELECT 'diya.nair@example.com', 'JavaScript', 'intermediate'
  UNION ALL SELECT 'diya.nair@example.com', 'UI/UX Design', 'intermediate'
  UNION ALL SELECT 'rohan.mehta@example.com', 'Java', 'intermediate'
  UNION ALL SELECT 'rohan.mehta@example.com', 'MySQL', 'beginner'
  UNION ALL SELECT 'sneha.patil@example.com', 'Figma', 'advanced'
  UNION ALL SELECT 'sneha.patil@example.com', 'UI/UX Design', 'advanced'
  UNION ALL SELECT 'sneha.patil@example.com', 'Technical Writing', 'intermediate'
  UNION ALL SELECT 'karthik.rao@example.com', 'Project Management', 'advanced'
  UNION ALL SELECT 'karthik.rao@example.com', 'Data Analysis', 'intermediate'
  UNION ALL SELECT 'ananya.kulkarni@example.com', 'Python', 'advanced'
  UNION ALL SELECT 'ananya.kulkarni@example.com', 'Computer Vision', 'advanced'
  UNION ALL SELECT 'ananya.kulkarni@example.com', 'Machine Learning', 'intermediate'
  UNION ALL SELECT 'vikram.joshi@example.com', 'Python', 'intermediate'
  UNION ALL SELECT 'vikram.joshi@example.com', 'Data Analysis', 'intermediate'
  UNION ALL SELECT 'vikram.joshi@example.com', 'MySQL', 'intermediate'
  UNION ALL SELECT 'meera.iyer@example.com', 'Verilog', 'advanced'
  UNION ALL SELECT 'meera.iyer@example.com', 'VLSI Design', 'advanced'
  UNION ALL SELECT 'meera.iyer@example.com', 'FPGA Prototyping', 'intermediate'
  UNION ALL SELECT 'aditya.verma@example.com', 'VLSI Design', 'intermediate'
  UNION ALL SELECT 'aditya.verma@example.com', 'Embedded Systems', 'intermediate'
  UNION ALL SELECT 'pooja.hegde@example.com', 'ROS2', 'advanced'
  UNION ALL SELECT 'pooja.hegde@example.com', 'C++', 'advanced'
  UNION ALL SELECT 'pooja.hegde@example.com', 'Python', 'intermediate'
  UNION ALL SELECT 'nikhil.desai@example.com', 'CAD Modeling', 'advanced'
  UNION ALL SELECT 'nikhil.desai@example.com', 'Arduino & ESP32', 'intermediate'
  UNION ALL SELECT 'tanvi.bhat@example.com', 'Embedded Systems', 'advanced'
  UNION ALL SELECT 'tanvi.bhat@example.com', 'PCB Design', 'advanced'
  UNION ALL SELECT 'tanvi.bhat@example.com', 'Arduino & ESP32', 'advanced'
  UNION ALL SELECT 'siddharth.menon@example.com', 'C++', 'intermediate'
  UNION ALL SELECT 'siddharth.menon@example.com', 'Arduino & ESP32', 'beginner'
  UNION ALL SELECT 'kavya.gowda@example.com', 'GIS Mapping', 'advanced'
  UNION ALL SELECT 'kavya.gowda@example.com', 'AutoCAD', 'advanced'
  UNION ALL SELECT 'rahul.shetty@example.com', 'AutoCAD', 'intermediate'
  UNION ALL SELECT 'rahul.shetty@example.com', 'Project Management', 'intermediate'
  UNION ALL SELECT 'rahul.shetty@example.com', 'Technical Writing', 'intermediate'
) ps
JOIN users u ON u.email = ps.email
JOIN skills s ON s.name = ps.skill_name
ON DUPLICATE KEY UPDATE level = VALUES(level);

-- 5. Link interests to each student profile.
INSERT IGNORE INTO profile_interests (user_id, interest_id)
SELECT u.id, i.id
FROM (
  SELECT 'aarav.sharma@example.com' AS email, 'Hackathons' AS interest_name
  UNION ALL SELECT 'aarav.sharma@example.com', 'Open Source'
  UNION ALL SELECT 'diya.nair@example.com', 'EdTech'
  UNION ALL SELECT 'diya.nair@example.com', 'Hackathons'
  UNION ALL SELECT 'rohan.mehta@example.com', 'Open Source'
  UNION ALL SELECT 'sneha.patil@example.com', 'EdTech'
  UNION ALL SELECT 'sneha.patil@example.com', 'HealthTech'
  UNION ALL SELECT 'karthik.rao@example.com', 'Smart Cities'
  UNION ALL SELECT 'ananya.kulkarni@example.com', 'Edge AI'
  UNION ALL SELECT 'ananya.kulkarni@example.com', 'Robotics Automation'
  UNION ALL SELECT 'vikram.joshi@example.com', 'Smart Cities'
  UNION ALL SELECT 'meera.iyer@example.com', 'Chip Design'
  UNION ALL SELECT 'aditya.verma@example.com', 'Chip Design'
  UNION ALL SELECT 'aditya.verma@example.com', 'Edge AI'
  UNION ALL SELECT 'pooja.hegde@example.com', 'Robotics Automation'
  UNION ALL SELECT 'pooja.hegde@example.com', 'Autonomous Drones'
  UNION ALL SELECT 'nikhil.desai@example.com', 'Robotics Automation'
  UNION ALL SELECT 'tanvi.bhat@example.com', 'Smart Cities'
  UNION ALL SELECT 'tanvi.bhat@example.com', 'Hackathons'
  UNION ALL SELECT 'siddharth.menon@example.com', 'Autonomous Drones'
  UNION ALL SELECT 'kavya.gowda@example.com', 'Sustainable Infrastructure'
  UNION ALL SELECT 'kavya.gowda@example.com', 'Smart Cities'
  UNION ALL SELECT 'rahul.shetty@example.com', 'Sustainable Infrastructure'
) pi
JOIN users u ON u.email = pi.email
JOIN interests i ON i.name = pi.interest_name;

-- 6. Three sample hackathon and project opportunities.
INSERT INTO opportunities (owner_id, title, description, event_name, deadline, status)
SELECT u.id,
  'Smart Campus Energy Monitor',
  'Building an ESP32 power-monitoring node with a live web dashboard to track classroom energy usage across campus blocks.',
  'VTU Innovation Hackathon 2026',
  '2026-12-28',
  'open'
FROM users u
WHERE u.email = 'tanvi.bhat@example.com';

INSERT INTO opportunities (owner_id, title, description, event_name, deadline, status)
SELECT u.id,
  'Autonomous Warehouse Rover',
  'Designing a compact ROS2 indoor delivery rover using depth-camera obstacle avoidance and custom motor driver PCBs.',
  'National Robotics Challenge',
  '2027-01-15',
  'open'
FROM users u
WHERE u.email = 'pooja.hegde@example.com';

INSERT INTO opportunities (owner_id, title, description, event_name, deadline, status)
SELECT u.id,
  'Flood Risk Mapping Dashboard',
  'Combining GIS elevation layers and rainfall datasets into an accessible neighborhood flood-readiness map for municipalities.',
  'CivicTech Ideathon',
  '2027-01-25',
  'open'
FROM users u
WHERE u.email = 'kavya.gowda@example.com';

-- 7. Needed roles for each opportunity.
INSERT INTO opportunity_roles (opportunity_id, role_name, required_skill_id)
SELECT o.id, r.role_name, s.id
FROM (
  SELECT 'Smart Campus Energy Monitor' AS opp_title, 'Embedded Firmware Lead' AS role_name, 'Embedded Systems' AS skill_name
  UNION ALL SELECT 'Smart Campus Energy Monitor', 'Backend API Developer', 'Node.js'
  UNION ALL SELECT 'Smart Campus Energy Monitor', 'UI/UX Designer', 'UI/UX Design'
  UNION ALL SELECT 'Autonomous Warehouse Rover', 'ROS2 Navigation Engineer', 'ROS2'
  UNION ALL SELECT 'Autonomous Warehouse Rover', 'Computer Vision Developer', 'Computer Vision'
  UNION ALL SELECT 'Autonomous Warehouse Rover', 'PCB Hardware Designer', 'PCB Design'
  UNION ALL SELECT 'Flood Risk Mapping Dashboard', 'GIS Data Analyst', 'GIS Mapping'
  UNION ALL SELECT 'Flood Risk Mapping Dashboard', 'Python Data Developer', 'Python'
  UNION ALL SELECT 'Flood Risk Mapping Dashboard', 'Frontend Developer', 'HTML & CSS'
) r
JOIN opportunities o ON o.title = r.opp_title
LEFT JOIN skills s ON s.name = r.skill_name;

-- 8. Two sample cross-department teams.
INSERT INTO teams (opportunity_id, name, tagline, created_by)
SELECT o.id, 'Circuit & Code', 'Hardware meets clean campus software.', u.id
FROM opportunities o
JOIN users u ON u.email = 'tanvi.bhat@example.com'
WHERE o.title = 'Smart Campus Energy Monitor';

INSERT INTO teams (opportunity_id, name, tagline, created_by)
SELECT o.id, 'RoboVision Crew', 'Autonomous navigation built across departments.', u.id
FROM opportunities o
JOIN users u ON u.email = 'pooja.hegde@example.com'
WHERE o.title = 'Autonomous Warehouse Rover';

-- 9. Team members and invitation statuses.
INSERT INTO team_members (team_id, user_id, role_name, status)
SELECT t.id, u.id, tm.role_name, tm.status
FROM (
  SELECT 'Circuit & Code' AS team_name, 'tanvi.bhat@example.com' AS email, 'Hardware Lead' AS role_name, 'accepted' AS status
  UNION ALL SELECT 'Circuit & Code', 'aarav.sharma@example.com', 'Backend API Developer', 'accepted'
  UNION ALL SELECT 'Circuit & Code', 'aditya.verma@example.com', 'Sensor Interface Engineer', 'accepted'
  UNION ALL SELECT 'Circuit & Code', 'sneha.patil@example.com', 'UI/UX Designer', 'invited'
  UNION ALL SELECT 'RoboVision Crew', 'pooja.hegde@example.com', 'Team Lead & ROS2', 'accepted'
  UNION ALL SELECT 'RoboVision Crew', 'ananya.kulkarni@example.com', 'Computer Vision Lead', 'accepted'
  UNION ALL SELECT 'RoboVision Crew', 'nikhil.desai@example.com', 'CAD & Chassis Designer', 'accepted'
  UNION ALL SELECT 'RoboVision Crew', 'diya.nair@example.com', 'Telemetry Dashboard Dev', 'invited'
) tm
JOIN teams t ON t.name = tm.team_name
JOIN users u ON u.email = tm.email
ON DUPLICATE KEY UPDATE role_name = VALUES(role_name), status = VALUES(status);

-- 10. Sample peer connection requests.
INSERT IGNORE INTO connection_requests (sender_id, receiver_id, message, status)
SELECT s.id, r.id, cr.message, cr.status
FROM (
  SELECT 'aarav.sharma@example.com' AS sender_email, 'tanvi.bhat@example.com' AS receiver_email,
    'Hi Tanvi, would love to help with the Node.js API for your campus energy project.' AS message, 'accepted' AS status
  UNION ALL SELECT 'kavya.gowda@example.com', 'vikram.joshi@example.com',
    'Looking for a Python data collaborator for our CivicTech flood mapping idea!', 'pending'
  UNION ALL SELECT 'meera.iyer@example.com', 'pooja.hegde@example.com',
    'Interested in FPGA acceleration for your robotics perception pipeline.', 'pending'
  UNION ALL SELECT 'diya.nair@example.com', 'sneha.patil@example.com',
    'Let us pair up on UI wireframes and frontend implementation for hackathons.', 'accepted'
  UNION ALL SELECT 'rohan.mehta@example.com', 'karthik.rao@example.com',
    'Would love guidance on preparing a hackathon project pitch.', 'declined'
) cr
JOIN users s ON s.email = cr.sender_email
JOIN users r ON r.email = cr.receiver_email;

-- 11. Sample notifications matching the seeded invites and connection requests.
INSERT INTO notifications (user_id, type, message, is_read)
SELECT u.id, n.type, n.message, n.is_read
FROM (
  SELECT 'sneha.patil@example.com' AS email, 'team_invitation' AS type,
    'Tanvi Bhat invited you to join Circuit & Code as UI/UX Designer.' AS message, FALSE AS is_read
  UNION ALL SELECT 'diya.nair@example.com', 'team_invitation',
    'Pooja Hegde invited you to join RoboVision Crew as Telemetry Dashboard Dev.', FALSE
  UNION ALL SELECT 'vikram.joshi@example.com', 'connection_request',
    'Kavya Gowda sent you a collaboration request.', FALSE
  UNION ALL SELECT 'pooja.hegde@example.com', 'connection_request',
    'Meera Iyer sent you a collaboration request.', FALSE
  UNION ALL SELECT 'aarav.sharma@example.com', 'connection_accepted',
    'Tanvi Bhat accepted your collaboration request.', TRUE
) n
JOIN users u ON u.email = n.email;
