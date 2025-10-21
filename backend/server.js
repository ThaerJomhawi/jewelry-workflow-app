const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// ✅ Initialize Express app
const app = express();

// ✅ Enable CORS for all origins
app.use(cors());

// ✅ Middleware
app.use(express.json());

// ✅ Register Models
require('./models/Quantity');
require('./models/Sample');
require('./models/User');

// ✅ Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err.message));

// ✅ Register Routes
const quantityRoutes = require('./routes/quantityRoutes');
const sampleRoutes = require('./routes/sampleRoutes');
const analysisRoutes = require('./routes/analysisRoutes');
const stampRoutes = require('./routes/stampRoutes');
const authRoutes = require('./routes/authRoutes');

console.log('Stamp routes type:', typeof stampRoutes); // should log "function"

app.use('/api/quantities', quantityRoutes);
app.use('/api/samples', sampleRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/stamp', stampRoutes);
app.use('/api', authRoutes); // ✅ Login route

// ✅ Fallback for undefined routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ✅ Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ✅ Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));