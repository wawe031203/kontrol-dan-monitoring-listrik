import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Statistics from './pages/Statistics';
import Laporan from './pages/Laporan';
import AIChat from './components/AIChat';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/statistics" element={<Statistics />} />
        <Route path="/laporan" element={<Laporan />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      <AIChat />
    </Router>
  );
}

export default App;
