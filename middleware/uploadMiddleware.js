const fs = require("fs");
const path = require("path");
const multer = require("multer");

const ALLOWED_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIMES.includes(file.mimetype)) {
      const err = new Error("Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.");
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

function getExtension(mimetype) {
  if (mimetype === "image/png") return ".png";
  if (mimetype === "image/webp") return ".webp";
  return ".jpg";
}

async function saveUploadedImage(file, produkId) {
  const ext = getExtension(file.mimetype);
  const filename = `produk-${produkId}-${Date.now()}${ext}`;

  // 1. Jika Supabase Storage dikonfigurasi, unggah ke cloud bucket
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const bucket = process.env.SUPABASE_BUCKET || "menu-images";
    const baseUrl = process.env.SUPABASE_URL.replace(/\/$/, "");
    const uploadUrl = `${baseUrl}/storage/v1/object/${bucket}/${filename}`;

    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": file.mimetype,
        "x-upsert": "true",
      },
      body: file.buffer,
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Gagal upload ke Supabase Storage: ${detail}`);
    }

    return `${baseUrl}/storage/v1/object/public/${bucket}/${filename}`;
  }

  // 2. Di lokal (bukan Vercel serverless), simpan ke folder uploads/
  if (!process.env.VERCEL) {
    const uploadDir = path.join(__dirname, "..", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadDir, filename), file.buffer);
    return `/uploads/${filename}`;
  }

  // 3. Fallback aman untuk Vercel serverless tanpa Supabase Storage
  const base64 = file.buffer.toString("base64");
  return `data:${file.mimetype};base64,${base64}`;
}

module.exports = {
  upload,
  saveUploadedImage,
};
