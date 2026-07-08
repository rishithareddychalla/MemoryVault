/* backend/models/Capsule.js */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Capsule = sequelize.define('Capsule', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    defaultValue: ''
  },
  message: {
    type: DataTypes.TEXT,
    defaultValue: ''
  },
  unlockDate: {
    type: DataTypes.STRING,
    allowNull: false
  },
  unlockTime: {
    type: DataTypes.STRING,
    defaultValue: '00:00'
  },
  expirationDate: {
    type: DataTypes.STRING,
    allowNull: true
  },
  category: {
    type: DataTypes.STRING,
    defaultValue: 'other'
  },
  color: {
    type: DataTypes.STRING,
    defaultValue: '#3b82f6'
  },
  icon: {
    type: DataTypes.STRING,
    defaultValue: '📦'
  },
  visibility: {
    type: DataTypes.STRING,
    defaultValue: 'private'
  },
  isFavorite: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  isArchived: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  isDeleted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  tags: {
    type: DataTypes.TEXT,
    defaultValue: '[]',
    get() {
      const value = this.getDataValue('tags');
      return value ? JSON.parse(value) : [];
    },
    set(value) {
      this.setDataValue('tags', JSON.stringify(value || []));
    }
  },
  mood: {
    type: DataTypes.STRING,
    defaultValue: 'peaceful'
  },
  coverImage: {
    type: DataTypes.TEXT, // Holds compressed Base64 string
    allowNull: true
  },
  images: {
    type: DataTypes.TEXT, // Holds JSON stringified array of Base64 strings
    defaultValue: '[]',
    get() {
      const value = this.getDataValue('images');
      return value ? JSON.parse(value) : [];
    },
    set(value) {
      this.setDataValue('images', JSON.stringify(value || []));
    }
  },
  audio: {
    type: DataTypes.TEXT, // Holds Base64 voice memo
    allowNull: true
  },
  file: {
    type: DataTypes.TEXT, // Holds JSON stringified file object { name, type, data, size }
    allowNull: true,
    get() {
      const value = this.getDataValue('file');
      return value ? JSON.parse(value) : null;
    },
    set(value) {
      this.setDataValue('file', value ? JSON.stringify(value) : null);
    }
  },
  location: {
    type: DataTypes.STRING,
    defaultValue: ''
  }
}, {
  timestamps: true,
  updatedAt: 'modifiedAt',
  createdAt: 'createdAt'
});

module.exports = Capsule;
