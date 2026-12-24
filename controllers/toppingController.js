const { Op } = require("sequelize");
const db = require("../models");

const Topping = db.Topping;
const Produk = db.Produk;

async function getAll(req, res, next) {
  try {
    const search = req.query.search || req.query.q;
    const { tersedia } = req.query;
    const where = {};

    if (search && String(search).trim()) {
      where.nama = { [Op.iLike]: `%${String(search).trim()}%` };
    }

    if (tersedia === "true" || tersedia === "false") {
      where.tersedia = tersedia === "true";
    }

    const data = await Topping.findAll({
      where,
      include: [
        {
          model: Produk,
          as: "produk",
          attributes: ["id", "nama", "harga"],
          through: { attributes: [] },
        },
      ],
      order: [["id", "ASC"]],
    });

    return res.status(200).json({
      message: "Berhasil mengambil daftar topping.",
      total: data.length,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const topping = await Topping.findByPk(req.params.id, {
      include: [
        {
          model: Produk,
          as: "produk",
          attributes: ["id", "nama", "harga"],
          through: { attributes: [] },
        },
      ],
    });

    if (!topping) {
      return res.status(404).json({
        message: "Topping tidak ditemukan.",
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil detail topping.",
      data: topping,
    });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const { nama, harga_tambahan, tersedia } = req.body;

    if (!nama || !String(nama).trim()) {
      return res.status(400).json({
        message: "Nama topping wajib diisi.",
      });
    }

    const hargaNum = harga_tambahan !== undefined ? Number(harga_tambahan) : 0;
    if (!Number.isInteger(hargaNum) || hargaNum < 0) {
      return res.status(400).json({
        message: "harga_tambahan harus berupa bilangan bulat >= 0.",
      });
    }

    const topping = await Topping.create({
      nama: String(nama).trim(),
      harga_tambahan: hargaNum,
      tersedia: tersedia !== undefined ? Boolean(tersedia) : true,
    });

    return res.status(201).json({
      message: "Topping berhasil ditambahkan.",
      data: topping,
    });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const topping = await Topping.findByPk(req.params.id);

    if (!topping) {
      return res.status(404).json({
        message: "Topping tidak ditemukan.",
      });
    }

    const { nama, harga_tambahan, tersedia } = req.body;

    if (nama !== undefined && !String(nama).trim()) {
      return res.status(400).json({
        message: "Nama topping tidak boleh kosong.",
      });
    }

    let hargaNum = topping.harga_tambahan;
    if (harga_tambahan !== undefined) {
      hargaNum = Number(harga_tambahan);
      if (!Number.isInteger(hargaNum) || hargaNum < 0) {
        return res.status(400).json({
          message: "harga_tambahan harus berupa bilangan bulat >= 0.",
        });
      }
    }

    await topping.update({
      nama: nama !== undefined ? String(nama).trim() : topping.nama,
      harga_tambahan: hargaNum,
      tersedia: tersedia !== undefined ? Boolean(tersedia) : topping.tersedia,
    });

    return res.status(200).json({
      message: "Topping berhasil diperbarui.",
      data: topping,
    });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const topping = await Topping.findByPk(req.params.id);

    if (!topping) {
      return res.status(404).json({
        message: "Topping tidak ditemukan.",
      });
    }

    await topping.setProduk([]);
    await topping.destroy();

    return res.status(200).json({
      message: "Topping berhasil dihapus.",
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
