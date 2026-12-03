// Return a consistent 404 JSON response whenever no Express route matches the request.
function notFoundHandler(request, response) {
  response.status(404).json({
    success: false,
    message: "Route not found.",
    errors: []
  });
}

module.exports = {
  notFoundHandler
};
