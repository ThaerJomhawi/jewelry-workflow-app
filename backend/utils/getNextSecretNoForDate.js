const axios = require('axios');

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

const getNextSecretNoForDate = async (dateKey) => {
  const res = await axios.get(`${API_BASE}/api/quantities/next-secret-no?dateKey=${dateKey}`);
  return res.data.nextSecretNo;
};

module.exports = getNextSecretNoForDate;