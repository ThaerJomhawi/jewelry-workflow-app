const mongoose = require('mongoose');

const sampleSchema = new mongoose.Schema({
  sampleNo: { type: String, required: true },
  sampleWeight: { type: Number, required: true },
  meltedWeight: { type: Number }, // ✅ Entered by Sample Officer after melting
  sampleType: { type: String },
  sampleKarat: {
    type: String,
    enum: ['24', '22', '21', '18', '14', '10', '9'] // ✅ Enforced karat values
  },
  remarks: { type: String },
  technique: { type: String },
  result: { type: Number }, // ✅ Cast to Number for threshold comparison
  analystName: { type: String },

  // 📍 Physical location tracking
  locationStatus: {
    type: String,
    enum: [
      'atReceiving',
      'atSampling',
      'atLab',
      'atStamping',           // ✅ Added for stamping sync
      'returnedToSamples',
      'returnedToReceiving',
      'deliveredToClient',    // ✅ Added for delivery sync
      'withQuantity'          // ✅ Added for quantity sync
    ],
    default: 'atSampling'
  },

  meltingRequired: { type: Boolean, default: false }, // ✅ Flag set by Analyst
  meltingPerson: { type: String }, // ✅ Technician who performed melting

  status: {
    type: String,
    enum: [
      'pending',
      'analyzed',
      'failed',
      'retest',
      'readyForStamp',
      'awaitingReceivingAction',
      'boilingPending',         // ✅ Add this
      'breakdownPending',       // ✅ Add this if needed
      'reAnalysisPending',      // ✅ Add this if needed
      'stamped',
      'delivered'
    ],
    default: 'pending'
  },

  isFailed: { type: Boolean, default: false }, // ✅ Explicit failure flag
  failureReason: { type: String }, // ✅ Optional analyst note or threshold detail

  dateKey: {
    type: String,
    default: () => new Date().toISOString().slice(0, 10) // e.g. "2025-09-07"
  },

  // 🔗 Quantity linkage (optional for imported samples)
  quantity: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quantity',
    default: null // ✅ allows imported samples to exist independently
  },

  syncWithQuantity: { type: Boolean, default: false }, // ✅ Mirrors quantity status/location

  // 🧬 Splitting logic
  isSplit: { type: Boolean, default: false },
  parentSample: { type: mongoose.Schema.Types.ObjectId, ref: 'Sample' },
  splitReason: { type: String },

  // 📦 Imported sample flag
  isImported: {
    type: Boolean,
    default: false // ✅ distinguishes imported samples from standard ones
  },

  // 📜 Audit trail
  history: [
    {
      action: { type: String },
      timestamp: { type: Date, default: Date.now },
      performedBy: { type: String },
      notes: { type: String }
    }
  ],

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// ✅ Auto-update `updatedAt` on save
sampleSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

// ✅ Index for daily uniqueness
sampleSchema.index({ sampleNo: 1, dateKey: 1 }, { unique: true });

// ✅ Virtual: isWithQuantity
sampleSchema.virtual('isWithQuantity').get(function () {
  return this.syncWithQuantity &&
         this.status === 'analyzed' &&
         this.locationStatus === 'returnedToSamples';
});

// ✅ Method: logSync for audit trail
sampleSchema.methods.logSync = function (action, performedBy = 'system') {
  this.history.push({
    action,
    timestamp: new Date(),
    performedBy,
    notes: 'Synced with parent quantity'
  });
};

module.exports = mongoose.model('Sample', sampleSchema);