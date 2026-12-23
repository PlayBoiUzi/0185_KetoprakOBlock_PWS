const bcrypt = require("bcrypt");
const db = require("../models");

async function seedInitialData() {
  const userCount = await db.User.count();
  if (userCount === 0) {
    const pemilikPass = await bcrypt.hash(
      process.env.SEED_PEMILIK_PASSWORD || "pemilik123",
      10
    );
    const pelayanPass = await bcrypt.hash(
      process.env.SEED_PELAYAN_PASSWORD || "pelayan123",
      10
    );
    const pelangganPass = await bcrypt.hash(
      process.env.SEED_PELANGGAN_PASSWORD || "pelanggan123",
      10
    );

    await db.User.bulkCreate([
      {
        nama: "Pemilik Ketoprak O-Block",
        email: "pemilik@ketoprakoblock.com",
        password: pemilikPass,
        role: "pemilik",
        aktif: true,
      },
      {
        nama: "Pelayan Utama",
        email: "pelayan@ketoprakoblock.com",
        password: pelayanPass,
        role: "pelayan",
        aktif: true,
      },
      {
        nama: "Rafi Pelanggan",
        email: "pelanggan@ketoprakoblock.com",
        password: pelangganPass,
        role: "pelanggan",
        aktif: true,
      },
    ]);
    console.log("Seed akun awal (pemilik, pelayan, pelanggan) berhasil.");
  }

  const kategoriCount = await db.Kategori.count();
  if (kategoriCount === 0) {
    const [makanan, minuman, paket] = await db.Kategori.bulkCreate([
      {
        nama: "Makanan",
        deskripsi: "Aneka menu ketoprak khas Ketoprak O-Block dengan bumbu kacang segar.",
      },
      {
        nama: "Minuman",
        deskripsi: "Minuman segar pendamping ketoprak.",
      },
      {
        nama: "Paket Hemat",
        deskripsi: "Paket kombinasi ketoprak dan minuman lebih hemat.",
      },
    ]);

    const toppings = await db.Topping.bulkCreate([
      { nama: "Telur Dadar", harga_tambahan: 4000, tersedia: true },
      { nama: "Telur Rebus", harga_tambahan: 4000, tersedia: true },
      { nama: "Kerupuk Ekstra", harga_tambahan: 2000, tersedia: true },
      { nama: "Bawang Goreng Ekstra", harga_tambahan: 2000, tersedia: true },
    ]);

    const produkList = await db.Produk.bulkCreate([
      {
        nama: "Ketoprak Original O-Block",
        harga: 15000,
        deskripsi: "Ketupat, tahu goreng, bihun, tauge, bumbu kacang ulek dadakan, dan kerupuk.",
        kustomisasi: true,
        tersedia: true,
        kategori_id: makanan.id,
      },
      {
        nama: "Ketoprak Telur Dadar",
        harga: 19000,
        deskripsi: "Ketoprak original ditambah telur dadar hangat gurih.",
        kustomisasi: true,
        tersedia: true,
        kategori_id: makanan.id,
      },
      {
        nama: "Ketoprak Spesial O-Block",
        harga: 23000,
        deskripsi: "Porsi jumbo lengkap dengan telur dadar, tahu ekstra, dan kerupuk melimpah.",
        kustomisasi: true,
        tersedia: true,
        kategori_id: makanan.id,
      },
      {
        nama: "Es Teh Manis",
        harga: 5000,
        deskripsi: "Teh melati seduh segar dengan gula asli dan es batu.",
        kustomisasi: false,
        tersedia: true,
        kategori_id: minuman.id,
      },
      {
        nama: "Es Jeruk Peras",
        harga: 7000,
        deskripsi: "Jeruk peras segar cocok untuk menetralkan rasa pedas.",
        kustomisasi: false,
        tersedia: true,
        kategori_id: minuman.id,
      },
      {
        nama: "Paket O-Block Kenyang",
        harga: 22000,
        deskripsi: "Ketoprak Telur Dadar + Es Teh Manis.",
        kustomisasi: true,
        tersedia: true,
        kategori_id: paket.id,
      },
    ]);

    // Hubungkan menu makanan & paket dengan topping (Many-to-Many)
    for (const produk of produkList) {
      if (produk.kustomisasi) {
        await produk.setTopping(toppings);
      }
    }

    console.log("Seed kategori, topping, dan produk Ketoprak O-Block berhasil.");
  }
}

module.exports = seedInitialData;
