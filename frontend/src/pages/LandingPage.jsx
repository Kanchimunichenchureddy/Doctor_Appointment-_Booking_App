/*
WHY this component:
- First thing users see when they open the app
- Presents three clear choices: Patient, Doctor, Admin
- Clean, professional healthcare-themed design
*/

import { Link } from 'react-router-dom'
import { FaUserMd, FaUser, FaCog } from 'react-icons/fa'

function LandingPage() {
  return (
    <div className="landing-page">
      {/* Hero Section */}
      <div className="landing-hero">
        <h1>🏥 Doctor Appointment Booking</h1>
        <p>
          Book appointments with doctors easily. Manage your healthcare
          journey from anywhere, anytime.
        </p>

        {/* Role Selection Cards */}
        <div className="role-cards">
          {/* Patient Card */}
          <Link to="/patient/login" style={{ textDecoration: 'none' }}>
            <div className="role-card">
              <div className="role-card-icon patient">
                <FaUser size={28} />
              </div>
              <h3>Patient</h3>
              <p>Book appointments, view doctors, and manage your health visits</p>
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                Patient Portal
              </button>
            </div>
          </Link>

          {/* Doctor Card */}
          <Link to="/doctor/login" style={{ textDecoration: 'none' }}>
            <div className="role-card">
              <div className="role-card-icon doctor">
                <FaUserMd size={28} />
              </div>
              <h3>Doctor</h3>
              <p>View appointments, manage your schedule, and confirm bookings</p>
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                Doctor Portal
              </button>
            </div>
          </Link>

          {/* Admin Card */}
          <Link to="/admin/login" style={{ textDecoration: 'none' }}>
            <div className="role-card">
              <div className="role-card-icon admin">
                <FaCog size={28} />
              </div>
              <h3>Admin</h3>
              <p>Manage doctors, users, and oversee the entire system</p>
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                Admin Portal
              </button>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default LandingPage
