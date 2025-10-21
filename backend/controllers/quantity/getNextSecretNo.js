const Quantity = require('../../models/Quantity');

// ✅ Get next secret number for a given date
exports.getNextSecretNo = async (req, res) => {
  try {
    const { dateKey } = req.query;

    if (!dateKey || typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey.trim())) {
      console.warn('⚠️ Invalid or missing dateKey:', dateKey);
      return res.status(400).json({ error: 'Invalid or missing dateKey. Format must be YYYY-MM-DD.' });
    }

    const safeDateKey = dateKey.trim();

    // ✅ Count existing quantities for the date
    const count = await Quantity.countDocuments({ dateKey: safeDateKey });

    // Optional: prefix logic (e.g., "D2025-09-04-001")
    // const prefix = `D${safeDateKey.replace(/-/g, '')}`;
    // const nextSecretNo = `${prefix}-${(count + 1).toString().padStart(3, '0')}`;

    const nextSecretNo = (count + 1).toString();

    console.log(`📦 Next secretNo for ${safeDateKey}: ${nextSecretNo}`);

    res.json({ nextSecretNo });
  } catch (err) {
    console.error('❌ Error fetching next secretNo:', err.message);
    res.status(500).json({ error: 'Failed to fetch next secretNo' });
  }
};