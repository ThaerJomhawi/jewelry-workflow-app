const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');
const Sample = require('../../models/Sample');

// ✅ Update stampedBy field and sync status/location to samples
exports.updateStampedBy = async (req, res) => {
  try {
    const quantityId = req.params.id;
    const { stampedBy } = req.body;
    const performedBy = req.user?.username || 'manual';
    const timestamp = new Date();

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    if (!stampedBy || typeof stampedBy !== 'string') {
      return res.status(400).json({ error: 'stampedBy is required and must be a string' });
    }

    const trimmedName = stampedBy.trim();
    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      return res.status(404).json({ error: 'Quantity not found' });
    }

    quantity.stampedBy = trimmedName;
    quantity.history = quantity.history || [];
    quantity.history.push({
      status: 'stamped',
      timestamp,
      updatedBy: performedBy,
      note: `Stamped by ${trimmedName}`
    });

    await quantity.save();
    console.log(`✅ Quantity ${quantity.secretNo} stamped by '${trimmedName}'`);

    // ✅ Sync samples with syncWithQuantity: true
    const samples = await Sample.find({ quantity: quantityId, syncWithQuantity: true });
    let syncedCount = 0;

    for (const sample of samples) {
      let changed = false;

      console.log(`🔍 Evaluating sample ${sample.sampleNo || sample._id}`);
      console.log(`   Sample status: ${sample.status}, Quantity status: ${quantity.status}`);
      console.log(`   Sample location: ${sample.locationStatus}, Quantity location: ${quantity.locationStatus}`);

      if (sample.status !== quantity.status) {
        const prevStatus = sample.status;
        sample.status = quantity.status;
        sample.history = sample.history || [];
        sample.history.push({
          status: 'statusSynced',
          timestamp,
          updatedBy: performedBy,
          note: `Status synced from '${prevStatus}' to '${quantity.status}' based on quantity`
        });
        changed = true;
      }

      if (sample.locationStatus !== quantity.locationStatus) {
        const prevLocation = sample.locationStatus;
        sample.locationStatus = quantity.locationStatus;
        sample.history = sample.history || [];
        sample.history.push({
          status: 'locationSynced',
          timestamp,
          updatedBy: performedBy,
          note: `Location synced from '${prevLocation}' to '${quantity.locationStatus}' based on quantity`
        });
        changed = true;
      }

      if (changed) {
        await sample.save();
        syncedCount++;
        console.log(`✅ Sample ${sample.sampleNo || sample._id} synced`);
      } else {
        console.log(`⏭️ Sample ${sample.sampleNo || sample._id} already in sync`);
      }
    }

    if (syncedCount > 0) {
      quantity.history.push({
        status: 'sampleSync',
        timestamp,
        updatedBy: performedBy,
        note: `Synced ${syncedCount} samples to status '${quantity.status}' and location '${quantity.locationStatus}'`
      });
      await quantity.save();
    }

    res.json({ success: true, quantity });
  } catch (err) {
    console.error('❌ Error updating stampedBy:', err.message);
    res.status(500).json({ error: 'Failed to update stampedBy' });
  }
};