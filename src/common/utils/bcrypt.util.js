const bcrypt = require('bcryptjs');
const config = require('../../config');

/**
 * Hash a plain text password
 */
const hashPassword = async (password) => {
  return bcrypt.hash(password, config.security.bcryptRounds);
};

/**
 * Compare a plain text password with a hash
 */
const comparePassword = async (password, hash) => {
  return bcrypt.compare(password, hash);
};

module.exports = { hashPassword, comparePassword };
