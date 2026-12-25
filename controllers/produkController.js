const { Op } = require("sequelize");
const db = require("../models");
const { saveUploadedImage } = require("../middleware/uploadMiddleware");

const Produk = db.Produk;
const Kategori = db.Kategori;
const Topping = db.Topping;
const PesananItem = db.PesananItem;

const PRODUK_INCLUDE = [
  {
    model: Kategori,
    as: "kategori",
    attributes: ["id", "nama", "deskripsi"],
  },
  {
    model: Topping,
    as: "topping",
    attributes: ["id", "nama", "harga_tambahan", "tersedia"],
    through: { attributes: [] },
  },
];

async function getAll(req, res, next) {
  try {
    const search = req.query.search || req.query.q;
    const { kategori_id, tersedia } = req.query;
    const where = {};

    if (search && String(search).trim()) {
      const keyword = `%${String(search).trim()}%`;
      where[Op.or] = [
        { nama: { [Op.iLike]: keyword } },
        { deskripsi: { [Op.iLike]: keyword } },
      ];
    }

    if (kategori_id !== undefined && kategori_id !== "") {
      const katId = Number(kategori_id);
      if (!Number.isInteger(katId) || katId <= 0) {
        return res.status(400).json({
          message: "Filter kategori_id harus berupa bilangan bulat positif.",
        });
      }
      where.kategori_id = katId;
    }

    if (tersedia === "true" || tersedia === "false") {
      where.tersedia = tersedia === "true";
    }

    const data = await Produk.findAll({
      where,
      include: PRODUK_INCLUDE,
      order: [["id", "ASC"]],
    });

    return res.status(200).json({
      message: "Berhasil mengambil daftar produk.",
      total: data.length,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const produk = await Produk.findByPk(req.params.id, {
      include: PRODUK_INCLUDE,
    });

    if (!produk) {
      return res.status(404).json({
        message: "Produk tidak ditemukan.",
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil detail produk.",
      data: produk,
    });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const {
      nama,
      harga,
      deskripsi,
      kustomisasi,
      tersedia,
      gambar_url,
      kategori_id,
      topping_ids,
    } = req.body;

    if (!nama || !String(nama).trim() || harga === undefined || !kategori_id) {
      return res.status(400).json({
        message: "nama, harga, dan kategori_id wajib diisi.",
      });
    }

    const hargaNum = Number(harga);
    if (!Number.isInteger(hargaNum) || hargaNum < 0) {
      return res.status(400).json({
        message: "harga harus berupa bilangan bulat >= 0.",
      });
    }

    const kategori = await Kategori.findByPk(kategori_id);
    if (!kategori) {
      return res.status(404).json({
        message: "Kategori tidak ditemukan.",
      });
    }

    const produk = await Produk.create({
      nama: String(nama).trim(),
      harga: hargaNum,
      deskripsi: deskripsi ? String(deskripsi).trim() : null,
      kustomisasi: kustomisasi !== undefined ? Boolean(kustomisasi) : true,
      tersedia: tersedia !== undefined ? Boolean(tersedia) : true,
      gambar_url: gambar_url ? String(gambar_url).trim() : null,
      kategori_id: kategori.id,
    });

    if (Array.isArray(topping_ids) && topping_ids.length > 0) {
      const toppings = await Topping.findAll({
        where: { id: topping_ids },
      });
      await produk.setTopping(toppings);
    }

    const result = await Produk.findByPk(produk.id, {
      include: PRODUK_INCLUDE,
    });

    return res.status(201).json({
      message: "Produk berhasil ditambahkan.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const produk = await Produk.findByPk(req.params.id);

    if (!produk) {
      return res.status(404).json({
        message: "Produk tidak ditemukan.",
      });
    }

    const {
      nama,
      harga,
      deskripsi,
      kustomisasi,
      tersedia,
      gambar_url,
      kategori_id,
      topping_ids,
    } = req.body;

    if (nama !== undefined && !String(nama).trim()) {
      return res.status(400).json({
        message: "Nama produk tidak boleh kosong.",
      });
    }

    let hargaNum = produk.harga;
    if (harga !== undefined) {
      hargaNum = Number(harga);
      if (!Number.isInteger(hargaNum) || hargaNum < 0) {
        return res.status(400).json({
          message: "harga harus berupa bilangan bulat >= 0.",
        });
      }
    }

    let newKategoriId = produk.kategori_id;
    if (kategori_id !== undefined) {
      const kategori = await Kategori.findByPk(kategori_id);
      if (!kategori) {
        return res.status(404).json({
          message: "Kategori tidak ditemukan.",
        });
      }
      newKategoriId = kategori.id;
    }

    await produk.update({
      nama: nama !== undefined ? String(nama).trim() : produk.nama,
      harga: hargaNum,
      deskripsi: deskripsi !== undefined ? (deskripsi ? String(deskripsi).trim() : null) : produk.deskripsi,
      kustomisasi: kustomisasi !== undefined ? Boolean(kustomisasi) : produk.kustomisasi,
      tersedia: tersedia !== undefined ? Boolean(tersedia) : produk.tersedia,
      gambar_url: gambar_url !== undefined ? (gambar_url ? String(gambar_url).trim() : null) : produk.gambar_url,
      kategori_id: newKategoriId,
    });

    if (Array.isArray(topping_ids)) {
      const toppings = await Topping.findAll({
        where: { id: topping_ids },
      });
      await produk.setTopping(toppings);
    }

    const result = await Produk.findByPk(produk.id, {
      include: PRODUK_INCLUDE,
    });

    return res.status(200).json({
      message: "Produk berhasil diperbarui.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const produk = await Produk.findByPk(req.params.id);

    if (!produk) {
      return res.status(404).json({
        message: "Produk tidak ditemukan.",
      });
    }

    const usedInOrders = await PesananItem.count({
      where: { produk_id: produk.id },
    });

    if (usedInOrders > 0) {
      return res.status(409).json({
        message: "Produk tidak dapat dihapus karena sudah tercatat pada riwayat pesanan.",
      });
    }

    await produk.setTopping([]);
    await produk.destroy();

    return res.status(200).json({
      message: "Produk berhasil dihapus.",
    });
  } catch (error) {
    return next(error);
  }
}

async function uploadGambar(req, res, next) {
  try {
    const produk = await Produk.findByPk(req.params.id);

    if (!produk) {
      return res.status(404).json({
        message: "Produk tidak ditemukan.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File gambar (field 'gambar') wajib diunggah.",
      });
    }

    const gambarUrl = await saveUploadedImage(req.file, produk.id);
    await produk.update({ gambar_url: gambarUrl });

    const result = await Produk.findByPk(produk.id, {
      include: PRODUK_INCLUDE,
    });

    return res.status(200).json({
      message: "Gambar produk berhasil diunggah.",
      data: result,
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
  uploadGambar,
};
