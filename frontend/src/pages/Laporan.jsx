import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import useTheme from '../hooks/useTheme';
import './Laporan.css';

const API_BASE = `http://${window.location.hostname}:3005/api`;

export default function Laporan() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [time, setTime] = useState('');
  const [currentSensor, setCurrentSensor] = useState('all');
  const [reportType, setReportType] = useState('weekly');
  const [tariff, setTariff] = useState(1444.7);
  const [customTariff, setCustomTariff] = useState(false);
  const [data, setData] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [summary, setSummary] = useState({ total: 0, cost: 0, avg: 0, logs: 0 });

  // Default filters to last 7 days
  const getLocalYMD = (d) => {
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const today = new Date();
  const start = new Date(); start.setDate(today.getDate() - 6);
  const [startDate, setStartDate] = useState(getLocalYMD(start));
  const [endDate, setEndDate] = useState(getLocalYMD(today));
  
  // State sementara untuk form input sebelum ditekan 'Terapkan'
  const [tempStartDate, setTempStartDate] = useState(getLocalYMD(start));
  const [tempEndDate, setTempEndDate] = useState(getLocalYMD(today));

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString('id-id')), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchTariff = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('auth_token');
      const res = await axios.get(`${API_BASE}/settings/electricity_tariff`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data && res.data.value) {
        const val = parseFloat(res.data.value);
        setTariff(val);
      }
    } catch (e) { console.error(e); }
  }, []);

  const loadData = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('auth_token');
      if (!token) return navigate('/login');
      
      let dateQuery = '';
      if (startDate && endDate) dateQuery = `start_date=${startDate}&end_date=${endDate}`;

      let resData;
      if (currentSensor === 'all') {
        const res = await axios.get(`${API_BASE}/sensors?${dateQuery}`, { headers: { Authorization: `Bearer ${token}` } });
        resData = res.data;
      } else {
        const res = await axios.get(`${API_BASE}/sensors/${currentSensor}?${dateQuery}`, { headers: { Authorization: `Bearer ${token}` } });
        resData = res.data;
      }

      if (!Array.isArray(resData)) return;

      setData(resData.slice(0, 100)); // Show top 100 in table
      
      // Urutkan data secara kronologis (dari terlama ke terbaru) untuk menghitung selisih
      const sortedData = [...resData].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      // Hitung konsumsi harian menggunakan selisih data berurutan (consecutive differences)
      const dailyMap = {}; // Format: { 'YYYY-MM-DD': { [sensor_id]: konsumsi_kwh } }
      const lastEnergy = {}; // Format: { [sensor_id]: nilai_terakhir }

      sortedData.forEach(r => {
        const d = new Date(r.timestamp);
        if (!isNaN(d.getTime())) {
          const dStr = getLocalYMD(d);
          const e = parseFloat(r.energy) || 0;
          const sId = r.sensor_id;

          if (lastEnergy[sId] !== undefined) {
            let diff = e - lastEnergy[sId];
            if (diff < 0) {
              // Jika sensor ter-reset kembali ke 0
              diff = e;
            }
            if (!dailyMap[dStr]) dailyMap[dStr] = {};
            if (!dailyMap[dStr][sId]) dailyMap[dStr][sId] = 0;
            dailyMap[dStr][sId] += diff;
          }
          lastEnergy[sId] = e;
        }
      });

      const processedChart = [];
      let totalKwh = 0;
      const dayNames = ['MING', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

      Object.keys(dailyMap).sort().forEach(dateStr => {
        const d = new Date(dateStr);
        const name = `${dayNames[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}`;
        let kwh = 0;
        
        if (currentSensor === 'all') {
          kwh = Object.values(dailyMap[dateStr]).reduce((a, b) => a + b, 0);
        } else {
          kwh = dailyMap[dateStr][currentSensor] || 0;
        }
        
        totalKwh += kwh;
        processedChart.push({ date: name, kwh: parseFloat(kwh.toFixed(3)) });
      });

      setChartData(processedChart);
      setSummary({
        total: totalKwh.toFixed(2),
        cost: Math.round(totalKwh * tariff).toLocaleString('id-ID'),
        avg: (totalKwh / (processedChart.length || 1)).toFixed(2),
        logs: resData.length
      });

    } catch (e) {
      console.error(e);
      if (e.response && e.response.status === 401) navigate('/login');
    }
  }, [currentSensor, navigate, startDate, endDate, tariff]);

  useEffect(() => {
    fetchTariff().then(() => loadData());
  }, [fetchTariff, loadData]);

  const handleTariffChange = async (val) => {
    if (val === 'custom') {
      setCustomTariff(true);
      return;
    }
    setCustomTariff(false);
    const newTariff = parseFloat(val);
    try {
      const token = sessionStorage.getItem('auth_token');
      await axios.put(`${API_BASE}/settings/electricity_tariff`, { value: String(newTariff) }, { headers: { Authorization: `Bearer ${token}` } });
      setTariff(newTariff);
    } catch(e) { console.error(e); }
  };

  const handleDownload = () => {
    const token = sessionStorage.getItem('auth_token');
    const url = currentSensor === 'all' 
      ? `${API_BASE}/export/sensors?start_date=${startDate}&end_date=${endDate}&token=${token}`
      : `${API_BASE}/export/sensors/${currentSensor}?start_date=${startDate}&end_date=${endDate}&token=${token}`;
    window.open(url, '_blank');
  };

  const handleDeleteData = async () => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus data histori untuk ${currentSensor === 'all' ? 'SEMUA SENSOR' : `Sensor 0${currentSensor}`}? Tindakan ini permanen.`)) return;
    try {
      const token = sessionStorage.getItem('auth_token');
      await axios.delete(`${API_BASE}/sensors/${currentSensor}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Data berhasil dihapus.');
      loadData();
    } catch (e) {
      console.error(e);
      alert('Gagal menghapus data.');
    }
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <span style={{fontWeight:600, color:'var(--blue)', fontSize:'14px'}}>PSTI · Laporan & Biaya</span>
          <span style={{color:'var(--border)', margin:'0 10px'}}>|</span>
          <span style={{color:'var(--text)', fontWeight:500}}>{time}</span>
        </div>
        <div className="topbar-right">
          <button 
            onClick={toggleTheme} 
            style={{background:'transparent', border:'1px solid var(--border)', borderRadius:'2px', color:'var(--text)', fontFamily:'var(--mono)', fontSize:'14px', fontWeight:600, padding:'4px 10px', cursor:'pointer', marginRight: '5px'}}
          >
            {theme === 'light' ? '🌙 Mode Gelap' : '🌞 Mode Terang'}
          </button>
          <Link to="/dashboard" className="btn-tab" style={{padding:'6px 12px', textDecoration:'none'}}>← Dasbor</Link>
          <Link to="/statistics" className="btn-tab" style={{padding:'6px 12px', textDecoration:'none'}}>📈 Statistik</Link>
          <button className="btn-tab" onClick={handleDownload} style={{background:'var(--amber)', borderColor:'var(--amber)', color:'#000', padding:'6px 12px'}}>📥 EXCEL</button>
        </div>
      </div>

      <div className="lap-main">
        <div className="control-panel">
          <div style={{display: 'flex', gap: '30px', flexWrap: 'wrap'}}>
            
            <div className="control-group">
              <div className="control-label">Pilih Sensor</div>
              <div className="btn-row">
                {[1,2,3].map(num => (
                  <button key={num} className={`btn-tab ${currentSensor === num ? 'active' : ''}`} onClick={() => setCurrentSensor(num)}>Sensor 0{num}</button>
                ))}
                <button className={`btn-tab ${currentSensor === 'all' ? 'active' : ''}`} onClick={() => setCurrentSensor('all')} style={currentSensor === 'all' ? {} : {borderColor:'var(--amber)', color:'var(--amber)'}}>Σ Gabungan</button>
              </div>
            </div>

            <div className="control-group">
              <div className="control-label">Jenis Laporan</div>
              <div className="btn-row">
                <button className={`btn-tab ${reportType === 'weekly' ? 'active' : ''}`} onClick={() => setReportType('weekly')}>📊 Grafik</button>
                <button className={`btn-tab ${reportType === 'daily' ? 'active' : ''}`} onClick={() => setReportType('daily')}>📅 Tabel Data</button>
              </div>
            </div>

            <div className="control-group">
              <div className="control-label">Filter Tanggal</div>
              <div style={{display:'flex', gap:'5px', alignItems:'center'}}>
                <div className="btn-row" style={{alignItems:'center', background:'var(--input-bg, rgba(0,0,0,0.2))', border:'1px solid var(--border)', borderRadius:'4px', padding:'4px 6px'}}>
                  <input type="date" value={tempStartDate} onChange={e => setTempStartDate(e.target.value)} style={{background:'transparent', border:'none', color:'var(--text)', outline:'none'}} />
                  <span style={{color:'var(--muted)'}}>-</span>
                  <input type="date" value={tempEndDate} onChange={e => setTempEndDate(e.target.value)} style={{background:'transparent', border:'none', color:'var(--text)', outline:'none'}} />
                </div>
                <button className="btn-tab active" onClick={() => { setStartDate(tempStartDate); setEndDate(tempEndDate); }}>Terapkan</button>
              </div>
            </div>

            <div className="control-group">
              <div className="control-label">Tarif Dasar PLN</div>
              {customTariff ? (
                <div style={{display:'flex', gap:'5px'}}>
                  <input type="number" defaultValue={tariff} id="cTariff" className="tariff-select" />
                  <button className="btn-tab active" onClick={() => handleTariffChange(document.getElementById('cTariff').value)}>Set</button>
                </div>
              ) : (
                <select value={tariff} onChange={e => handleTariffChange(e.target.value)} className="tariff-select" style={{maxWidth: '300px', width: '100%'}}>
                  <optgroup label="1. Rumah Tangga Subsidi">
                    <option value={415}>R-1/TR 450 VA (Rp 415,00)</option>
                    <option value={605}>R-1/TR 900 VA (Rp 605,00)</option>
                  </optgroup>
                  <optgroup label="2. Rumah Tangga Non-Subsidi">
                    <option value={1352}>R-1/TR 900 VA RTM (Rp 1.352,00)</option>
                    <option value={1444.7}>R-1/TR 1.300 VA (Rp 1.444,70)</option>
                    <option value={1444.7}>R-1/TR 2.200 VA (Rp 1.444,70)</option>
                    <option value={1699.53}>R-2/TR 3.500-5.500 VA (Rp 1.699,53)</option>
                    <option value={1699.53}>R-3/TR, TM &gt; 6.600 VA (Rp 1.699,53)</option>
                  </optgroup>
                  <optgroup label="3. Keperluan Bisnis">
                    <option value={1444.7}>B-2/TR 6.600 VA-200 kVA (Rp 1.444,70)</option>
                    <option value={1114.74}>B-3/TM, TT &gt; 200 kVA (Rp 1.114,74)</option>
                  </optgroup>
                  <optgroup label="4. Keperluan Industri">
                    <option value={1114.74}>I-3/TM &gt; 200 kVA (Rp 1.114,74)</option>
                    <option value={996.74}>I-4/TT &gt; 30.000 kVA (Rp 996,74)</option>
                  </optgroup>
                  <optgroup label="5. Pemerintah & Penerangan Jalan">
                    <option value={1699.53}>P-1/TR 6.600 VA-200 kVA (Rp 1.699,53)</option>
                    <option value={1522.88}>P-2/TM &gt; 200 kVA (Rp 1.522,88)</option>
                    <option value={1699.53}>P-3/TR (PJU) (Rp 1.699,53)</option>
                    <option value={1644.52}>L/TR, TM, TT (Rp 1.644,52)</option>
                  </optgroup>
                  <optgroup label="6. Pelayanan Sosial">
                    <option value={325}>S-1/TR 450 VA (Rp 325,00)</option>
                    <option value={455}>S-1/TR 900 VA (Rp 455,00)</option>
                    <option value={708}>S-1/TR 1.300 VA (Rp 708,00)</option>
                    <option value={760}>S-1/TR 2.200 VA (Rp 760,00)</option>
                    <option value={900}>S-1/TR 3.500 VA-200 kVA (Rp 900,00)</option>
                    <option value={925}>S-2/TM &gt; 200 kVA (Rp 925,00)</option>
                  </optgroup>
                  <optgroup label="Lainnya">
                    <option value="custom">Kustom...</option>
                  </optgroup>
                </select>
              )}
            </div>

            <div className="control-group">
              <div className="control-label">Manajemen Data</div>
              <button className="btn-tab" onClick={handleDeleteData} style={{background:'rgba(240,77,77,0.1)', borderColor:'rgba(240,77,77,0.3)', color:'var(--red)'}}>
                🗑️ Hapus Data {currentSensor === 'all' ? 'Semua' : `0${currentSensor}`}
              </button>
            </div>

          </div>
        </div>

        {reportType === 'weekly' && (
          <div>
            <div className="stats-summary">
              <div className="sum-box"><div className="sum-lab">Total Pemakaian</div><div className="sum-val">{summary.total} kWh</div></div>
              <div className="sum-box" style={{borderColor:'var(--amber)'}}><div className="sum-lab" style={{color:'var(--amber)'}}>Estimasi Tagihan</div><div className="sum-val">Rp {summary.cost}</div></div>
              <div className="sum-box"><div className="sum-lab">Rata-rata Sehari</div><div className="sum-val">{summary.avg} kWh</div></div>
              <div className="sum-box"><div className="sum-lab">Jumlah Data</div><div className="sum-val">{summary.logs} Log</div></div>
            </div>

            <div style={{background:'var(--panel)', border:'1px solid var(--border)', borderRadius:'6px', padding:'20px', height:'350px'}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="date" tick={{fill:'var(--muted)', fontSize:10}} />
                  <YAxis tick={{fill:'var(--muted)', fontSize:10}} />
                  <Tooltip contentStyle={{backgroundColor: 'var(--panel)', border: '1px solid var(--border)'}} />
                  <Bar dataKey="kwh" fill="#4da6ff" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {reportType === 'daily' && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Sumber</th>
                  <th>Tegangan</th>
                  <th>Arus</th>
                  <th>Daya</th>
                  <th>Total Energi</th>
                  <th>Biaya (Est)</th>
                </tr>
              </thead>
              <tbody>
                {data.map(r => (
                  <tr key={r.id}>
                    <td>{new Date(r.timestamp).toLocaleString('id-ID')}</td>
                    <td style={{color:'var(--blue)'}}>Sensor {r.sensor_id}</td>
                    <td>{parseFloat(r.voltage || 0).toFixed(1)}V</td>
                    <td>{parseFloat(r.current || 0).toFixed(2)}A</td>
                    <td>{Math.round(r.power || 0)}W</td>
                    <td>{parseFloat(r.energy || 0).toFixed(2)}kWh</td>
                    <td className="cost-col">Rp {Math.round((r.energy || 0) * tariff).toLocaleString('id-ID')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </>
  );
}
