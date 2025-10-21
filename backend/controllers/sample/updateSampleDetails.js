const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');

// ✅ Update sample details with audit logging and optional status/location sync
exports.updateSampleDetails = async (req, res) => {
  try {
    const sampleId = req.params.id;
    const updates = req.body;
    const performedBy = req.user?.username || 'system';

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    const sample = await Sample.findById(sampleId);
    if (!sample) {
      return res.status(404).json({ error: 'Sample not found' });
    }

    const originalValues = {};
    const changedFields = [];

    // ✅ Sync status and location from quantity if syncWithQuantity is true
    if (updates.syncWithQuantity === true && sample.quantity) {
      const quantity = await Quantity.findById(sample.quantity);
      if (quantity) {
        if (sample.status !== quantity.status) {
          originalValues.status = sample.status;
          sample.status = quantity.status;
          changedFields.push(`status: '${originalValues.status}' → '${quantity.status}'`);
        }
        if (sample.locationStatus !== quantity.locationStatus) {
          originalValues.locationStatus = sample.locationStatus;
          sample.locationStatus = quantity.locationStatus;
          changedFields.push(`locationStatus: '${originalValues.locationStatus}' → '${quantity.locationStatus}'`);
        }
      }
    }

    // ✅ Sync status if locationStatus is 'withQuantity'
    if (updates.locationStatus === 'withQuantity' && sample.quantity) {
      const quantity = await Quantity.findById(sample.quantity);
      if (quantity?.status && sample.status !== quantity.status) {
        originalValues.status = sample.status;
        sample.status = quantity.status;
        changedFields.push(`status: '${originalValues.status}' → '${quantity.status}'`);
      }
    }

    // ✅ Apply other updates
    for (const key of Object.keys(updates)) {
      if (['_id', 'quantity'].includes(key)) continue; // protect critical fields
      const newValue = updates[key];
      const currentValue = sample[key];

      if (newValue !== undefined && newValue !== currentValue) {
        originalValues[key] = currentValue;
        sample[key] = newValue;
        changedFields.push(`${key}: '${currentValue}' → '${newValue}'`);
      }
    }

    // ✅ Log audit trail
    sample.history = sample.history || [];
    sample.history.push({
      action: 'Details updated',
      performedBy,
      timestamp: new Date(),
      notes: changedFields.length > 0
        ? `Fields changed → ${changedFields.join(', ')}`
        : 'No changes applied'
    });

    await sample.save();

    console.log(`✏️ Sample ${sample.sampleNo || sample._id} updated by ${performedBy}`);
    res.json(sample);
  } catch (err) {
    console.error(`❌ Error updating sample ${req.params.id}:`, err.message);
    res.status(500).json({ error: 'Failed to update sample' });
  }
};