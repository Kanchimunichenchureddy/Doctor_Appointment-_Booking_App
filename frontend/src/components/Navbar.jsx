/*
WHY this component:
- Reusable navbar for all authenticated pages
- Shows different navigation items based on user role
- Includes logout functionality
- Consistent branding across all pages
*/

import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FaHome, FaSignOutAlt, FaUserMd, FaCalendarCheck, FaCog, FaUsers } from 'react-icons/fa'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  // Get role-specific dashboard links
  const getRoleLinks = () => {
    switch (user?.role) {
      case 'patient':
        return (
          <>
            <Link to="/patient/dashboard" className="btn btn-sm btn-secondary">
              <FaCalendarCheck /> My Appointments
            </Link>
          </>
        )
      case 'doctor':
        return (
          <>
            <Link to="/doctor/dashboard" className="btn btn-sm btn-secondary">
              <FaCalendarCheck /> Appointments
            </Link>
          </>
        )
      case 'admin':
        return (
          <>
            <Link to="/admin/dashboard" className="btn btn-sm btn-secondary">
              <FaHome /> Dashboard
            </Link>
            <Link to="/admin/doctors" className="btn btn-sm btn-secondary">
              <FaUserMd /> Doctors
            </Link>
            <Link to="/admin/users" className="btn btn-sm btn-secondary">
              <FaUsers /> Users
            </Link>
          </>
        )
      default:
        return null
    }
  }

  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="navbar-brand">
          🏥 DocBook
        </Link>

        <div className="navbar-links">
          {getRoleLinks()}

          <span className="navbar-user">
            {user?.full_name || user?.email}
            <span className={`badge badge-${user?.role}`} style={{ marginLeft: '0.5rem' }}>
              {user?.role}
            </span>
          </span>

          <button className="btn btn-sm btn-danger" onClick={handleLogout}>
            <FaSignOutAlt /> Logout
          </button>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
