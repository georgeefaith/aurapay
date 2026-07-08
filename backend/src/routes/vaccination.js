const express = require('express');
const authMiddleware = require('../middleware/auth');
const issuerMiddleware = require('../middleware/issuer');
const { mintVaccination, verifyVaccination } = require('../stellar/soroban');

const router = express.Router();

// Issue a new record (Issuer only)
router.post('/issue', authMiddleware, issuerMiddleware, async (req, res) => {
  const { patient, vaccine, date } = req.body;
  if (!patient || !vaccine || !date) {
    return res.status(400).json({ error: 'patient, vaccine, and date are required' });
  }

  try {
    const tokenId = await mintVaccination(patient, vaccine, date);
    res.status(201).json({
      success: true,
      message: 'Vaccination record successfully minted on-chain',
      tokenId
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mint record: ' + err.message });
  }
});

// Get records for a wallet (Authenticated)
router.get('/:wallet', authMiddleware, async (req, res) => {
  const patientWallet = req.params.wallet;

  // Authorization check: Patient can only view their own. Issuer can view any.
  if (req.user.role !== 'issuer' && req.user.address !== patientWallet) {
    return res.status(403).json({ error: 'Access denied: patients can only view their own records' });
  }

  try {
    const records = await verifyVaccination(patientWallet);
    res.json({ records });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve records: ' + err.message });
  }
});

module.exports = router;
