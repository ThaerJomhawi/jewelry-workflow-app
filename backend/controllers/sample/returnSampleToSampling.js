const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');

// ✅ Return sample to sampling after lab analysis
exports.returnSampleToSampling = async (req, res) => {
  try {
    const sampleId = req.params.id;
    const performedBy = req.user?.username || 'samplingOfficer';

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    const sample = await Sample.findById(sampleId);
    if (!sample) {
      return res.status(404).json({ error: 'Sample not found' });
    }

    const currentLocation = sample.locationStatus?.toLowerCase();
    const currentStatus = sample.status?.toLowerCase();

    // ✅ Already returned — no need to update
    if (currentLocation === 'returnedtosamples') {
      const quantity = await Quantity.findById(sample.quantity);
      console.log(`ℹ️ Sample ${sample.sampleNo} already marked as returned to sampling`);
      return res.status(200).json({
        message: 'Sample is already marked as returned to sampling',
        sample,
        quantity
      });
    }

    // ✅ Eligible for return
    if (currentLocation === 'atlab' && currentStatus === 'analyzed') {
      sample.locationStatus = 'returnedToSamples';
      sample.history = sample.history || [];
      sample.history.push({
        status: 'locationChanged',
        timestamp: new Date(),
        updatedBy: performedBy,
        note: `Sample returned to sampling after lab analysis${sample.isSplit ? ' (split child)' : ''}`
      });

      await sample.save();
      console.log(`✅ Sample ${sample.sampleNo} marked as returned to sampling`);

      // ✅ Re-evaluate quantity status
      const quantity = await Quantity.findById(sample.quantity).populate('samples');
      let quantityUpdated = false;

      if (quantity) {
        const allAnalyzed = quantity.samples.length > 0 &&
          quantity.samples.every(s => s.status?.toLowerCase() === 'analyzed');

        const allConfirmedAtSampling = quantity.samples.every(s =>
          s.status?.toLowerCase() === 'analyzed' &&
          ['returnedtosamples', 'atsampling'].includes(s.locationStatus?.toLowerCase())
        );

        if (allAnalyzed && allConfirmedAtSampling && quantity.status !== 'analyzed') {
          quantity.status = 'analyzed';
          quantity.history = quantity.history || [];
          quantity.history.push({
            status: 'analyzed',
            timestamp: new Date(),
            updatedBy: performedBy,
            note: `All samples analyzed and returned to sampling — quantity marked as analyzed`
          });

          await quantity.save();
          quantityUpdated = true;
          console.log(`📦 Quantity ${quantity.secretNo} status updated to analyzed`);
        }
      }

      return res.json({
        message: 'Sample successfully returned to sampling',
        sample,
        quantity: quantityUpdated ? quantity : undefined
      });
    }

    // ❌ Not eligible
    console.warn(`⚠️ Sample ${sample.sampleNo} not eligible for return: status=${sample.status}, location=${sample.locationStatus}`);
    return res.status(400).json({
      error: 'Sample is not eligible for return. Must be analyzed and located at Lab.'
    });
  } catch (err) {
    console.error(`❌ Error returning sample ${req.params.id}:`, err.message);
    res.status(500).json({ error: 'Failed to return sample to sampling' });
  }
};