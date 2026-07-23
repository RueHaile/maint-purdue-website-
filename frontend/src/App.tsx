import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './routes/Dashboard';
import EquipmentPage from './routes/Equipment';
import Add from './routes/Add';
// import UsersList from './routes/UsersList';
// import UserProfile from './routes/UserProfile';
// import Login from "./routes/login"
// import { AuthProvider } from './context/AuthContext';
// import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    //     <AuthProvider>
    //       <Router>
    //         <Routes>
    //           <Route path="/login" element={<Login />} />
    //           <Route
    //             path="/labs/:labId"
    //             element={
    //               <ProtectedRoute>
    //                 <Dashboard />
    //               </ProtectedRoute>
    //             }
    //           />
    //           <Route
    //             path="/"
    //             element={
    //               <ProtectedRoute>
    //                 <Dashboard />
    //               </ProtectedRoute>
    //             }
    //           />
    //           <Route
    //             path="/add"
    //             element={
    //               <ProtectedRoute>
    //                 <Add />
    //               </ProtectedRoute>
    //             }
    //           />
    //           <Route
    //             path="/equipment/:equipmentId"
    //             element={
    //               <ProtectedRoute>
    //                 <EquipmentPage />
    //               </ProtectedRoute>
    //             }
    //           />
    //           <Route
    //             path="/users"
    //             element={
    //               <ProtectedRoute>
    //                 <UsersList />
    //               </ProtectedRoute>
    //             }
    //           />
    //           <Route
    //             path="/users/:userId"
    //             element={
    //               <ProtectedRoute>
    //                 <UserProfile />
    //               </ProtectedRoute>
    //             }
    //           />
    //           <Route path="*" element={<h2>404: Page Not Found</h2>} />
    //         </Routes>
    //       </Router>
    //     </AuthProvider>
    <Router>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/labs/:labId" element={<Dashboard />} />
        <Route path="/equipment/:equipmentId" element={<EquipmentPage />} />
        <Route path="/add" element={<Add />} />
        <Route path="*" element={<h2>404: Page Not Found</h2>} />
      </Routes>
    </Router>
  );
}

export default App;
