const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "unisync_automated_test_secret_key_2026";

const { createApplication } = require("../server/src/app");
const { getDatabasePool, runQuery } = require("../server/src/configuration/databaseConnection");

let server = null;
let baseUrl = "";
let databaseAvailable = false;

// Extract the unisyncToken cookie header string from a login response.
function getCookieHeader(response) {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) {
    return "";
  }
  return setCookie.split(";")[0];
}

// Helper for calling the test Express server with JSON body, cookie, and CSRF header.
async function callApi(path, options = {}) {
  const headers = {
    "X-Requested-With": "UniSync",
    ...(options.headers || {})
  };
  if (options.cookie) {
    headers.Cookie = options.cookie;
  }
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(baseUrl + path, {
    method: options.method || "GET",
    headers: headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });

  const payload = await response.json();
  return { status: response.status, body: payload, response: response };
}

test.before(async () => {
  const app = createApplication();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = "http://127.0.0.1:" + server.address().port;
      resolve();
    });
  });

  try {
    await runQuery("SELECT 1");
    databaseAvailable = true;
  } catch (error) {
    databaseAvailable = false;
  }
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  try {
    const pool = getDatabasePool();
    await pool.end();
  } catch (error) {
    // Pool may not have been opened.
  }
});

test("Health endpoint returns ok and unauthenticated /me returns 401", async () => {
  const health = await callApi("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.success, true);

  const unauthMe = await callApi("/api/auth/me");
  assert.equal(unauthMe.status, 401);
  assert.equal(unauthMe.body.success, false);
});

test("Database-backed API and security integration suite", async (t) => {
  if (!databaseAvailable) {
    t.skip("MySQL unisync database is not reachable with current server/.env settings.");
    return;
  }

  const stamp = Date.now();
  const emailA = `test.cse.${stamp}@example.com`;
  const emailB = `test.ece.${stamp}@example.com`;
  const emailC = `test.other.${stamp}@example.com`;
  const password = "TestPass123";

  let userAId = null;
  let userBId = null;
  let userCId = null;
  let cookieA = "";
  let cookieB = "";
  let cookieC = "";
  let opportunityId = null;
  let teamId = null;

  try {
    // 1. Register 3 synthetic users (CSE, ECE, AI&DS)
    const regA = await callApi("/api/auth/register", {
      method: "POST",
      body: { email: emailA, password, fullName: "Test CSE", department: "CSE", studyYear: 3 }
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.body.data.user.password_hash, undefined);
    userAId = regA.body.data.user.id;

    const regB = await callApi("/api/auth/register", {
      method: "POST",
      body: { email: emailB, password, fullName: "Test ECE", department: "ECE", studyYear: 3 }
    });
    assert.equal(regB.status, 201);
    userBId = regB.body.data.user.id;

    const regC = await callApi("/api/auth/register", {
      method: "POST",
      body: { email: emailC, password, fullName: "Test Other", department: "AI&DS", studyYear: 2 }
    });
    assert.equal(regC.status, 201);
    userCId = regC.body.data.user.id;

    // 2. Duplicate registration returns 409
    const dupReg = await callApi("/api/auth/register", {
      method: "POST",
      body: { email: emailA, password, fullName: "Dup", department: "CSE", studyYear: 3 }
    });
    assert.equal(dupReg.status, 409);

    // 3. Login all 3 users
    const loginA = await callApi("/api/auth/login", {
      method: "POST",
      body: { email: emailA, password }
    });
    assert.equal(loginA.status, 200);
    cookieA = getCookieHeader(loginA.response);
    assert.ok(cookieA.startsWith("unisyncToken="));

    const loginB = await callApi("/api/auth/login", {
      method: "POST",
      body: { email: emailB, password }
    });
    cookieB = getCookieHeader(loginB.response);

    const loginC = await callApi("/api/auth/login", {
      method: "POST",
      body: { email: emailC, password }
    });
    cookieC = getCookieHeader(loginC.response);

    // 4. Security: User A cannot edit User B's profile
    const editOther = await callApi("/api/profiles/" + userBId, {
      method: "PUT",
      cookie: cookieA,
      body: { fullName: "Hacked", department: "CSE", studyYear: 3 }
    });
    assert.equal(editOther.status, 403);

    // 5. Profile update works for own profile
    const editSelf = await callApi("/api/me/profile", {
      method: "PUT",
      cookie: cookieA,
      body: {
        fullName: "Test CSE Updated",
        department: "CSE",
        studyYear: 3,
        bio: "Building APIs",
        skills: [{ name: "Node.js", level: "advanced" }],
        interests: ["Hackathons"]
      }
    });
    assert.equal(editSelf.status, 200);

    // 6. Security: SQL injection string in search is treated as plain text
    const sqliSearch = await callApi("/api/profiles?search=' OR '1'='1", {
      cookie: cookieA
    });
    assert.equal(sqliSearch.status, 200);
    assert.equal(sqliSearch.body.data.profiles.length, 0);

    // 7. Create opportunity with future deadline
    const futureDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const createOpp = await callApi("/api/opportunities", {
      method: "POST",
      cookie: cookieA,
      body: {
        title: "Test Opp " + stamp,
        description: "End-to-end automated test opportunity description.",
        deadline: futureDate,
        roles: [{ roleName: "Embedded Lead" }]
      }
    });
    assert.equal(createOpp.status, 201);
    opportunityId = createOpp.body.data.opportunity.id;

    // 8. Create team, invite B, duplicate invite -> 409, C tries to invite -> 403, C tries to accept -> 403, B accepts -> 200
    const createTeam = await callApi("/api/teams", {
      method: "POST",
      cookie: cookieA,
      body: { name: "Test Team " + stamp, opportunityId: opportunityId }
    });
    assert.equal(createTeam.status, 201);
    teamId = createTeam.body.data.team.id;

    const inviteB = await callApi("/api/teams/" + teamId + "/invitations", {
      method: "POST",
      cookie: cookieA,
      body: { userId: userBId, roleName: "Hardware Lead" }
    });
    assert.equal(inviteB.status, 201);

    const dupInviteB = await callApi("/api/teams/" + teamId + "/invitations", {
      method: "POST",
      cookie: cookieA,
      body: { userId: userBId, roleName: "Hardware Lead" }
    });
    assert.equal(dupInviteB.status, 409);

    const nonOwnerInvite = await callApi("/api/teams/" + teamId + "/invitations", {
      method: "POST",
      cookie: cookieC,
      body: { userId: userBId, roleName: "Other" }
    });
    assert.equal(nonOwnerInvite.status, 403);

    const otherAccept = await callApi("/api/invitations/" + teamId, {
      method: "PATCH",
      cookie: cookieC,
      body: { status: "accepted" }
    });
    assert.equal(otherAccept.status, 403);

    const validAccept = await callApi("/api/invitations/" + teamId, {
      method: "PATCH",
      cookie: cookieB,
      body: { status: "accepted" }
    });
    assert.equal(validAccept.status, 200);

    // 9. Security: Student calling admin-only report endpoints gets 403
    const studentReports = await callApi("/api/reports", { cookie: cookieA });
    assert.equal(studentReports.status, 403);
  } finally {
    // Clean up synthetic test records created during this test run.
    if (teamId) {
      await runQuery("DELETE FROM teams WHERE id = ?", [teamId]);
    }
    if (opportunityId) {
      await runQuery("DELETE FROM opportunities WHERE id = ?", [opportunityId]);
    }
    for (const uid of [userAId, userBId, userCId]) {
      if (uid) {
        await runQuery("DELETE FROM users WHERE id = ?", [uid]);
      }
    }
  }
});

