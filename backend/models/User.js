const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  passwordHash: {
    type: String,
    required: true
    // ❌ Do not auto-hash here — hash externally before saving
  },
  role: {
    type: String,
    enum: ['receiving', 'samples', 'analyst', 'stamp'],
    required: true
  }
});

// ✅ Verify password during login
userSchema.methods.verifyPassword = function (password) {
  return bcrypt.compare(password, this.passwordHash);
};

// ❌ REMOVE auto-hash logic — passwordHash should already be hashed
// If you want to support plain-text passwords during creation, use a virtual field instead

module.exports = mongoose.model('User', userSchema);