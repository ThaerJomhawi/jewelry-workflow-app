const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const updateAnalysisFieldsLogic = require('./updateAnalysisFieldsLogic'); // ✅ Correct import

// ✅ Full analysis update with response and audit logging
const updateAnalysisFields = async (req, res) => {
  try {
    const sampleId = req.params.id;
    const performedBy = req.user?.username || 'analyst';

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    // ✅ Perform update logic via shared function
    const sample = await updateAnalysisFieldsLogic(req); // ✅ Fixed reference
    if (!sample) {
      console.warn(`⚠️ Sample not found or update failed for ID: ${sampleId}`);
      return res.status(404).json({ error: 'Sample not found or update failed' });
    }

    sample.history = sample.history || [];

    // ✅ Track updated fields
    const updatedFields = Object.entries(req.body)
      .filter(([key, value]) => value !== undefined && value !== null)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ');

    sample.history.push({
      action: 'Analysis updated',
      performedBy,
      timestamp: new Date(),
      notes: `Fields updated → ${updatedFields}`
    });

    await sample.save();

    console.log(`🧪 Analysis fields updated for sample ${sample.sampleNo} by ${performedBy}`);
    res.json(sample);
  } catch (err) {
    console.error(`❌ Error updating analysis fields for sample ${req.params.id}:`, err.message);
    res.status(500).json({ error: 'Failed to update analysis fields' });
  }
};

module.exports = updateAnalysisFields;