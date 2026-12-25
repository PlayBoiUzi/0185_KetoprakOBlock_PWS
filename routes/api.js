const express = require("express");
const authRoutes = require("./authRoutes");
const kategoriRoutes = require("./kategoriRoutes");
const toppingRoutes = require("./toppingRoutes");
const produkRoutes = require("./produkRoutes");
const pesananRoutes = require("./pesananRoutes");
const userRoutes = require("./userRoutes");

const router = express.Router();

router.get("/health", (req, res) => {
  return res.status(200).json({
    status: "ok",
    service: "Ketoprak O-Block Web Service API",
    timestamp: new Date().toISOString(),
  });
});

router.use("/auth", authRoutes);
router.use("/kategori", kategoriRoutes);
router.use("/topping", toppingRoutes);
router.use("/produk", produkRoutes);
router.use("/pesanan", pesananRoutes);
router.use("/users", userRoutes);

module.exports = router;
