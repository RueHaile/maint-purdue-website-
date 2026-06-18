import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './routes/Dashboard';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Dashboard />} />

        <Route path="/labs/:labId" element={<div>Lab Detail View Coming Soon!</div>} />
        <Route path="/equipment/:equipmentId" element={<div>Equipment Detail View Coming Soon!</div>} />

        <Route path="*" element={<h2>404: Page Not Found</h2>} />
      </Routes>
    </Router>
  );
}

export default App;