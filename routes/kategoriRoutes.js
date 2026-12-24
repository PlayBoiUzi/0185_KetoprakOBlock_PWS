const express = require("express");
const kategoriController = require("../controllers/kategoriController");
const { authenticate, authorize } = require("../middleware/authMiddleware");
const validateId = require("../middleware/validateId");

const router = express.Router();

router.get("/", authenticate, kategoriController.getAll);
router.get("/:id", authenticate, validateId("id"), kategoriController.getById);
router.post("/", authenticate, authorize("pemilik"), kategoriController.create);
router.put("/:id", authenticate, authorize("pemilik"), validateId("id"), kategoriController.update);
router.delete("/:id", authenticate, authorize("pemilik"), validateId("id"), kategoriController.remove);

module.exports = router;
