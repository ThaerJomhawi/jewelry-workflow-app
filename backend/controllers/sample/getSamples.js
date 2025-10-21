const mongoose = require('mongoose');
const Sample = require('../../models/Sample');

// 🔧 Normalize sample numbers (e.g. 2A-1 → 2A)
const getBaseSampleNo = (sampleNo) =>
  typeof sampleNo === 'string' && sampleNo.length > 0
    ? sampleNo.split('-')[0]
    : 'unknown';

// ✅ Get samples by date or return all if no date provided
exports.getSamplesByDate = async (req, res) => {
  try {
    const rawDate = req.query.date;
    let samples;

    if (rawDate) {
      const dateKey = rawDate.trim();

      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
      }

      console.log(`📅 Requested dateKey: "${dateKey}"`);

      samples = await Sample.find({ dateKey })
        .sort({ createdAt: 1 })
        .populate({
          path: 'quantity',
          select: 'secretNo karat locationStatus status'
        })
        .populate({
          path: 'parentSample',
          select: 'sampleNo sampleWeight meltedWeight'
        });

      if (!samples || samples.length === 0) {
        console.warn(`⚠️ No samples found for exact dateKey: "${dateKey}"`);
        console.log('🔍 Retrying with regex fallback...');

        samples = await Sample.find({ dateKey: { $regex: `^${dateKey}` } })
          .sort({ createdAt: 1 })
          .populate({
            path: 'quantity',
            select: 'secretNo karat locationStatus status'
          })
          .populate({
            path: 'parentSample',
            select: 'sampleNo sampleWeight meltedWeight'
          });

        console.log(`✅ Fallback query returned ${samples.length} samples`);
      } else {
        console.log(`✅ Found ${samples.length} samples for dateKey: "${dateKey}"`);
      }
    } else {
      console.log('📦 No date provided — returning all samples');
      samples = await Sample.find({})
        .sort({ createdAt: 1 })
        .populate({
          path: 'quantity',
          select: 'secretNo karat locationStatus status'
        })
        .populate({
          path: 'parentSample',
          select: 'sampleNo sampleWeight meltedWeight'
        });

      console.log(`✅ Found ${samples.length} total samples`);
    }

    // 🔍 Log each sample for traceability
    samples.forEach(s => {
      console.log(`🧪 Sample: ${s.sampleNo || '—'} (${s._id})`);
    });

    // ✅ Defensive filtering and counting
    const validSamples = samples.filter(s => s.sampleNo && s._id);
    const uniqueSampleNos = new Set(validSamples.map(s => getBaseSampleNo(s.sampleNo)));
    const sampleCount = uniqueSampleNos.size;

    res.json({ samples, sampleCount });
  } catch (err) {
    console.error('❌ Error fetching samples:', err.message);
    res.status(500).json({ error: 'Failed to fetch samples' });
  }
};

// ✅ Get samples by quantity ID
exports.getSamplesByQuantity = async (req, res) => {
  try {
    const quantityId = req.params.quantityId;

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    console.log(`📦 Fetching samples for quantity: ${quantityId}`);

    const samples = await Sample.find({ quantity: quantityId })
      .sort({ createdAt: 1 })
      .populate({
        path: 'quantity',
        select: 'secretNo karat locationStatus status'
      })
      .populate({
        path: 'parentSample',
        select: 'sampleNo sampleWeight meltedWeight'
      });

    const validSamples = samples.filter(s => s.sampleNo && s._id);
    const uniqueSampleNos = new Set(validSamples.map(s => getBaseSampleNo(s.sampleNo)));
    const sampleCount = uniqueSampleNos.size;

    res.json({ samples, sampleCount });
  } catch (err) {
    console.error('❌ Error fetching samples by quantity:', err.message);
    res.status(500).json({ error: 'Failed to fetch samples' });
  }
};

// ✅ Get sample by ID
exports.getSampleById = async (req, res) => {
  try {
    const sampleId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(sampleId)) {
      return res.status(400).json({ error: 'Invalid sample ID format' });
    }

    console.log(`🔍 Fetching sample by ID: ${sampleId}`);

    const sample = await Sample.findById(sampleId)
      .populate({
        path: 'quantity',
        select: 'secretNo karat locationStatus status'
      })
      .populate({
        path: 'parentSample',
        select: 'sampleNo sampleWeight meltedWeight'
      });

    if (!sample) {
      return res.status(404).json({ error: 'Sample not found' });
    }

    res.json(sample);
  } catch (err) {
    console.error('❌ Error fetching sample by ID:', err.message);
    res.status(500).json({ error: 'Failed to fetch sample' });
  }
};