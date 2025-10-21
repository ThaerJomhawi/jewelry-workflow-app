const express = require('express');
const router = express.Router();

// ✅ Modular handlers from controllers/quantity/
const {
  getQuantities,
  getQuantityById,
  createQuantity,
  updateQuantityStatus,
  updateQuantityLocation,
  applyReceivingAction,
  handleFailedSampleAction,
  getSampleSummaryByDate,
  updateQuantityDetails,
  getNextSecretNo,
  markQuantityReadyForStamp,
  updateStampedBy,
  syncSampleToQuantity // ✅ NEW: Sync sample to quantity
} = require('../controllers/quantity');

// 📊 Status dashboard metrics
const { getStatusCounts } = require('../controllers/statusController');

// 🧠 Middleware: Log every request to this router
router.use((req, res, next) => {
  console.log(`📥 [QUANTITY] ${req.method} ${req.originalUrl}`);
  next();
});

// ✅ Health check route
router.get('/health', (req, res) => res.send('✅ Quantity API is running'));

// ✅ Dashboard & summary routes
router.get('/summary/:date', getSampleSummaryByDate);        // Sample summary per quantity
router.get('/status-counts/:date', getStatusCounts);         // Status dashboard metrics

// ✅ Quantity CRUD & workflow routes
router.post('/', createQuantity);                            // Create new quantity
router.get('/', getQuantities);                              // Get all quantities by date
router.get('/next-secret-no', getNextSecretNo);              // Get next available secretNo
router.get('/:id', getQuantityById);                         // Get single quantity by ID
router.put('/:id/location', updateQuantityLocation);         // Update physical location
router.put('/:id/status', updateQuantityStatus);             // Update workflow status
router.put('/:id/edit', updateQuantityDetails);              // Edit quantity details
router.put('/:id/fail-action', handleFailedSampleAction);    // Handle boiling/breaking/retest
router.put('/:id/mark-ready', markQuantityReadyForStamp);    // Manually mark as ready for stamping
router.put('/:id/update-stamped-by', updateStampedBy);       // Update stampedBy field
router.put('/:id/receiving-action', applyReceivingAction);   // Apply receiving action
router.put('/:id/sync-sample', syncSampleToQuantity);        // ✅ Sync sample to quantity

module.exports = router;