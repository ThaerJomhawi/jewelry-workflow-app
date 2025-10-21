const mongoose = require('mongoose');
const Quantity = require('../../models/Quantity');
const Sample = require('../../models/Sample');

// ✅ Handle failed sample actions (boiling, breaking, retest)
exports.handleFailedSampleAction = async (req, res) => {
  try {
    const { action, remarks } = req.body;
    const quantityId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(quantityId)) {
      return res.status(400).json({ error: 'Invalid quantity ID format' });
    }

    const quantity = await Quantity.findById(quantityId);
    if (!quantity) {
      console.warn(`⚠️ Quantity not found for failed sample action: ${quantityId}`);
      return res.status(404).json({ error: 'Quantity not found' });
    }

    const timestamp = new Date();
    const updatedBy = req.user?.username || 'system';
    quantity.history = quantity.history || [];

    switch (action) {
      case 'boiling':
        if (quantity.status === 'boilingScheduled') {
          return res.status(200).json({ message: 'Boiling already scheduled', quantity });
        }
        quantity.status = 'boilingScheduled';
        quantity.history.push({
          status: 'boilingScheduled',
          timestamp,
          updatedBy,
          note: `Boiling scheduled: ${remarks}`
        });
        break;

      case 'breaking':
        if (quantity.status === 'broken') {
          return res.status(200).json({ message: 'Quantity already marked as broken', quantity });
        }
        quantity.status = 'broken';
        quantity.history.push({
          status: 'broken',
          timestamp,
          updatedBy,
          note: `Jewelry breaking initiated: ${remarks}`
        });
        break;

      case 'retest':
        if (quantity.status === 'retestRequested') {
          return res.status(200).json({ message: 'Retest already requested', quantity });
        }
        quantity.status = 'retestRequested';
        quantity.history.push({
          status: 'retestRequested',
          timestamp,
          updatedBy,
          note: `Retest requested: ${remarks}`
        });
        break;

      default:
        console.warn(`⚠️ Invalid action: ${action}`);
        return res.status(400).json({ error: 'Invalid action' });
    }

    await quantity.save();
    res.json(quantity);
  } catch (err) {
    console.error('❌ Error handling failed sample action:', err.message);
    res.status(500).json({ error: 'Failed to handle action' });
  }
};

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