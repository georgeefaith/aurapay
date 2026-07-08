import React, { useEffect } from 'react';
import NFTCard from '../components/NFTCard';
import { useVaccination } from '../hooks/useVaccination';

export function PatientDashboard({ walletAddress, jwtToken }) {
  const { records, loading, error, fetchRecords } = useVaccination(jwtToken);

  useEffect(() => {
    if (walletAddress && jwtToken) {
      fetchRecords(walletAddress);
    }
  }, [walletAddress, jwtToken]);

  const copyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    alert('Address copied to clipboard!');
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.25rem', fontFamily: 'var(--font-display)', marginBottom: '0.25rem' }}>Patient Dashboard</h1>
          <p style={{ color: 'var(--color-text-secondary)' }}>View and share your on-chain vaccination certificates</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--color-surface)', padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Connected Wallet:</span>
          <code style={{ fontSize: '0.85rem', color: 'var(--color-primary)' }}>{walletAddress.substring(0, 8)}...{walletAddress.substring(walletAddress.length - 8)}</code>
          <button style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer', fontSize: '0.9rem' }} onClick={copyAddress} title="Copy Address">📋</button>
        </div>
      </div>

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid var(--color-border)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <style>{`
            @keyframes spin { to { transform: rotate(360deg); } }
          `}</style>
        </div>
      )}

      {error && (
        <div className="glass-card" style={{ border: '1px solid var(--color-error)', color: 'var(--color-error)', padding: '1.5rem', marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '0.5rem' }}>Error loading records</h3>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && records.length === 0 && (
        <div className="glass-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1.5rem' }}>🎫</div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>No records found</h2>
          <p style={{ color: 'var(--color-text-secondary)', maxWidth: '450px', margin: '0 auto 1.5rem' }}>
            There are no vaccination certificates issued to your Stellar address yet. Share your address with an authorized healthcare provider to get your record minted.
          </p>
          <button className="btn btn-secondary" onClick={copyAddress}>Copy Wallet Address</button>
        </div>
      )}

      {!loading && !error && records.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {records.map((record) => (
            <NFTCard key={record.token_id} record={record} />
          ))}
        </div>
      )}
    </div>
  );
}
export default PatientDashboard;
