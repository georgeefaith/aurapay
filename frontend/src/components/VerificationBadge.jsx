import React from 'react';

export function VerificationBadge({ verified, count, wallet }) {
  return (
    <div className="glass-card animate-fade-in" style={{
      textAlign: 'center',
      border: verified ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)',
      boxShadow: verified ? '0 0 20px rgba(16, 185, 129, 0.1)' : 'none',
      padding: '2.5rem 2rem',
    }}>
      <div style={{
        width: '72px',
        height: '72px',
        borderRadius: '50%',
        background: verified ? 'var(--color-success-glow)' : 'rgba(245, 158, 11, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 1.5rem',
        fontSize: '2rem',
        color: verified ? 'var(--color-success)' : 'var(--color-warning)'
      }}>
        {verified ? '✓' : '⚠'}
      </div>
      <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem', fontFamily: 'var(--font-display)' }}>
        {verified ? 'Wallet Verified' : 'Unverified Address'}
      </h2>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem', marginBottom: '1.5rem', wordBreak: 'break-all' }}>
        Status check for: <code style={{ color: 'var(--color-text-primary)' }}>{wallet}</code>
      </p>
      {verified ? (
        <div style={{
          display: 'inline-block',
          padding: '0.5rem 1rem',
          background: 'rgba(16, 185, 129, 0.1)',
          color: 'var(--color-success)',
          borderRadius: '8px',
          fontWeight: '600',
          fontSize: '0.9rem'
        }}>
          🛡️ {count} Soulbound Certificate(s) Found On-Chain
        </div>
      ) : (
        <div style={{
          display: 'inline-block',
          padding: '0.5rem 1rem',
          background: 'rgba(245, 158, 11, 0.1)',
          color: 'var(--color-warning)',
          borderRadius: '8px',
          fontWeight: '600',
          fontSize: '0.9rem'
        }}>
          No Active Vaccination Records Found on Stellar
        </div>
      )}
    </div>
  );
}
export default VerificationBadge;
