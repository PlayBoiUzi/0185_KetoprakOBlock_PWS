const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../models");

const User = db.User;

function generateAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role,
      type: "access",
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES || "1h",
    }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      type: "refresh",
    },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d",
    }
  );
}

function formatPublicUser(user) {
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
    aktif: user.aktif,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function register(req, res, next) {
  try {
    const { nama, email, password } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({
        message: "Nama, email, dan password wajib diisi.",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: "Password minimal 6 karakter.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ where: { email: normalizedEmail } });

    if (existing) {
      return res.status(409).json({
        message: "Email sudah terdaftar.",
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const user = await User.create({
      nama: String(nama).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "pelanggan",
      aktif: true,
    });

    return res.status(201).json({
      message: "Registrasi berhasil.",
      data: formatPublicUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email dan password wajib diisi.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ where: { email: normalizedEmail } });

    if (!user) {
      return res.status(401).json({
        message: "Email atau password salah.",
      });
    }

    if (!user.aktif) {
      return res.status(403).json({
        message: "Akun Anda sedang dinonaktifkan. Hubungi pemilik.",
      });
    }

    const validPassword = await bcrypt.compare(String(password), user.password);
    if (!validPassword) {
      return res.status(401).json({
        message: "Email atau password salah.",
      });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    await user.update({ refresh_token: refreshToken });

    return res.status(200).json({
      message: "Login berhasil.",
      access_token: accessToken,
      refresh_token: refreshToken,
      user: formatPublicUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

async function refresh(req, res, next) {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      return res.status(400).json({
        message: "refresh_token wajib diisi.",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(
        refresh_token,
        process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
      );
    } catch (err) {
      return res.status(401).json({
        message: "Refresh token tidak valid atau telah kedaluwarsa.",
      });
    }

    if (decoded.type !== "refresh") {
      return res.status(401).json({
        message: "Token yang diberikan bukan refresh token.",
      });
    }

    const user = await User.findByPk(decoded.id);
    if (!user || !user.aktif || user.refresh_token !== refresh_token) {
      return res.status(401).json({
        message: "Refresh token tidak cocok atau sudah dicabut.",
      });
    }

    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    await user.update({ refresh_token: newRefreshToken });

    return res.status(200).json({
      message: "Token berhasil diperbarui.",
      access_token: newAccessToken,
      refresh_token: newRefreshToken,
    });
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id);
    if (user) {
      await user.update({ refresh_token: null });
    }

    return res.status(200).json({
      message: "Logout berhasil. Refresh token telah dicabut.",
    });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({
        message: "Pengguna tidak ditemukan.",
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil profil pengguna.",
      data: formatPublicUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
};
