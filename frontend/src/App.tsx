import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './routes/Dashboard';
import EquipmentPage from './routes/Equipment';
import Add from './routes/Add';
import Edit from './routes/Edit';
import AddConfigPage from "./routes/addConfig"
import AddMaintenanceLog from './routes/addMaintenanceLog';
import ReportIncidentPage from './routes/ReportIncident';
import ConfigInfoPage from './routes/ConfigurationInfoPage';
import MaintenanceLogInfoPage from './routes/MaintenanceLogInfoPage';
import IncidentReportInfoPage from './routes/IncidentReportInfoPage';
import IncidentQueue from './routes/IncidentQueue';
import QRLanding from './routes/QRLanding';
import UsersList from './routes/UsersList';
import UserProfile from './routes/UserProfile';
import ApplyPeerMentor from './routes/ApplyPeerMentor';
import Applications from './routes/Applications';
import Login from "./routes/login"
import Register from "./routes/Register"
import { AuthProvider } from './context/authContext';
import ProtectedRoute from './components/ProtecteedRoute';
import AdminRoute from './components/AdminRoute';
import RoleRoute from './components/RoleRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/labs/:labId"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/add"
            element={
              <AdminRoute>
                <Add />
              </AdminRoute>
            }
          />
          <Route
            path="/edit"
            element={
              <AdminRoute>
                <Edit />
              </AdminRoute>
            }
          />
          <Route
            path="/apply-peer-mentor"
            element={
              <ProtectedRoute>
                <ApplyPeerMentor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/applications"
            element={
              <AdminRoute>
                <Applications />
              </AdminRoute>
            }
          />
          <Route
            path="/equipment/:equipmentId"
            element={
              <ProtectedRoute>
                <EquipmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configInfo/:configId"
            element={
              <ProtectedRoute>
                <ConfigInfoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/logInfo/:logId"
            element={
              <ProtectedRoute>
                <MaintenanceLogInfoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidentInfo/:incidentId"
            element={
              <ProtectedRoute>
                <IncidentReportInfoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidents"
            element={
              <RoleRoute allow={["ADMIN", "PEER_MENTOR"]}>
                <IncidentQueue />
              </RoleRoute>
            }
          />
          <Route
            path="/addConfig/:equipmentId"
            element={
              <RoleRoute allow={["ADMIN", "PEER_MENTOR"]}>
                <AddConfigPage />
              </RoleRoute>
            }
          />
          <Route
            path="/addMaintenanceLog/:equipmentId"
            element={
              <RoleRoute allow={["ADMIN", "PEER_MENTOR"]}>
                <AddMaintenanceLog />
              </RoleRoute>
            }
          />
          <Route
            path="/reportIncident/:equipmentId"
            element={
              <ProtectedRoute>
                <ReportIncidentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/qr/:equipmentId"
            element={
              <ProtectedRoute>
                <QRLanding />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <AdminRoute>
                <UsersList />
              </AdminRoute>
            }
          />
          <Route
            path="/users/:userId"
            element={
              <AdminRoute>
                <UserProfile />
              </AdminRoute>
            }
          />
          <Route path="*" element={<h2>404: Page Not Found</h2>} />
        </Routes>
      </Router>
    </AuthProvider>
    // <Router>
    //   <Routes>
    //     <Route path="/" element={<Dashboard />} />
    //     <Route path="/labs/:labId" element={<Dashboard />} />
    //     <Route path="/equipment/:equipmentId" element={<EquipmentPage />} />
    //     <Route path="/add" element={<Add />} />
    //     <Route path="*" element={<h2>404: Page Not Found</h2>} />
    //   </Routes>
    // </Router>
  );
}

// function App() {
//   return (
//     <Router>
//       <Routes>
//         <Route path="/labs/:labId" element={<Dashboard />} />
//         <Route path="/" element={<Dashboard />} />
//         <Route path="/add" element={<Add />} />
//         <Route path="/equipment/:equipmentId" element={<EquipmentPage />} />
//         <Route path="/addConfig/:equipmentId" element={<AddConfigAPI />} />
//         <Route path="/addMaintenanceLog/:equipmentId" element={<AddMaintenanceLog />} />

//         <Route path="*" element={<h2>404: Page Not Found</h2>} />
//       </Routes>
//     </Router>
//   );
// }

export default App;