const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');

exports.submitMeltedWeight = async (req, res) => {
  const { meltedWeight } = req.body;
  const sampleId = req.params.id;
  const performedBy = req.user?.username || 'system';

  try {
    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    const parsedWeight = parseFloat(meltedWeight);
    if (isNaN(parsedWeight) || parsedWeight <= 0) {
      return res.status(400).json({ error: 'Invalid melted weight' });
    }

    const sample = await Sample.findById(sampleId);
    if (!sample) {
      console.warn(`⚠️ Sample not found for ID: ${sampleId}`);
      return res.status(404).json({ error: 'Sample not found' });
    }

    if (sample.meltedWeight != null) {
      return res.status(400).json({ error: 'Melted weight already submitted for this sample' });
    }

    const quantity = await Quantity.findById(sample.quantity);
    if (!quantity) {
      console.warn(`⚠️ Quantity not found for sample ${sampleId}`);
      return res.status(404).json({ error: 'Quantity not found' });
    }

    const originalWeight = parseFloat(sample.sampleWeight);
    const epsilon = 0.001;
    let remainderSample = null;

    sample.history = sample.history || [];
    quantity.history = quantity.history || [];

    // ✅ Case 1: Fully melted
    if (Math.abs(parsedWeight - originalWeight) < epsilon) {
      sample.meltedWeight = parsedWeight;
      sample.locationStatus = 'returnedToReceiving';
      sample.history.push({
        action: 'Melted (full)',
        performedBy,
        timestamp: new Date(),
        notes: `Melted weight recorded: ${parsedWeight}g`
      });
      await sample.save();
    }

    // ✅ Case 2: Partial melt → split sample
    else if (parsedWeight < originalWeight) {
      const remainderWeight = parseFloat((originalWeight - parsedWeight).toFixed(3));
      const baseNo = sample.sampleNo || `S-${sample._id.toString().slice(-4)}`;
      const meltedNo = baseNo.includes('-') ? baseNo : `${baseNo}-1`;
      const remainderNo = baseNo.includes('-') ? `${baseNo}-split` : `${baseNo}-2`;

      sample.sampleNo = meltedNo;
      sample.sampleWeight = parsedWeight;
      sample.meltedWeight = parsedWeight;
      sample.locationStatus = 'returnedToReceiving';
      sample.isSplit = true;
      sample.splitReason = 'Partial melt';
      sample.history.push({
        action: 'Melted (partial)',
        performedBy,
        timestamp: new Date(),
        notes: `Split from original ${originalWeight}g → ${parsedWeight}g melted`
      });
      await sample.save();

      remainderSample = new Sample({
        sampleNo: remainderNo,
        sampleWeight: remainderWeight,
        meltedWeight: null,
        meltingRequired: false,
        status: 'analyzed',
        locationStatus: 'returnedToSamples',
        sampleType: sample.sampleType,
        sampleKarat: sample.sampleKarat,
        technique: sample.technique,
        result: sample.result,
        quantity: sample.quantity,
        parentSample: sample._id,
        isSplit: true,
        splitReason: 'Partial melt remainder',
        dateKey: sample.dateKey,
        history: [
          {
            action: 'Created from split',
            performedBy,
            timestamp: new Date(),
            notes: `Remainder of ${originalWeight}g after ${parsedWeight}g melt`
          }
        ]
      });

      await remainderSample.save();
    }

    // ❌ Case 3: Melted weight exceeds original
    else {
      return res.status(400).json({ error: 'Melted weight exceeds original sample weight' });
    }

    // ✅ Recalculate total melted weight for quantity
    const totalMelted = await Sample.aggregate([
      { $match: { quantity: quantity._id, meltedWeight: { $exists: true } } },
      { $group: { _id: null, total: { $sum: "$meltedWeight" } } }
    ]);

    const totalDeducted = parseFloat(totalMelted[0]?.total?.toFixed(3)) || 0;
    quantity.weightAfterMelting = parseFloat((quantity.quantityWeight - totalDeducted).toFixed(3));

    quantity.history.push({
      status: 'analyzed',
      timestamp: new Date(),
      updatedBy: performedBy,
      note: `Melted weight submitted for sample ${sample.sampleNo}: ${parsedWeight}g. Total deducted: ${totalDeducted}g`
    });

    await quantity.save();

    console.log(`✅ Melted weight updated. Quantity ${quantity.secretNo} now has ${quantity.weightAfterMelting}g after melting.`);

    res.json({ sample, remainderSample, quantity });
  } catch (err) {
    console.error(`❌ Error submitting melted weight for sample ${sampleId}:`, err.message);
    res.status(500).json({ error: 'Failed to submit melted weight' });
  }
};