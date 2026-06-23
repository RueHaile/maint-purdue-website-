import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './routes/Dashboard';
import EquipmentPage from './routes/Equipment';
import Add from './routes/Add'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/labs/:labId" element={<Dashboard />} />
        <Route path="/" element={<Dashboard />} />
        <Route path="/add" element={<Add />} />
        <Route path="/equipment/:equipmentId" element={<EquipmentPage />} />

        <Route path="*" element={<h2>404: Page Not Found</h2>} />
      </Routes>
    </Router>
  );
}

export default App;