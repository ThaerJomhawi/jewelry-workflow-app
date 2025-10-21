const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');
const Sample = require('../../models/Sample');

const karatThresholds = {
  '24': 997,
  '22': 914,
  '21': 873,
  '18': 748,
  '14': 581,
  '10': 414,
  '9': 373
};

// ✅ Validate samples for a quantity and flag if any fail
exports.validateSamplesForQuantity = async (quantityId) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      console.warn(`⚠️ Invalid quantity ID: ${quantityId}`);
      return;
    }

    const [quantity, samples] = await Promise.all([
      Quantity.findById(quantityId),
      Sample.find({ quantity: quantityId })
    ]);

    if (!quantity) {
      console.warn(`⚠️ Quantity not found: ${quantityId}`);
      return;
    }

    if (samples.length === 0) {
      console.log(`ℹ️ No samples found for quantity ${quantity.secretNo}`);
      return;
    }

    const evaluated = samples.filter(s =>
      s.status === 'analyzed' || s.status === 'failed'
    );

    if (evaluated.length === 0) {
      console.log(`ℹ️ No evaluated samples for quantity ${quantity.secretNo}`);
      return;
    }

    const failed = evaluated.filter(s => {
      const r = parseFloat(s.result);
      const karat = s.sampleKarat?.toString().trim() || quantity.karat?.toString().trim();
      const threshold = karatThresholds[karat];

      console.log(`🔍 Sample ${s.sampleNo || s._id}: result=${r}, karat=${karat}, threshold=${threshold}`);

      return isNaN(r) || (threshold !== undefined && r < threshold);
    });

    if (failed.length > 0 && !quantity.hasFailedSamples) {
      quantity.hasFailedSamples = true;
      quantity.history = quantity.history || [];
      quantity.history.push({
        status: 'sampleFailed',
        timestamp: new Date(),
        updatedBy: 'system',
        note: `Failed samples: ${failed.map(s => s.sampleNo).join(', ')}`
      });

      await quantity.save();
      console.log(`❗ Quantity ${quantity.secretNo} marked as having failed samples`);
    } else if (failed.length > 0) {
      console.log(`⚠️ Quantity ${quantity.secretNo} already flagged for failed samples`);
    } else {
      console.log(`✅ All evaluated samples passed for quantity ${quantity.secretNo}`);
    }
  } catch (err) {
    console.error('❌ Error validating samples for quantity:', err.message);
  }
};