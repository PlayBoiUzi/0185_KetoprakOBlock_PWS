require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const connectDatabase = require("./config/db");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Sajikan file gambar hasil upload lokal (mode development)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Dokumentasi Swagger/OpenAPI dapat diakses tanpa login dan tanpa koneksi database
app.use(require("./docs/swagger"));

// Root endpoint memberikan info cepat API & tautan dokumentasi
app.get("/", (req, res) => {
  return res.status(200).json({
    message: "Selamat datang di Ketoprak O-Block REST API (PWS Final Project).",
    docs: "/api-docs",
    openapi: "/openapi.json",
    health: "/api/health",
  });
});

let databaseReady = false;
let databasePromise = null;

app.use("/api", async (req, res, next) => {
  if (req.path === "/health") {
    return next();
  }

  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }

    return next();
  } catch (error) {
    console.error("Database initialization failed:", error.message);
    databasePromise = null;

    return res.status(500).json({
      message: "Database initialization failed.",
    });
  }
});

app.use("/api", require("./routes/api"));

app.use((req, res) => {
  return res.status(404).json({
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

app.use(errorHandler);

if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Swagger UI: http://localhost:${port}/api-docs`);
  });
}

module.exports = app;
