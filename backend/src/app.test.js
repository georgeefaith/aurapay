const request = require('supertest');
const jwt = require('jsonwebtoken');

// Setup environment and mock before requiring app
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.SEP10_SERVER_KEY = 'SDUMMYSECRETKEYWITH56CHARACTERSFORMOCKINGPURPOSESONLY1';
process.env.ISSUER_SECRET_KEY = 'SDUMMYSECRETKEYWITH56CHARACTERSFORMOCKINGPURPOSESONLY2';
process.env.ADMIN_SECRET_KEY = 'SDUMMYSECRETKEYWITH56CHARACTERSFORMOCKINGPURPOSESONLY3';

// Mock Keypair to avoid real Stellar SDK seed validations
jest.mock('@stellar/stellar-sdk', () => {
  const original = jest.requireActual('@stellar/stellar-sdk');
  return {
    ...original,
    Keypair: {
      fromSecret: (secret) => ({
        publicKey: () => 'GBISSUER...',
        secret: () => secret,
        verify: () => true
      }),
      fromPublicKey: (pub) => ({
        publicKey: () => pub,
        verify: () => true
      })
    }
  };
});

// Mock sep10 functions
jest.mock('./stellar/sep10', () => ({
  generateChallenge: (address) => 'mock-challenge-xdr',
  verifyChallenge: (xdr, address) => true
}));

const app = require('./app');
const { mockRecords, mockIssuers } = require('./stellar/soroban');

describe('CertiVax API Endpoints', () => {
  const patientWallet = 'GBPATIENT...';
  const issuerWallet = 'GBISSUER...';
  let patientToken, issuerToken;

  beforeAll(() => {
    patientToken = jwt.sign({ address: patientWallet, role: 'patient' }, 'test-jwt-secret');
    issuerToken = jwt.sign({ address: issuerWallet, role: 'issuer' }, 'test-jwt-secret');

    mockIssuers.add(issuerWallet);
  });

  afterAll(() => {
    mockIssuers.clear();
  });

  describe('Unversioned Redirects', () => {
    it('redirects /auth/sep10 to /v1/auth/sep10', async () => {
      const res = await request(app)
        .post('/auth/sep10')
        .send({ address: patientWallet });
      expect(res.status).toBe(308);
      expect(res.headers.deprecation).toBe('true');
      expect(res.headers.location).toBe('/v1/auth/sep10');
    });
  });

  describe('Auth Endpoints', () => {
    it('generates a SEP-10 challenge', async () => {
      const res = await request(app)
        .post('/v1/auth/sep10')
        .send({ address: patientWallet });
      expect(res.status).toBe(200);
      expect(res.body.challenge).toBe('mock-challenge-xdr');
    });

    it('verifies challenge and returns JWT', async () => {
      const res = await request(app)
        .post('/v1/auth/verify')
        .send({ address: issuerWallet, transaction: 'mock-signed-xdr' });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.role).toBe('issuer');
    });
  });

  describe('Vaccination Endpoints', () => {
    it('allows issuer to issue a record', async () => {
      const res = await request(app)
        .post('/v1/vaccination/issue')
        .set('Authorization', `Bearer ${issuerToken}`)
        .send({
          patient: patientWallet,
          vaccine: 'COVID-19',
          date: '2026-07-08'
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.tokenId).toBe(1);
    });

    it('denies patient from issuing a record', async () => {
      const res = await request(app)
        .post('/v1/vaccination/issue')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          patient: patientWallet,
          vaccine: 'Polio',
          date: '2026-07-08'
        });
      expect(res.status).toBe(403);
    });

    it('allows patient to fetch their own records', async () => {
      const res = await request(app)
        .get(`/v1/vaccination/${patientWallet}`)
        .set('Authorization', `Bearer ${patientToken}`);
      expect(res.status).toBe(200);
      expect(res.body.records).toHaveLength(1);
      expect(res.body.records[0].vaccine).toBe('COVID-19');
    });

    it('denies patient from fetching another patient\'s records', async () => {
      const res = await request(app)
        .get('/v1/vaccination/GBANOTHER...')
        .set('Authorization', `Bearer ${patientToken}`);
      expect(res.status).toBe(403);
    });

    it('allows issuer to fetch any patient\'s records', async () => {
      const res = await request(app)
        .get(`/v1/vaccination/${patientWallet}`)
        .set('Authorization', `Bearer ${issuerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.records).toHaveLength(1);
    });
  });

  describe('Public Verification Endpoint', () => {
    it('allows public verification of a wallet', async () => {
      const res = await request(app)
        .get(`/v1/verify/${patientWallet}`);
      expect(res.status).toBe(200);
      expect(res.body.verified).toBe(true);
      expect(res.body.records).toHaveLength(1);
    });
  });
});
