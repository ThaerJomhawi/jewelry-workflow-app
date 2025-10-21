// backend/controllers/sample/index.js

module.exports = {
  // 🧪 Sample creation & resampling
  createSample: require('./createSample').createSample,
  resampleQuantity: require('./createSample').resampleQuantity,
  splitSample: require('./splitSample').splitSample,
  createImportedSample: require('./createImportedSample').createImportedSample,

  // 📦 Retrieval
  getSamplesByDate: require('./getSamples').getSamplesByDate,
  getSamplesByQuantity: require('./getSamples').getSamplesByQuantity,
  getSampleById: require('./getSamples').getSampleById,
  getSampleHistory: require('./getSampleHistory').getSampleHistory,

  // Optional alias for full retrieval (no date filter)
  getAllSamples: require('./getSamples').getSamplesByDate,

  // 🔄 Updates
  updateSampleStatus: require('./updateSampleStatus').updateSampleStatus,
  updateSampleDetails: require('./updateSampleDetails').updateSampleDetails,
  updateSampleLocation: require('./updateSampleLocation').updateSampleLocation,
  updateAnalysisFields: require('./updateAnalysisFields'), // ✅ Direct function export
  submitMeltedWeight: require('./submitMeltedWeight').submitMeltedWeight,
  returnSampleToSampling: require('./returnSampleToSampling').returnSampleToSampling,

  // 🗑️ Deletion
  deleteSample: require('./deleteSample').deleteSample
};