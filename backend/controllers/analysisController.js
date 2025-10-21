const mongoose = require('mongoose');
const Sample = require('../models/Sample');
const updateAnalysisFieldsLogic = require('./sample/updateAnalysisFieldsLogic');

// ✅ Analyze a sample using modular logic
exports.analyzeSample = async (req, res) => {
  try {
    const sampleId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    const updatedSample = await updateAnalysisFieldsLogic(req);
    res.status(200).json(updatedSample);
  } catch (err) {
    console.error(`❌ Error updating analysis fields for sample ${req.params.id}:`, err.message);
    res.status(500).json({ error: 'Internal server error during analysis' });
  }
};

// ✅ Get analysis result for a sample
exports.getAnalysisResult = async (req, res) => {
  try {
    const sampleId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    const sample = await Sample.findById(sampleId);
    if (!sample) {
      return res.status(404).json({ error: 'Sample not found' });
    }

    res.json(sample);
  } catch (err) {
    console.error('❌ Error fetching analysis result:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
};