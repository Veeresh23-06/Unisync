const { body, param } = require("express-validator");
const { runQuery } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");

const ALLOWED_POST_CATEGORIES = ["achievement", "project", "hackathon", "certification"];
const DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_IMAGE_DATA_URL_LENGTH = 1400000;

// Validate an optional base64 image data URL for post attachments.
function validateOptionalImageDataUrl(value) {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (typeof value !== "string") {
    throw new Error("Image data must be text.");
  }

  if (value.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new Error("Uploaded image is too large (max ~1 MB).");
  }

  if (!DATA_IMAGE_REGEX.test(value.trim())) {
    throw new Error("Image must be a valid PNG, JPEG, or WebP upload.");
  }

  return true;
}

// Validate optional external link on a post.
function validateOptionalPostUrl(value) {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (typeof value !== "string" || value.trim().length > 255) {
    throw new Error("Link must be 255 characters or fewer.");
  }

  let parsed;
  try {
    parsed = new URL(value.trim());
  } catch (error) {
    throw new Error("Please enter a valid http or https URL.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Link must start with http:// or https://.");
  }

  return true;
}

const createPostValidationRules = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Post title is required.")
    .isLength({ min: 3, max: 160 })
    .withMessage("Title must be between 3 and 160 characters."),

  body("category")
    .optional()
    .isIn(ALLOWED_POST_CATEGORIES)
    .withMessage("Category must be achievement, project, hackathon, or certification."),

  body("content")
    .trim()
    .notEmpty()
    .withMessage("Post description is required.")
    .isLength({ min: 5, max: 2000 })
    .withMessage("Description must be between 5 and 2000 characters."),

  body("imageDataUrl").optional({ nullable: true }).custom(validateOptionalImageDataUrl),

  body("externalUrl").optional({ nullable: true }).custom(validateOptionalPostUrl)
];

const postIdParamValidationRules = [
  param("id").isInt({ min: 1 }).withMessage("Post ID must be a positive number.").toInt()
];

const postUserIdParamValidationRules = [
  param("userId").isInt({ min: 1 }).withMessage("User ID must be a positive number.").toInt()
];

// Format a database post row for API responses.
function formatPostRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    authorName: row.full_name,
    authorDepartment: row.department_name,
    authorStudyYear: row.study_year,
    authorAvatarDataUrl: row.avatar_data_url || "",
    authorLinkedinVerified: Boolean(row.linkedin_verified),
    title: row.title,
    category: row.category,
    content: row.content,
    imageDataUrl: row.image_data_url || "",
    externalUrl: row.external_url || "",
    createdAt: row.created_at
  };
}

// Handle GET /api/posts to list recent achievement/project posts across visible peers and self.
async function listRecentPosts(request, response, next) {
  try {
    const rows = await runQuery(
      `SELECT
         p.id,
         p.user_id,
         p.title,
         p.category,
         p.content,
         p.image_data_url,
         p.external_url,
         p.created_at,
         sp.full_name,
         sp.study_year,
         sp.avatar_data_url,
         sp.linkedin_verified,
         d.name AS department_name
       FROM student_posts p
       JOIN users u ON u.id = p.user_id
       JOIN student_profiles sp ON sp.user_id = p.user_id
       JOIN departments d ON d.id = sp.department_id
       WHERE u.is_active = TRUE
         AND (p.user_id = ? OR sp.is_visible = TRUE)
         AND NOT EXISTS (
           SELECT 1 FROM blocked_users bu
           WHERE (bu.blocker_id = ? AND bu.blocked_id = p.user_id)
              OR (bu.blocker_id = p.user_id AND bu.blocked_id = ?)
         )
       ORDER BY p.created_at DESC
       LIMIT 30`,
      [request.user.id, request.user.id, request.user.id]
    );

    return response.status(200).json({
      success: true,
      data: {
        posts: rows.map(formatPostRow)
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/posts/user/:userId to list a specific student's posts.
async function listPostsByUser(request, response, next) {
  try {
    const targetUserId = Number(request.params.userId);
    const isOwn = targetUserId === request.user.id;

    const rows = await runQuery(
      `SELECT
         p.id,
         p.user_id,
         p.title,
         p.category,
         p.content,
         p.image_data_url,
         p.external_url,
         p.created_at,
         sp.full_name,
         sp.study_year,
         sp.avatar_data_url,
         sp.linkedin_verified,
         d.name AS department_name
       FROM student_posts p
       JOIN users u ON u.id = p.user_id
       JOIN student_profiles sp ON sp.user_id = p.user_id
       JOIN departments d ON d.id = sp.department_id
       WHERE p.user_id = ?
         AND u.is_active = TRUE
         AND (? = 1 OR sp.is_visible = TRUE)
         AND NOT EXISTS (
           SELECT 1 FROM blocked_users bu
           WHERE (bu.blocker_id = ? AND bu.blocked_id = p.user_id)
              OR (bu.blocker_id = p.user_id AND bu.blocked_id = ?)
         )
       ORDER BY p.created_at DESC
       LIMIT 30`,
      [targetUserId, isOwn ? 1 : 0, request.user.id, request.user.id]
    );

    return response.status(200).json({
      success: true,
      data: {
        posts: rows.map(formatPostRow)
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle POST /api/posts to publish a new achievement, project, hackathon, or certification post.
async function createPost(request, response, next) {
  try {
    const { title, category, content, imageDataUrl, externalUrl } = request.body;
    const safeCategory = ALLOWED_POST_CATEGORIES.includes(category)
      ? category
      : "achievement";

    const insertResult = await runQuery(
      `INSERT INTO student_posts (user_id, title, category, content, image_data_url, external_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        request.user.id,
        title.trim(),
        safeCategory,
        content.trim(),
        imageDataUrl ? imageDataUrl.trim() : null,
        externalUrl ? externalUrl.trim() : null
      ]
    );

    const rows = await runQuery(
      `SELECT
         p.id,
         p.user_id,
         p.title,
         p.category,
         p.content,
         p.image_data_url,
         p.external_url,
         p.created_at,
         sp.full_name,
         sp.study_year,
         sp.avatar_data_url,
         sp.linkedin_verified,
         d.name AS department_name
       FROM student_posts p
       JOIN student_profiles sp ON sp.user_id = p.user_id
       JOIN departments d ON d.id = sp.department_id
       WHERE p.id = ?
       LIMIT 1`,
      [insertResult.insertId]
    );

    return response.status(201).json({
      success: true,
      data: {
        post: formatPostRow(rows[0])
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle DELETE /api/posts/:id so a student can delete only their own post.
async function deletePost(request, response, next) {
  try {
    const postId = Number(request.params.id);
    const rows = await runQuery(
      "SELECT id, user_id FROM student_posts WHERE id = ? LIMIT 1",
      [postId]
    );

    if (rows.length === 0) {
      return next(new ApplicationError(404, "Post not found."));
    }

    if (Number(rows[0].user_id) !== request.user.id) {
      return next(new ApplicationError(403, "You can only delete your own posts."));
    }

    await runQuery("DELETE FROM student_posts WHERE id = ?", [postId]);

    return response.status(200).json({
      success: true,
      data: {
        deletedPostId: postId
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createPostValidationRules,
  postIdParamValidationRules,
  postUserIdParamValidationRules,
  listRecentPosts,
  listPostsByUser,
  createPost,
  deletePost
};

