const express = require("express");
const pesananController = require("../controllers/pesananController");
const { authenticate, authorize } = require("../middleware/authMiddleware");
const validateId = require("../middleware/validateId");

const router = express.Router();

router.get("/ringkasan", authenticate, authorize("pemilik", "pelayan"), pesananController.ringkasan);
router.get("/", authenticate, pesananController.getAll);
router.get("/:id", authenticate, validateId("id"), pesananController.getById);
router.post("/", authenticate, pesananController.create);
router.put("/:id", authenticate, validateId("id"), pesananController.update);
router.delete("/:id", authenticate, authorize("pemilik", "pelanggan"), validateId("id"), pesananController.remove);

module.exports = router;
