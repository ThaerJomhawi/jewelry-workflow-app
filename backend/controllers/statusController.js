const Quantity = require('../models/Quantity');
const Sample = require('../models/Sample');

// ✅ Get status counts for a given date
exports.getStatusCounts = async (req, res) => {
  try {
    const rawDate = req.params.date || req.query.date;
    const dateKey = rawDate?.trim();

    if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({ error: 'Valid date in YYYY-MM-DD format is required' });
    }

    console.log(`📅 Fetching status counts for dateKey: ${dateKey}`);

    const quantities = await Quantity.find({ dateKey });
    const totalReceivedQuantities = quantities.filter(q => q.secretNo).length;

    const stamped = quantities.filter(q =>
      q.status?.toLowerCase() === 'stamped'
    ).length;

    const hasFailedSamples = quantities.filter(q =>
      q.hasFailedSamples ||
      q.status?.toLowerCase() === 'awaitingreceivingaction' ||
      ['boilingscheduled', 'broken', 'retestrequested'].includes(q.status?.toLowerCase())
    ).length;

    const awaitingReceivingAction = quantities.filter(q =>
      q.status?.toLowerCase() === 'awaitingreceivingaction'
    ).length;

    const totalSamples = await Sample.countDocuments({ dateKey });
    const analyzed = await Sample.countDocuments({ dateKey, status: 'analyzed' });

    if (quantities.length === 0 && totalSamples === 0) {
      console.warn(`ℹ️ No data found for date: ${dateKey}`);
    }

    const counts = {
      date: dateKey,
      totalReceivedQuantities,
      totalSamples,
      analyzed,
      hasFailedSamples,
      stamped,
      awaitingReceivingAction
    };

    console.log(`📊 Status summary for ${dateKey}:`, counts);
    res.json(counts);
  } catch (err) {
    console.error(`❌ Error in getStatusCounts for date ${req.params.date || req.query.date}:`, err.message);
    res.status(500).json({ error: 'Failed to fetch status counts' });
  }
};