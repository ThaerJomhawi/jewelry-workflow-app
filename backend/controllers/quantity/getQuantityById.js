const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');

// ✅ Get quantity by ID
exports.getQuantityById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    const quantity = await Quantity.findById(id)
      .populate({
        path: 'samples',
        options: { sort: { createdAt: 1 } }
      });

    if (!quantity) {
      console.warn(`⚠️ Quantity not found for ID: ${id}`);
      return res.status(404).json({ error: 'Quantity not found' });
    }

    res.json(quantity);
  } catch (err) {
    console.error('❌ Error fetching quantity by ID:', err.message);
    res.status(500).json({ error: 'Failed to fetch quantity' });
  }
};