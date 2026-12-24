const { Op } = require("sequelize");
const db = require("../models");

const Kategori = db.Kategori;
const Produk = db.Produk;

async function getAll(req, res, next) {
  try {
    const search = req.query.search || req.query.q;
    const where = {};

    if (search && String(search).trim()) {
      const keyword = `%${String(search).trim()}%`;
      where[Op.or] = [
        { nama: { [Op.iLike]: keyword } },
        { deskripsi: { [Op.iLike]: keyword } },
      ];
    }

    const data = await Kategori.findAll({
      where,
      include: [
        {
          model: Produk,
          as: "produk",
          attributes: ["id", "nama", "harga", "tersedia"],
        },
      ],
      order: [["id", "ASC"]],
    });

    return res.status(200).json({
      message: "Berhasil mengambil daftar kategori.",
      total: data.length,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const kategori = await Kategori.findByPk(req.params.id, {
      include: [
        {
          model: Produk,
          as: "produk",
          attributes: ["id", "nama", "harga", "deskripsi", "tersedia", "gambar_url"],
        },
      ],
    });

    if (!kategori) {
      return res.status(404).json({
        message: "Kategori tidak ditemukan.",
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil detail kategori.",
      data: kategori,
    });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const { nama, deskripsi } = req.body;

    if (!nama || !String(nama).trim()) {
      return res.status(400).json({
        message: "Nama kategori wajib diisi.",
      });
    }

    const kategori = await Kategori.create({
      nama: String(nama).trim(),
      deskripsi: deskripsi ? String(deskripsi).trim() : null,
    });

    return res.status(201).json({
      message: "Kategori berhasil ditambahkan.",
      data: kategori,
    });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const kategori = await Kategori.findByPk(req.params.id);

    if (!kategori) {
      return res.status(404).json({
        message: "Kategori tidak ditemukan.",
      });
    }

    const { nama, deskripsi } = req.body;
    if (nama !== undefined && !String(nama).trim()) {
      return res.status(400).json({
        message: "Nama kategori tidak boleh kosong.",
      });
    }

    await kategori.update({
      nama: nama !== undefined ? String(nama).trim() : kategori.nama,
      deskripsi: deskripsi !== undefined ? (deskripsi ? String(deskripsi).trim() : null) : kategori.deskripsi,
    });

    return res.status(200).json({
      message: "Kategori berhasil diperbarui.",
      data: kategori,
    });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const kategori = await Kategori.findByPk(req.params.id);

    if (!kategori) {
      return res.status(404).json({
        message: "Kategori tidak ditemukan.",
      });
    }

    const relatedProduk = await Produk.count({ where: { kategori_id: kategori.id } });
    if (relatedProduk > 0) {
      return res.status(409).json({
        message: "Kategori tidak dapat dihapus karena masih memiliki produk terkait.",
      });
    }

    await kategori.destroy();

    return res.status(200).json({
      message: "Kategori berhasil dihapus.",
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
