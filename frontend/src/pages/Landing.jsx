import React from 'react';

export function Landing({ connectWallet, loading, error, isConnected, role, navigate }) {
  return (
    <div className="animate-fade-in" style={{ padding: '3rem 0', maxWidth: '800px', margin: '0 auto' }}>
      <header style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <h1 style={{ 
          fontSize: '3.5rem', 
          fontFamily: 'var(--font-display)', 
          fontWeight: '800', 
          lineHeight: '1.1', 
          marginBottom: '1.5rem',
          background: 'var(--gradient-brand)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Soulbound Vaccination Records on Stellar
        </h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--color-text-secondary)', maxWidth: '600px', margin: '0 auto 2.5rem' }}>
          CertiVax leverages Soroban smart contracts to issue secure, verifiable, and tamper-proof immunization records as non-transferable tokens.
        </p>

        {error && (
          <div className="glass-card" style={{ border: '1px solid var(--color-error)', padding: '1rem', color: 'var(--color-error)', marginBottom: '1.5rem', borderRadius: '10px' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {isConnected ? (
            <button className="btn btn-primary" onClick={() => navigate(role === 'issuer' ? '/issuer' : '/patient')}>
              Go to Dashboard ({role === 'issuer' ? 'Issuer' : 'Patient'})
            </button>
          ) : (
            <>
              <button className="btn btn-primary" onClick={() => connectWallet(false)} disabled={loading}>
                Connect Wallet (Freighter)
              </button>
              <button className="btn btn-secondary" onClick={() => connectWallet(true)} disabled={loading}>
                Use Demo Wallet (Testnet)
              </button>
            </>
          )}
          <button className="btn btn-secondary" onClick={() => navigate('/verify')}>
            Public Verification Portal
          </button>
        </div>
      </header>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginTop: '2rem' }}>
        <div className="glass-card">
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🛡️</div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Soulbound Tokens</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            Vaccination records are minted as non-transferable NFTs. All transfer attempts are strictly blocked at the contract level.
          </p>
        </div>
        <div className="glass-card">
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🔒</div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Issuer-Gated Minting</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            Only certified and admin-approved healthcare providers can call the contract to issue records to patient wallets.
          </p>
        </div>
        <div className="glass-card">
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⚡</div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Instant Verification</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            Schools, employers, and immigration check points can verify any patient's status instantly on-chain without central database lookups.
          </p>
        </div>
      </section>
    </div>
  );
}
export default Landing;
