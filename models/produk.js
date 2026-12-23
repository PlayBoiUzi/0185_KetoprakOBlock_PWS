module.exports = (sequelize, DataTypes) => {
  const Produk = sequelize.define(
    "Produk",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      nama: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      harga: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: 0,
        },
      },
      deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      kustomisasi: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      tersedia: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      gambar_url: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      kategori_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "produk",
      timestamps: true,
    }
  );

  Produk.associate = (models) => {
    Produk.belongsTo(models.Kategori, {
      foreignKey: "kategori_id",
      as: "kategori",
    });
    Produk.belongsToMany(models.Topping, {
      through: "produk_topping",
      foreignKey: "produk_id",
      otherKey: "topping_id",
      as: "topping",
    });
    Produk.hasMany(models.PesananItem, {
      foreignKey: "produk_id",
      as: "pesanan_items",
    });
  };

  return Produk;
};
