const { rpc, Contract, Keypair, TransactionBuilder, Networks, Address, nativeToScVal, scValToNative } = require('@stellar/stellar-sdk');

const rpcUrl = process.env.SOROBAN_RPC_URL;
const contractId = process.env.VACCINATIONS_CONTRACT_ID;
const networkPassphrase = process.env.STELLAR_NETWORK_PASSPHRASE || Networks.TESTNET;

const mockRecords = {};
const mockIssuers = new Set();

const useMock = !rpcUrl || !contractId || process.env.NODE_ENV === 'test';

async function isIssuer(address) {
  if (useMock) {
    return mockIssuers.has(address);
  }

  const server = new rpc.Server(rpcUrl);
  const contract = new Contract(contractId);
  const source = Keypair.fromPublicKey(process.env.ADMIN_PUBLIC_KEY || 'GBADMIN...').publicKey();
  
  // Create a dummy mock account for simulation
  const mockAccount = new rpc.Server(rpcUrl).getAccount(source);
  const tx = new TransactionBuilder(mockAccount, {
    fee: '100',
    networkPassphrase
  })
  .addOperation(contract.call('is_issuer', Address.fromString(address).toScVal()))
  .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationSuccess(sim)) {
    return scValToNative(sim.result.retval);
  }
  return false;
}

async function verifyVaccination(patientAddress) {
  if (useMock) {
    return mockRecords[patientAddress] || [];
  }

  const server = new rpc.Server(rpcUrl);
  const contract = new Contract(contractId);
  const source = Keypair.fromPublicKey(process.env.ADMIN_PUBLIC_KEY || 'GBADMIN...').publicKey();
  
  const mockAccount = new rpc.Server(rpcUrl).getAccount(source);
  const tx = new TransactionBuilder(mockAccount, {
    fee: '100',
    networkPassphrase
  })
  .addOperation(contract.call('verify_vaccination', Address.fromString(patientAddress).toScVal()))
  .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationSuccess(sim)) {
    const records = scValToNative(sim.result.retval);
    return records.map(r => ({
      token_id: r.token_id,
      vaccine: r.vaccine,
      date: r.date,
      issuer: r.issuer,
      timestamp: Number(r.timestamp)
    }));
  }
  return [];
}

async function mintVaccination(patientAddress, vaccine, date) {
  const issuerSecret = process.env.ISSUER_SECRET_KEY;
  if (!issuerSecret) {
    throw new Error('ISSUER_SECRET_KEY environment variable is not defined');
  }
  const issuerKeyPair = Keypair.fromSecret(issuerSecret);

  if (useMock) {
    const issuer = issuerKeyPair.publicKey();
    if (!mockIssuers.has(issuer)) {
      throw new Error('Not an authorized issuer');
    }
    const patientList = mockRecords[patientAddress] || [];
    if (patientList.some(r => r.vaccine === vaccine)) {
      throw new Error('Vaccination record already exists for this vaccine');
    }
    const token_id = patientList.length + 1;
    const record = {
      token_id,
      vaccine,
      date,
      issuer,
      timestamp: Math.floor(Date.now() / 1000)
    };
    patientList.push(record);
    mockRecords[patientAddress] = patientList;
    return token_id;
  }

  const server = new rpc.Server(rpcUrl);
  const contract = new Contract(contractId);

  const issuerAccount = await server.getAccount(issuerKeyPair.publicKey());

  const tx = new TransactionBuilder(issuerAccount, {
    fee: '1000',
    networkPassphrase
  })
  .addOperation(contract.call(
    'mint_vaccination',
    Address.fromString(patientAddress).toScVal(),
    nativeToScVal(vaccine),
    nativeToScVal(date),
    Address.fromString(issuerKeyPair.publicKey()).toScVal()
  ))
  .build();

  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim)) {
    throw new Error('Simulation failed: ' + JSON.stringify(sim.error));
  }

  const txReady = rpc.assembleTransaction(tx, sim);
  txReady.sign(issuerKeyPair);
  
  const submitResult = await server.sendTransaction(txReady);
  if (submitResult.status !== 'PENDING') {
    throw new Error('Failed to send transaction: ' + submitResult.status);
  }

  const pollResult = await pollTx(submitResult.hash);
  if (pollResult.status !== 'SUCCESS') {
    throw new Error('Transaction execution failed');
  }

  const val = rpc.Api.parseTransactionResult(pollResult);
  return scValToNative(val.result);
}

async function addIssuer(issuerAddress) {
  const adminSecret = process.env.ADMIN_SECRET_KEY;
  if (!adminSecret) {
    throw new Error('ADMIN_SECRET_KEY environment variable is not defined');
  }
  const adminKeyPair = Keypair.fromSecret(adminSecret);

  if (useMock) {
    mockIssuers.add(issuerAddress);
    return true;
  }

  const server = new rpc.Server(rpcUrl);
  const contract = new Contract(contractId);
  const adminAccount = await server.getAccount(adminKeyPair.publicKey());

  const tx = new TransactionBuilder(adminAccount, {
    fee: '1000',
    networkPassphrase
  })
  .addOperation(contract.call(
    'add_issuer',
    Address.fromString(issuerAddress).toScVal()
  ))
  .build();

  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim)) {
    throw new Error('Simulation failed');
  }

  const txReady = rpc.assembleTransaction(tx, sim);
  txReady.sign(adminKeyPair);

  const submitResult = await server.sendTransaction(txReady);
  const pollResult = await pollTx(submitResult.hash);
  if (pollResult.status !== 'SUCCESS') {
    throw new Error('Failed to add issuer');
  }
  return true;
}

async function revokeIssuer(issuerAddress) {
  const adminSecret = process.env.ADMIN_SECRET_KEY;
  if (!adminSecret) {
    throw new Error('ADMIN_SECRET_KEY environment variable is not defined');
  }
  const adminKeyPair = Keypair.fromSecret(adminSecret);

  if (useMock) {
    mockIssuers.delete(issuerAddress);
    return true;
  }

  const server = new rpc.Server(rpcUrl);
  const contract = new Contract(contractId);
  const adminAccount = await server.getAccount(adminKeyPair.publicKey());

  const tx = new TransactionBuilder(adminAccount, {
    fee: '1000',
    networkPassphrase
  })
  .addOperation(contract.call(
    'revoke_issuer',
    Address.fromString(issuerAddress).toScVal()
  ))
  .build();

  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim)) {
    throw new Error('Simulation failed');
  }

  const txReady = rpc.assembleTransaction(tx, sim);
  txReady.sign(adminKeyPair);

  const submitResult = await server.sendTransaction(txReady);
  const pollResult = await pollTx(submitResult.hash);
  if (pollResult.status !== 'SUCCESS') {
    throw new Error('Failed to revoke issuer');
  }
  return true;
}

async function pollTx(hash) {
  const server = new rpc.Server(rpcUrl);
  let poll = await server.getTransaction(hash);
  let retries = 0;
  while (poll.status === 'NOT_FOUND' && retries < 20) {
    await new Promise(r => setTimeout(r, 1000));
    poll = await server.getTransaction(hash);
    retries++;
  }
  return poll;
}

module.exports = {
  isIssuer,
  verifyVaccination,
  mintVaccination,
  addIssuer,
  revokeIssuer,
  mockRecords,
  mockIssuers
};
