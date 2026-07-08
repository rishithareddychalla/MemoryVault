/* backend/models/Achievement.js */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Achievement = sequelize.define('Achievement', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true // e.g. 'first-capsule', 'collector', etc.
  }
}, {
  timestamps: true,
  createdAt: 'unlockedAt',
  updatedAt: false
});

module.exports = Achievement;
