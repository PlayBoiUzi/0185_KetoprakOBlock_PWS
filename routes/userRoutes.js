const express = require("express");
const userController = require("../controllers/userController");
const { authenticate, authorize } = require("../middleware/authMiddleware");
const validateId = require("../middleware/validateId");

const router = express.Router();

router.get("/", authenticate, authorize("pemilik"), userController.getAll);
router.get("/:id", authenticate, authorize("pemilik"), validateId("id"), userController.getById);
router.post("/", authenticate, authorize("pemilik"), userController.create);
router.put("/:id", authenticate, authorize("pemilik"), validateId("id"), userController.update);
router.delete("/:id", authenticate, authorize("pemilik"), validateId("id"), userController.remove);

module.exports = router;
