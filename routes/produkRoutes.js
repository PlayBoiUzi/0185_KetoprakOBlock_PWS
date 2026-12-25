const express = require("express");
const produkController = require("../controllers/produkController");
const { authenticate, authorize } = require("../middleware/authMiddleware");
const { upload } = require("../middleware/uploadMiddleware");
const validateId = require("../middleware/validateId");

const router = express.Router();

router.get("/", authenticate, produkController.getAll);
router.get("/:id", authenticate, validateId("id"), produkController.getById);
router.post("/", authenticate, authorize("pemilik"), produkController.create);
router.put("/:id", authenticate, authorize("pemilik"), validateId("id"), produkController.update);
router.delete("/:id", authenticate, authorize("pemilik"), validateId("id"), produkController.remove);
router.post(
  "/:id/gambar",
  authenticate,
  authorize("pemilik"),
  validateId("id"),
  upload.single("gambar"),
  produkController.uploadGambar
);

module.exports = router;
