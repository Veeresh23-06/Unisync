const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const {
  sendConnectionRequestRules,
  respondConnectionRequestRules
} = require("../validators/connectionValidator");
const {
  sendConnectionRequest,
  listConnectionRequests,
  respondToConnectionRequest,
  listAcceptedConnections
} = require("../controllers/connectionController");

const connectionRouter = express.Router();

connectionRouter.use(requireLogin);

// List accepted connections for the signed-in student.
connectionRouter.get("/", listAcceptedConnections);

// List incoming and outgoing connection requests for the signed-in student.
connectionRouter.get("/requests", listConnectionRequests);

// Send a collaboration request to another student.
connectionRouter.post(
  "/",
  sendConnectionRequestRules,
  validateRequest,
  sendConnectionRequest
);

// Accept or decline an incoming pending connection request.
connectionRouter.patch(
  "/:id",
  respondConnectionRequestRules,
  validateRequest,
  respondToConnectionRequest
);

module.exports = connectionRouter;

