const express = require('express');
const router = express.Router();
const { stampQuantity } = require('../controllers/stampController');

// 🧠 Middleware: Log every request to this router
router.use((req, res, next) => {
  console.log(`📥 [STAMP] ${req.method} ${req.originalUrl}`);
  next();
});

// ✅ Health check route
router.get('/health', (req, res) => res.send('✅ Stamp API is running'));

// ✅ Stamp a quantity
// PUT /api/stamp/:id/stamp
router.put('/:id/stamp', stampQuantity);

module.exports = router;