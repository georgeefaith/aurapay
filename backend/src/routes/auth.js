const express = require('express');
const jwt = require('jsonwebtoken');
const { generateChallenge, verifyChallenge } = require('../stellar/sep10');
const { isIssuer } = require('../stellar/soroban');

const router = express.Router();

router.post('/sep10', (req, res) => {
  const { address } = req.body;
  if (!address) {
    return res.status(400).json({ error: 'Address is required' });
  }

  try {
    const challenge = generateChallenge(address);
    res.json({ challenge });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate challenge: ' + err.message });
  }
});

router.post('/verify', async (req, res) => {
  const { address, transaction } = req.body;
  if (!address || !transaction) {
    return res.status(400).json({ error: 'Address and signed transaction are required' });
  }

  try {
    const isValid = verifyChallenge(transaction, address);
    if (!isValid) {
      return res.status(400).json({ error: 'Invalid challenge signature' });
    }

    const authorized = await isIssuer(address);
    const role = authorized ? 'issuer' : 'patient';

    const token = jwt.sign(
      { address, role },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '1h' }
    );

    res.json({ token, role, address });
  } catch (err) {
    res.status(400).json({ error: 'Verification failed: ' + err.message });
  }
});

module.exports = router;
