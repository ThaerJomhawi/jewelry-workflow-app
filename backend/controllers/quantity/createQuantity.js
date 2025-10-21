const Quantity = require('../../models/Quantity');

// ✅ Create a new quantity
exports.createQuantity = async (req, res) => {
  try {
    const {
      clientName = '',
      clientNo = '',
      jewelryType = '',
      quantityWeight,
      karat,
      dateKey
    } = req.body;

    if (!quantityWeight || !karat || !dateKey) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const safeDateKey = String(dateKey).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(safeDateKey)) {
      return res.status(400).json({ error: 'Invalid date format' });
    }

    // ✅ Count existing quantities for the date
    const count = await Quantity.countDocuments({ dateKey: safeDateKey });
    const nextSecretNo = (count + 1).toString();

    const quantity = new Quantity({
      secretNo: nextSecretNo,
      clientName: clientName.trim(),
      clientNo: clientNo.trim(),
      jewelryType: jewelryType.trim(),
      quantityWeight: parseFloat(quantityWeight),
      karat,
      dateKey: safeDateKey,
      status: 'received',
      locationStatus: 'atReceiving',
      history: [{
        status: 'received',
        timestamp: new Date(),
        updatedBy: req.user?.username || 'system',
        note: `Quantity created with secretNo ${nextSecretNo}`
      }]
    });

    await quantity.save();
    res.status(201).json(quantity);
  } catch (err) {
    console.error('❌ Error creating quantity:', err.message);
    res.status(500).json({ error: 'Failed to create quantity' });
  }
};