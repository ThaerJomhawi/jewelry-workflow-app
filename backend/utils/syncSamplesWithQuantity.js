// utils/syncSamplesWithQuantity.js
const Sample = require('../models/Sample');

/**
 * Syncs all samples linked to a quantity where syncWithQuantity is true.
 * Updates locationStatus and status to match the quantity.
 * Logs history entries for each change.
 *
 * @param {Object} quantity - The quantity document
 * @param {String} performedBy - Username or 'system'
 * @returns {Number} syncedCount - Number of samples updated
 */
const syncSamplesWithQuantity = async (quantity, performedBy = 'system') => {
  if (!quantity || !quantity._id) return 0;

  const samples = await Sample.find({
    quantity: quantity._id,
    syncWithQuantity: true
  });

  let syncedCount = 0;

  for (const sample of samples) {
    let changed = false;

    // Sync locationStatus
    if (sample.locationStatus !== quantity.locationStatus) {
      const prevLocation = sample.locationStatus;
      sample.locationStatus = quantity.locationStatus;
      sample.history = sample.history || [];
      sample.history.push({
        status: 'locationSynced',
        timestamp: new Date(),
        updatedBy: performedBy,
        note: `Location synced from '${prevLocation}' to '${quantity.locationStatus}' based on quantity`
      });
      changed = true;
    }

    // Sync status
    if (sample.status !== quantity.status) {
      const prevStatus = sample.status;
      sample.status = quantity.status;
      sample.history = sample.history || [];
      sample.history.push({
        status: 'statusSynced',
        timestamp: new Date(),
        updatedBy: performedBy,
        note: `Status synced from '${prevStatus}' to '${quantity.status}' based on quantity`
      });
      changed = true;
    }

    if (changed) {
      await sample.save();
      syncedCount++;
    }
  }

  return syncedCount;
};

module.exports = syncSamplesWithQuantity;