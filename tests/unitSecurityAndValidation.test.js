const test = require("node:test");
const assert = require("node:assert/strict");
const { validationResult } = require("../server/node_modules/express-validator");

const { registerValidationRules } = require("../server/src/validators/authValidator");
const { createOpportunityRules } = require("../server/src/validators/opportunityValidator");
const { requireAdmin } = require("../server/src/middleware/requireAdmin");
const { csrfProtection } = require("../server/src/middleware/csrfProtection");
const { errorHandler } = require("../server/src/middleware/errorHandler");
const { calculateProfileCompletion } = require("../server/src/utilities/profileCompletion");

// Run an express-validator rule chain against a mock Express request object.
async function runValidators(rules, body) {
  const mockRequest = { body: body, params: {}, query: {}, headers: {} };
  for (const rule of rules) {
    await rule.run(mockRequest);
  }
  return validationResult(mockRequest);
}

test("Password rule validator rejects weak passwords and accepts strong ones", async () => {
  const weakShort = await runValidators(registerValidationRules, {
    email: "student@example.com",
    password: "abc1",
    fullName: "Test Student",
    department: "CSE",
    studyYear: 2
  });
  assert.equal(weakShort.isEmpty(), false);

  const missingNumber = await runValidators(registerValidationRules, {
    email: "student@example.com",
    password: "OnlyLettersPassword",
    fullName: "Test Student",
    department: "CSE",
    studyYear: 2
  });
  assert.equal(missingNumber.isEmpty(), false);

  const valid = await runValidators(registerValidationRules, {
    email: "student@example.com",
    password: "ValidPass123",
    fullName: "Test Student",
    department: "CSE",
    studyYear: 2
  });
  assert.equal(valid.isEmpty(), true);
});

test("Deadline validator rejects past/today dates and accepts future dates", async () => {
  const pastResult = await runValidators(createOpportunityRules, {
    title: "Past Hackathon",
    description: "Testing a deadline that is in the past.",
    deadline: "2020-01-15"
  });
  assert.equal(pastResult.isEmpty(), false);

  const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const validResult = await runValidators(createOpportunityRules, {
    title: "Future Hackathon",
    description: "Testing a valid future deadline for an opportunity.",
    deadline: futureDate
  });
  assert.equal(validResult.isEmpty(), true);
});

test("requireAdmin blocks students with 403 and allows admin users", () => {
  let studentError = null;
  requireAdmin({ user: { id: 1, role: "student" } }, {}, function next(err) {
    studentError = err;
  });
  assert.equal(studentError.statusCode, 403);

  let adminError = "not-called";
  requireAdmin({ user: { id: 2, role: "admin" } }, {}, function next(err) {
    adminError = err;
  });
  assert.equal(adminError, undefined);
});

test("csrfProtection blocks state-changing requests missing X-Requested-With", () => {
  let missingHeaderError = null;
  csrfProtection(
    { method: "POST", headers: {} },
    {},
    function next(err) {
      missingHeaderError = err;
    }
  );
  assert.equal(missingHeaderError.statusCode, 403);

  let validError = "not-called";
  csrfProtection(
    { method: "POST", headers: { "x-requested-with": "UniSync" } },
    {},
    function next(err) {
      validError = err;
    }
  );
  assert.equal(validError, undefined);
});

test("errorHandler hides internal SQL/stack details on 500 errors", () => {
  let capturedStatus = null;
  let capturedBody = null;
  const mockResponse = {
    headersSent: false,
    status(code) {
      capturedStatus = code;
      return this;
    },
    json(payload) {
      capturedBody = payload;
    }
  };

  const originalConsoleError = console.error;
  console.error = function suppressTestLog() {};
  try {
    errorHandler(
      new Error("ER_SYNTAX_ERROR: SELECT * FROM secret_table"),
      {},
      mockResponse,
      function next() {}
    );
  } finally {
    console.error = originalConsoleError;
  }

  assert.equal(capturedStatus, 500);
  assert.equal(capturedBody.success, false);
  assert.equal(capturedBody.message, "An unexpected server error occurred.");
  assert.equal(JSON.stringify(capturedBody).includes("secret_table"), false);
});

test("calculateProfileCompletion computes 0% for empty and 100% for complete profile", () => {
  assert.equal(calculateProfileCompletion(null, 0, 0).percentage, 0);
  assert.equal(
    calculateProfileCompletion(
      {
        full_name: "Aarav Sharma",
        department_id: 1,
        study_year: 3,
        bio: "Builder",
        availability: "Weekends",
        github_url: "https://github.com/example",
        portfolio_url: ""
      },
      2,
      1
    ).percentage,
    100
  );
});
