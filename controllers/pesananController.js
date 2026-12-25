const { Op } = require("sequelize");
const db = require("../models");

const Pesanan = db.Pesanan;
const PesananItem = db.PesananItem;
const Produk = db.Produk;
const User = db.User;

const VALID_STATUS = ["baru", "diproses", "siap", "selesai"];
const VALID_TIPE = ["makan_di_tempat", "bungkus"];

const PESANAN_INCLUDE = [
  {
    model: User,
    as: "user",
    attributes: ["id", "nama", "email", "role"],
  },
  {
    model: PesananItem,
    as: "items",
    include: [
      {
        model: Produk,
        as: "produk",
        attributes: ["id", "nama", "harga", "kategori_id"],
      },
    ],
  },
];

async function getAll(req, res, next) {
  try {
    const search = req.query.search || req.query.q;
    const { status, tipe } = req.query;
    const where = {};

    if (req.user.role === "pelanggan") {
      where.user_id = req.user.id;
    }

    if (status) {
      if (!VALID_STATUS.includes(status)) {
        return res.status(400).json({
          message: `Filter status harus salah satu dari: ${VALID_STATUS.join(", ")}.`,
        });
      }
      where.status = status;
    }

    if (tipe) {
      if (!VALID_TIPE.includes(tipe)) {
        return res.status(400).json({
          message: `Filter tipe harus salah satu dari: ${VALID_TIPE.join(", ")}.`,
        });
      }
      where.tipe = tipe;
    }

    if (search && String(search).trim()) {
      const keyword = `%${String(search).trim()}%`;
      where[Op.or] = [
        { kode: { [Op.iLike]: keyword } },
        { nama_pelanggan: { [Op.iLike]: keyword } },
        { meja: { [Op.iLike]: keyword } },
      ];
    }

    const data = await Pesanan.findAll({
      where,
      include: PESANAN_INCLUDE,
      order: [["id", "DESC"]],
    });

    return res.status(200).json({
      message: "Berhasil mengambil daftar pesanan.",
      total: data.length,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function ringkasan(req, res, next) {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const pesananHariIni = await Pesanan.findAll({
      where: {
        createdAt: { [Op.gte]: startOfDay },
      },
      include: [
        {
          model: PesananItem,
          as: "items",
          attributes: ["qty"],
        },
      ],
    });

    const perStatus = { baru: 0, diproses: 0, siap: 0, selesai: 0 };
    let omzet = 0;
    let totalPorsi = 0;

    for (const p of pesananHariIni) {
      omzet += p.total;
      if (perStatus[p.status] !== undefined) {
        perStatus[p.status] += 1;
      }
      for (const item of p.items || []) {
        totalPorsi += item.qty;
      }
    }

    return res.status(200).json({
      message: "Berhasil mengambil ringkasan penjualan hari ini.",
      data: {
        tanggal: startOfDay.toISOString().slice(0, 10),
        total_pesanan: pesananHariIni.length,
        total_porsi: totalPorsi,
        omzet,
        per_status: perStatus,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const pesanan = await Pesanan.findByPk(req.params.id, {
      include: PESANAN_INCLUDE,
    });

    if (!pesanan) {
      return res.status(404).json({
        message: "Pesanan tidak ditemukan.",
      });
    }

    if (req.user.role === "pelanggan" && pesanan.user_id !== req.user.id) {
      return res.status(403).json({
        message: "Anda tidak memiliki izin melihat pesanan pengguna lain.",
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil detail pesanan.",
      data: pesanan,
    });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  const transaction = await db.sequelize.transaction();
  try {
    const { nama_pelanggan, meja, tipe, catatan, items } = req.body;

    if (!nama_pelanggan || !String(nama_pelanggan).trim()) {
      await transaction.rollback();
      return res.status(400).json({
        message: "nama_pelanggan wajib diisi.",
      });
    }

    const tipeFinal = tipe || "makan_di_tempat";
    if (!VALID_TIPE.includes(tipeFinal)) {
      await transaction.rollback();
      return res.status(400).json({
        message: `tipe harus salah satu dari: ${VALID_TIPE.join(", ")}.`,
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      await transaction.rollback();
      return res.status(400).json({
        message: "Minimal pilih 1 item menu pada array items.",
      });
    }

    const preparedItems = [];
    let total = 0;

    for (const item of items) {
      const produkId = Number(item.produk_id);
      const qty = Number(item.qty);
      const levelPedas = item.level_pedas !== undefined ? Number(item.level_pedas) : 0;

      if (!Number.isInteger(produkId) || produkId <= 0) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Setiap item harus memiliki produk_id yang valid.",
        });
      }

      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        await transaction.rollback();
        return res.status(400).json({
          message: "qty harus berupa bilangan bulat antara 1 sampai 50.",
        });
      }

      if (!Number.isInteger(levelPedas) || levelPedas < 0 || levelPedas > 5) {
        await transaction.rollback();
        return res.status(400).json({
          message: "level_pedas harus berupa bilangan bulat antara 0 sampai 5.",
        });
      }

      const produk = await Produk.findByPk(produkId, { transaction });
      if (!produk) {
        await transaction.rollback();
        return res.status(404).json({
          message: `Produk dengan ID ${produkId} tidak ditemukan.`,
        });
      }

      if (!produk.tersedia) {
        await transaction.rollback();
        return res.status(400).json({
          message: `Produk '${produk.nama}' sedang tidak tersedia.`,
        });
      }

      const subtotal = produk.harga * qty;
      total += subtotal;

      preparedItems.push({
        produk_id: produk.id,
        qty,
        level_pedas: produk.kustomisasi ? levelPedas : 0,
        tanpa_bawang: produk.kustomisasi ? Boolean(item.tanpa_bawang) : false,
        harga_satuan: produk.harga,
        subtotal,
      });
    }

    const pesanan = await Pesanan.create(
      {
        nama_pelanggan: String(nama_pelanggan).trim(),
        meja: meja ? String(meja).trim() : null,
        tipe: tipeFinal,
        catatan: catatan ? String(catatan).trim() : null,
        total,
        status: "baru",
        user_id: req.user.id,
      },
      { transaction }
    );

    const kode = `KOB-${String(pesanan.id).padStart(3, "0")}`;
    await pesanan.update({ kode }, { transaction });

    await PesananItem.bulkCreate(
      preparedItems.map((item) => ({
        ...item,
        pesanan_id: pesanan.id,
      })),
      { transaction }
    );

    await transaction.commit();

    const result = await Pesanan.findByPk(pesanan.id, {
      include: PESANAN_INCLUDE,
    });

    return res.status(201).json({
      message: "Pesanan berhasil dibuat.",
      data: result,
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const pesanan = await Pesanan.findByPk(req.params.id);

    if (!pesanan) {
      return res.status(404).json({
        message: "Pesanan tidak ditemukan.",
      });
    }

    const { nama_pelanggan, meja, tipe, status, catatan } = req.body;

    if (req.user.role === "pelanggan") {
      if (pesanan.user_id !== req.user.id) {
        return res.status(403).json({
          message: "Anda tidak memiliki izin mengubah pesanan pengguna lain.",
        });
      }
      if (pesanan.status !== "baru") {
        return res.status(403).json({
          message: "Pesanan yang sudah diproses tidak dapat diubah oleh pelanggan.",
        });
      }
      if (status !== undefined && status !== pesanan.status) {
        return res.status(403).json({
          message: "Hanya pelayan atau pemilik yang dapat mengubah status pesanan.",
        });
      }
    }

    if (status !== undefined && !VALID_STATUS.includes(status)) {
      return res.status(400).json({
        message: `status harus salah satu dari: ${VALID_STATUS.join(", ")}.`,
      });
    }

    if (tipe !== undefined && !VALID_TIPE.includes(tipe)) {
      return res.status(400).json({
        message: `tipe harus salah satu dari: ${VALID_TIPE.join(", ")}.`,
      });
    }

    await pesanan.update({
      nama_pelanggan:
        nama_pelanggan !== undefined ? String(nama_pelanggan).trim() : pesanan.nama_pelanggan,
      meja: meja !== undefined ? (meja ? String(meja).trim() : null) : pesanan.meja,
      tipe: tipe !== undefined ? tipe : pesanan.tipe,
      status: status !== undefined ? status : pesanan.status,
      catatan: catatan !== undefined ? (catatan ? String(catatan).trim() : null) : pesanan.catatan,
    });

    const result = await Pesanan.findByPk(pesanan.id, {
      include: PESANAN_INCLUDE,
    });

    return res.status(200).json({
      message: "Pesanan berhasil diperbarui.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const pesanan = await Pesanan.findByPk(req.params.id);

    if (!pesanan) {
      return res.status(404).json({
        message: "Pesanan tidak ditemukan.",
      });
    }

    if (req.user.role === "pelanggan") {
      if (pesanan.user_id !== req.user.id) {
        return res.status(403).json({
          message: "Anda tidak memiliki izin menghapus pesanan pengguna lain.",
        });
      }
      if (pesanan.status !== "baru") {
        return res.status(403).json({
          message: "Pesanan yang sudah diproses tidak dapat dibatalkan.",
        });
      }
    }

    await PesananItem.destroy({ where: { pesanan_id: pesanan.id } });
    await pesanan.destroy();

    return res.status(200).json({
      message: "Pesanan berhasil dihapus.",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAll,
  ringkasan,
  getById,
  create,
  update,
  remove,
};
