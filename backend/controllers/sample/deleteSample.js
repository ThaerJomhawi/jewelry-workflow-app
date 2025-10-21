const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');

// ✅ Delete a sample and update its parent quantity
exports.deleteSample = async (req, res) => {
  try {
    const sampleId = req.params.id;
    const performedBy = req.user?.username || 'system';

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    const sample = await Sample.findByIdAndDelete(sampleId);
    if (!sample) {
      return res.status(404).json({ error: 'Sample not found' });
    }

    const quantity = await Quantity.findById(sample.quantity);
    if (quantity) {
      quantity.samples = quantity.samples.filter(id => id.toString() !== sample._id.toString());
      quantity.history = quantity.history || [];
      quantity.history.push({
        status: 'sampleDeleted',
        timestamp: new Date(),
        updatedBy: performedBy,
        note: `Sample ${sample.sampleNo} deleted${sample.isSplit ? ' (split child)' : ''}`
      });

      await quantity.save();
    } else {
      console.warn(`⚠️ Quantity not found for deleted sample ${sample.sampleNo}`);
    }

    console.log(`🗑️ Sample ${sample.sampleNo} deleted by ${performedBy}`);
    res.json({ message: 'Sample deleted successfully', deletedSample: sample });
  } catch (err) {
    console.error('❌ Error deleting sample:', err.message);
    res.status(500).json({ error: 'Failed to delete sample' });
  }
};