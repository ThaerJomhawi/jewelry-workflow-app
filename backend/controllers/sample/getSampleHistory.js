const mongoose = require('mongoose');
const Sample = require('../../models/Sample');

// ✅ Get sample history by sample ID
exports.getSampleHistory = async (req, res) => {
  try {
    const sampleId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    const sample = await Sample.findById(sampleId);
    if (!sample) {
      return res.status(404).json({ error: 'Sample not found' });
    }

    const history = (sample.history || []).sort((a, b) =>
      new Date(a.timestamp) - new Date(b.timestamp)
    );

    if (history.length === 0) {
      console.log(`ℹ️ No history found for sample ${sample.sampleNo}`);
    }

    res.json(history);
  } catch (err) {
    console.error('❌ Error fetching sample history:', err.message);
    res.status(500).json({ error: 'Failed to fetch sample history' });
  }
};