const express = require('express');
const { verifyVaccination } = require('../stellar/soroban');

const router = express.Router();

router.get('/:wallet', async (req, res) => {
  const { wallet } = req.params;
  if (!wallet) {
    return res.status(400).json({ error: 'Wallet address is required' });
  }

  try {
    const records = await verifyVaccination(wallet);
    res.json({
      verified: records.length > 0,
      count: records.length,
      records
    });
  } catch (err) {
    res.status(500).json({ error: 'Verification failed: ' + err.message });
  }
});

module.exports = router;
