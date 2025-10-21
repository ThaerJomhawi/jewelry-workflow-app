const Quantity = require('../../models/Quantity');

// ✅ Get sample summary by date
exports.getSampleSummaryByDate = async (req, res) => {
  try {
    const rawDate = req.params.date;
    const dateKey = rawDate?.trim();

    if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({ error: 'Invalid or missing date format. Use YYYY-MM-DD.' });
    }

    const quantities = await Quantity.find({ dateKey })
      .populate('samples')
      .sort({ createdAt: 1 });

    const summary = quantities.map(q => {
      const sampleCount = q.samples.length;
      const results = q.samples
        .map(s => typeof s.result === 'number' ? s.result : parseFloat(s.result))
        .filter(r => !isNaN(r));

      const melted = q.samples.some(s => s.meltingRequired === true);

      return {
        secretNo: q.secretNo,
        karat: q.karat,
        sampleCount,
        results,
        status: q.status,
        locationStatus: q.locationStatus,
        melted
      };
    });

    res.json(summary);
  } catch (err) {
    console.error('❌ Error generating sample summary:', err.message);
    res.status(500).json({ error: 'Failed to generate sample summary' });
  }
};