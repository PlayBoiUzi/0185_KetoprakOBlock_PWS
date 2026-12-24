const multer = require("multer");

function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "Ukuran file maksimal 2 MB.",
      });
    }
    return res.status(400).json({
      message: `Error upload file: ${err.message}`,
    });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Format body JSON tidak valid.",
    });
  }

  if (err.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({
      message: "Data dengan nilai unik tersebut sudah terdaftar.",
      errors: err.errors ? err.errors.map((e) => e.message) : undefined,
    });
  }

  if (err.name === "SequelizeValidationError") {
    return res.status(400).json({
      message: "Validasi data gagal.",
      errors: err.errors ? err.errors.map((e) => e.message) : undefined,
    });
  }

  if (err.name === "SequelizeForeignKeyConstraintError") {
    return res.status(409).json({
      message: "Operasi ditolak karena data masih berelasi dengan entitas lain.",
    });
  }

  const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status === 500) {
    console.error("Unhandled Error:", err);
  }

  return res.status(status).json({
    message: err.message || "Terjadi kesalahan pada server.",
  });
}

module.exports = errorHandler;
