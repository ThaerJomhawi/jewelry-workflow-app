const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');

// ✅ Manually mark quantity as ready for stamp
exports.markQuantityReadyForStamp = async (req, res) => {
  try {
    const quantityId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      return res.status(404).json({ error: 'Quantity not found' });
    }

    if (quantity.status === 'readyForStamp') {
      return res.status(200).json({
        success: true,
        message: 'Quantity is already marked as ready for stamp',
        quantity
      });
    }

    quantity.status = 'readyForStamp';
    quantity.history = quantity.history || [];
    quantity.history.push({
      status: 'readyForStamp',
      timestamp: new Date(),
      updatedBy: req.user?.username || 'manual',
      note: 'Manually marked as ready for stamp via checkbox'
    });

    await quantity.save();
    res.json({ success: true, quantity });
  } catch (err) {
    console.error('❌ Error marking quantity ready:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
};