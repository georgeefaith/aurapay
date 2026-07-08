import { useState } from 'react';
import { isConnected, getPublicKey, signTransaction } from "@stellar/freighter-api";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';

export function useFreighter() {
  const [walletAddress, setWalletAddress] = useState(localStorage.getItem('certivax_wallet') || '');
  const [jwtToken, setJwtToken] = useState(localStorage.getItem('certivax_jwt') || '');
  const [role, setRole] = useState(localStorage.getItem('certivax_role') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const connectWallet = async (useDemo = false) => {
    setLoading(true);
    setError(null);
    try {
      let address;
      if (useDemo) {
        address = 'GBISSUER_DEMO_WALLET_ADDRESS_STELLAR_TESTNET_12345';
      } else {
        const isWalletConnected = await isConnected();
        if (!isWalletConnected) {
          throw new Error("Freighter wallet extension is not installed.");
        }
        address = await getPublicKey();
      }

      const resSep10 = await fetch(`${BACKEND_URL}/v1/auth/sep10`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address })
      });
      if (!resSep10.ok) {
        throw new Error("Failed to get challenge from authentication server.");
      }
      const { challenge } = await resSep10.json();

      let signedXdr;
      if (useDemo) {
        signedXdr = challenge;
      } else {
        signedXdr = await signTransaction(challenge, { network: "TESTNET" });
      }

      const resVerify = await fetch(`${BACKEND_URL}/v1/auth/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, transaction: signedXdr })
      });
      if (!resVerify.ok) {
        const errJson = await resVerify.json();
        throw new Error(errJson.error || "Failed to verify challenge signature.");
      }
      const authData = await resVerify.json();

      localStorage.setItem('certivax_wallet', authData.address);
      localStorage.setItem('certivax_jwt', authData.token);
      localStorage.setItem('certivax_role', authData.role);

      setWalletAddress(authData.address);
      setJwtToken(authData.token);
      setRole(authData.role);

      return authData;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('certivax_wallet');
    localStorage.removeItem('certivax_jwt');
    localStorage.removeItem('certivax_role');
    setWalletAddress('');
    setJwtToken('');
    setRole('');
  };

  return {
    walletAddress,
    jwtToken,
    role,
    loading,
    error,
    connectWallet,
    logout,
    isConnected: !!walletAddress
  };
}
