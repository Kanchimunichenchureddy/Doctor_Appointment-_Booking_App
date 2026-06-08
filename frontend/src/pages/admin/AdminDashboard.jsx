/*
WHY this component:
- Admin sees system-wide stats at a glance
- Quick navigation to manage doctors, users, and view all appointments
*/

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { adminAPI } from '../../services/api'
import Navbar from '../../components/Navbar'
import { toast } from 'react-toastify'
import {
  FaUserMd, FaUsers, FaCalendarCheck,
  FaClock, FaCog, FaStethoscope
} from 'react-icons/fa'

function AdminDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [statsRes, aptRes] = await Promise.all([
        adminAPI.getDashboard(),
        adminAPI.getAppointments()
      ])
      setStats(statsRes.data)
      setAppointments(aptRes.data.slice(0, 10)) // Show latest 10
    } catch (error) {
      toast.error('Failed to fetch dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="page-container">
        <Navbar />
        <div className="loading" style={{ flex: 1 }}>
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <Navbar />

      <main className="container" style={{ padding: '2rem 1.5rem' }}>
        {/* Welcome */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem' }}>
            Admin Dashboard 🎛️
          </h1>
          <p style={{ color: 'var(--gray-500)' }}>
            System overview and management
          </p>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue">
              <FaUsers />
            </div>
            <div className="stat-info">
              <h3>{stats?.total_patients || 0}</h3>
              <p>Total Patients</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">
              <FaStethoscope />
            </div>
            <div className="stat-info">
              <h3>{stats?.total_doctors || 0}</h3>
              <p>Total Doctors</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon yellow">
              <FaCalendarCheck />
            </div>
            <div className="stat-info">
              <h3>{stats?.total_appointments || 0}</h3>
              <p>Total Appointments</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red">
              <FaClock />
            </div>
            <div className="stat-info">
              <h3>{stats?.pending_appointments || 0}</h3>
              <p>Pending</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <Link to="/admin/doctors">
            <div className="card" style={{ textAlign: 'center', cursor: 'pointer', transition: 'transform 0.2s' }}>
              <FaUserMd size={2} style={{ color: 'var(--primary)', marginBottom: '0.75rem' }} />
              <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>Manage Doctors</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>Add, edit, remove doctors</p>
            </div>
          </Link>
          <Link to="/admin/users">
            <div className="card" style={{ textAlign: 'center', cursor: 'pointer', transition: 'transform 0.2s' }}>
              <FaUsers size={2} style={{ color: 'var(--secondary)', marginBottom: '0.75rem' }} />
              <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>Manage Users</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>View and manage all users</p>
            </div>
          </Link>
        </div>

        {/* Recent Appointments */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Appointments</h2>
          </div>
          {appointments.length === 0 ? (
            <div className="empty-state">
              <p>No appointments yet</p>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((apt) => (
                    <tr key={apt.id}>
                      <td>{apt.patient?.full_name}</td>
                      <td>Dr. {apt.doctor?.user?.full_name}</td>
                      <td>{formatDate(apt.appointment_date)}</td>
                      <td><span className={`badge badge-${apt.status}`}>{apt.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default AdminDashboard
