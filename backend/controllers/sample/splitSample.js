const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');

exports.splitSample = async (req, res) => {
  try {
    const parentId = req.params.id;
    const { splitWeight, splitReason } = req.body;
    const performedBy = req.user?.username || 'system';

    if (!mongoose.Types.ObjectId.isValid(parentId)) {
      return res.status(400).json({ error: 'Invalid parent sample ID format' });
    }

    const parsedWeight = parseFloat(splitWeight);
    if (!splitWeight || isNaN(parsedWeight) || parsedWeight <= 0) {
      return res.status(400).json({ error: 'Valid splitWeight is required and must be greater than 0' });
    }

    const parentSample = await Sample.findById(parentId).populate('quantity');
    if (!parentSample) {
      return res.status(404).json({ error: 'Parent sample not found' });
    }

    const quantity = parentSample.quantity;
    if (!quantity) {
      return res.status(404).json({ error: 'Associated quantity not found' });
    }

    // Generate new sampleNo
    const existingSamples = await Sample.find({ quantity: quantity._id }).sort({ createdAt: 1 });
    const nextChar = String.fromCharCode(65 + existingSamples.length);
    const newSampleNo = `${quantity.secretNo}${nextChar}`;

    const splitSample = new Sample({
      sampleNo: newSampleNo,
      sampleKarat: parentSample.sampleKarat,
      quantity: quantity._id,
      dateKey: parentSample.dateKey,
      sampleWeight: parsedWeight,
      locationStatus: 'atSampling',
      status: 'pending',
      isSplit: true,
      parentSample: parentSample._id,
      splitReason: splitReason?.trim(),
      history: [
        {
          action: 'Created from split',
          performedBy,
          timestamp: new Date(),
          notes: `Split from sample ${parentSample.sampleNo} — reason: ${splitReason || 'unspecified'}`
        }
      ]
    });

    await splitSample.save();

    quantity.samples.push(splitSample._id);
    quantity.history = quantity.history || [];
    quantity.history.push({
      status: 'splitSampleCreated',
      timestamp: new Date(),
      updatedBy: performedBy,
      note: `Split sample ${newSampleNo} created from ${parentSample.sampleNo}`
    });
    await quantity.save();

    parentSample.history = parentSample.history || [];
    parentSample.history.push({
      action: 'Split',
      performedBy,
      timestamp: new Date(),
      notes: `Split created: ${newSampleNo} with weight ${parsedWeight}`
    });
    await parentSample.save();

    console.log(`🧬 Split sample ${newSampleNo} created from ${parentSample.sampleNo}`);
    res.status(201).json(splitSample);
  } catch (err) {
    console.error('❌ Error splitting sample:', err.message);
    res.status(500).json({ error: 'Failed to split sample' });
  }
};