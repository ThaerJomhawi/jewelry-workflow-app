// backend/controllers/quantity/index.js
module.exports = {
  // 📦 Core quantity operations
  getQuantities: require('./getQuantities').getQuantities,
  getQuantityById: require('./getQuantityById').getQuantityById,
  createQuantity: require('./createQuantity').createQuantity,

  // 🔄 Workflow updates
  updateQuantityStatus: require('./updateQuantityStatus').updateQuantityStatus,
  updateQuantityLocation: require('./updateQuantityLocation').updateQuantityLocation,
  applyReceivingAction: require('./applyReceivingAction').applyReceivingAction,
  syncSampleToQuantity: require('./syncSampleToQuantity').syncSampleToQuantity, // ✅ NEW

  // 🧪 Sample-related actions
  handleFailedSampleAction: require('./sampleActions').handleFailedSampleAction,

  // 📊 Reporting
  getSampleSummaryByDate: require('./getSampleSummaryByDate').getSampleSummaryByDate,

  // 🛠 Metadata updates
  updateQuantityDetails: require('./updateQuantityDetails').updateQuantityDetails,
  updateStampedBy: require('./updateStampedBy').updateStampedBy,

  // ✅ Manual override
  markQuantityReadyForStamp: require('./markQuantityReadyForStamp').markQuantityReadyForStamp,

  // 🔢 Secret number logic
  getNextSecretNo: require('./getNextSecretNo').getNextSecretNo,

  // 🧠 Validation logic
  validateSamplesForQuantity: require('./validateSamplesForQuantity').validateSamplesForQuantity
};