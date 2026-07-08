import React, { useState } from 'react';
import { useVaccination } from '../hooks/useVaccination';
import VerificationBadge from '../components/VerificationBadge';
import NFTCard from '../components/NFTCard';

export function VerifyPage() {
  const { verifyWallet, loading, error } = useVaccination('');
  const [wallet, setWallet] = useState('');
  const [searchedWallet, setSearchedWallet] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!wallet) return;

    setVerifyResult(null);
    setSearchedWallet(wallet);

    try {
      const res = await verifyWallet(wallet);
      setVerifyResult(res);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)', marginBottom: '0.5rem' }}>Public Verification</h1>
        <p style={{ color: 'var(--color-text-secondary)' }}>Instantly audit any patient's vaccination status on the Stellar ledger</p>
      </div>

      <div className="glass-card" style={{ marginBottom: '2.5rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem' }}>
          <div style={{ flex: 1 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Enter patient Stellar public key (G...)"
              value={wallet}
              onChange={(e) => setWallet(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Verify Status'}
          </button>
        </form>
      </div>

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid var(--color-border)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      )}

      {error && (
        <div className="glass-card" style={{ border: '1px solid var(--color-error)', color: 'var(--color-error)', padding: '1.5rem', marginBottom: '2rem', borderRadius: '12px' }}>
          <h3 style={{ marginBottom: '0.5rem' }}>Verification Check Failed</h3>
          <p>{error}</p>
        </div>
      )}

      {verifyResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <VerificationBadge
            verified={verifyResult.verified}
            count={verifyResult.count}
            wallet={searchedWallet}
          />

          {verifyResult.verified && verifyResult.records && verifyResult.records.length > 0 && (
            <div>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', fontFamily: 'var(--font-display)', paddingLeft: '0.5rem' }}>
                On-Chain Credentials Details
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
                {verifyResult.records.map((record) => (
                  <NFTCard key={record.token_id} record={record} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
export default VerifyPage;
