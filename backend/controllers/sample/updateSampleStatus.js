const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');

// ✅ Update sample status with audit logging and optional quantity sync
exports.updateSampleStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const sampleId = req.params.id;
    const performedBy = req.user?.username || 'system';

    console.log(`📥 Incoming status update request: sampleId=${sampleId}, newStatus='${status}', performedBy='${performedBy}'`);

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    if (!status || typeof status !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid status value' });
    }

    const normalizedStatus = status.trim();

    const allowedStatuses = [
      'pending',
      'analyzed',
      'awaitingReceivingAction',
      'readyForStamp',
      'stamped',
      'failed',
      'retest',
      'delivered'
    ];

    if (!allowedStatuses.includes(normalizedStatus)) {
      return res.status(400).json({ error: `Invalid status '${normalizedStatus}'` });
    }

    const sample = await Sample.findById(sampleId);
    if (!sample) {
      console.error(`❌ Sample not found: ${sampleId}`);
      return res.status(404).json({ error: 'Sample not found' });
    }

    console.log(`✅ Sample retrieved: ${sample.sampleNo || sample._id} → currentStatus='${sample.status}'`);

    // ✅ Sync from quantity if sample is marked as syncWithQuantity
    if (sample.syncWithQuantity && sample.quantity) {
      const quantity = await Quantity.findById(sample.quantity);
      if (quantity) {
        sample.history = sample.history || [];

        if (sample.status !== quantity.status) {
          sample.history.push({
            status: 'statusSynced',
            timestamp: new Date(),
            updatedBy: performedBy,
            note: `Status synced from quantity: '${sample.status}' → '${quantity.status}'`
          });
          sample.status = quantity.status;
        }

        if (sample.locationStatus !== quantity.locationStatus) {
          sample.history.push({
            status: 'locationSynced',
            timestamp: new Date(),
            updatedBy: performedBy,
            note: `Location synced from quantity: '${sample.locationStatus}' → '${quantity.locationStatus}'`
          });
          sample.locationStatus = quantity.locationStatus;
        }

        await sample.save();
        console.log(`🔄 Sample ${sample.sampleNo || sample._id} synced with quantity`);
        return res.json({
          message: 'Sample synced with quantity',
          sample
        });
      }
    }

    if (sample.status === normalizedStatus) {
      console.log(`⚠️ No change needed — sample already marked as '${normalizedStatus}'`);
      return res.status(200).json({
        message: `Sample is already marked as '${normalizedStatus}'`,
        sample
      });
    }

    const previousStatus = sample.status;
    sample.status = normalizedStatus;
    sample.history = sample.history || [];

    sample.history.push({
      status: 'statusChanged',
      timestamp: new Date(),
      updatedBy: performedBy,
      note: `Status changed from '${previousStatus}' to '${normalizedStatus}'${sample.isSplit ? ' (split sample)' : ''}`
    });

    await sample.save();
    console.log(`✅ Sample ${sample.sampleNo || sample._id} status updated to '${normalizedStatus}' by ${performedBy}`);

    // ✅ Optional: trigger quantity update if sample status requires it
    if (normalizedStatus === 'awaitingReceivingAction' && sample.quantity) {
      const quantity = await Quantity.findById(sample.quantity);
      if (quantity && quantity.status !== 'awaitingReceivingAction') {
        quantity.status = 'awaitingReceivingAction';
        quantity.history = quantity.history || [];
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

    res.json({
      message: `Status updated to '${normalizedStatus}'`,
      sample
    });
  } catch (err) {
    console.error(`❌ Error updating sample status for ID ${req.params.id}:`, err.message);
    res.status(500).json({ error: 'Failed to update sample status' });
  }
};