import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import useTheme from '../hooks/useTheme';
import './Statistics.css';

const API_BASE = `http://${window.location.hostname}:3005/api`;

export default function Statistics() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [time, setTime] = useState('');
  const [currentSensor, setCurrentSensor] = useState(1);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [recordInterval, setRecordInterval] = useState('60');
  const [recordingEnabled, setRecordingEnabled] = useState(true);
  const [metric, setMetric] = useState('power');
  const [liveData, setLiveData] = useState({ v: 0, i: 0, p: 0, e: 0 });
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    setChartData([]);
  }, [currentSensor, metric]);

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const token = sessionStorage.getItem('auth_token');
        if(!token) return;
        const res = await axios.get(`${API_BASE}/sensors/latest`, { headers: { Authorization: `Bearer ${token}` } });
        const data = res.data[`sensor${currentSensor}`];
        if (data) {
          const vVal = parseFloat(data.voltage) || 0;
          const iVal = parseFloat(data.current) || 0;
          const pVal = parseFloat(data.power) || 0;
          const eVal = parseFloat(data.energy) || 0;
          setLiveData({ v: vVal, i: iVal, p: pVal, e: eVal });

          const now = new Date().toLocaleTimeString('id-id', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          let val = pVal;
          if (metric === 'voltage') val = vVal;
          if (metric === 'current') val = iVal;
          setChartData(prev => [...prev, { time: now, val }].slice(-20));
        } else {
          setLiveData({ v: 0, i: 0, p: 0, e: 0 });
        }
      } catch (err) { console.error(err); }
    };
    fetchLatest(); 
    const interval = setInterval(fetchLatest, 2000); 
    return () => clearInterval(interval);
  }, [currentSensor, metric]);

  const metricConfigs = {
    power: { label: 'Daya (W)', color: '#f5a623' },
    voltage: { label: 'Tegangan (V)', color: '#4da6ff' },
    current: { label: 'Arus (A)', color: '#00c97a' }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString('id-id'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('auth_token');
      if (!token) return navigate('/login');
      
      const res = await axios.get(`${API_BASE}/sensors/${currentSensor}?limit=1000`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const data = res.data;
      if (!data || !Array.isArray(data) || !data.length) {
        setStats(null);
        setLoading(false);
        return;
      }

      const vs = data.map(r => parseFloat(r.voltage)).filter(v => !isNaN(v));
      const is = data.map(r => parseFloat(r.current)).filter(v => !isNaN(v));
      const ps = data.map(r => parseFloat(r.power)).filter(v => !isNaN(v));
      const es = data.map(r => parseFloat(r.energy)).filter(v => !isNaN(v));
      const avg = arr => arr.length ? (arr.reduce((a,b)=>a+b,0)/arr.length) : 0;

      setStats({
        volMin: vs.length ? Math.min(...vs).toFixed(1) : '—',
        volMax: vs.length ? Math.max(...vs).toFixed(1) : '—',
        volAvg: vs.length ? avg(vs).toFixed(1) : '—',
        curMin: is.length ? Math.min(...is).toFixed(2) : '—',
        curMax: is.length ? Math.max(...is).toFixed(2) : '—',
        curAvg: is.length ? avg(is).toFixed(2) : '—',
        powMin: ps.length ? Math.min(...ps).toFixed(0) : '—',
        powMax: ps.length ? Math.max(...ps).toFixed(0) : '—',
        powAvg: ps.length ? avg(ps).toFixed(0) : '—',
        totalEnergy: es.length ? Math.max(...es).toFixed(2) : '—',
        freq: (parseFloat(data[0].frequency) || 50.0).toFixed(1),
        pf: (parseFloat(data[0].pf) || 0.00).toFixed(2)
      });

    } catch (e) {
      console.error(e);
      if (e.response && e.response.status === 401) navigate('/login');
    }
    setLoading(false);
  }, [currentSensor, navigate]);

  const loadSettings = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('auth_token');
      const fetchSetting = async (key) => {
        const res = await axios.get(`${API_BASE}/settings/${key}`, { headers: { Authorization: `Bearer ${token}` } });
        return res.data.value;
      };

      const interval = await fetchSetting(`recordInterval${currentSensor}`);
      const isEnabled = await fetchSetting(`recordingEnabled${currentSensor}`);

      if (interval && interval !== '0') setRecordInterval(interval);
      if (isEnabled !== undefined) setRecordingEnabled(isEnabled === '1' || isEnabled === 'true');
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  }, [currentSensor]);

  useEffect(() => {
    loadStats();
    loadSettings();
  }, [loadStats, loadSettings]);

  const saveSetting = async (key, value) => {
    try {
      const token = sessionStorage.getItem('auth_token');
      await axios.put(`${API_BASE}/settings/${key}${currentSensor}`, 
        { value: String(value) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (e) {
      console.error(`Failed to save ${key}:`, e);
    }
  };

  const handleIntervalChange = (val) => {
    setRecordInterval(val);
    saveSetting('recordInterval', val);
  };

  const handleEnabledChange = (checked) => {
    setRecordingEnabled(checked);
    saveSetting('recordingEnabled', checked ? '1' : '0');
  };

  const handleClear = async () => {
    if (!window.confirm(`⚠️ PERINGATAN: Hapus SEMUA data Sensor ${currentSensor}?`)) return;
    try {
      const token = sessionStorage.getItem('auth_token');
      await axios.delete(`${API_BASE}/sensors/${currentSensor}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert(`Sukses: Riwayat Sensor 0${currentSensor} dikosongkan.`);
      loadStats();
    } catch(e) { console.error(e); }
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <span style={{fontWeight:600, color:'var(--text)', fontSize:'14px'}}>PSTI · Statistik Energi</span>
          <span style={{color:'var(--border)', margin:'0 10px'}}>|</span>
          <span style={{color:'var(--text)', fontWeight:500}}>{time}</span>
        </div>
        <div className="topbar-right">
          <button 
            onClick={toggleTheme} 
            style={{background:'transparent', border:'1px solid var(--border)', borderRadius:'2px', color:'var(--text)', fontFamily:'var(--mono)', fontSize:'14px', fontWeight:600, padding:'4px 10px', cursor:'pointer'}}
          >
            {theme === 'light' ? '🌙 Mode Gelap' : '🌞 Mode Terang'}
          </button>
          <Link to="/dashboard" className="btn-primary" style={{background:'rgba(77,166,255,.1)', color:'var(--blue)', textDecoration:'none'}}>← Dasbor</Link>
          <Link to="/laporan" className="btn-primary" style={{background:'rgba(0,201,122,.1)', borderColor:'rgba(0,201,122,.25)', color:'var(--green)', textDecoration:'none'}}>📋 Laporan</Link>
        </div>
      </div>

      <div className="stats-main">
        <div className="section-label">Pilih Sensor</div>
        <div className="sensor-tabs">
          {[1,2,3].map(num => (
            <button key={num} className={`tab-btn ${currentSensor === num ? 'active' : ''}`} onClick={() => setCurrentSensor(num)}>
              Sensor 0{num}
            </button>
          ))}
        </div>

        <div className="section-label" style={{marginTop: '20px'}}>Live Monitoring Sensor 0{currentSensor}</div>
        <div className="mon-grid">
          <div className="mon-card" style={{borderTop: '4px solid var(--blue)'}}>
            <div className="mon-lab">Tegangan</div>
            <div className="mon-val">{liveData.v.toFixed(1)}<span>V</span></div>
          </div>
          <div className="mon-card" style={{borderTop: '4px solid var(--green)'}}>
            <div className="mon-lab">Arus</div>
            <div className="mon-val">{liveData.i.toFixed(2)}<span>A</span></div>
          </div>
          <div className="mon-card" style={{borderTop: '4px solid var(--amber)'}}>
            <div className="mon-lab">Daya Aktif</div>
            <div className="mon-val" style={{color:'var(--amber)'}}>{Math.round(liveData.p)}<span>W</span></div>
          </div>
          <div className="mon-card" style={{borderTop: '4px solid var(--text)'}}>
            <div className="mon-lab">Total Listrik</div>
            <div className="mon-val" style={{color:'var(--blue)'}}>{liveData.e.toFixed(3)}<span>kWh</span></div>
          </div>
        </div>

        <div style={{display:'flex', gap:'10px', marginBottom:'15px', alignItems: 'center'}}>
          <span style={{fontSize:'14px', color:'var(--muted)', marginRight:'10px'}}>Pilih Grafik:</span>
          <button className={`tab-btn ${metric === 'power' ? 'active' : ''}`} onClick={() => setMetric('power')} style={metric==='power' ? {background:'rgba(245,166,35,0.1)', color:'#f5a623', borderColor:'#f5a623'}:{}}>Daya (W)</button>
          <button className={`tab-btn ${metric === 'voltage' ? 'active' : ''}`} onClick={() => setMetric('voltage')} style={metric==='voltage' ? {background:'rgba(77,166,255,0.1)', color:'#4da6ff', borderColor:'#4da6ff'}:{}}>Tegangan (V)</button>
          <button className={`tab-btn ${metric === 'current' ? 'active' : ''}`} onClick={() => setMetric('current')} style={metric==='current' ? {background:'rgba(0,201,122,0.1)', color:'#00c97a', borderColor:'#00c97a'}:{}}>Arus (A)</button>
        </div>

        <div className="mon-chart-box" style={{marginBottom: '30px'}}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <XAxis dataKey="time" hide />
              <YAxis stroke={metricConfigs[metric].color} fontSize={12} />
              <Tooltip contentStyle={{backgroundColor: 'var(--panel)', border: '1px solid var(--border)'}} />
              <Area type="monotone" dataKey="val" stroke={metricConfigs[metric].color} fill={metricConfigs[metric].color} fillOpacity={0.2} strokeWidth={2} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="section-label" style={{marginTop: '30px'}}>Catatan Statistik Historis Sensor 0{currentSensor} {loading && ' (Loading...)'}</div>
        
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-label">Tegangan Terendah</div><div className="stat-value">{stats?.volMin || '—'} V</div></div>
          <div className="stat-card"><div className="stat-label">Tegangan Tertinggi</div><div className="stat-value">{stats?.volMax || '—'} V</div></div>
          <div className="stat-card"><div className="stat-label">Tegangan Rata-rata</div><div className="stat-value">{stats?.volAvg || '—'} V</div></div>
          <div className="stat-card"><div className="stat-label">Frekuensi Listrik</div><div className="stat-value">{stats?.freq || '—'} Hz</div></div>
        </div>

        <div className="stats-grid">
          <div className="stat-card"><div className="stat-label">Arus Paling Kecil</div><div className="stat-value">{stats?.curMin || '—'} A</div></div>
          <div className="stat-card"><div className="stat-label">Arus Paling Besar</div><div className="stat-value">{stats?.curMax || '—'} A</div></div>
          <div className="stat-card"><div className="stat-label">Arus Rata-rata</div><div className="stat-value">{stats?.curAvg || '—'} A</div></div>
          <div className="stat-card"><div className="stat-label">Efisiensi (PF)</div><div className="stat-value">{stats?.pf || '—'} PF</div></div>
        </div>

        <div className="stats-grid">
          <div className="stat-card"><div className="stat-label">Daya Paling Rendah</div><div className="stat-value">{stats?.powMin || '—'} W</div></div>
          <div className="stat-card"><div className="stat-label">Daya Paling Tinggi</div><div className="stat-value">{stats?.powMax || '—'} W</div></div>
          <div className="stat-card"><div className="stat-label">Daya Rata-rata</div><div className="stat-value">{stats?.powAvg || '—'} W</div></div>
          <div className="stat-card"><div className="stat-label">Total Listrik</div><div className="stat-value">{stats?.totalEnergy || '—'} kWh</div></div>
        </div>

        <div className="section-label" style={{marginTop: '30px'}}>Aturan Simpan Data (Per Sensor)</div>
        <div className="settings-box">
          <div className="settings-row">
            <div>
              <label>Simpan Data Tiap Berapa Menit?</label>
              <select value={recordInterval} onChange={e => handleIntervalChange(e.target.value)}>
                <option value="30">Tiap 30 detik</option>
                <option value="60">Tiap 1 menit</option>
                <option value="300">Tiap 5 menit</option>
                <option value="600">Tiap 10 menit</option>
              </select>
            </div>
            <div>
              <label>Simpan Data Otomatis?</label>
              <label style={{display:'flex', gap:'8px', alignItems:'center', cursor:'pointer', marginTop:'6px'}}>
                <input type="checkbox" checked={recordingEnabled} onChange={e => handleEnabledChange(e.target.checked)} />
                <span style={{fontFamily:'var(--mono)', color:'var(--text)', fontSize: '14px'}}>Ya, Aktifkan</span>
              </label>
            </div>
          </div>
        </div>

        <div className="control-bar" style={{marginTop: '30px'}}>
          <button className="btn-primary" onClick={loadStats}>🔄 Update Data</button>
          <button className="btn-primary" onClick={handleClear} style={{background:'rgba(240,77,77,0.1)', borderColor:'rgba(240,77,77,0.3)', color:'var(--red)'}}>🗑️ Hapus Semua Catatan</button>
        </div>
      </div>
    </>
  );
}
