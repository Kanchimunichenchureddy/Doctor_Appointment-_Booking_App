/*
WHY this file:
- App.jsx is the ROOT COMPONENT - the first React component that loads.
- It defines ALL ROUTES (URLs) for our application.
- React Router handles navigation without page reloads (SPA behavior).

ROUTE STRUCTURE:
- / -> Landing page (choose patient/doctor/admin login)
- /patient/* -> All patient routes
- /doctor/* -> All doctor routes
- /admin/* -> All admin routes
*/

import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

// Pages
import LandingPage from './pages/LandingPage'
import PatientLogin from './pages/patient/PatientLogin'
import PatientRegister from './pages/patient/PatientRegister'
import PatientDashboard from './pages/patient/PatientDashboard'
import DoctorLogin from './pages/doctor/DoctorLogin'
import DoctorDashboard from './pages/doctor/DoctorDashboard'
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminManageDoctors from './pages/admin/AdminManageDoctors'
import AdminManageUsers from './pages/admin/AdminManageUsers'

// Protected Route component - redirects to login if not authenticated
function ProtectedRoute({ children, allowedRole }) {
  const { user, token } = useAuth()

  if (!token) {
    return <Navigate to="/" replace />
  }

  if (allowedRole && user?.role !== allowedRole) {
    return <Navigate to="/" replace />
  }

  return children
}

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/patient/login" element={<PatientLogin />} />
      <Route path="/patient/register" element={<PatientRegister />} />
      <Route path="/doctor/login" element={<DoctorLogin />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Protected Patient Routes */}
      <Route path="/patient/dashboard" element={
        <ProtectedRoute allowedRole="patient">
          <PatientDashboard />
        </ProtectedRoute>
      } />

      {/* Protected Doctor Routes */}
      <Route path="/doctor/dashboard" element={
        <ProtectedRoute allowedRole="doctor">
          <DoctorDashboard />
        </ProtectedRoute>
      } />

      {/* Protected Admin Routes */}
      <Route path="/admin/dashboard" element={
        <ProtectedRoute allowedRole="admin">
          <AdminDashboard />
        </ProtectedRoute>
      } />
      <Route path="/admin/doctors" element={
        <ProtectedRoute allowedRole="admin">
          <AdminManageDoctors />
        </ProtectedRoute>
      } />
      <Route path="/admin/users" element={
        <ProtectedRoute allowedRole="admin">
          <AdminManageUsers />
        </ProtectedRoute>
      } />

      {/* Catch all - redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
