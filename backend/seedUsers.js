const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('dotenv').config();

const User = require('./models/User');

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const seedUsers = async () => {
  try {
    const password = 'pmd2025';
const passwordHash = await bcrypt.hash(password, 10);



    const users = [
      { username: 'receiving', role: 'receiving' },
      { username: 'samples', role: 'samples' },
      { username: 'analyst', role: 'analyst' },
      { username: 'stamp', role: 'stamp' }
    ];

    for (const userData of users) {
      const existing = await User.findOne({ username: userData.username });
      if (existing) {
        console.log(`⚠️ User "${userData.username}" already exists`);
        continue;
      }

      const user = new User({
        username: userData.username,
        passwordHash,
        role: userData.role
      });

      await user.save();
      console.log(`✅ Seeded user: ${user.username} (${user.role})`);
    }
  } catch (err) {
    console.error('❌ Error seeding users:', err.message);
  } finally {
    mongoose.disconnect();
  }
};

seedUsers();