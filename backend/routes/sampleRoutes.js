const express = require('express');
const router = express.Router();

const {
  createSample,
  createImportedSample,
  getSamplesByDate,
  getSamplesByQuantity,
  getSampleById,
  updateSampleStatus,
  updateSampleDetails,
  updateSampleLocation,
  deleteSample,
  submitMeltedWeight,
  returnSampleToSampling,
  splitSample,
  getSampleHistory,
  resampleQuantity
} = require('../controllers/sample');

const updateAnalysisFields = require('../controllers/sample/updateAnalysisFields'); // ✅ Imported as a function

// 🧠 Log every request to this router
router.use((req, res, next) => {
  console.log(`📥 [SAMPLE] ${req.method} ${req.originalUrl}`);
  next();
});

// ✅ Health check
router.get('/health', (req, res) => res.send('✅ Sample API is running'));

// ✅ Create a new sample
router.post('/', createSample);

// ✅ Create an imported sample (no quantity linkage)
router.post('/imported', createImportedSample);

// ✅ Get samples filtered by date
router.get('/', getSamplesByDate);

// ✅ Get all samples linked to a specific quantity
router.get('/quantity/:quantityId', getSamplesByQuantity);

// ✅ Get a single sample by ID
router.get('/:id', getSampleById);

// ✅ Delete a sample by ID
router.delete('/:id', deleteSample);

// ✅ Update sample status
router.put('/:id/status', updateSampleStatus);

// ✅ Update sample location
router.put('/:id/location', updateSampleLocation);

// ✅ Update sample details (used by frontend for Add to Quantity / Send to Receiving)
router.put('/:id/details', updateSampleDetails);

// ✅ Optional legacy edit route (can keep or remove)
router.put('/:id/edit', updateSampleDetails);

// ✅ Update analysis fields
router.put('/:id/analysis-edit', updateAnalysisFields); // ✅ Correctly wired

// ✅ Submit melted weight (triggers split if partial)
router.put('/:id/melted-weight', submitMeltedWeight);

// ✅ Return sample to Sampling
router.put('/:id/return-to-samples', returnSampleToSampling);

// ✅ Explicit split route (optional)
router.post('/:id/split', splitSample);

// ✅ Get sample audit history
router.get('/:id/history', getSampleHistory);

// ✅ Resample logic (if implemented)
router.put('/:id/resample', resampleQuantity);

module.exports = router;