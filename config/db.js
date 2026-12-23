const db = require("../models");
const seedInitialData = require("./seed");

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log("Database PostgreSQL connected successfully.");

    await db.sequelize.sync({ alter: true });
    console.log("Database tables synchronized.");

    await seedInitialData();
  } catch (err) {
    console.error("Database connection failed:", err.message);
    throw err;
  }
}

module.exports = connectDatabase;
