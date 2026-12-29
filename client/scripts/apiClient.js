// Shared fetch wrapper for calling the UniSync backend API with httpOnly session cookies.

const isLocalStaticDevServer =
  window.location.protocol === "file:" || window.location.port === "5500";
const API_BASE_URL = isLocalStaticDevServer ? "http://localhost:5000/api" : "/api";

// Custom error class holding HTTP status and validation errors returned by the backend.
class ApiRequestError extends Error {
  // Store the user-safe message, HTTP status code, and optional validation error list.
  constructor(message, status, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// Send an HTTP request to the UniSync API and return parsed response data.
async function requestApi(endpoint, options = {}) {
  const fetchOptions = {
    method: options.method || "GET",
    credentials: "include",
    headers: {
      "X-Requested-With": "UniSync"
    }
  };

  if (options.body !== undefined) {
    fetchOptions.headers["Content-Type"] = "application/json";
    fetchOptions.body = JSON.stringify(options.body);
  }

  let response;

  try {
    response = await fetch(API_BASE_URL + endpoint, fetchOptions);
  } catch (networkError) {
    throw new ApiRequestError(
      "Could not reach the UniSync server. Please check that the backend is running.",
      0
    );
  }

  let payload = null;

  try {
    payload = await response.json();
  } catch (parseError) {
    payload = null;
  }

  if (response.status === 401 && !options.skipAuthRedirect) {
    window.location.href = "login.html";
    throw new ApiRequestError("Please sign in to continue.", 401);
  }

  if (!response.ok || !payload || payload.success === false) {
    let message =
      (payload && payload.message) || "Request failed with status " + response.status + ".";
    if (response.status === 502 || response.status === 503) {
      message = "Server is waking up or restarting. Please wait a few seconds and try again.";
    }
    const errors = payload && Array.isArray(payload.errors) ? payload.errors : [];
    throw new ApiRequestError(message, response.status, errors);
  }

  return payload.data;
}
