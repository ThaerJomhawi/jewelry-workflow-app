const Quantity = require('../../models/Quantity');

// ✅ Get all quantities for a given date
exports.getQuantities = async (req, res) => {
  try {
    const rawDate = req.query.date || new Date().toISOString().slice(0, 10);
    const dateKey = rawDate.trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const quantities = await Quantity.find({ dateKey })
      .populate('samples')
      .sort({ createdAt: 1 });

    console.log(`📦 Retrieved ${quantities.length} quantities for ${dateKey}`);

    res.json(quantities);
  } catch (err) {
    console.error('❌ Error fetching quantities:', err.message);
    res.status(500).json({ error: 'Failed to fetch quantities' });
  }
};