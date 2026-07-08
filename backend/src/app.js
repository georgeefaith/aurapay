require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const winston = require('winston');

const authRouter = require('./routes/auth');
const vaccinationRouter = require('./routes/vaccination');
const verifyRouter = require('./routes/verify');

// Setup Winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console()
  ]
});

const app = express();

// Security Headers & CORS
app.use(helmet());
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'API-Version']
}));

app.use(express.json());
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// Audit log helper (append-only NDJSON)
const auditLogPath = process.env.AUDIT_LOG_PATH || './audit.log';
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const auditEntry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      status: res.statusCode,
      durationMs: Date.now() - start,
      user: req.user ? req.user.address : 'anonymous',
      role: req.user ? req.user.role : 'none'
    };
    fs.appendFile(auditLogPath, JSON.stringify(auditEntry) + '\n', (err) => {
      if (err) logger.error('Audit log write failure: ' + err.message);
    });
  });
  next();
});

// Version Header Middleware
app.use((req, res, next) => {
  res.setHeader('API-Version', '1');
  next();
});

// Unversioned Redirects (308 Permanent Redirect with Deprecation Header)
app.use((req, res, next) => {
  const path = req.path;
  if (path.startsWith('/auth') || path.startsWith('/vaccination') || path.startsWith('/verify')) {
    res.set('Deprecation', 'true');
    return res.redirect(308, `/v1${req.originalUrl}`);
  }
  next();
});

// Rate Limiters
const sep10Limiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_SEP10) || 10,
  message: { error: 'Too many authentication attempts. Please try again in a minute.' }
});

const verifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_VERIFY) || 60,
  message: { error: 'Too many verification checks. Please try again in a minute.' }
});

// Versioned Routes
app.use('/v1/auth', sep10Limiter, authRouter);
app.use('/v1/vaccination', vaccinationRouter);
app.use('/v1/verify', verifyLimiter, verifyRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 4000;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info(`CertiVax Backend listening on port ${PORT}`);
  });
}

module.exports = app;
