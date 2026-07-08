const crypto = require('crypto');
const { TransactionBuilder, Account, Keypair, Networks, Operation, Transaction } = require('@stellar/stellar-sdk');

const getKeys = () => {
  const secret = process.env.SEP10_SERVER_KEY;
  if (!secret) {
    throw new Error('SEP10_SERVER_KEY environment variable is not defined');
  }
  return Keypair.fromSecret(secret);
};

const getNetworkPassphrase = () => {
  return process.env.STELLAR_NETWORK_PASSPHRASE || Networks.TESTNET;
};

function generateChallenge(clientAddress) {
  const serverKeyPair = getKeys();
  const networkPassphrase = getNetworkPassphrase();
  const nonce = crypto.randomBytes(32).toString('hex');
  const serverAccount = new Account(serverKeyPair.publicKey(), '-1');

  const minTime = Math.floor(Date.now() / 1000) - 60;
  const maxTime = Math.floor(Date.now() / 1000) + 300;

  const tx = new TransactionBuilder(serverAccount, {
    fee: '100',
    networkPassphrase,
    timebounds: { minTime: minTime.toString(), maxTime: maxTime.toString() }
  })
  .addOperation(Operation.manageData({
    source: clientAddress,
    name: 'CertiVax auth',
    value: Buffer.from(nonce, 'utf-8')
  }))
  .build();

  tx.sign(serverKeyPair);
  return tx.toXDR();
}

function verifyChallenge(signedXdr, clientAddress) {
  const serverKeyPair = getKeys();
  const networkPassphrase = getNetworkPassphrase();
  const tx = new Transaction(signedXdr, networkPassphrase);

  if (tx.source !== serverKeyPair.publicKey()) {
    throw new Error('Invalid server key');
  }

  if (tx.sequence !== '0') {
    throw new Error('Invalid sequence number');
  }

  const now = Math.floor(Date.now() / 1000);
  if (!tx.timeBounds || now < parseInt(tx.timeBounds.minTime) || now > parseInt(tx.timeBounds.maxTime)) {
    throw new Error('Challenge expired or not yet valid');
  }

  if (tx.operations.length === 0) {
    throw new Error('Missing authentication operations');
  }
  const op = tx.operations[0];
  if (op.type !== 'manageData' || op.source !== clientAddress || op.name !== 'CertiVax auth') {
    throw new Error('Invalid authentication operation');
  }

  const txHash = tx.hash();

  const serverSigned = tx.signatures.some(sig => {
    try {
      return serverKeyPair.verify(txHash, sig.signature());
    } catch (e) {
      return false;
    }
  });

  const clientKeyPair = Keypair.fromPublicKey(clientAddress);
  const clientSigned = tx.signatures.some(sig => {
    try {
      return clientKeyPair.verify(txHash, sig.signature());
    } catch (e) {
      return false;
    }
  });

  if (!serverSigned) {
    throw new Error('Missing server signature');
  }
  if (!clientSigned) {
    throw new Error('Missing client signature');
  }

  return true;
}

module.exports = {
  generateChallenge,
  verifyChallenge
};
