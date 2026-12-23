module.exports = (sequelize, DataTypes) => {
  const Topping = sequelize.define(
    "Topping",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      nama: {
        type: DataTypes.STRING(80),
        allowNull: false,
        unique: true,
      },
      harga_tambahan: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
          min: 0,
        },
      },
      tersedia: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "topping",
      timestamps: true,
    }
  );

  Topping.associate = (models) => {
    Topping.belongsToMany(models.Produk, {
      through: "produk_topping",
      foreignKey: "topping_id",
      otherKey: "produk_id",
      as: "produk",
    });
  };

  return Topping;
};
