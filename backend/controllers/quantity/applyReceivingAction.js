const Quantity = require('../../models/Quantity');

exports.applyReceivingAction = async (req, res) => {
  const { action } = req.body;
  const quantityId = req.params.id;

  try {
    const quantity = await Quantity.findById(quantityId);
    if (!quantity) return res.status(404).json({ error: 'Quantity not found' });

    const validActions = ['sendToBoiling', 'breakJewelry', 'reAnalysis'];
    const nextStatusMap = {
      sendToBoiling: 'boilingPending',
      breakJewelry: 'breakdownPending',
      reAnalysis: 'reAnalysisPending'
    };

    if (!validActions.includes(action)) {
      return res.status(400).json({ error: `Invalid action: ${action}` });
    }

    const nextStatus = nextStatusMap[action];

    // Validate against schema enum
    const allowedStatuses = Quantity.schema.path('status').enumValues;
    if (!allowedStatuses.includes(nextStatus)) {
      console.warn(`⚠️ Status '${nextStatus}' is not allowed by schema enum`);
      return res.status(400).json({ error: `Status '${nextStatus}' is not a valid enum value` });
    }

    quantity.history.push({
      action,
      timestamp: new Date(),
      updatedBy: req.user?.username || 'system',
      note: `Receiving action selected: ${action} → status updated to ${nextStatus}`
    });

    quantity.status = nextStatus;
    await quantity.save();

    console.log(`✅ Quantity ${quantity.secretNo} updated with action '${action}' → status '${nextStatus}'`);
    res.json({ quantity });
  } catch (err) {
    console.error(`❌ Error applying receiving action to quantity ${quantityId}:`, err.message);
    res.status(500).json({ error: 'Failed to apply receiving action' });
  }
};