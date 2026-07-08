import React from 'react';

export function NFTCard({ record }) {
  const formattedDate = new Date(record.timestamp * 1000).toLocaleDateString();
  return (
    <div className="glass-card nft-card animate-fade-in" style={{
      position: 'relative',
      overflow: 'hidden',
      borderLeft: '4px solid var(--color-primary)',
      padding: '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      minHeight: '220px'
    }}>
      <div style={{
        position: 'absolute',
        top: '-20px',
        right: '-20px',
        width: '80px',
        height: '80px',
        background: 'var(--color-primary-glow)',
        borderRadius: '50%',
        filter: 'blur(30px)'
      }} />
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Soulbound Token #{record.token_id}
          </span>
          <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--color-success)', borderRadius: '6px', fontWeight: '600' }}>
            VERIFIED
          </span>
        </div>
        <h3 style={{ fontSize: '1.35rem', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
          {record.vaccine}
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
          <div>
            <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.1rem' }}>Date Administered</span>
            <strong>{record.date}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.1rem' }}>Authorized Issuer</span>
            <code style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.1rem 0.3rem', borderRadius: '4px', wordBreak: 'break-all' }}>{record.issuer}</code>
          </div>
        </div>
      </div>
      <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
        <span>On-chain: {formattedDate}</span>
        <a href={`https://horizon-testnet.stellar.org/accounts/${record.issuer}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)', textDecoration: 'none' }}>
          View Issuer ↗
        </a>
      </div>
    </div>
  );
}
export default NFTCard;
