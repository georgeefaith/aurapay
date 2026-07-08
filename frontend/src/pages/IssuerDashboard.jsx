import React, { useState } from 'react';
import { useVaccination } from '../hooks/useVaccination';

export function IssuerDashboard({ walletAddress, jwtToken }) {
  const { issueRecord, loading, error } = useVaccination(jwtToken);
  const [patient, setPatient] = useState('');
  const [vaccine, setVaccine] = useState('COVID-19');
  const [customVaccine, setCustomVaccine] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');

    const targetVaccine = vaccine === 'Other' ? customVaccine : vaccine;
    if (!patient || !targetVaccine || !date) {
      alert('Please fill out all fields.');
      return;
    }

    try {
      const res = await issueRecord(patient, targetVaccine, date);
      setSuccessMsg(`Vaccination record issued successfully! Token ID: ${res.tokenId}`);
      setPatient('');
      setCustomVaccine('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0', maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2.25rem', fontFamily: 'var(--font-display)', marginBottom: '0.25rem' }}>Issuer Console</h1>
        <p style={{ color: 'var(--color-text-secondary)' }}>Authorized Healthcare Provider Minting Portal</p>
      </div>

      <div className="glass-card">
        <h3 style={{ marginBottom: '1.5rem', fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>Mint New Vaccination NFT</h3>

        {successMsg && (
          <div className="glass-card" style={{ border: '1px solid var(--color-success)', color: 'var(--color-success)', padding: '1rem', marginBottom: '1.5rem', borderRadius: '10px', background: 'var(--color-success-glow)' }}>
            ✓ {successMsg}
          </div>
        )}

        {error && (
          <div className="glass-card" style={{ border: '1px solid var(--color-error)', color: 'var(--color-error)', padding: '1rem', marginBottom: '1.5rem', borderRadius: '10px' }}>
            ⚠ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label htmlFor="patient">Patient Stellar Address</label>
            <input
              type="text"
              id="patient"
              className="form-control"
              placeholder="e.g. GBPATIENT..."
              value={patient}
              onChange={(e) => setPatient(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="vaccine">Vaccine / Immunizing Agent</label>
            <select
              id="vaccine"
              className="form-control"
              value={vaccine}
              onChange={(e) => setVaccine(e.target.value)}
              required
            >
              <option value="COVID-19">COVID-19 (BNT162b2 / mRNA-1273)</option>
              <option value="Polio">Poliomyelitis (Sabin/Salk)</option>
              <option value="Measles">Measles, Mumps, and Rubella (MMR)</option>
              <option value="Influenza">Influenza (Seasonal Flu)</option>
              <option value="Hepatitis B">Hepatitis B</option>
              <option value="Other">Other (Specify below)</option>
            </select>
          </div>

          {vaccine === 'Other' && (
            <div className="form-group animate-fade-in">
              <label htmlFor="customVaccine">Specify Vaccine Name</label>
              <input
                type="text"
                id="customVaccine"
                className="form-control"
                placeholder="e.g. Yellow Fever"
                value={customVaccine}
                onChange={(e) => setCustomVaccine(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="date">Date Administered</label>
            <input
              type="date"
              id="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Minting On-Chain...' : 'Mint Record'}
          </button>
        </form>
      </div>
    </div>
  );
}
export default IssuerDashboard;
