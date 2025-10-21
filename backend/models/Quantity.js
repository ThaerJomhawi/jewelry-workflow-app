const mongoose = require('mongoose');

const quantitySchema = new mongoose.Schema({
  secretNo: { type: String, required: true },
  clientName: { type: String, required: true },
  clientNo: { type: String, required: true },
  jewelryType: { type: String, required: true },
  quantityWeight: { type: Number, required: true },
  weightAfterMelting: { type: Number },
  karat: { type: String, required: true },
  stampedBy: { type: String },
  receivedBy: { type: String },

  dateKey: {
    type: String,
    default: () => new Date().toISOString().slice(0, 10),
    index: true
  },

  status: {
    type: String,
    enum: [
      'received',
      'beingSampled',
      'sampled',
      'analyzed',
      'stamped',
      'awaitingReceivingAction',
      'readyForStamp',
      'boilingPending',         // ✅ Add this
      'breakdownPending',       // ✅ Add this
      'reAnalysisPending',      // ✅ Add this
      'deliveredToClient'
    ],
    required: true
  },

  locationStatus: {
    type: String,
    enum: [
      'atReceiving',
      'atSampling',
      'atLab',
      'atStamping',
      'returnedToSamples',
      'returnedToReceiving',
      'deliveredToClient'
    ],
    default: 'atReceiving'
  },

  samples: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Sample' }],

  history: [
    {
      _id: false,
      status: {
        type: String,
        enum: [
          'received',
          'beingSampled',
          'sampled',
          'analyzed',
          'awaitingReceivingAction',
          'boilingScheduled',
          'invoicePrepared',
          'retestRequested',
          'readyForStamp',
          'stamped',
          'delivered',
          'locationChanged',
          'sampleSync',           // ✅ Added for full sample sync
          'sampleStatusSync',     // ✅ Added for status-only sync
          'sampleLocationSync'    // ✅ Added for location-only sync
        ]
      },
      note: { type: String },
      timestamp: { type: Date, default: Date.now },
      updatedBy: { type: String }
    }
  ],

  createdAt: { type: Date, default: Date.now }
});

// ✅ Compound index for uniqueness and fast lookup
quantitySchema.index({ secretNo: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('Quantity', quantitySchema);