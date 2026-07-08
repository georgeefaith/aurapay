const { isIssuer } = require('../stellar/soroban');

module.exports = async (req, res, next) => {
  if (!req.user || !req.user.address) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const authorized = await isIssuer(req.user.address);
    if (!authorized) {
      return res.status(403).json({ error: 'Access forbidden: issuer privileges required' });
    }
    next();
  } catch (err) {
    return res.status(500).json({ error: 'Failed to verify issuer status: ' + err.message });
  }
};
