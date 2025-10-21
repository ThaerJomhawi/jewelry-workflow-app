const express = require('express');
const router = express.Router();
const { login } = require('../controllers/authController');

// 🧠 Middleware: Log every request to this router
router.use((req, res, next) => {
  console.log(`📥 [AUTH] ${req.method} ${req.originalUrl}`);
  next();
});

// 🔐 Login route
// POST /api/login
// Payload: { username, password }
router.post('/login', login);

module.exports = router;