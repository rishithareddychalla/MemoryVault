/* backend/models/Activity.js */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Activity = sequelize.define('Activity', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true
  },
  type: {
    type: DataTypes.STRING,
    allowNull: false // 'create', 'unlock', 'archive', 'delete', 'favorite', 'restore', etc.
  },
  capsuleId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  }
}, {
  timestamps: true,
  createdAt: 'timestamp',
  updatedAt: false
});

module.exports = Activity;
