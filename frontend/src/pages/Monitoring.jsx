import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import useTheme from '../hooks/useTheme';
import './Monitoring.css';

const API_BASE = `http://${window.location.hostname}:3005/api`;

export default function Monitoring() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [time, setTime] = useState('');
  const [currentSensor, setCurrentSensor] = useState(1);
  const [metric, setMetric] = useState('power'); // 'power', 'voltage', 'current'
  
  const [liveData, setLiveData] = useState({ v: 0, i: 0, p: 0, e: 0 });
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString('id-id')), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Clear chart when changing sensor or metric
    setChartData([]);
  }, [currentSensor, metric]);

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const token = sessionStorage.getItem('auth_token');
        if(!token) return navigate('/login');
        
        const res = await axios.get(`${API_BASE}/sensors/latest`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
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

          setChartData(prev => {
            const updated = [...prev, { time: now, val }].slice(-20);
            return updated;
          });
        } else {
          setLiveData({ v: 0, i: 0, p: 0, e: 0 });
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchLatest(); 
    const interval = setInterval(fetchLatest, 2000); 
    return () => clearInterval(interval);
  }, [currentSensor, metric, navigate]);

  const metricConfigs = {
    power: { label: 'Daya (W)', color: '#f5a623' },
    voltage: { label: 'Tegangan (V)', color: '#4da6ff' },
    current: { label: 'Arus (A)', color: '#00c97a' }
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <span style={{fontWeight:600, color:'var(--text)', fontSize:'14px'}}>PSTI · Live Monitoring Sensor</span>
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
          <Link to="/statistics" className="btn-primary" style={{color: 'var(--amber)', borderColor: 'rgba(245,166,35,0.3)', background: 'rgba(245,166,35,0.1)', textDecoration:'none'}}>📈 STATS</Link>
        </div>
      </div>

      <div className="mon-main">
        <div className="mon-tabs">
          {[1,2,3].map(s => (
            <button key={s} className={`tab-btn ${currentSensor === s ? 'active' : ''}`} onClick={() => setCurrentSensor(s)}>
              Fokus Sensor 0{s}
            </button>
          ))}
        </div>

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
          <span style={{fontSize:'14px', color:'var(--muted)', marginRight:'10px'}}>Pilih Tampilan Grafik:</span>
          <button className={`tab-btn ${metric === 'power' ? 'active' : ''}`} onClick={() => setMetric('power')} style={metric==='power' ? {background:'rgba(245,166,35,0.1)', color:'#f5a623', borderColor:'#f5a623'}:{}}>Daya (W)</button>
          <button className={`tab-btn ${metric === 'voltage' ? 'active' : ''}`} onClick={() => setMetric('voltage')} style={metric==='voltage' ? {background:'rgba(77,166,255,0.1)', color:'#4da6ff', borderColor:'#4da6ff'}:{}}>Tegangan (V)</button>
          <button className={`tab-btn ${metric === 'current' ? 'active' : ''}`} onClick={() => setMetric('current')} style={metric==='current' ? {background:'rgba(0,201,122,0.1)', color:'#00c97a', borderColor:'#00c97a'}:{}}>Arus (A)</button>
        </div>

        <div className="mon-chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <XAxis dataKey="time" hide />
              <YAxis stroke={metricConfigs[metric].color} fontSize={12} />
              <Tooltip contentStyle={{backgroundColor: 'var(--panel)', border: '1px solid var(--border)'}} />
              <Area 
                type="monotone" 
                dataKey="val" 
                stroke={metricConfigs[metric].color} 
                fill={metricConfigs[metric].color} 
                fillOpacity={0.2}
                strokeWidth={2}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

      </div>
    </>
  );
}
