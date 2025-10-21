const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');
const Sample = require('../../models/Sample');

// ✅ Update location status for a quantity and sync samples
exports.updateLocationStatus = async (req, res) => {
  try {
    const quantityId = req.params.id;
    const { locationStatus } = req.body;
    const performedBy = req.user?.username || 'system';

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    if (!locationStatus || typeof locationStatus !== 'string') {
      return res.status(400).json({ error: 'Invalid or missing locationStatus' });
    }

    const normalizedLocation = locationStatus.trim();

    const validLocations = [
      'atReceiving',
      'atSampling',
      'atLab',
      'atStamping',
      'returnedToSamples',
      'returnedToReceiving',
      'deliveredToClient'
    ];

    if (!validLocations.includes(normalizedLocation)) {
      console.warn(`⚠️ Invalid locationStatus: '${normalizedLocation}'`);
      return res.status(400).json({ error: `Invalid locationStatus '${normalizedLocation}'` });
    }

    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      return res.status(404).json({ error: 'Quantity not found' });
    }

    if (quantity.locationStatus === normalizedLocation) {
      console.log(`⚠️ Quantity ${quantity.secretNo} already at '${normalizedLocation}'`);
      return res.status(200).json({
        message: 'LocationStatus is already set to the requested value',
        quantity
      });
    }

    console.log(`🔄 Updating quantity ${quantity.secretNo} location from '${quantity.locationStatus}' to '${normalizedLocation}'`);

    quantity.locationStatus = normalizedLocation;
    quantity.history = quantity.history || [];
    quantity.history.push({
      status: 'locationChanged',
      timestamp: new Date(),
      updatedBy: performedBy,
      note: `Location updated to '${normalizedLocation}'`
    });

    await quantity.save();

    // ✅ Sync samples with syncWithQuantity: true
    const samples = await Sample.find({ quantity: quantityId, syncWithQuantity: true });
    let syncedCount = 0;

    for (const sample of samples) {
      let changed = false;

      console.log(`🔍 Evaluating sample ${sample.sampleNo || sample._id}`);
      console.log(`   Current status: ${sample.status}, quantity status: ${quantity.status}`);
      console.log(`   Current location: ${sample.locationStatus}, quantity location: ${quantity.locationStatus}`);

      if (sample.locationStatus !== normalizedLocation) {
        sample.locationStatus = normalizedLocation;
        sample.history = sample.history || [];
        sample.history.push({
          status: 'locationSynced',
          timestamp: new Date(),
          updatedBy: performedBy,
          note: `Location synced to '${normalizedLocation}' from quantity`
        });
        changed = true;
      }

      if (sample.status !== quantity.status) {
        sample.status = quantity.status;
        sample.history = sample.history || [];
        sample.history.push({
          status: 'statusSynced',
          timestamp: new Date(),
          updatedBy: performedBy,
          note: `Status synced to '${quantity.status}' from quantity`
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
        status: 'sampleLocationSync',
        timestamp: new Date(),
        updatedBy: performedBy,
        note: `Synced ${syncedCount} samples to location '${normalizedLocation}' and status '${quantity.status}'`
      });
      await quantity.save();
    }

    res.json(quantity);
  } catch (err) {
    console.error('❌ Error updating location status:', err.message);
    res.status(500).json({ error: 'Failed to update location status' });
  }
};