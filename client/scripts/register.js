// Page script for validating and submitting the student registration form.

// Display an error alert message at the top of the registration form.
function showRegisterError(message) {
  const alertBox = document.getElementById("registerAlert");
  alertBox.textContent = message;
  alertBox.className = "alert alert-error";
  alertBox.hidden = false;
}

// Clear all field-level and top-level error messages before validating again.
function clearRegisterErrors() {
  const alertBox = document.getElementById("registerAlert");
  alertBox.hidden = true;
  alertBox.textContent = "";

  const errorFields = document.querySelectorAll(".field-error");
  for (const field of errorFields) {
    field.textContent = "";
  }
}

// Validate registration form inputs on the client before calling the backend API.
function validateRegistrationInputs(values) {
  let isValid = true;

  if (!values.fullName || values.fullName.length < 2 || values.fullName.length > 120) {
    document.getElementById("fullNameError").textContent =
      "Full name must be between 2 and 120 characters.";
    isValid = false;
  }

  if (!values.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    document.getElementById("emailError").textContent =
      "Please enter a valid email address.";
    isValid = false;
  }

  if (!values.department) {
    document.getElementById("departmentError").textContent =
      "Please select your department.";
    isValid = false;
  }

  if (!values.studyYear || values.studyYear < 1 || values.studyYear > 4) {
    document.getElementById("studyYearError").textContent =
      "Please select a study year between 1 and 4.";
    isValid = false;
  }

  const hasMinLength = values.password.length >= 8 && values.password.length <= 72;
  const hasLetter = /[A-Za-z]/.test(values.password);
  const hasNumber = /[0-9]/.test(values.password);

  if (!hasMinLength || !hasLetter || !hasNumber) {
    document.getElementById("passwordError").textContent =
      "Password must be 8–72 characters with at least one letter and one number.";
    isValid = false;
  }

  if (values.password !== values.confirmPassword) {
    document.getElementById("confirmPasswordError").textContent =
      "Passwords do not match.";
    isValid = false;
  }

  return isValid;
}

// Submit the registration request to POST /api/auth/register and redirect to login on success.
async function handleRegisterSubmit(event) {
  event.preventDefault();
  clearRegisterErrors();

  const submitButton = document.getElementById("registerSubmitButton");
  const values = {
    fullName: document.getElementById("fullName").value.trim(),
    email: document.getElementById("email").value.trim(),
    department: document.getElementById("department").value,
    studyYear: Number(document.getElementById("studyYear").value),
    password: document.getElementById("password").value,
    confirmPassword: document.getElementById("confirmPassword").value
  };

  if (!validateRegistrationInputs(values)) {
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Creating account...";

  try {
    await requestApi("/auth/register", {
      method: "POST",
      skipAuthRedirect: true,
      body: {
        fullName: values.fullName,
        email: values.email,
        department: values.department,
        studyYear: values.studyYear,
        password: values.password
      }
    });

    window.location.href = "login.html?registered=1";
  } catch (error) {
    if (error.errors && error.errors.length > 0) {
      const combined = error.errors
        .map(function getMsg(item) {
          return item.message;
        })
        .join(" ");
      showRegisterError(combined);
    } else {
      showRegisterError(error.message || "Could not create account.");
    }
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Create Account";
  }
}

// Initialize password toggle and form submit listener when register.html loads.
function initializeRegisterPage() {
  bindPasswordToggle(
    document.getElementById("password"),
    document.getElementById("togglePasswordButton")
  );
  bindPasswordToggle(
    document.getElementById("confirmPassword"),
    document.getElementById("toggleConfirmPasswordButton")
  );

  bindLinkedInAuthButton(
    document.getElementById("linkedinRegisterButton"),
    function showLinkedInError(message) {
      showRegisterError(message);
    }
  );

  const form = document.getElementById("registerForm");
  form.addEventListener("submit", handleRegisterSubmit);
}

document.addEventListener("DOMContentLoaded", initializeRegisterPage);
