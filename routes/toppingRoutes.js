const express = require("express");
const toppingController = require("../controllers/toppingController");
const { authenticate, authorize } = require("../middleware/authMiddleware");
const validateId = require("../middleware/validateId");

const router = express.Router();

router.get("/", authenticate, toppingController.getAll);
router.get("/:id", authenticate, validateId("id"), toppingController.getById);
router.post("/", authenticate, authorize("pemilik"), toppingController.create);
router.put("/:id", authenticate, authorize("pemilik"), validateId("id"), toppingController.update);
router.delete("/:id", authenticate, authorize("pemilik"), validateId("id"), toppingController.remove);

module.exports = router;
