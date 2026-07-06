import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './routes/Dashboard.js';
import EquipmentPage from './routes/Equipment.js';
import Add from './routes/Add.js';
import AddConfigAPI from './routes/addConfig.js';
import AddMaintenanceLog from './routes/addMaintenanceLog.js';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/labs/:labId" element={<Dashboard />} />
        <Route path="/" element={<Dashboard />} />
        <Route path="/add" element={<Add />} />
        <Route path="/equipment/:equipmentId" element={<EquipmentPage />} />
        <Route path="/addConfig/:equipmentId" element={<AddConfigAPI />} />
        <Route path="/addMaintenanceLog/:equipmentId" element={<AddMaintenanceLog />} />

        <Route path="*" element={<h2>404: Page Not Found</h2>} />
      </Routes>
    </Router>
  );
}

export default App;