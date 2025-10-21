const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');

// ✅ Update sample location with optional status sync and quantity triggers
exports.updateSampleLocation = async (req, res) => {
  try {
    const { locationStatus } = req.body;
    const sampleId = req.params.id;
    const performedBy = req.user?.username || 'system';

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    if (!locationStatus || typeof locationStatus !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid locationStatus' });
    }

    const normalizedLocation = locationStatus.trim();

    const allowedLocations = [
      'atSampling',
      'atLab',
      'returnedToSamples',
      'sentToReceiving',
      'withQuantity',
      'returnedToReceiving',
      'atReceiving'
    ];

    if (!allowedLocations.includes(normalizedLocation)) {
      return res.status(400).json({ error: `Invalid locationStatus '${normalizedLocation}'` });
    }

    const sample = await Sample.findById(sampleId);
    if (!sample) {
      console.warn(`⚠️ Sample not found for ID: ${sampleId}`);
      return res.status(404).json({ error: 'Sample not found' });
    }

    if (sample.locationStatus === normalizedLocation) {
      return res.status(200).json({
        message: `Sample is already at '${normalizedLocation}'`,
        sample
      });
    }

    const previousLocation = sample.locationStatus;
    sample.locationStatus = normalizedLocation;
    sample.history = sample.history || [];
    sample.history.push({
      status: 'locationChanged',
      timestamp: new Date(),
      updatedBy: performedBy,
      note: `Location changed from '${previousLocation}' to '${normalizedLocation}'${sample.isSplit ? ' (split sample)' : ''}`
    });

    // ✅ Sync sample status and location from quantity if moved to 'withQuantity' and syncWithQuantity is true
    if (normalizedLocation === 'withQuantity' && sample.syncWithQuantity && sample.quantity) {
      const quantity = await Quantity.findById(sample.quantity);
      if (quantity) {
        if (sample.status !== quantity.status) {
          const previousStatus = sample.status;
          sample.status = quantity.status;
          sample.history.push({
            status: 'statusSynced',
            timestamp: new Date(),
            updatedBy: performedBy,
            note: `Sample status synced from '${previousStatus}' to '${quantity.status}' based on quantity`
          });
          console.log(`🔄 Sample ${sample.sampleNo} status synced to '${quantity.status}'`);
        }

        if (sample.locationStatus !== quantity.locationStatus) {
          const previousLoc = sample.locationStatus;
          sample.locationStatus = quantity.locationStatus;
          sample.history.push({
            status: 'locationSynced',
            timestamp: new Date(),
            updatedBy: performedBy,
            note: `Sample location synced from '${previousLoc}' to '${quantity.locationStatus}' based on quantity`
          });
          console.log(`🔄 Sample ${sample.sampleNo} location synced to '${quantity.locationStatus}'`);
        }
      }
    }

    await sample.save();
    console.log(`✅ Sample ${sample.sampleNo || sample._id} location updated to '${normalizedLocation}' by ${performedBy}`);

    // ✅ Trigger quantity update if sample failed and returned to sampling
    if (
      sample.status === 'awaitingReceivingAction' &&
      normalizedLocation === 'returnedToSamples'
    ) {
      const quantity = await Quantity.findById(sample.quantity);
      if (quantity) {
        quantity.history = quantity.history || [];

        if (quantity.status !== 'awaitingReceivingAction') {
          quantity.status = 'awaitingReceivingAction';
          quantity.history.push({
            status: 'awaitingReceivingAction',
            timestamp: new Date(),
            updatedBy: performedBy,
            note: `Sample ${sample.sampleNo} triggered receiving action. Quantity updated.`
          });

          await quantity.save();
          console.log(`📍 Quantity ${quantity.secretNo} updated to 'awaitingReceivingAction'`);
        }
      }
    }

    res.json({
      message: `Location updated to '${normalizedLocation}'`,
      sample
    });
  } catch (err) {
    console.error(`❌ Error updating sample location for ID ${req.params.id}:`, err.message);
    res.status(500).json({ error: 'Failed to update sample location' });
  }
};