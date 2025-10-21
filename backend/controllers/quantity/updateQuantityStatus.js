const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');
const Sample = require('../../models/Sample');

exports.updateQuantityStatus = async (req, res) => {
  try {
    const quantityId = req.params.id;
    const { status, locationStatus } = req.body;
    const timestamp = new Date();
    const updatedBy = req.user?.username || 'system';

    console.log(`📥 Incoming status update for quantity ${quantityId}:`, { status, locationStatus });

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      return res.status(404).json({ error: 'Quantity not found' });
    }

    quantity.history = quantity.history || [];
    let changesMade = false;
    const updates = [];

    let trimmedStatus = status?.trim();
    let trimmedLocation = locationStatus?.trim();

    if (trimmedStatus && quantity.status !== trimmedStatus) {
      quantity.status = trimmedStatus;
      updates.push(`status → '${trimmedStatus}'`);
      changesMade = true;
    }

    if (trimmedLocation && quantity.locationStatus !== trimmedLocation) {
      quantity.locationStatus = trimmedLocation;
      updates.push(`location → '${trimmedLocation}'`);
      changesMade = true;
    }

    if (changesMade) {
      quantity.history.push({
        status: trimmedStatus || 'locationChanged',
        timestamp,
        updatedBy,
        note: `Updated: ${updates.join(', ')}`
      });

      await quantity.save();
      console.log(`✅ Quantity ${quantity.secretNo} updated: ${updates.join(', ')}`);

      // ✅ Sync samples with syncWithQuantity: true
      const samplesToSync = await Sample.find({ quantity: quantityId, syncWithQuantity: true });
      let syncCount = 0;

      for (const sample of samplesToSync) {
        let sampleChanged = false;

        console.log(`🔍 Checking sample ${sample.sampleNo || sample._id}`);
        console.log(`   Sample status: ${sample.status}, Quantity status: ${quantity.status}`);
        console.log(`   Sample location: ${sample.locationStatus}, Quantity location: ${quantity.locationStatus}`);

        if (trimmedStatus && sample.status !== trimmedStatus) {
          const prevStatus = sample.status;
          sample.status = trimmedStatus;
          sample.history = sample.history || [];
          sample.history.push({
            status: 'statusSynced',
            timestamp,
            updatedBy,
            note: `Sample status synced from '${prevStatus}' to '${trimmedStatus}' based on quantity`
          });
          sampleChanged = true;
        }

        if (trimmedLocation && sample.locationStatus !== trimmedLocation) {
          const prevLocation = sample.locationStatus;
          sample.locationStatus = trimmedLocation;
          sample.history.push({
            status: 'locationSynced',
            timestamp,
            updatedBy,
            note: `Sample location synced from '${prevLocation}' to '${trimmedLocation}' based on quantity`
          });
          sampleChanged = true;
        }

        if (sampleChanged) {
          await sample.save();
          syncCount++;
          console.log(`✅ Sample ${sample.sampleNo || sample._id} synced`);
        } else {
          console.log(`⏭️ Sample ${sample.sampleNo || sample._id} already in sync`);
        }
      }

      console.log(`🔁 Sync loop completed. ${syncCount} samples updated.`);

      if (syncCount > 0) {
        quantity.history.push({
          status: 'sampleSync',
          timestamp,
          updatedBy,
          note: `Synced ${syncCount} samples with quantity status and location`
        });
        await quantity.save();
      }

      // ✅ Sync samples with locationStatus === 'withQuantity'
      if (trimmedStatus) {
        const withQuantitySamples = await Sample.find({
          quantity: quantityId,
          locationStatus: 'withQuantity'
        });

        let syncedCount = 0;

        for (const sample of withQuantitySamples) {
          if (sample.status !== trimmedStatus) {
            const previousStatus = sample.status;
            sample.status = trimmedStatus;
            sample.history = sample.history || [];
            sample.history.push({
              status: 'statusSynced',
              timestamp,
              updatedBy,
              note: `Sample status synced from '${previousStatus}' to '${trimmedStatus}' based on quantity`
            });
            await sample.save();
            syncedCount++;
            console.log(`🔄 Sample ${sample.sampleNo || sample._id} synced to '${trimmedStatus}'`);
          } else {
            console.log(`⏭️ Sample ${sample.sampleNo || sample._id} already matches quantity status`);
          }
        }

        if (syncedCount > 0) {
          quantity.history.push({
            status: 'sampleStatusSync',
            timestamp,
            updatedBy,
            note: `Synced ${syncedCount} samples with locationStatus 'withQuantity' to status '${trimmedStatus}'`
          });
          await quantity.save();
        }
      }

      return res.json(quantity);
    } else {
      console.log(`⚠️ No changes applied to quantity ${quantity.secretNo}`);
      return res.status(200).json({
        message: 'No changes applied. Status and location are already up to date.',
        quantity
      });
    }
  } catch (err) {
    console.error(`❌ Error updating quantity ${req.params.id}:`, err.message);
    res.status(500).json({ error: 'Failed to update quantity status' });
  }
};