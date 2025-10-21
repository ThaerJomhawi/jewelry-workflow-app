const express = require('express');
const router = express.Router();

const {
  analyzeSample,
  getAnalysisResult
} = require('../controllers/analysisController');

// 🧠 Middleware: Log every request to this router
router.use((req, res, next) => {
  console.log(`📥 [ANALYSIS] ${req.method} ${req.originalUrl}`);
  next();
});

// ✅ Validate route handlers before registering
if (typeof analyzeSample !== 'function') {
  throw new TypeError("❌ 'analyzeSample' must be a function");
}
if (typeof getAnalysisResult !== 'function') {
  throw new TypeError("❌ 'getAnalysisResult' must be a function");
}

// 🔍 Submit analysis for a sample
// PUT /api/analysis/:id/analyze
router.put('/:id/analyze', analyzeSample);

// 📄 Retrieve analysis result for a sample
// GET /api/analysis/:id
router.get('/:id', getAnalysisResult);

module.exports = router;