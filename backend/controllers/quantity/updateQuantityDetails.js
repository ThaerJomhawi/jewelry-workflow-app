const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');
const Sample = require('../../models/Sample');

// ✅ Update quantity details and conditionally sync locationStatus and status to samples
exports.updateQuantityDetails = async (req, res) => {
  try {
    const quantityId = req.params.id;
    const updates = req.body;
    const timestamp = new Date();
    const updatedBy = req.user?.username || 'system';

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      console.warn(`⚠️ Quantity not found for edit: ${quantityId}`);
      return res.status(404).json({ error: 'Quantity not found' });
    }

    quantity.history = quantity.history || [];
    let changesMade = false;
    const changeNotes = [];

    // ✅ Apply updates to quantity fields
    for (const key of Object.keys(updates)) {
      const newValue = updates[key];
      if (typeof newValue === 'string' && quantity[key] !== newValue.trim()) {
        quantity[key] = newValue.trim();
        changesMade = true;
        changeNotes.push(`${key} → '${newValue.trim()}'`);
      }
    }

    // ✅ Sync samples if locationStatus or status changed
    const syncableStages = ['atStamping', 'deliveredToClient'];
    const locationChanged = updates.locationStatus && typeof updates.locationStatus === 'string';
    const statusChanged = updates.status && typeof updates.status === 'string';

    if (locationChanged || statusChanged) {
      const normalizedLocation = updates.locationStatus?.trim();
      const normalizedStatus = updates.status?.trim();

      const samples = await Sample.find({ quantity: quantityId, syncWithQuantity: true });
      let syncedCount = 0;

      for (const sample of samples) {
        let changed = false;

        console.log(`🔍 Evaluating sample ${sample.sampleNo || sample._id}`);
        console.log(`   Current status: ${sample.status}, quantity status: ${quantity.status}`);
        console.log(`   Current location: ${sample.locationStatus}, quantity location: ${quantity.locationStatus}`);

        if (locationChanged && syncableStages.includes(normalizedLocation) && sample.locationStatus !== normalizedLocation) {
          sample.locationStatus = normalizedLocation;
          sample.history = sample.history || [];
          sample.history.push({
            status: 'locationSynced',
            timestamp,
            updatedBy,
            note: `Location synced to '${normalizedLocation}' from quantity`
          });
          changed = true;
        }

        if (statusChanged && sample.status !== normalizedStatus) {
          sample.status = normalizedStatus;
          sample.history = sample.history || [];
          sample.history.push({
            status: 'statusSynced',
            timestamp,
            updatedBy,
            note: `Status synced to '${normalizedStatus}' from quantity`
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
          updatedBy,
          note: `Synced ${syncedCount} samples to status '${normalizedStatus}' and location '${normalizedLocation}'`
        });
      }
    }

    // ✅ Log quantity update
    if (changesMade) {
      quantity.history.push({
        status: 'updated',
        timestamp,
        updatedBy,
        note: `Fields updated: ${changeNotes.join(', ')}`
      });
    }

    await quantity.save();
    res.json(quantity);
  } catch (err) {
    console.error('❌ Error updating quantity:', err.message);
    res.status(500).json({ error: 'Failed to update quantity' });
  }
};