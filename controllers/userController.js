const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const db = require("../models");

const User = db.User;
const Pesanan = db.Pesanan;

const VALID_ROLES = ["pemilik", "pelayan", "pelanggan"];
const PUBLIC_USER_ATTRIBUTES = ["id", "nama", "email", "role", "aktif", "createdAt", "updatedAt"];

async function getAll(req, res, next) {
  try {
    const search = req.query.search || req.query.q;
    const { role, aktif } = req.query;
    const where = {};

    if (search && String(search).trim()) {
      const keyword = `%${String(search).trim()}%`;
      where[Op.or] = [
        { nama: { [Op.iLike]: keyword } },
        { email: { [Op.iLike]: keyword } },
      ];
    }

    if (role) {
      if (!VALID_ROLES.includes(role)) {
        return res.status(400).json({
          message: `Filter role harus salah satu dari: ${VALID_ROLES.join(", ")}.`,
        });
      }
      where.role = role;
    }

    if (aktif === "true" || aktif === "false") {
      where.aktif = aktif === "true";
    }

    const data = await User.findAll({
      where,
      attributes: PUBLIC_USER_ATTRIBUTES,
      order: [["id", "ASC"]],
    });

    return res.status(200).json({
      message: "Berhasil mengambil daftar pengguna.",
      total: data.length,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: PUBLIC_USER_ATTRIBUTES,
      include: [
        {
          model: Pesanan,
          as: "pesanan",
          attributes: ["id", "kode", "total", "status", "createdAt"],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({
        message: "Pengguna tidak ditemukan.",
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil detail pengguna.",
      data: user,
    });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const { nama, email, password, role, aktif } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({
        message: "nama, email, dan password wajib diisi.",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: "Password minimal 6 karakter.",
      });
    }

    const roleFinal = role || "pelayan";
    if (!VALID_ROLES.includes(roleFinal)) {
      return res.status(400).json({
        message: `role harus salah satu dari: ${VALID_ROLES.join(", ")}.`,
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({
        message: "Email sudah digunakan.",
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      nama: String(nama).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: roleFinal,
      aktif: aktif !== undefined ? Boolean(aktif) : true,
    });

    const result = await User.findByPk(user.id, {
      attributes: PUBLIC_USER_ATTRIBUTES,
    });

    return res.status(201).json({
      message: "Pengguna berhasil ditambahkan.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "Pengguna tidak ditemukan.",
      });
    }

    const { nama, email, password, role, aktif } = req.body;

    if (role !== undefined && !VALID_ROLES.includes(role)) {
      return res.status(400).json({
        message: `role harus salah satu dari: ${VALID_ROLES.join(", ")}.`,
      });
    }

    if (password !== undefined && String(password).length < 6) {
      return res.status(400).json({
        message: "Password minimal 6 karakter.",
      });
    }

    // Lindungi akun pemilik aktif terakhir
    if (
      user.role === "pemilik" &&
      user.aktif &&
      ((role !== undefined && role !== "pemilik") || aktif === false)
    ) {
      const pemilikAktifCount = await User.count({
        where: { role: "pemilik", aktif: true },
      });
      if (pemilikAktifCount <= 1) {
        return res.status(400).json({
          message: "Tidak dapat menonaktifkan atau mengubah role pemilik aktif terakhir.",
        });
      }
    }

    const updatePayload = {
      nama: nama !== undefined ? String(nama).trim() : user.nama,
      email: email !== undefined ? String(email).trim().toLowerCase() : user.email,
      role: role !== undefined ? role : user.role,
      aktif: aktif !== undefined ? Boolean(aktif) : user.aktif,
    };

    if (password !== undefined) {
      updatePayload.password = await bcrypt.hash(String(password), 10);
    }

    await user.update(updatePayload);

    const result = await User.findByPk(user.id, {
      attributes: PUBLIC_USER_ATTRIBUTES,
    });

    return res.status(200).json({
      message: "Pengguna berhasil diperbarui.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "Pengguna tidak ditemukan.",
      });
    }

    if (user.id === req.user.id) {
      return res.status(400).json({
        message: "Anda tidak dapat menghapus akun sendiri yang sedang login.",
      });
    }

    if (user.role === "pemilik" && user.aktif) {
      const pemilikAktifCount = await User.count({
        where: { role: "pemilik", aktif: true },
      });
      if (pemilikAktifCount <= 1) {
        return res.status(400).json({
          message: "Tidak dapat menghapus pemilik aktif terakhir.",
        });
      }
    }

    const pesananCount = await Pesanan.count({ where: { user_id: user.id } });
    if (pesananCount > 0) {
      return res.status(409).json({
        message: "Pengguna tidak dapat dihapus karena masih memiliki riwayat pesanan.",
      });
    }

    await user.destroy();

    return res.status(200).json({
      message: "Pengguna berhasil dihapus.",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
};
