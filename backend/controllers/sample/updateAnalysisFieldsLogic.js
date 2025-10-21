const mongoose = require('mongoose');
const Sample = require('../../models/Sample');
const Quantity = require('../../models/Quantity');

const updateAnalysisFieldsLogic = async (req) => {
  const sampleId = req.params.id;
  const { technique, result, analystName } = req.body;
  const performedBy = req.user?.username || 'system';

  if (!mongoose.Types.ObjectId.isValid(sampleId)) {
    throw new Error('Invalid sample ID format');
  }

  console.log(`📥 Incoming analysis request:`, {
    sampleId,
    technique,
    result,
    analystName
  });

  const r = parseFloat(result);
  if (isNaN(r)) {
    console.error(`❌ Invalid result value: ${result}`);
    throw new Error('Invalid result value');
  }

  const sample = await Sample.findById(sampleId);
  if (!sample) {
    console.error(`❌ Sample not found: ${sampleId}`);
    throw new Error('Sample not found');
  }

  console.log(`✅ Sample retrieved: ${sample.sampleNo} → status: ${sample.status}`);

  const quantity = await Quantity.findById(sample.quantity);
  if (!quantity) {
    console.error(`❌ Quantity not found for sample ${sample.sampleNo}`);
    throw new Error('Associated quantity not found');
  }

  console.log(`🔗 Quantity retrieved: ${quantity.secretNo}`);

  const karatThresholds = {
    '24': 997, '22': 914, '21': 873, '18': 748,
    '14': 581, '10': 414, '9': 373
  };

  const karat = sample.sampleKarat?.toString().trim() || quantity.karat?.toString().trim();
  const threshold = karatThresholds[karat];
  const isFailed = threshold === undefined || r < threshold;

  console.log(`🧪 Evaluating result: ${r} against threshold for ${karat}K → ${threshold}`);
  console.log(`📊 Failure evaluation: isFailed=${isFailed}, currentStatus=${sample.status}, location=${sample.locationStatus}`);

  // ✅ Update sample fields
  sample.technique = technique || sample.technique;
  sample.result = r;
  sample.analystName = analystName || sample.analystName;
  sample.isFailed = isFailed;
  sample.failureReason = isFailed ? `Result ${r} below threshold ${threshold}` : undefined;

  // ✅ Status logic: only update if sample is pending
  if (sample.status === 'pending') {
    sample.status = isFailed ? 'awaitingReceivingAction' : 'analyzed';
    console.log(`🔄 Sample ${sample.sampleNo} → status set to ${sample.status}`);
  } else {
    console.log(`⚠️ Sample ${sample.sampleNo} skipped status update — current status is ${sample.status}`);
  }

  sample.history = sample.history || [];
  sample.history.push({
    status: sample.status,
    timestamp: new Date(),
    updatedBy: performedBy,
    note: `Analysis completed: result=${r}, threshold=${threshold ?? 'unknown'}, technique=${technique}, analyst=${analystName}`
  });

  await sample.save();
  console.log(`💾 Sample saved: ${sample.sampleNo} → status=${sample.status}, isFailed=${sample.isFailed}`);

  quantity.history = quantity.history || [];

  if (isFailed) {
    quantity.hasFailedSamples = true;

    quantity.history.push({
      status: 'sampleFailed',
      timestamp: new Date(),
      updatedBy: performedBy,
      note: `Sample ${sample.sampleNo} failed: result=${r}, threshold=${threshold ?? 'unknown'}`
    });

    const eligibleForReceivingAction =
      ['returnedToSamples', 'atSampling'].includes(sample.locationStatus?.toLowerCase());

    if (eligibleForReceivingAction) {
      quantity.status = 'awaitingReceivingAction';
      quantity.history.push({
        status: 'awaitingReceivingAction',
        timestamp: new Date(),
        updatedBy: performedBy,
        note: `Sample ${sample.sampleNo} failed and is at ${sample.locationStatus}. Quantity flagged for receiving action.`
      });

      console.log(`📍 Quantity ${quantity.secretNo} updated to awaitingReceivingAction`);
    }

    await quantity.save();
    console.log(`❌ Sample ${sample.sampleNo} failed. Quantity ${quantity.secretNo} flagged with hasFailedSamples.`);
  } else {
    quantity.history.push({
      status: 'analyzed',
      timestamp: new Date(),
      updatedBy: performedBy,
      note: `Sample ${sample.sampleNo} passed: result=${r}, threshold=${threshold ?? 'unknown'}`
    });

    await quantity.save();
    console.log(`✅ Sample ${sample.sampleNo} passed analysis. Location remains atLab until confirmed.`);
  }

  return sample;
};

module.exports = updateAnalysisFieldsLogic;