const User = require('../models/User');
const jwt = require('jsonwebtoken');

// ✅ Login controller
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      console.warn('⚠️ Missing login credentials');
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const normalizedUsername = username.trim().toLowerCase();
    console.log('🔐 Login attempt:', normalizedUsername);

    const user = await User.findOne({ username: normalizedUsername });

    if (!user) {
      console.warn(`❌ User not found: ${normalizedUsername}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const passwordMatch = await user.verifyPassword(password);
    if (!passwordMatch) {
      console.warn(`❌ Password mismatch for user: ${normalizedUsername}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const tokenPayload = {
      userId: user._id,
      role: user.role,
      username: user.username
    };

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: '1d'
    });

    console.log(`✅ Login successful: ${user.username} (role: ${user.role})`);

    res.json({
      token,
      role: user.role,
      username: user.username
    });
  } catch (err) {
    console.error('🔥 Login error:', err.message);
    res.status(500).json({ error: 'Login failed due to server error' });
  }
};