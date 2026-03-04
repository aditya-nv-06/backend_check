const sequelize = require('../config/sequelize');
const User = require('./User.model');

// Initialize models
const models = {
  User,
  sequelize
};

// Set up associations here if needed
// Example: User.hasMany(Order);

module.exports = models;
