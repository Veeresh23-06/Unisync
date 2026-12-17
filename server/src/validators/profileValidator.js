const { body, param, query } = require("express-validator");

const ALLOWED_SKILL_LEVELS = ["beginner", "intermediate", "advanced"];
const AVATAR_DATA_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_AVATAR_DATA_URL_LENGTH = 800000;

// Validate optional profile photo data URL (PNG, JPEG, or WebP).
function validateOptionalAvatarDataUrl(value) {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (typeof value !== "string") {
    throw new Error("Profile picture must be a valid image upload.");
  }

  if (value.length > MAX_AVATAR_DATA_URL_LENGTH) {
    throw new Error("Profile picture is too large (please choose an image under 500 KB).");
  }

  if (!AVATAR_DATA_REGEX.test(value.trim())) {
    throw new Error("Profile picture must be a PNG, JPEG, or WebP image.");
  }

  return true;
}

// Validate optional URL fields so only clean http or https links are accepted.
function validateOptionalHttpUrl(value) {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (typeof value !== "string") {
    throw new Error("URL must be text.");
  }

  const trimmed = value.trim();

  if (trimmed.length > 255) {
    throw new Error("URL must be 255 characters or fewer.");
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(trimmed);
  } catch (error) {
    throw new Error("Please enter a valid http or https URL.");
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("URL must start with http:// or https://.");
  }

  return true;
}

// Validate that at least departmentId or department name was provided.
function requireDepartmentSelection(value, meta) {
  const requestBody = meta.req.body || {};
  const hasDepartmentId =
    requestBody.departmentId !== undefined &&
    requestBody.departmentId !== null &&
    String(requestBody.departmentId).trim().length > 0;
  const hasDepartmentName =
    typeof requestBody.department === "string" &&
    requestBody.department.trim().length > 0;

  if (!hasDepartmentId && !hasDepartmentName) {
    throw new Error("Department is required.");
  }

  return true;
}

// Validate each item in the skills array (either a string name or an object with name/skillId and level).
function validateSkillsArray(skillsList) {
  if (!Array.isArray(skillsList)) {
    throw new Error("Skills must be provided as a list.");
  }

  if (skillsList.length > 15) {
    throw new Error("You can add at most 15 skills.");
  }

  for (const item of skillsList) {
    if (typeof item === "string") {
      const trimmedName = item.trim();
      if (trimmedName.length < 1 || trimmedName.length > 80) {
        throw new Error("Each skill name must be between 1 and 80 characters.");
      }
      continue;
    }

    if (!item || typeof item !== "object") {
      throw new Error("Each skill entry must be a name or skill object.");
    }

    const hasName = typeof item.name === "string" && item.name.trim().length > 0;
    const hasId = Number.isInteger(Number(item.skillId)) && Number(item.skillId) >= 1;

    if (!hasName && !hasId) {
      throw new Error("Each skill entry must include a valid name or skillId.");
    }

    if (hasName && item.name.trim().length > 80) {
      throw new Error("Skill name must be 80 characters or fewer.");
    }

    if (item.level !== undefined && !ALLOWED_SKILL_LEVELS.includes(item.level)) {
      throw new Error("Skill level must be beginner, intermediate, or advanced.");
    }
  }

  return true;
}

// Validate each item in the interests array (either a string name or an object with name/interestId).
function validateInterestsArray(interestsList) {
  if (!Array.isArray(interestsList)) {
    throw new Error("Interests must be provided as a list.");
  }

  if (interestsList.length > 15) {
    throw new Error("You can add at most 15 interests.");
  }

  for (const item of interestsList) {
    if (typeof item === "string") {
      const trimmedName = item.trim();
      if (trimmedName.length < 1 || trimmedName.length > 80) {
        throw new Error("Each interest name must be between 1 and 80 characters.");
      }
      continue;
    }

    if (!item || typeof item !== "object") {
      throw new Error("Each interest entry must be a name or interest object.");
    }

    const hasName = typeof item.name === "string" && item.name.trim().length > 0;
    const hasId =
      Number.isInteger(Number(item.interestId)) && Number(item.interestId) >= 1;

    if (!hasName && !hasId) {
      throw new Error("Each interest entry must include a valid name or interestId.");
    }

    if (hasName && item.name.trim().length > 80) {
      throw new Error("Interest name must be 80 characters or fewer.");
    }
  }

  return true;
}

// Validation rules for GET /api/profiles search and pagination query parameters.
const profileSearchValidationRules = [
  query("skill")
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage("Skill filter must be 80 characters or fewer."),

  query("department")
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage("Department filter must be 80 characters or fewer."),

  query("interest")
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage("Interest filter must be 80 characters or fewer."),

  query("search")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Search keyword must be 100 characters or fewer."),

  query("page")
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage("Page must be a positive whole number.")
    .toInt(),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage("Limit must be between 1 and 20.")
    .toInt()
];

// Validation rules for numeric :id route parameters on profile endpoints.
const profileIdParamValidationRules = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Profile user ID must be a positive whole number.")
    .toInt()
];

// Validation rules for PUT /api/me/profile.
const updateProfileValidationRules = [
  body("fullName")
    .trim()
    .notEmpty()
    .withMessage("Full name is required.")
    .isLength({ min: 2, max: 120 })
    .withMessage("Full name must be between 2 and 120 characters."),

  body("departmentId")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Department ID must be a positive whole number.")
    .toInt(),

  body("department")
    .optional()
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage("Department must be 80 characters or fewer."),

  body("department").custom(requireDepartmentSelection),

  body("studyYear")
    .notEmpty()
    .withMessage("Study year is required.")
    .isInt({ min: 1, max: 4 })
    .withMessage("Study year must be between 1 and 4.")
    .toInt(),

  body("bio")
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 600 })
    .withMessage("Bio must be 600 characters or fewer."),

  body("availability")
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 60 })
    .withMessage("Availability must be 60 characters or fewer."),

  body("githubUrl").custom(validateOptionalHttpUrl),

  body("portfolioUrl").custom(validateOptionalHttpUrl),

  body("linkedinUrl").custom(validateOptionalHttpUrl),

  body("otherSocialUrl").custom(validateOptionalHttpUrl),

  body("avatarDataUrl").optional({ nullable: true }).custom(validateOptionalAvatarDataUrl),

  body("isVisible")
    .optional()
    .isBoolean()
    .withMessage("Visibility setting must be true or false.")
    .toBoolean(),

  body("skills").optional().custom(validateSkillsArray),

  body("interests").optional().custom(validateInterestsArray)
];

// Validation rules for PATCH /api/me/visibility.
const updateVisibilityValidationRules = [
  body("isVisible")
    .exists()
    .withMessage("isVisible is required.")
    .isBoolean()
    .withMessage("isVisible must be true or false.")
    .toBoolean()
];

module.exports = {
  profileSearchValidationRules,
  profileIdParamValidationRules,
  updateProfileValidationRules,
  updateVisibilityValidationRules
};

