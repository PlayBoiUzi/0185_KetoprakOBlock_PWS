module.exports = (sequelize, DataTypes) => {
  const Pesanan = sequelize.define(
    "Pesanan",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      kode: {
        type: DataTypes.STRING(20),
        allowNull: true,
        unique: true,
      },
      nama_pelanggan: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      meja: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      tipe: {
        type: DataTypes.ENUM("makan_di_tempat", "bungkus"),
        allowNull: false,
        defaultValue: "makan_di_tempat",
      },
      total: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: DataTypes.ENUM("baru", "diproses", "siap", "selesai"),
        allowNull: false,
        defaultValue: "baru",
      },
      catatan: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "pesanan",
      timestamps: true,
    }
  );

  Pesanan.associate = (models) => {
    Pesanan.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "user",
    });
    Pesanan.hasMany(models.PesananItem, {
      foreignKey: "pesanan_id",
      as: "items",
      onDelete: "CASCADE",
    });
  };

  return Pesanan;
};
