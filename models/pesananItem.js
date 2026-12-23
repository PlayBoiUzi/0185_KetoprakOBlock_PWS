module.exports = (sequelize, DataTypes) => {
  const PesananItem = sequelize.define(
    "PesananItem",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      pesanan_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      produk_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      qty: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        validate: {
          min: 1,
          max: 50,
        },
      },
      level_pedas: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
          min: 0,
          max: 5,
        },
      },
      tanpa_bawang: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      harga_satuan: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      subtotal: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "pesanan_item",
      timestamps: true,
    }
  );

  PesananItem.associate = (models) => {
    PesananItem.belongsTo(models.Pesanan, {
      foreignKey: "pesanan_id",
      as: "pesanan",
    });
    PesananItem.belongsTo(models.Produk, {
      foreignKey: "produk_id",
      as: "produk",
    });
  };

  return PesananItem;
};
