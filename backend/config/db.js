/* backend/config/db.js */

const { Sequelize } = require('sequelize');
require('dotenv').config();

// Choose SQLite locally, switch to PostgreSQL in Render/Production
const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false // Required for free Render Postgres DB connections
        }
      },
      logging: false
    })
  : new Sequelize({
      dialect: 'sqlite',
      storage: './database.sqlite',
      logging: false
    });

async function connectDB() {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully.');
    
    // Automatically sync models to database tables (migration-free database setup!)
    await sequelize.sync({ alter: true });
    console.log('Database models synchronized.');
  } catch (err) {
    console.error('Database connection failed:', err);
    process.exit(1);
  }
}

module.exports = {
  sequelize,
  connectDB
};
