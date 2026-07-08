import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import Landing from './pages/Landing';
import PatientDashboard from './pages/PatientDashboard';
import IssuerDashboard from './pages/IssuerDashboard';
import VerifyPage from './pages/VerifyPage';
import { useFreighter } from './hooks/useFreighter';

function Navigation({ isConnected, role, logout }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="brand" onClick={() => navigate('/')}>
        🛡️ CertiVax
      </div>
      <div className="nav-links">
        <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>Home</Link>
        <Link to="/verify" className={`nav-link ${isActive('/verify') ? 'active' : ''}`}>Verify Portal</Link>
        
        {isConnected && role === 'patient' && (
          <Link to="/patient" className={`nav-link ${isActive('/patient') ? 'active' : ''}`}>My Records</Link>
        )}

        {isConnected && role === 'issuer' && (
          <Link to="/issuer" className={`nav-link ${isActive('/issuer') ? 'active' : ''}`}>Issuer Console</Link>
        )}

        {isConnected ? (
          <button className="btn btn-secondary" onClick={() => { logout(); navigate('/'); }} style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
            Disconnect
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => navigate('/')} style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
            Connect
          </button>
        )}
      </div>
    </nav>
  );
}

function MainAppContent() {
  const { walletAddress, jwtToken, role, loading, error, connectWallet, logout, isConnected } = useFreighter();
  const navigate = useNavigate();

  return (
    <div className="app-container">
      <Navigation isConnected={isConnected} role={role} logout={logout} />
      
      <main className="main-content">
        <Routes>
          <Route path="/" element={
            <Landing 
              connectWallet={connectWallet} 
              loading={loading} 
              error={error} 
              isConnected={isConnected} 
              role={role}
              navigate={navigate}
            />
          } />
          <Route path="/verify" element={<VerifyPage />} />
          <Route path="/patient" element={
            isConnected ? (
              <PatientDashboard walletAddress={walletAddress} jwtToken={jwtToken} />
            ) : (
              <Landing connectWallet={connectWallet} loading={loading} error={error} isConnected={isConnected} role={role} navigate={navigate} />
            )
          } />
          <Route path="/issuer" element={
            isConnected && role === 'issuer' ? (
              <IssuerDashboard walletAddress={walletAddress} jwtToken={jwtToken} />
            ) : (
              <Landing connectWallet={connectWallet} loading={loading} error={error} isConnected={isConnected} role={role} navigate={navigate} />
            )
          } />
        </Routes>
      </main>

      <footer className="footer">
        CertiVax on Stellar &copy; 2026. Built as an open-source contribution for the Stellar Network.
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <MainAppContent />
    </Router>
  );
}
