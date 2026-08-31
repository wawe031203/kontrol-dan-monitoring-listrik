import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import useTheme from '../hooks/useTheme';
import './Dashboard.css';

const API_BASE = `http://${window.location.hostname}:3005/api`;

export default function Dashboard() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [time, setTime] = useState('');
  const [uptime, setUptime] = useState(0);
  const [relays, setRelays] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [sensors, setSensors] = useState({
    sensor1: { power: 0, voltage: 0, current: 0, energy: 0, status: 'MENUNGGU' },
    sensor2: { power: 0, voltage: 0, current: 0, energy: 0, status: 'MENUNGGU' },
    sensor3: { power: 0, voltage: 0, current: 0, energy: 0, status: 'MENUNGGU' }
  });
  const [chartData, setChartData] = useState({ 1: [], 2: [], 3: [] });
  const [scForm, setScForm] = useState({ relay_id: '1', on_time: '', off_time: '' });

  // Clock & Uptime
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString('id-id'));
      setUptime(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchSensors = async () => {
    try {
      const token = sessionStorage.getItem('auth_token');
      const res = await axios.get(`${API_BASE}/sensors/latest`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const data = res.data;
      if (data.error) return;

      setSensors(prev => {
        let updated = { ...prev };
        const nowLabel = new Date().toLocaleTimeString('id-id', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        setChartData(prevChart => {
          let newChartData = { ...prevChart };
          for (let i = 1; i <= 3; i++) {
            const sData = data[`sensor${i}`];
            if (sData) {
              updated[`sensor${i}`] = {
                ...sData,
                status: 'MEMBACA'
              };
              
              newChartData[i] = [...(newChartData[i] || []), {
                time: nowLabel,
                watt: sData.power || 0,
                volt: sData.voltage || 0,
                amp: sData.current || 0
              }].slice(-15);
            }
          }
          return newChartData;
        });
        return updated;
      });
    } catch (err) {
      console.error('Failed to fetch sensors', err);
    }
  };

  const fetchRelays = async () => {
    try {
      const token = sessionStorage.getItem('auth_token');
      const res = await axios.get(`${API_BASE}/relays`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRelays(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchSchedules = async () => {
    try {
      const token = sessionStorage.getItem('auth_token');
      const res = await axios.get(`${API_BASE}/schedules`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSchedules(res.data);
    } catch (err) { console.error(err); }
  };

  // Fetch initial data & start periodic polling for real-time updates
  useEffect(() => {
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      navigate('/login');
      return;
    }
    
    // Initial fetch
    fetchSensors();
    fetchRelays();
    fetchSchedules();

    // Polling every 3 seconds to keep UI in sync (e.g. when AI Chat controls relays or schedules)
    const interval = setInterval(() => {
      fetchSensors();
      fetchRelays();
      fetchSchedules();
    }, 3000);

    return () => clearInterval(interval);
  }, [navigate]);

  const handleRelayToggle = async (id, status) => {
    try {
      const token = sessionStorage.getItem('auth_token');
      await axios.put(`${API_BASE}/relays/${id}`, { status: status ? 1 : 0 }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchRelays();
    } catch (err) { console.error(err); }
  };

  const handleAddSchedule = async () => {
    if(!scForm.on_time || !scForm.off_time) return alert('Isi jam nyala & mati!');
    try {
      const token = sessionStorage.getItem('auth_token');
      await axios.post(`${API_BASE}/schedules`, scForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSchedules();
    } catch (err) { console.error(err); }
  };

  const handleDeleteSchedule = async (id) => {
    try {
      const token = sessionStorage.getItem('auth_token');
      await axios.delete(`${API_BASE}/schedules/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSchedules();
    } catch (err) { console.error(err); }
  };

  const handleLogout = () => {
    sessionStorage.clear();
    navigate('/login');
  };

  const activeRelaysCount = relays.filter(r => r.status === 1).length;
  const totalPower = Math.round(
    (sensors.sensor1.power || 0) + 
    (sensors.sensor2.power || 0) + 
    (sensors.sensor3.power || 0)
  );

  const formatUptime = (sec) => {
    const h = String(Math.floor(sec/3600)).padStart(2,'0');
    const m = String(Math.floor((sec%3600)/60)).padStart(2,'0');
    const s = String(sec%60).padStart(2,'0');
    return `${h}:${m}:${s}`;
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <span style={{fontWeight: 600, color: 'var(--text)', fontSize: '14px'}}>PSTI · Control Center</span>
          <span style={{color: 'var(--border)', margin: '0 10px'}}>|</span>
          <span>NODE: <span style={{color: 'var(--text)'}}>ESP32 DevKit</span></span>
        </div>
        <div className="topbar-right">
          <button 
            onClick={toggleTheme} 
            style={{background:'transparent', border:'1px solid var(--border)', borderRadius:'2px', color:'var(--text)', fontFamily:'var(--mono)', fontSize:'14px', fontWeight:600, padding:'4px 10px', cursor:'pointer'}}
          >
            {theme === 'light' ? '🌙 Mode Gelap' : '🌞 Mode Terang'}
          </button>
          <span style={{color: 'var(--text)', fontWeight: 500}}>{time}</span>
          <span style={{
            background: 'rgba(0,201,122,.15)', border: '1px solid rgba(0,201,122,.3)',
            borderRadius: '2px', color: 'var(--green)', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '4px'
          }}>
            <span style={{width: '6px', height: '6px', borderRadius: '50%', background: 'var(--green)'}}></span>Online
          </span>
          <button className="btn-primary" style={{color: 'var(--amber)', borderColor: 'rgba(245,166,35,0.3)', background: 'rgba(245,166,35,0.1)'}} onClick={() => navigate('/statistics')}>📈 STATS</button>
          <button className="btn-primary" style={{color: 'var(--green)', borderColor: 'rgba(0,201,122,0.3)', background: 'rgba(0,201,122,0.1)'}} onClick={() => navigate('/laporan')}>📋 LAPORAN</button>
          <button className="btn-primary" style={{color: 'var(--red)', borderColor: 'rgba(240,77,77,0.3)', background: 'rgba(240,77,77,0.1)'}} onClick={handleLogout}>Keluar</button>
        </div>
      </div>

      <main className="main">
        {/* SYS INFO */}
        <div className="sys-info-grid">
          <div className="m-item" style={{borderColor: 'var(--blue)', background: 'rgba(77,166,255,0.05)'}}>
            <div className="m-label" style={{color:'var(--blue)'}}>Total Daya Sistem</div>
            <div className="m-value">{totalPower}<span>W</span></div>
          </div>
          <div className="m-item" style={{borderColor: 'var(--green)', background: 'rgba(0,201,122,0.05)'}}>
            <div className="m-label" style={{color:'var(--green)'}}>Saklar Menyala</div>
            <div className="m-value">{activeRelaysCount}<span>/ {relays.length} ON</span></div>
          </div>
          <div className="m-item" style={{borderColor: 'var(--amber)', background: 'rgba(245,166,35,0.05)'}}>
            <div className="m-label" style={{color:'var(--amber)'}}>Waktu Aktif Sistem</div>
            <div className="m-value">{formatUptime(uptime)}</div>
          </div>
        </div>

        <div className="section-label">Pantau Listrik Tiap Sensor</div>
        <div className="sensor-dashboard-grid">
          {[1,2,3].map(num => {
            const r = relays.find(relay => relay.relay_id == num);
            return (
            <div key={num} className={`sensor-panel s${num}`}>
              <div className="sensor-title">
                <span>SENSOR 0{num}</span> 
                <span style={{
                  fontSize:'10px', padding:'2px 6px', borderRadius:'10px',
                  background: sensors[`sensor${num}`].status === 'MEMBACA' ? 'var(--blue)' : 'rgba(255,255,255,0.05)', 
                  color: sensors[`sensor${num}`].status === 'MEMBACA' ? '#fff' : 'var(--muted)'
                }}>
                  {sensors[`sensor${num}`].status === 'MEMBACA' ? '⚡ MEMBACA' : '● MENUNGGU'}
                </span>
              </div>
              
              {r && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', paddingBottom: '10px', borderBottom: '1px solid var(--border)' }}>
                  <span style={{fontSize: '12px', fontWeight: 600, color: r.status === 1 ? 'var(--green)' : 'var(--muted)'}}>
                    {r.status === 1 ? 'LISTRIK MENGALIR (ON)' : 'TERPUTUS (OFF)'}
                  </span>
                  <div className="toggle-wrap" style={{ transform: 'scale(0.85)', transformOrigin: 'right center', margin: 0 }}>
                    <input type="checkbox" checked={r.status === 1} onChange={(e) => handleRelayToggle(r.relay_id, e.target.checked)} />
                    <span className="toggle-btn off" style={{borderRadius:'4px 0 0 4px', borderRight:'none'}}>OFF</span>
                    <span className="toggle-btn on" style={{borderRadius:'0 4px 4px 0'}}>ON</span>
                  </div>
                </div>
              )}

              <div className="mini-metrics">
                <div className="m-item"><div className="m-label">Daya (Watt)</div><div className="m-value">{Math.round(sensors[`sensor${num}`].power)}<span>W</span></div></div>
                <div className="m-item"><div className="m-label">Tegangan</div><div className="m-value">{Number(sensors[`sensor${num}`].voltage).toFixed(1)}<span>V</span></div></div>
                <div className="m-item"><div className="m-label">Arus</div><div className="m-value">{Number(sensors[`sensor${num}`].current).toFixed(2)}<span>A</span></div></div>
                <div className="m-item"><div className="m-label">Total Listrik</div><div className="m-value">{Number(sensors[`sensor${num}`].energy).toFixed(2)}<span>kWh</span></div></div>
              </div>
            </div>
            );
          })}
        </div>

        <div className="section-label">Kontrol Saklar / Relay</div>
        <div className="relay-grid">
          {relays.map(r => (
            <div key={r.relay_id} className={`relay-card ${r.status === 1 ? 'active' : ''}`}>
              <div className="relay-card-top">
                <div style={{fontWeight:600}}>Saklar {r.relay_id}</div>
                <div className="toggle-wrap">
                  <input type="checkbox" checked={r.status === 1} onChange={(e) => handleRelayToggle(r.relay_id, e.target.checked)} />
                  <span className="toggle-btn off" style={{borderRadius:'4px 0 0 4px', borderRight:'none'}}>OFF</span>
                  <span className="toggle-btn on" style={{borderRadius:'0 4px 4px 0'}}>ON</span>
                </div>
              </div>
              <div style={{fontSize: '14px', color:'var(--muted)', marginTop:'10px'}}>
                Status: {r.status === 1 ? <span style={{color:'var(--green)'}}>AKTIF</span> : 'MATI'}
              </div>
            </div>
          ))}
        </div>

        <div className="section-label">Pengatur Waktu (Timer Otomatis)</div>
        <div className="auto-panel">
          <div className="auto-form">
            <label style={{fontSize: '14px', color:'var(--muted)'}}>TAMBAH JADWAL BARU</label>
            <select value={scForm.relay_id} onChange={e => setScForm({...scForm, relay_id: e.target.value})}>
              <option value="1">Saklar 01</option><option value="2">Saklar 02</option>
              <option value="3">Saklar 03</option><option value="4">Saklar 04</option>
            </select>
            <div style={{display:'flex', gap:'10px'}}>
              <div style={{flex:1}}><label style={{fontSize: '14px', color:'var(--muted)'}}>JAM NYALA</label><input type="time" style={{width:'100%'}} value={scForm.on_time} onChange={e => setScForm({...scForm, on_time: e.target.value})} /></div>
              <div style={{flex:1}}><label style={{fontSize: '14px', color:'var(--muted)'}}>JAM MATI</label><input type="time" style={{width:'100%'}} value={scForm.off_time} onChange={e => setScForm({...scForm, off_time: e.target.value})} /></div>
            </div>
            <button className="btn-primary" onClick={handleAddSchedule}>Simpan Jadwal</button>
          </div>
          <div className="auto-list">
            <table>
              <thead><tr><th>SAKLAR</th><th>NYALA</th><th>MATI</th><th>HAPUS</th></tr></thead>
              <tbody>
                {schedules.map(s => (
                  <tr key={s.id}>
                    <td>RELAY 0{s.relay_id}</td>
                    <td style={{color:'var(--green)'}}>{s.on_time ? s.on_time.substring(0,5) : '-'}</td>
                    <td style={{color:'var(--red)'}}>{s.off_time ? s.off_time.substring(0,5) : '-'}</td>
                    <td><button onClick={() => handleDeleteSchedule(s.id)} style={{background:'none', border:'none', color:'var(--red)', cursor:'pointer'}}>X</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="section-label">Grafik Listrik per Sensor (Watt)</div>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px'}}>
          {[
            { id: 1, color: '#4da6ff' },
            { id: 2, color: '#f5a623' },
            { id: 3, color: '#00c97a' }
          ].map(s => (
            <div key={s.id} className="chart-container" style={{height: '220px'}}>
              <div style={{position:'absolute', top:'10px', left:'16px', fontFamily:'var(--mono)', fontSize:'14px', color:s.color, fontWeight:600}}>
                SENSOR 0{s.id}
              </div>
              <div style={{height: '100%', paddingTop: '30px'}}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData[s.id]}>
                    <XAxis dataKey="time" hide />
                    <YAxis stroke={s.color} fontSize={10} />
                    <Tooltip contentStyle={{backgroundColor: 'var(--panel)', border: '1px solid var(--border)'}} />
                    <Line type="monotone" dataKey="watt" stroke={s.color} strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
