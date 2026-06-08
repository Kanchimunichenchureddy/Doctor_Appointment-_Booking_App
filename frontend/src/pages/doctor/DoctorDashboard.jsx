/*
WHY this component:
- Doctor's main view after login
- Shows all appointments assigned to this doctor
- Doctor can: confirm pending, complete confirmed, cancel any
- Filter by status to focus on what matters (pending first)
*/

import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { doctorAPI } from '../../services/api'
import Navbar from '../../components/Navbar'
import { toast } from 'react-toastify'
import {
  FaCalendarCheck, FaCheckCircle, FaTimes,
  FaClock, FaUser, FaStickyNote, FaFilter
} from 'react-icons/fa'

function DoctorDashboard() {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  useEffect(() => {
    fetchAppointments()
  }, [statusFilter])

  const fetchAppointments = async () => {
    setLoading(true)
    try {
      const res = await doctorAPI.getAppointments(statusFilter)
      setAppointments(res.data)
    } catch (error) {
      toast.error('Failed to fetch appointments')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async (appointmentId, newStatus) => {
    setUpdatingId(appointmentId)
    try {
      await doctorAPI.updateAppointment(appointmentId, { status: newStatus })
      toast.success(`Appointment ${newStatus}`)
      fetchAppointments()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update appointment')
    } finally {
      setUpdatingId(null)
    }
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (status) => {
    return <span className={`badge badge-${status}`}>{status}</span>
  }

  return (
    <div className="page-container">
      <Navbar />

      <main className="container" style={{ padding: '2rem 1.5rem' }}>
        {/* Welcome */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem' }}>
            Welcome, Dr. {user?.full_name}! 👋
          </h1>
          <p style={{ color: 'var(--gray-500)' }}>
            Manage your appointments and patient visits
          </p>
        </div>

        {/* Stats Summary */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon yellow">
              <FaClock />
            </div>
            <div className="stat-info">
              <h3>{appointments.filter(a => a.status === 'pending').length}</h3>
              <p>Pending</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon blue">
              <FaCalendarCheck />
            </div>
            <div className="stat-info">
              <h3>{appointments.filter(a => a.status === 'confirmed').length}</h3>
              <p>Confirmed</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">
              <FaCheckCircle />
            </div>
            <div className="stat-info">
              <h3>{appointments.filter(a => a.status === 'completed').length}</h3>
              <p>Completed</p>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
          <FaFilter style={{ color: 'var(--gray-400)' }} />
          {['', 'pending', 'confirmed', 'completed', 'cancelled'].map(status => (
            <button
              key={status}
              className={`btn btn-sm ${statusFilter === status ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(status)}
            >
              {status || 'All'}
            </button>
          ))}
        </div>

        {/* Appointments List */}
        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <FaCalendarCheck className="empty-state-icon" />
            <h3>No appointments found</h3>
            <p>No {statusFilter ? statusFilter : ''} appointments to show</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Contact</th>
                  <th>Date & Time</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((apt) => (
                  <tr key={apt.id}>
                    <td style={{ fontWeight: '500' }}>
                      <FaUser style={{ marginRight: '0.5rem', color: 'var(--gray-400)' }} />
                      {apt.patient?.full_name}
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      <div>{apt.patient?.email}</div>
                      {apt.patient?.phone && <div>{apt.patient.phone}</div>}
                    </td>
                    <td>
                      <FaClock style={{ marginRight: '0.25rem', color: 'var(--gray-400)' }} />
                      {formatDate(apt.appointment_date)}
                    </td>
                    <td style={{ maxWidth: '200px' }}>
                      {apt.reason || '-'}
                    </td>
                    <td>{getStatusBadge(apt.status)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                        {apt.status === 'pending' && (
                          <>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleUpdateStatus(apt.id, 'confirmed')}
                              disabled={updatingId === apt.id}
                            >
                              <FaCheckCircle /> Confirm
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleUpdateStatus(apt.id, 'cancelled')}
                              disabled={updatingId === apt.id}
                            >
                              <FaTimes /> Reject
                            </button>
                          </>
                        )}
                        {apt.status === 'confirmed' && (
                          <>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleUpdateStatus(apt.id, 'completed')}
                              disabled={updatingId === apt.id}
                            >
                              <FaCheckCircle /> Complete
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleUpdateStatus(apt.id, 'cancelled')}
                              disabled={updatingId === apt.id}
                            >
                              <FaTimes /> Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  )
}

export default DoctorDashboard
