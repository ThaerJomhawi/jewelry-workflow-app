const Sample = require('../../models/Sample');
const axios = require('axios');

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

const getNextSecretNoForDate = async (dateKey) => {
  const res = await axios.get(`${API_BASE}/api/quantities/next-secret-no?dateKey=${dateKey}`);
  return res.data.nextSecretNo;
};

exports.createImportedSample = async (req, res) => {
  try {
    const {
      sampleWeight,
      sampleType,
      sampleKarat,
      clientNo,
      clientName,
      remarks,
      dateKey
    } = req.body;

    if (!dateKey) {
      return res.status(400).json({ error: 'Missing dateKey' });
    }

    const secretNo = await getNextSecretNoForDate(dateKey);

    const sample = new Sample({
  sampleWeight,
  sampleType,
  sampleKarat,
  clientNo,
  clientName,
  remarks,
  dateKey,
  secretNo,
  sampleNo: secretNo, // ✅ assign sampleNo using the same value
  isImported: true,
  status: 'pending',
  locationStatus: 'atReceiving',
  history: [{
    action: 'Imported Sample Created',
    timestamp: new Date(),
    performedBy: req.user?.username || 'system',
    notes: `Sample created from Receiving with unified secretNo ${secretNo}`
  }]
});


    await sample.save();
    res.status(201).json(sample);
  } catch (err) {
    console.error('❌ Error creating imported sample:', err.message);
    res.status(500).json({ error: 'Failed to create imported sample' });
  }
};