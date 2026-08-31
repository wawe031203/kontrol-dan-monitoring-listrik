import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Server, User, Lock, LogIn, AlertCircle } from 'lucide-react';
import './Login.css';

const API_BASE = `http://${window.location.hostname}:3005/api`;

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toTimeString().slice(0, 8));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Operator ID dan Access Code wajib diisi.');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await axios.post(`${API_BASE}/auth/login`, { username, password });
      const { token, user } = response.data;
      
      sessionStorage.setItem('auth_token', token);
      sessionStorage.setItem('auth_user', user.username);
      sessionStorage.setItem('auth_level', user.level);
      
      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);
      
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.error || 'Koneksi ke server gagal.');
    }
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-brand">
          <span className="brand-dot"></span>
          PSTI · Sistem Kontrol dan Monitoring Listrik
        </div>
        <div className="topbar-right">
          <div className="tb-item"><span>PABRIK</span><span>LINE-A</span></div>
          <div className="tb-item"><span>NODE</span><span>Kontroler</span></div>
          <div className="tb-item"><span>RELAY</span><span>4 Channel</span></div>
          <div className="tb-item"><span>SENSOR</span><span>PZEM-004T</span></div>
          <div className="tb-item"><span>WAKTU</span><span>{time || '--:--:--'}</span></div>
        </div>
      </div>

      <div className="page">
        <div className="login-wrap">
          <div className="plant-header">
            <div className="plant-icon">
              <Server size={22} />
            </div>
            <div>
              <div className="plant-title">Unit Kontrol Relay</div>
              <div className="plant-sub">MCB-01 · Akses Terautentikasi Diperlukan</div>
            </div>
          </div>

          <div className="divider-bar"></div>

          <form className="form-panel" onSubmit={handleLogin}>
            <div className="form-label-row">Autentikasi Operator</div>

            <div className="field">
              <label className="field-label" htmlFor="username">ID Operator</label>
              <div className="field-wrap">
                <User size={15} />
                <input 
                  type="text" 
                  id="username" 
                  placeholder="Masukkan operator ID" 
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setError(''); }}
                  className={error && !username ? 'error' : ''}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="password">Kode Akses</label>
              <div className="field-wrap">
                <Lock size={15} />
                <input 
                  type="password" 
                  id="password" 
                  placeholder="Masukkan access code" 
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  className={error && !password ? 'error' : ''}
                />
              </div>
            </div>

            <button type="submit" className="btn-login" disabled={loading}>
              <LogIn size={14} />
              Autentikasi & Masuk
            </button>

            <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--muted)', textAlign: 'center', border: '1px dashed var(--border)', padding: '8px', borderRadius: '4px', background: 'rgba(255,255,255,0.01)' }}>
              💡 <strong>Kredensial Default:</strong> ID Operator: <code>admin</code> | Kode Akses: <code>admin</code>
            </div>

            {error && (
              <div className="error-msg">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-footer">
              <div className="info-tile">
                <div className="info-tile-label">Status Sistem</div>
                <div className="info-tile-val"><span className="dot-green"></span>Beroperasi</div>
              </div>
              <div className="info-tile">
                <div className="info-tile-label">Unit Relay</div>
                <div className="info-tile-val">4-CH · 230VAC</div>
              </div>
              <div className="info-tile">
                <div className="info-tile-label">Firmware</div>
                <div className="info-tile-val">v2.4.1-stable</div>
              </div>
              <div className="info-tile">
                <div className="info-tile-label">Sesi</div>
                <div className="info-tile-val">Timeout 30m</div>
              </div>
            </div>
          </form>

          <div className="footnote">
            Akses tidak sah dilarang · PSTI-RCU © 2026
          </div>
        </div>
      </div>

      {loading && (
        <div className="loading-overlay">
          <div className="spinner"></div>
          <div className="loading-text">Mengautentikasi operator…</div>
        </div>
      )}
    </>
  );
}
