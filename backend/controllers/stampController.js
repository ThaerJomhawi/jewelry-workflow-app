const mongoose = require('mongoose');
const Quantity = require('../models/Quantity');

// ✅ Stamp a quantity if it's ready
exports.stampQuantity = async (req, res) => {
  try {
    const quantityId = req.params.id;
    console.log(`🔏 Stamping request for quantity ID: ${quantityId}`);

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      console.warn(`⚠️ Quantity not found: ${quantityId}`);
      return res.status(404).json({ error: 'Quantity not found' });
    }

    const currentStatus = quantity.status?.toLowerCase();
    if (currentStatus !== 'readyforstamp') {
      console.warn(`⛔ Quantity ${quantity.secretNo} is not ready for stamping`);
      return res.status(400).json({ error: 'Quantity is not ready for stamping' });
    }

    const timestamp = new Date();
    const updatedBy = req.user?.username || 'system';

    quantity.status = 'stamped';
    quantity.history = quantity.history || [];
    quantity.history.push({
      status: 'stamped',
      timestamp,
      updatedBy,
      note: `Stamping completed by ${updatedBy}`
    });

    await quantity.save();
    console.log(`✅ Quantity ${quantity.secretNo} stamped successfully`);

    res.json({
      message: 'Quantity stamped successfully',
      quantity
    });
  } catch (err) {
    console.error('❌ Error stamping quantity:', err.message);
    res.status(500).json({ error: 'Failed to stamp quantity' });
  }
};