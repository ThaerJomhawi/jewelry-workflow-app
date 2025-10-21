const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');
const { validateSamplesForQuantity } = require('../../controllers/quantity');

// ✅ Create a new sample for a quantity
exports.createSample = async (req, res) => {
  try {
    const {
      quantity: quantityId,
      dateKey,
      sampleWeight,
      isSplit = false,
      parentSample,
      splitReason
    } = req.body;

    console.log('📥 Incoming sample creation request:', req.body);

    if (!quantityId || !dateKey || !sampleWeight) {
      console.warn('⚠️ Missing required fields');
      return res.status(400).json({
        error: 'Missing required fields: quantity, dateKey, or sampleWeight'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    const safeDateKey = dateKey.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(safeDateKey)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      console.warn(`❌ Quantity not found for ID: ${quantityId}`);
      return res.status(404).json({ error: 'Associated quantity not found' });
    }

    const existingSamples = await Sample.find({ quantity: quantityId }).sort({ createdAt: 1 });

    let sampleNo;

    if (existingSamples.length === 0) {
      sampleNo = quantity.secretNo;
    } else {
      if (existingSamples.length === 1 && existingSamples[0].sampleNo === quantity.secretNo) {
        existingSamples[0].sampleNo = `${quantity.secretNo}A`;
        await existingSamples[0].save();
        console.log(`🔁 First sample renamed to ${existingSamples[0].sampleNo}`);
      }

      const nextChar = String.fromCharCode(65 + existingSamples.length); // A = 65
      sampleNo = `${quantity.secretNo}${nextChar}`;
    }

    const sample = new Sample({
  ...req.body,
  sampleNo,
  sampleKarat: quantity.karat,
  dateKey: safeDateKey,
  sampleWeight: parseFloat(sampleWeight),
  locationStatus: 'atSampling',
  status: 'pending', // ✅ Explicitly enforce valid status
  isSplit,
  parentSample,
  splitReason,
  history: [
    {
      action: isSplit ? 'Created from split' : 'Created',
      performedBy: req.user?.username || 'system',
      notes: isSplit
        ? `Split from sample ${parentSample} — reason: ${splitReason || 'unspecified'}`
        : `New sample ${sampleNo} created`
    }
  ]
});


    await sample.save();
    console.log(`✅ Sample ${sampleNo} saved`);

    quantity.samples.push(sample._id);
    quantity.history = quantity.history || [];

    if (existingSamples.length === 0 && quantity.status === 'received') {
      quantity.status = 'beingSampled';
      quantity.history.push({
        status: 'beingSampled',
        timestamp: new Date(),
        updatedBy: req.user?.username || 'system',
        note: `Sampling started with sample ${sampleNo}`
      });
    }

    if (existingSamples.length > 0 && quantity.status === 'sampled') {
      quantity.status = 'beingSampled';
      quantity.history.push({
        status: 'beingSampled',
        timestamp: new Date(),
        updatedBy: req.user?.username || 'system',
        note: `New sample ${sampleNo} added after quantity was marked as sampled`
      });
    }

    await quantity.save();
    console.log(`📁 Quantity ${quantity.secretNo} updated and saved`);

    await validateSamplesForQuantity(quantity._id);

    res.status(201).json(sample);
  } catch (err) {
    console.error('❌ Error creating sample:', err.message);
    res.status(400).json({ error: 'Failed to create sample' });
  }
};

// ✅ Resample logic — updates sample status and location
exports.resampleQuantity = async (req, res) => {
  try {
    const sampleId = req.params.id;

    const sample = await Sample.findById(sampleId);
    if (!sample) {
      return res.status(404).json({ error: 'Sample not found' });
    }

    sample.status = 'beingSampled';
    sample.locationStatus = 'atSampling';

    sample.history.push({
      action: 'Resample triggered',
      performedBy: req.user?.username || 'system',
      notes: `Sample ${sample.sampleNo} marked for resampling`
    });

    await sample.save();

    res.json({
      message: `Sample ${sample.sampleNo} marked for resampling`,
      sample
    });
  } catch (err) {
    console.error(`❌ Error resampling sample ${req.params.id}:`, err.message);
    res.status(500).json({ error: 'Failed to resample sample' });
  }
};