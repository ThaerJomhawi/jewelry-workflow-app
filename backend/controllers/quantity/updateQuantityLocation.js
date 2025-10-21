const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');
const syncSamplesWithQuantity = require('../../utils/syncSamplesWithQuantity');

// ✅ Update locationStatus for a quantity and sync samples
exports.updateQuantityLocation = async (req, res) => {
  try {
    const quantityId = req.params.id;
    const { locationStatus } = req.body;
    const performedBy = req.user?.username || 'system';

    console.log('📥 Incoming location update request:', quantityId, locationStatus);

    const validStatuses = [
      'atReceiving',
      'atSampling',
      'atLab',
      'atStamping',
      'returnedToSamples',
      'returnedToReceiving',
      'deliveredToClient'
    ];

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    if (!locationStatus || typeof locationStatus !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid locationStatus' });
    }

    const normalizedLocation = locationStatus.trim();

    if (!validStatuses.includes(normalizedLocation)) {
      console.warn(`⚠️ Invalid locationStatus: '${normalizedLocation}'`);
      return res.status(400).json({ error: 'Invalid locationStatus value' });
    }

    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      console.warn(`⚠️ Quantity not found for ID: ${quantityId}`);
      return res.status(404).json({ error: 'Quantity not found' });
    }

    if (quantity.locationStatus === normalizedLocation) {
      console.log(`⚠️ Quantity ${quantity.secretNo} already at '${normalizedLocation}'`);
      return res.status(200).json({
        message: 'LocationStatus is already set to the requested value',
        quantity
      });
    }

    console.log(`🔄 Updating locationStatus from '${quantity.locationStatus}' to '${normalizedLocation}'`);

    quantity.locationStatus = normalizedLocation;
    quantity.history = quantity.history || [];
    quantity.history.push({
      status: 'locationChanged',
      timestamp: new Date(),
      updatedBy: performedBy,
      note: `Location updated to '${normalizedLocation}'`
    });

    await quantity.save();
    console.log(`✅ Quantity ${quantity.secretNo} updated successfully. New locationStatus: '${quantity.locationStatus}'`);

    // ✅ Sync samples if location is syncable
    const syncableStages = [
      'atStamping',
      'deliveredToClient',
      'atSampling',
      'returnedToSamples',
      'returnedToReceiving',
      'atReceiving'
    ];

    if (syncableStages.includes(normalizedLocation)) {
      const syncedCount = await syncSamplesWithQuantity(quantity, performedBy);

      if (syncedCount > 0) {
        quantity.history.push({
          status: 'sampleLocationSync',
          timestamp: new Date(),
          updatedBy: performedBy,
          note: `Synced ${syncedCount} samples to locationStatus '${normalizedLocation}' and status '${quantity.status}'`
        });
        await quantity.save();
      }
    }

    res.json(quantity);
  } catch (err) {
    console.error('❌ Error updating quantity location:', err.message);
    res.status(500).json({ error: 'Failed to update quantity location' });
  }
};