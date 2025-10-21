const Quantity = require('../../models/Quantity');
const Sample = require('../../models/Sample');

exports.syncSampleToQuantity = async (req, res) => {
  const quantityId = req.params.id;

  try {
    const quantity = await Quantity.findById(quantityId).populate('samples');
    if (!quantity) return res.status(404).json({ error: 'Quantity not found' });

    const samples = quantity.samples;
    if (!samples || samples.length === 0) {
      return res.status(400).json({ error: 'No samples linked to this quantity' });
    }

    const updates = [];

    for (const sample of samples) {
      const needsSync =
        sample.status !== quantity.status ||
        sample.locationStatus !== quantity.locationStatus;

      if (needsSync) {
        sample.status = quantity.status;
        sample.locationStatus = quantity.locationStatus;
        sample.syncWithQuantity = true;

        sample.history = sample.history || [];
        sample.history.push({
          action: 'Synced with Quantity',
          performedBy: req.user?.username || 'system',
          notes: `Sample synced to status '${quantity.status}' and location '${quantity.locationStatus}'`,
          timestamp: new Date()
        });

        await sample.save();
        updates.push(sample);
      }
    }

    quantity.history.push({
      status: 'sampleSync',
      note: `Synced ${updates.length} sample(s) to match quantity status '${quantity.status}' and location '${quantity.locationStatus}'`,
      timestamp: new Date(),
      updatedBy: req.user?.username || 'system'
    });

    await quantity.save();
    res.json({ quantity, syncedSamples: updates });
  } catch (err) {
    console.error(`❌ Sync error:`, err.message);
    res.status(500).json({ error: 'Failed to sync samples to quantity' });
  }
};